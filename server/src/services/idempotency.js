// Idempotency-Key handling for POSTs that create or send something, per
// the brief: the same key within 24h returns the ORIGINAL result — a
// caller retrying after a dropped connection gets the same contract
// back instead of a second one. Scoped per API key, matching Stripe's
// own semantics (two different keys, even on the same org, are two
// different idempotency spaces).
const crypto = require("crypto");
const db = require("../db");

function fingerprint(method, path, body) {
  return crypto.createHash("sha256").update(`${method} ${path}\n${JSON.stringify(body || {})}`).digest("hex");
}

// Returns { replay: <stored response> } if this exact key+request was
// already handled, throws a conflict marker if the SAME key was reused
// with a DIFFERENT body (a caller bug, not a safe replay), or null if
// this is a genuinely new request that should proceed.
function checkIdempotency(apiKeyId, idempotencyKey, method, path, body) {
  if (!idempotencyKey) return { required: true };
  const existing = db
    .prepare(`SELECT * FROM idempotency_records WHERE api_key_id = ? AND idempotency_key = ? AND created_at >= datetime('now', '-1 day')`)
    .get(apiKeyId, idempotencyKey);
  if (!existing) return null;
  const currentFingerprint = fingerprint(method, path, body);
  if (existing.request_fingerprint !== currentFingerprint) {
    return { conflict: true };
  }
  return { replay: { status: existing.response_status, body: JSON.parse(existing.response_body) } };
}

function storeIdempotency(apiKeyId, idempotencyKey, method, path, body, responseStatus, responseBody) {
  if (!idempotencyKey) return;
  db.prepare(
    `INSERT OR REPLACE INTO idempotency_records (api_key_id, idempotency_key, request_fingerprint, response_status, response_body)
     VALUES (?, ?, ?, ?, ?)`
  ).run(apiKeyId, idempotencyKey, fingerprint(method, path, body), responseStatus, JSON.stringify(responseBody));
}

module.exports = { checkIdempotency, storeIdempotency };
