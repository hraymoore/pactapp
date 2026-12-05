const express = require("express");
const path = require("path");
const router = express.Router();
const db = require("../db");
const { applySignature, declineParty, logView } = require("../services/signing");
const { sendMail } = require("../services/mailer");
const { CERT_DIR: COMPLETION_CERT_DIR } = require("../services/completion-certificates");

router.use(express.json());

// Public — a signer follows an emailed/shared link and does not need a Pact
// login to review and execute the contract, matching how e-signature tools
// like DocuSign/Adobe Acrobat Sign let an outside counterparty sign.
router.get("/:token", (req, res) => {
  const party = db.prepare("SELECT * FROM contract_parties WHERE sign_token = ?").get(req.params.token);
  if (!party) return res.status(404).json({ error: "This signing link is invalid or has expired." });

  const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(party.contract_id);
  const owner = db
    .prepare("SELECT name, email FROM contract_parties WHERE contract_id = ? AND role = 'owner'")
    .get(contract.id);

  // A business-account sender's EIN is self-reported and never
  // independently verified (see services/organizations.js) — an outside
  // signer following a public link has no other way to see that caveat
  // before they sign, so it travels with the contract itself rather than
  // living only in the Privacy Policy.
  const ownerUser = db.prepare("SELECT account_type FROM users WHERE id = ?").get(contract.owner_id);
  const ownerIsBusiness = !!(ownerUser && ownerUser.account_type === "business");

  // Level 4.5: an expired signing link reads exactly like a dead one --
  // never distinguishing "expired" from "invalid" in a way that would
  // tell a prober a token once existed. Checked before logging a view,
  // so an expired link doesn't rack up a bogus view count.
  if (contract.signing_due_at && !party.signed_at && new Date(contract.signing_due_at + "Z").getTime() < Date.now()) {
    return res.status(410).json({ error: "This signing link has expired. Ask the sender for a new one.", expired: true });
  }

  logView(contract.id, { name: party.name, email: party.email });

  res.json({
    contract: { id: contract.id, name: contract.name, body: contract.body, status: contract.status },
    party: { name: party.name, email: party.email, signed_at: party.signed_at, declined_at: party.declined_at },
    owner,
    ownerIsBusiness,
  });
});

// Level 4.1. Declining stops the signing link for good -- there's no
// "undecline," matching void's own one-way shape. Optional reason, per
// the brief.
router.post("/:token/decline", (req, res) => {
  const { reason } = req.body || {};
  const party = db.prepare("SELECT * FROM contract_parties WHERE sign_token = ?").get(req.params.token);
  if (!party) return res.status(404).json({ error: "This signing link is invalid or has expired." });

  try {
    const { contract, owner } = declineParty({ partyId: party.id, reason });
    sendMail({
      to: owner.email,
      subject: `Declined: ${contract.name}`,
      text:
        `${party.name} <${party.email}> declined to sign "${contract.name}".` +
        (reason ? `\n\nReason given: ${reason.trim()}` : "") +
        `\n\nThe contract has been marked declined. It stays in your records -- nothing was deleted.`,
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Level 4.2. A GET, not a POST — this is the link inside a reminder
// email, meant to work with one click and no JS, like any other
// unsubscribe link. Idempotent either way: clicking it twice just leaves
// reminders_stopped_at where it already was. Declining or signing still
// stops reminders too (the scheduled sweep's own query already excludes
// anyone with signed_at/declined_at set) -- this is only for "leave it
// pending, but stop nagging me."
router.get("/:token/stop-reminders", (req, res) => {
  const party = db.prepare("SELECT * FROM contract_parties WHERE sign_token = ?").get(req.params.token);
  if (!party) return res.status(404).json({ error: "This link is invalid or has expired." });
  if (!party.reminders_stopped_at) {
    db.prepare("UPDATE contract_parties SET reminders_stopped_at = datetime('now') WHERE id = ?").run(party.id);
  }
  const contract = db.prepare("SELECT name FROM contracts WHERE id = ?").get(party.contract_id);
  res.json({ ok: true, contractName: contract ? contract.name : null });
});

router.post("/:token", async (req, res) => {
  const { typedSignature, consent, timezone } = req.body || {};
  if (!consent) return res.status(400).json({ error: "You must consent to signing electronically." });
  if (!typedSignature || !typedSignature.trim()) {
    return res.status(400).json({ error: "Type your full legal name to sign." });
  }

  const party = db.prepare("SELECT * FROM contract_parties WHERE sign_token = ?").get(req.params.token);
  if (!party) return res.status(404).json({ error: "This signing link is invalid or has expired." });
  if (party.signed_at) return res.status(409).json({ error: "This party has already signed." });
  if (party.declined_at) return res.status(409).json({ error: "This party has already declined to sign." });

  const contractForExpiry = db.prepare("SELECT signing_due_at FROM contracts WHERE id = ?").get(party.contract_id);
  if (contractForExpiry.signing_due_at && new Date(contractForExpiry.signing_due_at + "Z").getTime() < Date.now()) {
    return res.status(410).json({ error: "This signing link has expired. Ask the sender for a new one.", expired: true });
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
      verificationMethod: "Single-use emailed/shared signing link (token-based, no Pact login required)",
    });
    res.json({ ok: true, allSigned });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Level 4.3. The counterparty.js/routes/contracts.js download route
// requires a Pact login, which an outside counterparty signing by public
// link may never have created -- this is that same certificate, scoped
// by the one credential a public signer does have (their own token),
// rather than by session.
router.get("/:token/completion-certificate", (req, res) => {
  const party = db.prepare("SELECT * FROM contract_parties WHERE sign_token = ?").get(req.params.token);
  if (!party) return res.status(404).json({ error: "This signing link is invalid or has expired." });
  const cert = db.prepare("SELECT * FROM completion_certificates WHERE contract_id = ?").get(party.contract_id);
  if (!cert) return res.status(404).json({ error: "No completion certificate yet -- it's issued once every party has signed." });
  const filePath = path.join(COMPLETION_CERT_DIR, cert.pdf_file_ref);
  res.download(filePath, `completion-certificate-${party.contract_id}.pdf`, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: "Certificate file no longer available." });
  });
});

module.exports = router;
