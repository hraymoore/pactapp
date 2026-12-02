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

// Phase 3: self-service management. "expiry default 90d/max 1yr" per
// the brief — enforced here so every creation path (not just one route)
// gets the same cap.
const DEFAULT_EXPIRY_DAYS = 90;
const MAX_EXPIRY_DAYS = 365;

function resolveExpiresAt(expiresInDays) {
  const days = expiresInDays == null ? DEFAULT_EXPIRY_DAYS : Number(expiresInDays);
  if (!Number.isFinite(days) || days <= 0 || days > MAX_EXPIRY_DAYS) {
    throw Object.assign(new Error(`expiresInDays must be between 1 and ${MAX_EXPIRY_DAYS}.`), { status: 400 });
  }
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

// Never returns key_hash — the masked shape every list/detail response
// actually sends to a browser.
function publicApiKey(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    environment: row.environment,
    keyPrefix: row.key_prefix,
    scopes: keyScopes(row),
    ipAllowlist: row.ip_allowlist ? row.ip_allowlist.split(",").filter(Boolean) : [],
    expiresAt: row.expires_at,
    lastUsedAt: row.last_used_at,
    lastUsedIp: row.last_used_ip,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    createdByUserId: row.created_by_user_id,
  };
}

// Developer role only ever sees/touches its OWN keys (developer_tools:
// manage_own); Admin/Owner (manage_all) see every key in the org — the
// caller decides which by passing createdByUserId or not.
function listApiKeysForOrg(organizationId, createdByUserId) {
  const rows = createdByUserId
    ? db.prepare(`SELECT * FROM api_keys WHERE organization_id = ? AND created_by_user_id = ? ORDER BY created_at DESC`).all(organizationId, createdByUserId)
    : db.prepare(`SELECT * FROM api_keys WHERE organization_id = ? ORDER BY created_at DESC`).all(organizationId);
  return rows.map(publicApiKey);
}

function findApiKeyById(organizationId, keyId) {
  return db.prepare(`SELECT * FROM api_keys WHERE id = ? AND organization_id = ?`).get(keyId, organizationId);
}

function revokeApiKey(organizationId, keyId) {
  const info = db
    .prepare(`UPDATE api_keys SET revoked_at = datetime('now') WHERE id = ? AND organization_id = ? AND revoked_at IS NULL`)
    .run(keyId, organizationId);
  return info.changes > 0;
}

// Revokes the old key and mints a fresh secret under the SAME name/
// scopes/ip allowlist, re-applying the expiry policy from now — "roll"
// per the brief, not a from-scratch create.
function rollApiKey(organizationId, keyId, createdByUserId) {
  const old = findApiKeyById(organizationId, keyId);
  if (!old || old.revoked_at) return null;
  revokeApiKey(organizationId, keyId);
  const created = createApiKey({
    organizationId,
    createdByUserId: createdByUserId || old.created_by_user_id,
    name: old.name,
    description: old.description,
    scopes: keyScopes(old),
    environment: old.environment,
    expiresAt: resolveExpiresAt(DEFAULT_EXPIRY_DAYS),
  });
  if (old.ip_allowlist) db.prepare(`UPDATE api_keys SET ip_allowlist = ? WHERE id = ?`).run(old.ip_allowlist, created.id);
  return created;
}

// Simple exact-IP or IPv4 CIDR matching — enough for "restrict a server-
// to-server key to a known egress IP/range," not a full IP-math library.
// IPv6 entries only ever match exactly (documented limitation, not a
// silent gap: a non-IPv4 CIDR is rejected at allowlist-save time below).
function ipv4ToInt(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return null;
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function ipMatchesEntry(ip, entry) {
  if (entry === ip) return true;
  const slash = entry.indexOf("/");
  if (slash === -1) return false;
  const [base, bitsStr] = [entry.slice(0, slash), entry.slice(slash + 1)];
  const bits = Number(bitsStr);
  const baseInt = ipv4ToInt(base);
  const ipInt = ipv4ToInt(ip.replace(/^::ffff:/, ""));
  if (baseInt === null || ipInt === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (baseInt & mask) === (ipInt & mask);
}

function ipAllowed(row, requestIp) {
  const allowlist = row.ip_allowlist ? row.ip_allowlist.split(",").filter(Boolean) : [];
  if (allowlist.length === 0) return true; // no allowlist set = unrestricted
  if (!requestIp) return false;
  return allowlist.some((entry) => ipMatchesEntry(requestIp, entry));
}

function isValidIpAllowlistEntry(entry) {
  const slash = entry.indexOf("/");
  const base = slash === -1 ? entry : entry.slice(0, slash);
  if (ipv4ToInt(base) !== null) {
    if (slash === -1) return true;
    const bits = Number(entry.slice(slash + 1));
    return Number.isInteger(bits) && bits >= 0 && bits <= 32;
  }
  // A bare IPv6 address (exact-match only) — reject anything with a
  // CIDR suffix since ipMatchesEntry can't evaluate one.
  return slash === -1 && entry.includes(":");
}

module.exports = {
  generateApiKey,
  hashApiKey,
  createApiKey,
  findActiveApiKeyByRaw,
  touchApiKey,
  keyScopes,
  hasScope,
  DEFAULT_EXPIRY_DAYS,
  MAX_EXPIRY_DAYS,
  resolveExpiresAt,
  publicApiKey,
  listApiKeysForOrg,
  findApiKeyById,
  revokeApiKey,
  rollApiKey,
  ipAllowed,
  isValidIpAllowlistEntry,
};
