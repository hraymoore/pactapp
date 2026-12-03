// A standalone leaf module (no other app dependencies) so both db.js's
// one-time backfill migration and services/enterprise-org.js's normal
// write path can compute the exact same hash without creating a
// require cycle through db.js.
//
// Tamper-evidence via a per-organization hash chain, per the brief's
// "append-only, tamper-evident" requirement for org_audit_log: each
// row's hash covers its own content AND the previous row's hash, so
// altering or deleting any entry breaks every hash after it. Content
// fields only (not id/created_at) — those aren't known until after
// INSERT, and chaining on content alone is still a complete, valid
// chain; it just doesn't additionally attest to row order independent
// of what's already enforced by AUTOINCREMENT id ordering.
const crypto = require("crypto");

function computeAuditRowHash(prevHash, organizationId, actorUserId, actorLabel, action, detail) {
  return crypto
    .createHash("sha256")
    .update(`${prevHash || ""}|${organizationId || ""}|${actorUserId || ""}|${actorLabel || ""}|${action}|${detail || ""}`)
    .digest("hex");
}

module.exports = { computeAuditRowHash };
