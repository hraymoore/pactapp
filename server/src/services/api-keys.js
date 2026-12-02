// API key generation/lookup for the Enterprise API (Phase 2). Full
// self-serve management (name/description/scopes UI, roll, IP allow-
// list enforcement, revoke-on-member-removal) is Phase 3's job — this
// is just enough to mint and authenticate a key so Phase 2's /v1
// routes have something real to test against, built against the full
// api_keys schema Phase 3 will use so it never needs its own rebuild.
const crypto = require("crypto");
const db = require("../db");

// pact_live_/pact_test_ + 32+ random bytes, base62, per the brief.
// base62 (not base64url) specifically so the key never contains '-'
// or '_', which would be ambiguous with the environment prefix's own
// underscore when a human or a regex is eyeballing where the prefix
// ends and the secret begins.
const BASE62_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function randomBase62(length) {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += BASE62_ALPHABET[bytes[i] % BASE62_ALPHABET.length];
  return out;
}

function generateApiKey(environment) {
  const secret = randomBase62(40);
  const raw = `pact_${environment}_${secret}`;
  return { raw, prefix: raw.slice(0, `pact_${environment}_`.length + 8) };
}

function hashApiKey(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function createApiKey({ organizationId, createdByUserId, name, scopes, environment, expiresAt }) {
  const { raw, prefix } = generateApiKey(environment);
  const info = db
    .prepare(
      `INSERT INTO api_keys (organization_id, created_by_user_id, name, environment, key_prefix, key_hash, scopes, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(organizationId, createdByUserId, name, environment, prefix, hashApiKey(raw), (scopes || []).join(","), expiresAt || null);
  return { id: info.lastInsertRowid, rawKey: raw, prefix };
}

// Never trusts key_prefix for anything beyond display — authentication
// is always by the full hash. Revoked/expired keys fail here, not as a
// separate check the caller might forget.
function findActiveApiKeyByRaw(raw) {
  const row = db.prepare(`SELECT * FROM api_keys WHERE key_hash = ?`).get(hashApiKey(raw));
  if (!row) return null;
  if (row.revoked_at) return null;
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) return null;
  return row;
}

function touchApiKey(id, ip) {
  db.prepare(`UPDATE api_keys SET last_used_at = datetime('now'), last_used_ip = ? WHERE id = ?`).run(ip || null, id);
}

function keyScopes(row) {
  return row.scopes ? row.scopes.split(",").filter(Boolean) : [];
}

function hasScope(row, scope) {
  return keyScopes(row).includes(scope);
}

module.exports = { generateApiKey, hashApiKey, createApiKey, findActiveApiKeyByRaw, touchApiKey, keyScopes, hasScope };
