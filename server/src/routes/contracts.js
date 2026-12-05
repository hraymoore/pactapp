const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const db = require("../db");
const { getFormById } = require("../forms-registry");
const { requireAuth } = require("../middleware/auth");
const { renderContractPdf } = require("../services/pdf");
const { sendMail } = require("../services/mailer");
const { applySignature, declineParty, voidContract, logAudit, logView } = require("../services/signing");
const { contentHash, createContractFromTemplate } = require("../services/contract-factory");
const { upload, UPLOAD_DIR } = require("../services/uploads");
const { isValidStateCode } = require("../us-states");
const { getMembership, businessPartyLabel, effectiveTierFor } = require("../services/organizations");
const { snapshotVersion, listVersions, resolveComparable, diffVersions } = require("../services/versions");
const { computeHealthScore } = require("../services/contract-health");
const { hasConsented: hasEsignConsent } = require("../services/esign-consent");
const payments = require("../services/payments");
const approvals = require("../services/approvals");
const { clearRemindersForSubject } = require("../services/renewals");
const { DEFAULT_REMINDER_DAYS } = require("../services/signing-reminders");
const { CERT_DIR: COMPLETION_CERT_DIR } = require("../services/completion-certificates");
const { billingConfigured, createPaymentRequestIntent, getStripe } = require("../services/billing-provider");
const fs = require("fs");
const path = require("path");

router.use(express.json());
router.use(requireAuth);

const TIER_ORDER = ["free", "starter", "everyday", "pro", "business"];

// multer's fileFilter/size-limit errors go to Express's error-handling
// chain via next(err) — wrap so they come back as JSON, not a default
// HTML error page.
function handleUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
}

// Resolves how req.user relates to a contract: 'owner', 'edit' (a named
// signing party, an explicit edit share, or an org admin/owner), 'view' (an
// explicit view-only share, or a fellow org member browsing the shared
// directory), or null (no access at all). Being a share recipient is
// distinct from being a signing party — sharing grants visibility/
// collaboration, not the ability to sign (see routes/:id/sign below).
function resolveAccess(contract, user) {
  if (contract.owner_id === user.id) return "owner";
  const isParty = !!db
    .prepare("SELECT id FROM contract_parties WHERE contract_id = ? AND email = ?")
    .get(contract.id, user.email);
  if (isParty) return "edit";
  const share = db
    .prepare("SELECT permission FROM contract_shares WHERE contract_id = ? AND shared_with_user_id = ?")
    .get(contract.id, user.id);
  if (share) return share.permission;
  if (contract.organization_id) {
    const membership = db
      .prepare("SELECT role FROM organization_members WHERE organization_id = ? AND user_id = ?")
      .get(contract.organization_id, user.id);
    if (membership) return membership.role === "member" ? "view" : "edit";
  }
  return null;
}

function loadAuthorizedContract(req, res, { requireEdit = false } = {}) {
  const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(req.params.id);
  if (!contract) {
    res.status(404).json({ error: "Contract not found." });
    return null;
  }
  const access = resolveAccess(contract, req.user);
  if (!access) {
    res.status(403).json({ error: "You do not have access to this contract." });
    return null;
  }
  if (requireEdit && access === "view") {
    res.status(403).json({ error: "You have view-only access to this contract." });
    return null;
  }
  contract.myAccess = access;
  return contract;
}

// IMPORTANT: literal routes must be declared before the "/:id" param route.

router.get("/audit", (req, res) => {
  const rows = db
    .prepare(
      `SELECT a.*, c.name as contract_name FROM audit_log a
       JOIN contracts c ON c.id = a.contract_id
       WHERE c.owner_id = @uid
          OR c.id IN (SELECT contract_id FROM contract_parties WHERE email = @email)
       ORDER BY a.created_at DESC
       LIMIT 50`
    )
    .all({ uid: req.user.id, email: req.user.email });
  res.json({ audit: rows });
});

router.get("/", (req, res) => {
  const { status, genre, state } = req.query;
  const clauses = [
    "(owner_id = @uid OR id IN (SELECT contract_id FROM contract_parties WHERE email = @email) OR id IN (SELECT contract_id FROM contract_shares WHERE shared_with_user_id = @uid))",
  ];
  const params = { uid: req.user.id, email: req.user.email };
  if (status && status !== "All") {
    clauses.push("status = @status");
    params.status = status;
  }
  if (genre && genre !== "All") {
    clauses.push("genre = @genre");
    params.genre = genre;
  }
  if (state && state !== "All") {
    clauses.push("state = @state");
    params.state = state;
  }

  const rows = db
    .prepare(`SELECT * FROM contracts WHERE ${clauses.join(" AND ")} ORDER BY updated_at DESC`)
    .all(params);
  const withParties = rows.map((c) => ({
    ...c,
    parties: db
      .prepare("SELECT id, name, email, role, signed_at, declined_at FROM contract_parties WHERE contract_id = ?")
      .all(c.id),
    myPermission: resolveAccess(c, req.user),
  }));
  res.json({ contracts: withParties });
});

// The Free tier can always view/receive/sign a contract someone else sends
// it — but SENDING one (from a template, blank, or an upload) needs at
// least Starter. Template-based creation already enforces this indirectly
// (Free's TIER_ORDER index is always below any real template.min_tier),
// but a blank or uploaded contract has no template to check against, so it
// needs its own floor here — otherwise a Free account could route around
// the paywall entirely by never picking a template.
function requirePaidTier(req, res, organizationId) {
  const tier = effectiveTierFor(req.user.id, req.user.tier, organizationId);
  if (TIER_ORDER.indexOf(tier) < TIER_ORDER.indexOf("starter")) {
    res.status(403).json({
      error: "You need an active paid plan to create and send a contract. Free profiles can still receive, view, and sign contracts sent to them — see Pricing.",
    });
    return false;
  }
  return true;
}

router.post("/", (req, res) => {
  const { name, templateId, counterpartyName, counterpartyEmail, state, organizationId } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: "Contract name is required." });
  if (!isValidStateCode(state)) {
    return res.status(400).json({ error: "Select the state whose laws will govern this contract." });
  }
  if (organizationId && !getMembership(organizationId, req.user.id)) {
    return res.status(403).json({ error: "You are not a member of that organization." });
  }
  if (!requirePaidTier(req, res, organizationId)) return;

  let template = null;
  if (templateId) {
    template = db.prepare("SELECT * FROM templates WHERE id = ?").get(templateId);
    if (!template) return res.status(404).json({ error: "Template not found." });
    const effectiveTier = effectiveTierFor(req.user.id, req.user.tier, organizationId);
    if (TIER_ORDER.indexOf(effectiveTier) < TIER_ORDER.indexOf(template.min_tier)) {
      return res.status(403).json({
        error: `This template requires the ${template.min_tier} tier or higher (or a one-time purchase — see Templates).`,
        requiredTier: template.min_tier,
      });
    }
  }

  const contractId = createContractFromTemplate({
    ownerId: req.user.id,
    ownerName: req.user.name,
    ownerEmail: req.user.email,
    name: name.trim(),
    template,
    state,
    organizationId: organizationId || null,
  });

  if (counterpartyName && counterpartyEmail) {
    const token = crypto.randomBytes(24).toString("hex");
    db.prepare(
      "INSERT INTO contract_parties (contract_id, name, email, role, sign_token) VALUES (?, ?, ?, 'counterparty', ?)"
    ).run(contractId, counterpartyName.trim(), counterpartyEmail.trim().toLowerCase(), token);
  }

  const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(contractId);
  res.status(201).json({ contract });
});

// Create a contract from an uploaded document instead of a template. The
// file itself is stored as the contract's "original source" attachment;
// plain-text uploads also seed the editable body, other file types get a
// placeholder body pointing at the attachment (PDFs/Word docs aren't
// parsed into editable text — that's a real project, not a quick add).
router.post("/upload", handleUpload, (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded." });
  const organizationId = req.body.organizationId || null;
  if (organizationId && !getMembership(organizationId, req.user.id)) {
    return res.status(403).json({ error: "You are not a member of that organization." });
  }
  if (!requirePaidTier(req, res, organizationId)) return;
  const name = (req.body.name || req.file.originalname).trim() || "Untitled Contract";
  const genre = (req.body.genre || "Other").trim() || "Other";
  // Optional here (unlike template-based creation): an uploaded document
  // may already specify its own governing law, so this only tags the
  // contract for search/filtering rather than rewriting anything in it.
  const state = req.body.state && isValidStateCode(req.body.state) ? req.body.state : null;

  let body = `[Original file attached: ${req.file.originalname}. Download it from the Attachments panel. This text box is your editable working draft — write or paste the contract terms here.]`;
  if (req.file.mimetype === "text/plain") {
    try {
      body = fs.readFileSync(req.file.path, "utf8") || body;
    } catch (err) {
      console.error("[pact] Failed to read uploaded text file:", err);
    }
  }

  const info = db
    .prepare(
      "INSERT INTO contracts (owner_id, name, genre, body, status, template_id, content_hash, state, organization_id) VALUES (?, ?, ?, ?, 'draft', NULL, ?, ?, ?)"
    )
    .run(req.user.id, name, genre, body, contentHash(body), state, organizationId);
  const contractId = info.lastInsertRowid;

  const partyName = businessPartyLabel(req.user.id, organizationId) || req.user.name;
  db.prepare(
    "INSERT INTO contract_parties (contract_id, user_id, name, email, role, signed_at) VALUES (?, ?, ?, ?, 'owner', NULL)"
  ).run(contractId, req.user.id, partyName, req.user.email);

  db.prepare(
    `INSERT INTO contract_attachments
       (contract_id, uploaded_by_user_id, original_filename, mime_type, size_bytes, storage_path, is_original_source)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  ).run(contractId, req.user.id, req.file.originalname, req.file.mimetype, req.file.size, req.file.filename);

  logAudit(contractId, req.user, "created", `Contract created from an uploaded file: "${req.file.originalname}".`);

  const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(contractId);
  res.status(201).json({ contract });
});

router.get("/:id", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  logView(contract.id, { userId: req.user.id, name: req.user.name, email: req.user.email });
  const parties = db
    .prepare("SELECT id, name, email, role, signed_at FROM contract_parties WHERE contract_id = ?")
    .all(contract.id);
  const audit = db
    .prepare("SELECT * FROM audit_log WHERE contract_id = ? ORDER BY created_at DESC")
    .all(contract.id);
  res.json({ contract, parties, audit });
});

router.put("/:id", (req, res) => {
  const contract = loadAuthorizedContract(req, res, { requireEdit: true });
  if (!contract) return;
  const { body, name, expiresAt, autoRenews } = req.body || {};
  if (typeof body !== "string" || !body.trim()) {
    return res.status(400).json({ error: "Contract body cannot be empty." });
  }
  if (expiresAt !== undefined && expiresAt !== null && expiresAt !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) {
    return res.status(400).json({ error: "Expiration date must be in YYYY-MM-DD format." });
  }

  // A real snapshot of what the text looked like a moment ago, so the
  // redline view has something concrete to diff against — separate from
  // audit_log, which only records that a change happened.
  if (body !== contract.body) {
    snapshotVersion(contract.id, contract.body, req.user);
  }

  const wasLocked = contract.status === "signed";
  const nextExpiresAt = expiresAt !== undefined ? (expiresAt || null) : contract.expires_at;
  const nextAutoRenews = autoRenews !== undefined ? (autoRenews ? 1 : 0) : contract.auto_renews;
  // A changed expiration date means any previous reminder no longer
  // applies to the new date — clear it so the reminder job can fire again.
  const nextReminderSentAt = nextExpiresAt !== contract.expires_at ? null : contract.expiration_reminder_sent_at;

  db.prepare(
    `UPDATE contracts SET body = ?, name = COALESCE(?, name), content_hash = ?, updated_at = datetime('now'),
       expires_at = ?, auto_renews = ?, expiration_reminder_sent_at = ?
     WHERE id = ?`
  ).run(body, name || null, contentHash(body), nextExpiresAt, nextAutoRenews, nextReminderSentAt, contract.id);
  if (nextExpiresAt !== contract.expires_at) clearRemindersForSubject("contract", contract.id);

  if (wasLocked) {
    logAudit(contract.id, req.user, "amended", `Post-signature amendment made by ${req.user.name}.`);
  } else {
    logAudit(contract.id, req.user, "edited", `Draft edited by ${req.user.name}.`);
  }

  const updated = db.prepare("SELECT * FROM contracts WHERE id = ?").get(contract.id);
  res.json({ contract: updated, amended: wasLocked });
});

router.get("/:id/versions", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  res.json({ versions: listVersions(contract.id) });
});

// Compares any two points in a contract's history — either side can be a
// specific saved version's id or the literal "current" for the live
// body — not just "this past version vs. today." Replaces the old
// single-version "vs current" redline endpoint.
router.get("/:id/versions/compare", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const { from, to } = req.query;
  if (!from || !to) return res.status(400).json({ error: "Both 'from' and 'to' are required." });

  const fromSide = resolveComparable(contract, from);
  const toSide = resolveComparable(contract, to);
  if (!fromSide) return res.status(404).json({ error: "The 'from' version was not found." });
  if (!toSide) return res.status(404).json({ error: "The 'to' version was not found." });

  res.json({
    from: { key: fromSide.key, savedByName: fromSide.savedByName, at: fromSide.at },
    to: { key: toSide.key, savedByName: toSide.savedByName, at: toSide.at },
    diff: diffVersions(fromSide.body, toSide.body),
  });
});

router.get("/:id/health", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  res.json(computeHealthScore(contract.body));
});

router.get("/:id/views", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const views = db
    .prepare("SELECT viewer_name, viewer_email, first_viewed_at, last_viewed_at, view_count FROM contract_views WHERE contract_id = ? ORDER BY last_viewed_at DESC")
    .all(contract.id);
  res.json({ views });
});

router.post("/:id/send", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can send it for signature." });
  }
  if (!hasEsignConsent(req.user.id)) {
    return res.status(403).json({
      error: "Read and consent to Pact's Electronic Signature Disclosure before sending a contract for signature.",
      needsEsignConsent: true,
    });
  }
  const sendCheck = approvals.canSend(contract);
  if (!sendCheck.ok) {
    return res.status(403).json({ error: sendCheck.reason, needsApproval: true });
  }

  const { counterpartyName, counterpartyEmail, signingDueAt, reminderDays, signingOrder } = req.body || {};
  let counterparty = db
    .prepare("SELECT * FROM contract_parties WHERE contract_id = ? AND role = 'counterparty'")
    .get(contract.id);

  if (!counterparty) {
    if (!counterpartyName || !counterpartyEmail) {
      return res.status(400).json({ error: "Counterparty name and email are required to send this contract." });
    }
    const token = crypto.randomBytes(24).toString("hex");
    db.prepare(
      "INSERT INTO contract_parties (contract_id, name, email, role, sign_token) VALUES (?, ?, ?, 'counterparty', ?)"
    ).run(contract.id, counterpartyName.trim(), counterpartyEmail.trim().toLowerCase(), token);
    counterparty = db
      .prepare("SELECT * FROM contract_parties WHERE contract_id = ? AND role = 'counterparty'")
      .get(contract.id);
  }

  // Level 4.2. Both optional and sender-configurable at send time.
  // signingDueAt stored in the same space-separated, no-"Z" UTC format
  // datetime('now') already writes, since every existing comparison
  // against this column (routes/sign.js, routes/contracts.js's own
  // /:id/sign) appends "Z" itself before parsing.
  let signingDueAtValue = null;
  if (signingDueAt) {
    const parsed = new Date(signingDueAt);
    if (Number.isNaN(parsed.getTime())) {
      return res.status(400).json({ error: "That signing deadline isn't a valid date." });
    }
    if (parsed.getTime() <= Date.now()) {
      return res.status(400).json({ error: "The signing deadline must be in the future." });
    }
    signingDueAtValue = parsed.toISOString().slice(0, 19).replace("T", " ");
  }

  let reminderDaysValue = JSON.stringify(DEFAULT_REMINDER_DAYS);
  if (reminderDays !== undefined) {
    if (
      !Array.isArray(reminderDays) ||
      reminderDays.length === 0 ||
      reminderDays.length > 5 ||
      !reminderDays.every((d) => Number.isInteger(d) && d > 0 && d <= 180)
    ) {
      return res.status(400).json({ error: "Reminder days must be 1-5 whole numbers between 1 and 180." });
    }
    reminderDaysValue = JSON.stringify([...new Set(reminderDays)].sort((a, b) => a - b));
  }

  // Level 4.4. Optional, sender-configurable at send time, same as the
  // two settings above. Falls back to whatever's already stored (so a
  // resend doesn't silently reset a contract someone deliberately set to
  // sequential back to the 'parallel' DB default) rather than to a fixed
  // default of its own.
  let signingOrderValue = contract.signing_order || "parallel";
  if (signingOrder !== undefined) {
    if (!["parallel", "sequential"].includes(signingOrder)) {
      return res.status(400).json({ error: "Signing order must be 'parallel' or 'sequential'." });
    }
    signingOrderValue = signingOrder;
  }

  db.prepare(
    "UPDATE contracts SET status = 'pending', updated_at = datetime('now'), signing_due_at = ?, reminder_days = ?, signing_order = ? WHERE id = ?"
  ).run(signingDueAtValue, reminderDaysValue, signingOrderValue, contract.id);

  const signUrl = `${req.protocol}://${req.get("host")}/sign.html?token=${counterparty.sign_token}`;
  let mailResult = { sent: false, note: "Sequential signing order -- the counterparty is notified once the sender signs, not now." };

  if (signingOrderValue === "sequential") {
    // The counterparty isn't told anything yet -- no email, and no
    // reminder countdown started -- until the sender actually signs
    // first. See services/signing.js's applySignature, which does both
    // the moment that happens.
    db.prepare(
      "UPDATE contract_parties SET sign_requested_at = NULL, last_reminder_sent_at = NULL, reminder_thresholds_sent = '[]' WHERE id = ?"
    ).run(counterparty.id);
  } else {
    // Starts (or restarts, on a resend) the reminder countdown fresh —
    // any thresholds already consumed against a previous send no longer
    // apply.
    db.prepare(
      "UPDATE contract_parties SET sign_requested_at = datetime('now'), last_reminder_sent_at = NULL, reminder_thresholds_sent = '[]' WHERE id = ?"
    ).run(counterparty.id);
    mailResult = sendMail({
      to: counterparty.email,
      subject: `You've been sent a contract to sign: ${contract.name}`,
      text:
        `${req.user.name} sent you "${contract.name}" on Pact to review and sign.\n\nOpen it here: ${signUrl}` +
        (signingDueAtValue ? `\n\nPlease sign by ${signingDueAtValue} UTC -- this link stops working after that.` : ""),
    });
  }
  logAudit(
    contract.id,
    req.user,
    "sent",
    signingOrderValue === "sequential"
      ? `Sent to ${counterparty.name} <${counterparty.email}> for signature, sequential order -- they'll be notified once the sender signs.`
      : `Sent to ${counterparty.name} <${counterparty.email}> for signature.`
  );

  res.json({
    ok: true,
    signUrl,
    emailSent: mailResult.sent,
    emailNote: mailResult.note,
    deferred: signingOrderValue === "sequential",
  });
});

// Level 4.2. Owner-only manual nudge, on top of the scheduled sweep
// (services/signing-reminders.js) -- rate-limited to once per 24h per
// party so a sender can't spam the counterparty's inbox by mashing the
// button, using the same last_reminder_sent_at column the scheduled job
// itself writes.
router.post("/:id/remind", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can send a reminder." });
  }
  if (contract.status !== "pending") {
    return res.status(409).json({ error: "This contract isn't out for signature right now." });
  }
  const counterparty = db
    .prepare("SELECT * FROM contract_parties WHERE contract_id = ? AND role = 'counterparty'")
    .get(contract.id);
  if (!counterparty) return res.status(404).json({ error: "No counterparty to remind yet -- send the contract first." });
  if (counterparty.signed_at) return res.status(409).json({ error: "They've already signed." });
  if (counterparty.declined_at) return res.status(409).json({ error: "They declined -- a reminder won't help. Void or re-send instead." });
  if (contract.signing_order === "sequential" && !counterparty.sign_requested_at) {
    return res.status(409).json({ error: "Sequential signing order -- sign it yourself first. The counterparty hasn't been notified yet." });
  }
  if (counterparty.reminders_stopped_at) {
    return res.status(409).json({ error: "This recipient opted out of reminders for this contract." });
  }
  if (counterparty.last_reminder_sent_at) {
    const sinceLast = Date.now() - new Date(counterparty.last_reminder_sent_at.replace(" ", "T") + "Z").getTime();
    if (sinceLast < 24 * 60 * 60 * 1000) {
      return res.status(429).json({ error: "A reminder was already sent to this recipient in the last 24 hours." });
    }
  }

  const signUrl = `${req.protocol}://${req.get("host")}/sign.html?token=${counterparty.sign_token}`;
  const mailResult = sendMail({
    to: counterparty.email,
    subject: `Reminder: "${contract.name}" is waiting for your signature`,
    text:
      `${req.user.name} sent you a reminder -- "${contract.name}" is still waiting on your signature.\n\n` +
      `Review and sign: ${signUrl}` +
      (contract.signing_due_at ? `\n\nPlease sign by ${contract.signing_due_at} UTC -- this link stops working after that.` : ""),
  });
  db.prepare("UPDATE contract_parties SET last_reminder_sent_at = datetime('now') WHERE id = ?").run(counterparty.id);
  logAudit(contract.id, req.user, "reminder_sent", `Manual reminder sent to ${counterparty.email}.`);

  res.json({ ok: true, emailSent: mailResult.sent, emailNote: mailResult.note });
});

// Authenticated in-app signing — for the contract owner, or a counterparty
// who also happens to be a logged-in Pact user. Outside counterparties
// without an account use the public token link instead (see routes/sign.js).
router.post("/:id/sign", async (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (!hasEsignConsent(req.user.id)) {
    return res.status(403).json({
      error: "Read and consent to Pact's Electronic Signature Disclosure before signing a contract.",
      needsEsignConsent: true,
    });
  }
  const { typedSignature, consent, timezone } = req.body || {};
  if (!consent) return res.status(400).json({ error: "You must consent to signing electronically." });
  if (!typedSignature || !typedSignature.trim()) {
    return res.status(400).json({ error: "Type your full legal name to sign." });
  }

  const party = db
    .prepare("SELECT * FROM contract_parties WHERE contract_id = ? AND email = ?")
    .get(contract.id, req.user.email);
  if (!party) return res.status(403).json({ error: "You are not a party to this contract." });
  if (party.declined_at) return res.status(409).json({ error: "You've already declined to sign this." });
  if (contract.status === "voided") return res.status(409).json({ error: "This contract was voided and can no longer be signed." });
  if (contract.signing_due_at && new Date(contract.signing_due_at + "Z").getTime() < Date.now()) {
    return res.status(410).json({ error: "The deadline to sign this contract has passed." });
  }

  const forwardedFor = req.headers["x-forwarded-for"];
  const ip = (forwardedFor ? forwardedFor.split(",")[0].trim() : null) || req.socket.remoteAddress || "unknown";

  try {
    const { allSigned } = await applySignature({
      partyId: party.id,
      typedSignature,
      ip,
      timezone,
      userAgent: req.headers["user-agent"],
      verificationMethod: "Signed while logged into a Pact account (session-authenticated)",
    });
    if (!allSigned) {
      db.prepare("UPDATE contracts SET status = 'pending', updated_at = datetime('now') WHERE id = ?").run(contract.id);
    }
    const updated = db.prepare("SELECT * FROM contracts WHERE id = ?").get(contract.id);
    res.json({ contract: updated, allSigned });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Level 4.1 — for a counterparty who happens to be a logged-in Pact user
// (an outside counterparty without an account uses the public token route
// in routes/sign.js's POST /:token/decline instead, which shares this same
// declineParty() service function).
router.post("/:id/decline", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const { reason } = req.body || {};

  const party = db
    .prepare("SELECT * FROM contract_parties WHERE contract_id = ? AND email = ?")
    .get(contract.id, req.user.email);
  if (!party) return res.status(403).json({ error: "You are not a party to this contract." });

  try {
    const { contract: updated, owner } = declineParty({ partyId: party.id, reason });
    sendMail({
      to: owner.email,
      subject: `Declined: ${updated.name}`,
      text:
        `${party.name} <${party.email}> declined to sign "${updated.name}".` +
        (reason ? `\n\nReason given: ${reason.trim()}` : "") +
        `\n\nThe contract has been marked declined. It stays in your records -- nothing was deleted.`,
    });
    res.json({ contract: updated });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Level 4.1 — owner-only, and only while status is 'pending' (sent but
// not fully signed) -- voidContract() itself enforces this and explicitly
// rejects an already-signed contract.
router.post("/:id/void", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can void it." });
  }
  const { reason } = req.body || {};

  try {
    const { contract: updated, counterparty } = voidContract({ contractId: contract.id, actor: req.user, reason });
    if (counterparty) {
      sendMail({
        to: counterparty.email,
        subject: `Withdrawn: ${updated.name}`,
        text:
          `${req.user.name} withdrew "${updated.name}" -- it's been voided and no longer needs your signature.` +
          (reason ? `\n\nReason given: ${reason.trim()}` : ""),
      });
    }
    res.json({ contract: updated });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.get("/:id/download", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const parties = db.prepare("SELECT * FROM contract_parties WHERE contract_id = ?").all(contract.id);
  const audit = db
    .prepare("SELECT * FROM audit_log WHERE contract_id = ? ORDER BY created_at ASC")
    .all(contract.id);

  logAudit(contract.id, req.user, "downloaded", `Downloaded as PDF by ${req.user.name}.`);

  renderContractPdf({ contract, parties, audit })
    .then((pdfBytes) => {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${contract.name.replace(/[^a-z0-9]+/gi, "_")}.pdf"`
      );
      res.send(Buffer.from(pdfBytes));
    })
    .catch((err) => {
      console.error("[pact] PDF generation failed:", err);
      res.status(500).json({ error: "Failed to generate PDF." });
    });
});

// Attachments — supporting files added to an existing contract (a scan,
// an exhibit, a reference doc), separate from the "original source" file
// an uploaded (rather than templated) contract already carries.
router.get("/:id/attachments", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const rows = db
    .prepare(
      `SELECT ca.*, u.name as uploader_name FROM contract_attachments ca
       JOIN users u ON u.id = ca.uploaded_by_user_id
       WHERE ca.contract_id = ? ORDER BY ca.created_at DESC`
    )
    .all(contract.id);
  res.json({ attachments: rows });
});

router.post("/:id/attachments", handleUpload, (req, res) => {
  const contract = loadAuthorizedContract(req, res, { requireEdit: true });
  if (!contract) return;
  if (!req.file) return res.status(400).json({ error: "No file uploaded." });

  db.prepare(
    `INSERT INTO contract_attachments
       (contract_id, uploaded_by_user_id, original_filename, mime_type, size_bytes, storage_path, is_original_source)
     VALUES (?, ?, ?, ?, ?, ?, 0)`
  ).run(contract.id, req.user.id, req.file.originalname, req.file.mimetype, req.file.size, req.file.filename);

  logAudit(contract.id, req.user, "attachment_added", `${req.user.name} uploaded "${req.file.originalname}".`);
  res.status(201).json({ ok: true });
});

// Attaches a reference to one of the curated government/tax forms (the
// server/data-static/forms.json registry — see forms-registry.js) instead of an uploaded
// file. Pact never copies the PDF itself: storage_path holds the form's
// officialUrl, and is_reference_link tells the download route below to
// redirect there rather than serve a local file, so the attached copy is
// always whatever the issuing agency currently publishes.
router.post("/:id/attachments/reference", (req, res) => {
  const contract = loadAuthorizedContract(req, res, { requireEdit: true });
  if (!contract) return;
  const { referenceFormId } = req.body || {};
  const form = getFormById(referenceFormId);
  if (!form) return res.status(404).json({ error: "Form not found." });

  db.prepare(
    `INSERT INTO contract_attachments
       (contract_id, uploaded_by_user_id, original_filename, mime_type, size_bytes, storage_path, is_original_source, is_reference_link)
     VALUES (?, ?, ?, 'application/pdf', 0, ?, 0, 1)`
  ).run(contract.id, req.user.id, form.name, form.officialUrl);

  logAudit(contract.id, req.user, "attachment_added", `${req.user.name} attached a reference to "${form.name}" (${form.agency}).`);
  res.status(201).json({ ok: true });
});

router.get("/:id/attachments/:attachmentId/download", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const attachment = db
    .prepare("SELECT * FROM contract_attachments WHERE id = ? AND contract_id = ?")
    .get(req.params.attachmentId, contract.id);
  if (!attachment) return res.status(404).json({ error: "Attachment not found." });

  if (attachment.is_reference_link) {
    return res.redirect(attachment.storage_path);
  }

  const filePath = path.join(UPLOAD_DIR, attachment.storage_path);
  res.download(filePath, attachment.original_filename, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: "File no longer available." });
  });
});

// ---- Payments ----
// "Starter and above can request payment" (Free can still pay — it's
// never gated on the payer's side, only on who can ask to be paid).
function requirePaidTierForPayee(req, res, organizationId) {
  const tier = effectiveTierFor(req.user.id, req.user.tier, organizationId);
  if (TIER_ORDER.indexOf(tier) < TIER_ORDER.indexOf("starter")) {
    res.status(403).json({ error: "You need an active paid plan to request a payment. Upgrade from Free to continue — see Pricing." });
    return false;
  }
  return true;
}

router.post("/:id/payment-terms", (req, res) => {
  const contract = loadAuthorizedContract(req, res, { requireEdit: true });
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can set payment terms." });
  }
  try {
    const terms = payments.setPaymentTerms(contract, req.body || {}, req.user);
    res.status(201).json({ terms });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Pause/resume/cancel a recurring contract's future billing cycles —
// deliberately not gated behind requireEdit/contract.status, since these
// only make sense (and are only ever used) on an already-signed contract
// whose payment terms are otherwise locked. Authorization (payee only) is
// enforced inside each service function, not here, since it's specific to
// "who's the payee on THIS contract's terms," not a generic access level.
router.post("/:id/recurring/pause", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  try {
    payments.pauseRecurringBilling(contract, req.user);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/recurring/resume", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  try {
    payments.resumeRecurringBilling(contract, req.user);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/recurring/cancel", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  try {
    payments.cancelRecurringBilling(contract, req.user);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Internal approval routing — gated by loadAuthorizedContract's normal
// access check (owner/edit/view), since every org member already has at
// least view access to any contract in their own organization. Request/
// cancel are owner-only; deciding a step is further gated inside
// services/approvals.js to whichever teammate that step is assigned to.
router.get("/:id/approvals", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const approval = approvals.getLatestApproval(contract.id);
  if (!approval) return res.json({ approval: null });
  res.json(approvals.getApprovalWithSteps(approval.id));
});

router.post("/:id/approvals", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can request internal approval." });
  }
  try {
    const result = approvals.createApprovalChain(contract, req.user, (req.body || {}).approverUserIds);
    res.status(201).json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/approvals/:approvalId/cancel", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can cancel an approval request." });
  }
  const approval = db.prepare("SELECT * FROM contract_approvals WHERE id = ? AND contract_id = ?").get(req.params.approvalId, contract.id);
  if (!approval) return res.status(404).json({ error: "Approval request not found." });
  try {
    approvals.cancelApproval(approval);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/approvals/:approvalId/steps/:stepId/decide", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const approval = db.prepare("SELECT * FROM contract_approvals WHERE id = ? AND contract_id = ?").get(req.params.approvalId, contract.id);
  if (!approval) return res.status(404).json({ error: "Approval request not found." });
  const step = db.prepare("SELECT * FROM contract_approval_steps WHERE id = ? AND approval_id = ?").get(req.params.stepId, approval.id);
  if (!step) return res.status(404).json({ error: "Approval step not found." });
  const { decision, comment } = req.body || {};
  try {
    const result = approvals.decideStep(contract, approval, step, req.user, decision, comment);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.get("/:id/payment", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const terms = payments.getPaymentTerms(contract.id);
  const events = db.prepare("SELECT * FROM payment_events WHERE contract_id = ? ORDER BY occurred_at ASC, id ASC").all(contract.id);
  const certificates = db.prepare("SELECT * FROM payment_certificates WHERE contract_id = ? ORDER BY issued_at ASC").all(contract.id);
  const offPlatformProposal = db
    .prepare("SELECT * FROM off_platform_payment_confirmations WHERE contract_id = ? AND confirmed_at IS NULL")
    .get(contract.id);

  let myRole = null;
  if (terms) {
    const { owner, counterparty } = payments.getContractParties(contract.id);
    const payeeParty = terms.payee_party_id === owner.id ? owner : counterparty;
    const payerParty = payeeParty === owner ? counterparty : owner;
    if (payeeParty.email === req.user.email) myRole = "payee";
    else if (payerParty.email === req.user.email) myRole = "payer";
  }

  res.json({
    terms,
    paymentStatus: contract.payment_status,
    amountPaidCents: contract.amount_paid_cents,
    nextAmountDueCents: terms ? payments.nextAmountDueCents(terms, contract.amount_paid_cents) : null,
    statusLabel: payments.STATUS_LABEL[contract.payment_status],
    events,
    certificates,
    offPlatformProposal,
    myRole,
    canRequestPayment:
      !!terms && myRole === "payee" && contract.status === "signed" && ["unpaid", "partially_paid"].includes(contract.payment_status),
    canPay:
      !!terms && myRole === "payer" && contract.status === "signed" && ["unpaid", "partially_paid"].includes(contract.payment_status),
  });
});

router.post("/:id/payment-request", async (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.status !== "signed") {
    return res.status(409).json({ error: "This contract must be fully executed before requesting payment." });
  }
  const terms = payments.getPaymentTerms(contract.id);
  if (!terms) return res.status(400).json({ error: "This contract has no payment terms." });
  if (contract.payment_status === "paid_in_full") {
    return res.status(409).json({ error: "This contract is already paid in full." });
  }

  const { owner, counterparty } = payments.getContractParties(contract.id);
  const payeeParty = terms.payee_party_id === owner.id ? owner : counterparty;
  const payerParty = payeeParty === owner ? counterparty : owner;
  if (payeeParty.email !== req.user.email) {
    return res.status(403).json({ error: "Only this contract's payee can request payment." });
  }
  if (!requirePaidTierForPayee(req, res, contract.organization_id)) return;

  const payeeUser = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!payeeUser.stripe_connected_account_id || !payeeUser.stripe_charges_enabled) {
    return res.status(409).json({
      error: "Finish setting up payouts before requesting payment.",
      needsPayoutSetup: true,
    });
  }
  const payerUser = payments.findPartyUser(payerParty);
  if (!payerUser) {
    return res.status(409).json({ error: `${payerParty.name} needs a Pact account before they can be asked to pay.` });
  }
  if (!billingConfigured()) {
    return res.status(501).json({ error: "Billing is not connected yet." });
  }

  try {
    payments.checkPaymentRequestRateLimit(req.user.id);
  } catch (err) {
    return res.status(err.status || 429).json({ error: err.message });
  }

  const amountCents = payments.nextAmountDueCents(terms, contract.amount_paid_cents);
  const applicationFeeCents = payments.computeApplicationFeeCents(amountCents);

  try {
    const intent = await createPaymentRequestIntent({
      amountCents,
      currency: terms.currency,
      payeeAccountId: payeeUser.stripe_connected_account_id,
      applicationFeeCents,
      metadata: {
        contractId: String(contract.id),
        payerUserId: String(payerUser.id),
        payeeUserId: String(payeeUser.id),
      },
    });
    payments.recordPaymentEvent({
      contractId: contract.id,
      eventType: "payment_requested",
      stripePaymentIntentId: intent.id,
      amountCents,
      currency: terms.currency,
      payerUserId: payerUser.id,
      payeeUserId: payeeUser.id,
      rawStatus: intent.status,
      createdByUserId: req.user.id,
      createdByIp: req.socket.remoteAddress || null,
    });
    logAudit(contract.id, req.user, "payment_requested", `${req.user.name} requested payment of ${(amountCents / 100).toFixed(2)} ${terms.currency.toUpperCase()}.`);
    sendMail({
      to: payerUser.email,
      subject: `Payment requested: ${contract.name}`,
      text: `${req.user.name} requested a payment of ${(amountCents / 100).toFixed(2)} ${terms.currency.toUpperCase()} on "${contract.name}". Open the contract on Pact to pay.`,
    });
    res.status(201).json({ clientSecret: intent.client_secret, paymentIntentId: intent.id, amountCents, currency: terms.currency, applicationFeeCents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// The payer's view of the currently open PaymentIntent, if one exists —
// re-fetched live from Stripe (not from our own cached status) so an
// expired/canceled intent is caught before the client tries to confirm it.
router.get("/:id/payment-intent", async (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const terms = payments.getPaymentTerms(contract.id);
  if (!terms) return res.status(404).json({ error: "This contract has no payment terms." });
  const { owner, counterparty } = payments.getContractParties(contract.id);
  const payeeParty = terms.payee_party_id === owner.id ? owner : counterparty;
  const payerParty = payeeParty === owner ? counterparty : owner;
  if (payerParty.email !== req.user.email) {
    return res.status(403).json({ error: "Only this contract's payer can view the open payment." });
  }
  if (!billingConfigured()) return res.status(501).json({ error: "Billing is not connected yet." });

  const lastRequest = db
    .prepare(
      "SELECT * FROM payment_events WHERE contract_id = ? AND event_type = 'payment_requested' ORDER BY id DESC LIMIT 1"
    )
    .get(contract.id);
  if (!lastRequest) return res.status(404).json({ error: "No payment has been requested yet." });

  try {
    const stripe = getStripe();
    const intent = await stripe.paymentIntents.retrieve(lastRequest.stripe_payment_intent_id);
    if (!["requires_payment_method", "requires_confirmation", "requires_action"].includes(intent.status)) {
      return res.status(409).json({ error: "This payment request is no longer open — ask the payee to request payment again.", status: intent.status });
    }
    res.json({ clientSecret: intent.client_secret, amountCents: intent.amount, currency: intent.currency });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/:id/payment-off-platform/propose", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const terms = payments.getPaymentTerms(contract.id);
  if (!terms) return res.status(400).json({ error: "This contract has no payment terms." });
  try {
    payments.proposeOffPlatformPayment(contract, req.user, req.body || {});
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/payment-off-platform/confirm", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  try {
    payments.confirmOffPlatformPayment(contract, req.user);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.get("/:id/payment-certificates/:certId/download", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const cert = db.prepare("SELECT * FROM payment_certificates WHERE id = ? AND contract_id = ?").get(req.params.certId, contract.id);
  if (!cert) return res.status(404).json({ error: "Certificate not found." });
  const filePath = path.join(payments.CERT_DIR, cert.pdf_file_ref);
  res.download(filePath, `payment-certificate-${contract.id}-${cert.id}.pdf`, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: "Certificate file no longer available." });
  });
});

// Level 4.3. Issued automatically the moment a contract becomes fully
// signed (services/signing.js) -- this just serves whatever was already
// generated then, same shape as the payment certificate route above.
router.get("/:id/completion-certificate/download", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  const cert = db.prepare("SELECT * FROM completion_certificates WHERE contract_id = ?").get(contract.id);
  if (!cert) return res.status(404).json({ error: "No completion certificate for this contract yet -- it's issued once every party has signed." });
  const filePath = path.join(COMPLETION_CERT_DIR, cert.pdf_file_ref);
  res.download(filePath, `completion-certificate-${contract.id}.pdf`, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: "Certificate file no longer available." });
  });
});

// Sharing — grants another existing Pact profile view or edit access to
// this one contract, distinct from being a signing party. Owner-only.
router.get("/:id/shares", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can view its shares." });
  }
  const rows = db
    .prepare(
      `SELECT cs.id, cs.permission, cs.created_at, u.name, u.email
       FROM contract_shares cs JOIN users u ON u.id = cs.shared_with_user_id
       WHERE cs.contract_id = ?
       ORDER BY cs.created_at DESC`
    )
    .all(contract.id);
  res.json({ shares: rows });
});

router.post("/:id/share", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can share it." });
  }
  const { email, permission } = req.body || {};
  if (!email || !["view", "edit"].includes(permission)) {
    return res.status(400).json({ error: "A valid email and permission ('view' or 'edit') are required." });
  }
  const target = db.prepare("SELECT * FROM users WHERE email = ? AND account_status = 'active'").get(email.trim().toLowerCase());
  if (!target) {
    return res.status(404).json({ error: "No Pact account found for that email — they'll need to create one first." });
  }
  if (target.id === req.user.id) {
    return res.status(400).json({ error: "You already own this contract." });
  }

  db.prepare(
    `INSERT INTO contract_shares (contract_id, shared_by_user_id, shared_with_user_id, permission)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(contract_id, shared_with_user_id) DO UPDATE SET permission = excluded.permission`
  ).run(contract.id, req.user.id, target.id, permission);

  logAudit(contract.id, req.user, "shared", `Shared with ${target.name} <${target.email}> (${permission} access).`);
  res.status(201).json({ ok: true });
});

router.delete("/:id/share/:shareId", (req, res) => {
  const contract = loadAuthorizedContract(req, res);
  if (!contract) return;
  if (contract.owner_id !== req.user.id) {
    return res.status(403).json({ error: "Only the contract owner can revoke a share." });
  }
  db.prepare("DELETE FROM contract_shares WHERE id = ? AND contract_id = ?").run(req.params.shareId, contract.id);
  logAudit(contract.id, req.user, "unshared", "Revoked a shared collaborator's access.");
  res.json({ ok: true });
});

module.exports = router;
module.exports.resolveAccess = resolveAccess;
