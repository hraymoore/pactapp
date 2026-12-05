const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const db = require("../db");
const { renderCompletionCertificatePdf } = require("./pdf");

// Mirrors services/payments.js's CERT_DIR exactly -- the persistent disk
// on Render (server/data/..., not server/data-static/, which is baked
// into the deploy image and wiped on every deploy).
const CERT_DIR = process.env.PACT_COMPLETION_CERT_DIR || path.join(__dirname, "..", "..", "data", "completion-certificates");
fs.mkdirSync(CERT_DIR, { recursive: true });

const TIMELINE_ACTIONS = new Set(["created", "sent", "signed", "fully_executed"]);

// Issued once, from services/signing.js's applySignature, the moment the
// last required party signs. Rebuilds the whole signing history from the
// two places it actually lives -- audit_log (created/sent/signed/fully_
// executed) and contract_views (viewed) -- rather than trusting any
// single table to already have it in order.
async function issueCompletionCertificate(contractId) {
  const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(contractId);
  const parties = db.prepare("SELECT * FROM contract_parties WHERE contract_id = ? ORDER BY role ASC").all(contractId);
  const views = db.prepare("SELECT * FROM contract_views WHERE contract_id = ? ORDER BY first_viewed_at ASC").all(contractId);
  const audit = db.prepare("SELECT * FROM audit_log WHERE contract_id = ? ORDER BY created_at ASC, id ASC").all(contractId);

  const timeline = [
    ...audit
      .filter((a) => TIMELINE_ACTIONS.has(a.action))
      .map((a) => ({ atUtc: a.created_at, label: a.action, detail: a.detail })),
    ...views.map((v) => ({
      atUtc: v.first_viewed_at,
      label: "viewed",
      detail: `Viewed by ${v.viewer_name || v.viewer_email} <${v.viewer_email}>`,
    })),
  ].sort((a, b) => new Date(a.atUtc.replace(" ", "T") + "Z") - new Date(b.atUtc.replace(" ", "T") + "Z"));

  const dataFields = {
    contractId: contract.id,
    contractName: contract.name,
    contentHash: contract.content_hash,
    signers: parties.map((p) => ({
      name: p.name,
      email: p.email,
      role: p.role,
      signedAtUtc: p.signed_at,
      timezone: p.signature_timezone,
      ip: p.signature_ip,
      userAgent: p.signature_user_agent,
      verificationMethod: p.signature_verification_method,
    })),
    timeline,
  };
  const dataHash = crypto.createHash("sha256").update(JSON.stringify(dataFields), "utf8").digest("hex");

  const pdfBytes = await renderCompletionCertificatePdf({ ...dataFields, dataHash });
  const fileName = `${crypto.randomBytes(20).toString("hex")}.pdf`;
  fs.writeFileSync(path.join(CERT_DIR, fileName), Buffer.from(pdfBytes));

  const info = db
    .prepare("INSERT INTO completion_certificates (contract_id, pdf_file_ref, data_hash) VALUES (?, ?, ?)")
    .run(contract.id, fileName, dataHash);
  return db.prepare("SELECT * FROM completion_certificates WHERE id = ?").get(info.lastInsertRowid);
}

module.exports = { issueCompletionCertificate, CERT_DIR };
