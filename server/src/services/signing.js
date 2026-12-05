const db = require("../db");
const { enqueueEvent } = require("./webhooks");
const { issueCompletionCertificate } = require("./completion-certificates");
const { sendMail } = require("./mailer");

function logAudit(contractId, actor, action, detail) {
  db.prepare(
    "INSERT INTO audit_log (contract_id, actor_name, actor_email, action, detail) VALUES (?, ?, ?, ?, ?)"
  ).run(contractId, (actor && actor.name) || null, (actor && actor.email) || null, action, detail || null);
}

// "Who viewed it," alongside audit_log's "who edited/signed it" — one row
// per (contract, viewer email), bumped in place on repeat views. Called
// from both the authenticated in-app GET /:id (routes/contracts.js) and
// the public token-based review-before-sign GET /:token (routes/sign.js),
// so userId is null for an outside counterparty who never created a
// Pact login.
function logView(contractId, { userId = null, name, email }) {
  if (!email) return;
  const existing = db
    .prepare("SELECT id FROM contract_views WHERE contract_id = ? AND viewer_email = ?")
    .get(contractId, email);
  if (existing) {
    db.prepare("UPDATE contract_views SET last_viewed_at = datetime('now'), view_count = view_count + 1 WHERE id = ?").run(
      existing.id
    );
  } else {
    db.prepare(
      "INSERT INTO contract_views (contract_id, user_id, viewer_name, viewer_email) VALUES (?, ?, ?, ?)"
    ).run(contractId, userId, name || null, email);
  }
}

// Level 4.3: a plain, printable IANA zone name (e.g. "America/Chicago")
// sent by the signer's own browser (Intl.DateTimeFormat().resolvedOptions
// ().timeZone) — never trusted for anything but display on the
// Certificate of Completion, so this only guards against storing garbage
// that would later break Date#toLocaleString's timeZone option.
function sanitizeTimezone(tz) {
  if (!tz || typeof tz !== "string") return null;
  const trimmed = tz.trim().slice(0, 64);
  return /^[A-Za-z0-9_+\-/]+$/.test(trimmed) ? trimmed : null;
}

// Shared by the public token-based signing route (sign.js, for outside
// counterparties) and the authenticated in-app signing route (contracts.js,
// for the logged-in owner) so "both parties signed → lock + start the
// time-stamped audit trail" only lives in one place. async since, once
// every party has signed, it also renders and stores the Certificate of
// Completion PDF (Level 4.3) -- both callers already await nothing else
// in this path, so making the whole function async and awaiting it there
// is simpler than firing the certificate off unawaited.
async function applySignature({ partyId, typedSignature, ip, timezone, userAgent, verificationMethod }) {
  const party = db.prepare("SELECT * FROM contract_parties WHERE id = ?").get(partyId);
  if (!party) {
    const err = new Error("Party not found.");
    err.status = 404;
    throw err;
  }
  if (party.signed_at) {
    const err = new Error("This party has already signed.");
    err.status = 409;
    throw err;
  }

  // The route-level guards only check the SIGNING party's own
  // declined_at/the contract's voided status -- they don't catch the case
  // where the OTHER party already declined (contract.status is 'declined'
  // but this party's own row is untouched). Checked here, in the one
  // chokepoint both signing routes share, so neither can be signed around.
  const contractBeforeSign = db.prepare("SELECT * FROM contracts WHERE id = ?").get(party.contract_id);
  if (contractBeforeSign.status === "declined") {
    const err = new Error("This contract was declined and can no longer be signed.");
    err.status = 409;
    throw err;
  }
  if (contractBeforeSign.status === "voided") {
    const err = new Error("This contract was voided and can no longer be signed.");
    err.status = 409;
    throw err;
  }

  // Level 4.4. Sequential signing order: the counterparty can't go
  // first. (Parallel, the default, has no such ordering -- either party
  // may sign at any time.) The route-level guards don't know about this
  // setting, so it's enforced here, in the one chokepoint both signing
  // routes share.
  if (contractBeforeSign.signing_order === "sequential" && party.role === "counterparty") {
    const ownerParty = db
      .prepare("SELECT signed_at FROM contract_parties WHERE contract_id = ? AND role = 'owner'")
      .get(party.contract_id);
    if (!ownerParty || !ownerParty.signed_at) {
      const err = new Error("This contract is set to sequential signing order -- the sender must sign first.");
      err.status = 409;
      throw err;
    }
  }

  db.prepare(
    `UPDATE contract_parties
     SET signed_at = datetime('now'), signature_name = ?, signature_ip = ?,
         signature_timezone = ?, signature_user_agent = ?, signature_verification_method = ?
     WHERE id = ?`
  ).run(
    typedSignature.trim(),
    ip,
    sanitizeTimezone(timezone),
    userAgent ? String(userAgent).slice(0, 255) : null,
    verificationMethod || null,
    party.id
  );

  logAudit(
    party.contract_id,
    { name: party.name, email: party.email },
    "signed",
    `Signed electronically as "${typedSignature.trim()}" from IP ${ip}.`
  );

  // Level 4.4. The other half of sequential signing order: the owner
  // signing is what actually tells the counterparty a contract exists for
  // them to sign -- the /send route deliberately held the email and the
  // reminder countdown back (left sign_requested_at NULL) until now.
  if (contractBeforeSign.signing_order === "sequential" && party.role === "owner") {
    const counterparty = db
      .prepare("SELECT * FROM contract_parties WHERE contract_id = ? AND role = 'counterparty'")
      .get(party.contract_id);
    if (counterparty && !counterparty.signed_at && !counterparty.sign_requested_at) {
      db.prepare("UPDATE contract_parties SET sign_requested_at = datetime('now') WHERE id = ?").run(counterparty.id);
      const signUrl = `${process.env.PUBLIC_URL || "https://www.pactappstore.com"}/sign.html?token=${counterparty.sign_token}`;
      sendMail({
        to: counterparty.email,
        subject: `You've been sent a contract to sign: ${contractBeforeSign.name}`,
        text:
          `${party.name} signed "${contractBeforeSign.name}" on Pact -- it's now your turn to review and sign.\n\nOpen it here: ${signUrl}` +
          (contractBeforeSign.signing_due_at ? `\n\nPlease sign by ${contractBeforeSign.signing_due_at} UTC -- this link stops working after that.` : ""),
      });
      logAudit(party.contract_id, null, "sent", `Sequential signing: ${counterparty.name} <${counterparty.email}> notified now that the sender has signed.`);
    }
  }

  const allParties = db.prepare("SELECT * FROM contract_parties WHERE contract_id = ?").all(party.contract_id);
  const allSigned = allParties.length > 1 && allParties.every((p) => p.signed_at);

  if (allSigned) {
    db.prepare("UPDATE contracts SET status = 'signed', locked_at = datetime('now') WHERE id = ?").run(
      party.contract_id
    );
    logAudit(
      party.contract_id,
      null,
      "fully_executed",
      "Contract signed by all parties and locked. Every change from this point on is a time-stamped amendment."
    );
    // Fires regardless of whether the contract was created via the
    // dashboard or the API — this is the one chokepoint both signing
    // paths (public token-based and authenticated in-app) share, so
    // it's also the one place "notify me when a contract is signed"
    // can be wired without touching either caller.
    const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(party.contract_id);
    if (contract.organization_id) {
      enqueueEvent(contract.organization_id, "contract.signed", {
        id: contract.id,
        name: contract.name,
        status: contract.status,
        genre: contract.genre,
        state: contract.state,
        template_id: contract.template_id,
        organization_id: contract.organization_id,
        locked_at: contract.locked_at,
      }, { isTest: !!contract.is_test });
    }

    // Level 4.3. Issued exactly once per contract (completion_certificates.
    // contract_id is UNIQUE) -- the signed_at guard above means this
    // allSigned branch only ever runs on the signature that completes the
    // contract, never again after.
    await issueCompletionCertificate(party.contract_id);
  }

  return { allSigned };
}

// Level 4.1. A party "declines" what was sent TO them -- scoped to the
// counterparty (the owner authored the thing; "declining your own
// contract" isn't a meaningful action, that's just not sending it).
// Mirrors applySignature's shape: one shared function, called from both
// the public token route and the authenticated in-app one.
function declineParty({ partyId, reason }) {
  const party = db.prepare("SELECT * FROM contract_parties WHERE id = ?").get(partyId);
  if (!party) {
    const err = new Error("Party not found.");
    err.status = 404;
    throw err;
  }
  if (party.role !== "counterparty") {
    const err = new Error("Only the counterparty can decline. The sender can void the contract instead.");
    err.status = 403;
    throw err;
  }
  if (party.signed_at) {
    const err = new Error("This party has already signed and can no longer decline.");
    err.status = 409;
    throw err;
  }
  if (party.declined_at) {
    const err = new Error("This party has already declined.");
    err.status = 409;
    throw err;
  }
  const contractForDecline = db.prepare("SELECT status FROM contracts WHERE id = ?").get(party.contract_id);
  if (contractForDecline.status !== "pending") {
    const err = new Error(
      contractForDecline.status === "voided"
        ? "The sender already withdrew this contract -- there's nothing left to decline."
        : "This contract can no longer be declined."
    );
    err.status = 409;
    throw err;
  }

  db.prepare("UPDATE contract_parties SET declined_at = datetime('now'), declined_reason = ? WHERE id = ?").run(
    reason ? reason.trim() : null,
    party.id
  );
  db.prepare("UPDATE contracts SET status = 'declined', updated_at = datetime('now') WHERE id = ?").run(party.contract_id);
  logAudit(
    party.contract_id,
    { name: party.name, email: party.email },
    "declined",
    reason ? `Declined to sign: ${reason.trim()}` : "Declined to sign (no reason given)."
  );

  const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(party.contract_id);
  const owner = db.prepare("SELECT * FROM contract_parties WHERE contract_id = ? AND role = 'owner'").get(party.contract_id);
  return { contract, owner, decliningParty: party };
}

// Level 4.1. The sender's equivalent of decline -- only while the
// contract is actually out for signature (status 'pending') and not yet
// fully executed; "a fully signed contract cannot be voided (use an
// amendment later)" is enforced by this status check, since 'pending' and
// 'signed' are mutually exclusive contract.status values.
function voidContract({ contractId, actor, reason }) {
  const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(contractId);
  if (!contract) {
    const err = new Error("Contract not found.");
    err.status = 404;
    throw err;
  }
  if (contract.status === "signed") {
    const err = new Error("A fully signed contract can't be voided. Use an amendment instead.");
    err.status = 409;
    throw err;
  }
  if (contract.status !== "pending") {
    const err = new Error("Only a contract that's been sent for signature can be voided.");
    err.status = 409;
    throw err;
  }

  db.prepare(
    "UPDATE contracts SET status = 'voided', voided_at = datetime('now'), voided_reason = ?, voided_by = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(reason ? reason.trim() : null, actor.id, contractId);
  logAudit(contractId, actor, "voided", reason ? `Voided by the sender: ${reason.trim()}` : "Voided by the sender (no reason given).");

  const counterparty = db.prepare("SELECT * FROM contract_parties WHERE contract_id = ? AND role = 'counterparty'").get(contractId);
  return { contract: db.prepare("SELECT * FROM contracts WHERE id = ?").get(contractId), counterparty };
}

module.exports = { applySignature, declineParty, voidContract, logAudit, logView };
