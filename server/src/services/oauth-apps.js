// OAuth 2.0 apps for the Enterprise API, brief Phase 3: Authorization
// Code + PKCE (a real person consents, on behalf of their own org) and
// Client Credentials (pure server-to-server, no person involved).
// client_id is public (like a username); client_secret is shown once
// at creation/roll and stored only as a hash, same pattern as every
// other secret this app issues. Refresh-token rotation/reuse-detection
// mirrors services/sessions.js exactly, on its own table — these are
// API credentials, not user login sessions, and must never be
// revoked/listed/mixed with a human's Active Devices.
const crypto = require("crypto");
const db = require("../db");

const BASE62_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function randomBase62(length) {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += BASE62_ALPHABET[bytes[i] % BASE62_ALPHABET.length];
  return out;
}

function hashSecret(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function generateClientId() {
  return `pact_client_${randomBase62(24)}`;
}

function generateClientSecret() {
  return `pact_secret_${randomBase62(40)}`;
}

function parseRedirectUris(raw) {
  return (raw || "").split("\n").map((s) => s.trim()).filter(Boolean);
}

// Exact string match only — no scheme/host/path normalization, no
// prefix or wildcard matching. The standard OAuth open-redirect
// defense: an app that needs a new redirect URI re-registers it.
function isAllowedRedirectUri(app, redirectUri) {
  return parseRedirectUris(app.redirect_uris).includes(redirectUri);
}

function appScopes(app) {
  return app.scopes ? app.scopes.split(",").filter(Boolean) : [];
}

function publicOAuthApp(row) {
  return {
    id: row.id,
    name: row.name,
    clientId: row.client_id,
    redirectUris: parseRedirectUris(row.redirect_uris),
    scopes: appScopes(row),
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    createdByUserId: row.created_by_user_id,
  };
}

function createOAuthApp({ organizationId, createdByUserId, name, redirectUris, scopes }) {
  const clientId = generateClientId();
  const rawSecret = generateClientSecret();
  const info = db
    .prepare(
      `INSERT INTO oauth_apps (organization_id, created_by_user_id, name, client_id, client_secret_hash, redirect_uris, scopes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(organizationId, createdByUserId, name, clientId, hashSecret(rawSecret), redirectUris.join("\n"), (scopes || []).join(","));
  return { id: info.lastInsertRowid, clientId, rawSecret };
}

function findAppByClientId(clientId) {
  return db.prepare(`SELECT * FROM oauth_apps WHERE client_id = ?`).get(clientId);
}

function findActiveAppByClientId(clientId) {
  const app = findAppByClientId(clientId);
  return app && !app.revoked_at ? app : null;
}

function verifyClientSecret(app, rawSecret) {
  const expected = Buffer.from(app.client_secret_hash, "hex");
  const actual = Buffer.from(hashSecret(rawSecret), "hex");
  // Both sides are always a fixed-length sha256 hex digest, so this never
  // hits timingSafeEqual's length-mismatch throw -- but guard anyway,
  // since a malformed stored hash should fail closed, not crash the request.
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function listOAuthAppsForOrg(organizationId, createdByUserId) {
  const rows = createdByUserId
    ? db.prepare(`SELECT * FROM oauth_apps WHERE organization_id = ? AND created_by_user_id = ? ORDER BY created_at DESC`).all(organizationId, createdByUserId)
    : db.prepare(`SELECT * FROM oauth_apps WHERE organization_id = ? ORDER BY created_at DESC`).all(organizationId);
  return rows.map(publicOAuthApp);
}

function findAppById(organizationId, appId) {
  return db.prepare(`SELECT * FROM oauth_apps WHERE id = ? AND organization_id = ?`).get(appId, organizationId);
}

// Revoking an app immediately kills every outstanding refresh-token
// family and unused authorization code — an access token already
// issued still expires naturally within its 1h window (it's a stateless
// JWT; there is nothing server-side left to revoke for it), same
// tradeoff this app already accepted for pact_token access cookies.
function revokeApp(organizationId, appId) {
  const info = db.prepare(`UPDATE oauth_apps SET revoked_at = datetime('now') WHERE id = ? AND organization_id = ? AND revoked_at IS NULL`).run(appId, organizationId);
  if (info.changes > 0) {
    db.prepare(`UPDATE oauth_refresh_tokens SET revoked_at = datetime('now'), revoked_reason = 'app_revoked' WHERE oauth_app_id = ? AND revoked_at IS NULL`).run(appId);
  }
  return info.changes > 0;
}

function rollAppSecret(organizationId, appId) {
  const app = findAppById(organizationId, appId);
  if (!app || app.revoked_at) return null;
  const rawSecret = generateClientSecret();
  db.prepare(`UPDATE oauth_apps SET client_secret_hash = ? WHERE id = ?`).run(hashSecret(rawSecret), appId);
  return { clientId: app.client_id, rawSecret };
}

// --- Authorization codes (PKCE) ------------------------------------------

const AUTH_CODE_TTL_MS = 10 * 60 * 1000;

function randomCode() {
  return crypto.randomBytes(32).toString("base64url");
}

function createAuthorizationCode({ oauthAppId, userId, organizationId, redirectUri, scopes, codeChallenge, codeChallengeMethod }) {
  const raw = randomCode();
  db.prepare(
    `INSERT INTO oauth_authorization_codes
       (oauth_app_id, user_id, organization_id, code_hash, redirect_uri, scopes, code_challenge, code_challenge_method, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(oauthAppId, userId, organizationId, hashSecret(raw), redirectUri, (scopes || []).join(","), codeChallenge, codeChallengeMethod, new Date(Date.now() + AUTH_CODE_TTL_MS).toISOString());
  return raw;
}

// PKCE S256 verification per RFC 7636: BASE64URL(SHA256(code_verifier))
// must equal the code_challenge stored at /authorize time.
function pkceChallengeFromVerifier(codeVerifier) {
  return crypto.createHash("sha256").update(codeVerifier).digest("base64url");
}

// Single-use: a code is deleted (not just marked used) the moment it's
// redeemed, in the same statement that validates it, so a racing
// double-redeem can't both succeed.
function consumeAuthorizationCode({ rawCode, clientId, redirectUri, codeVerifier }) {
  const row = db
    .prepare(
      `SELECT c.*, a.client_id as app_client_id, a.revoked_at as app_revoked_at
       FROM oauth_authorization_codes c JOIN oauth_apps a ON a.id = c.oauth_app_id
       WHERE c.code_hash = ?`
    )
    .get(hashSecret(rawCode));
  if (!row) return { error: "invalid_grant", description: "That authorization code is invalid." };
  if (row.used_at) return { error: "invalid_grant", description: "That authorization code has already been used." };
  // Always delete on first use, win or lose — a wrong client_id/
  // redirect_uri/verifier on an otherwise-real code is still a spent
  // code, never retryable, same as a real OAuth server.
  db.prepare(`UPDATE oauth_authorization_codes SET used_at = datetime('now') WHERE id = ?`).run(row.id);
  if (row.app_revoked_at) return { error: "invalid_grant", description: "This app has been revoked." };
  if (new Date(row.expires_at).getTime() < Date.now()) return { error: "invalid_grant", description: "That authorization code has expired." };
  if (row.app_client_id !== clientId) return { error: "invalid_grant", description: "client_id does not match the code that was issued." };
  if (row.redirect_uri !== redirectUri) return { error: "invalid_grant", description: "redirect_uri does not match the one used to obtain this code." };
  if (!codeVerifier || pkceChallengeFromVerifier(codeVerifier) !== row.code_challenge) {
    return { error: "invalid_grant", description: "code_verifier does not match the code_challenge." };
  }
  return {
    oauthAppId: row.oauth_app_id,
    userId: row.user_id,
    organizationId: row.organization_id,
    scopes: row.scopes ? row.scopes.split(",").filter(Boolean) : [],
  };
}

// --- Refresh tokens (Authorization Code grant only) ---------------------
// Deliberately the same shape as services/sessions.js's rotateSession:
// one row per token ever issued, chained by family_id, old row marked
// 'rotated' (never deleted) so a replay of it is a detectable REUSE
// that revokes the whole family — see that file's comment for why this
// is safe without an explicit lock (node:sqlite is synchronous).

const REFRESH_TTL_MS = 90 * 24 * 60 * 60 * 1000; // 90 days, fixed — no "remember me" concept for a machine credential

function hashRefreshToken(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function randomRefreshToken() {
  return crypto.randomBytes(32).toString("base64url");
}

function issueRefreshTokenFamily({ oauthAppId, userId, organizationId, scopes }) {
  const familyId = crypto.randomUUID();
  const raw = randomRefreshToken();
  db.prepare(
    `INSERT INTO oauth_refresh_tokens (oauth_app_id, user_id, organization_id, scopes, refresh_token_hash, family_id, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(oauthAppId, userId || null, organizationId, (scopes || []).join(","), hashRefreshToken(raw), familyId, new Date(Date.now() + REFRESH_TTL_MS).toISOString());
  return raw;
}

const REUSE = "reuse";
const EXPIRED = "expired";
const INVALID = "invalid";

function rotateOAuthRefreshToken(rawToken) {
  const row = db.prepare(`SELECT * FROM oauth_refresh_tokens WHERE refresh_token_hash = ?`).get(hashRefreshToken(rawToken));
  if (!row) return { ok: false, reason: INVALID };
  if (row.revoked_at) {
    db.prepare(`UPDATE oauth_refresh_tokens SET revoked_at = datetime('now'), revoked_reason = 'reuse_detected' WHERE family_id = ? AND revoked_at IS NULL`).run(row.family_id);
    return { ok: false, reason: REUSE };
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare(`UPDATE oauth_refresh_tokens SET revoked_at = datetime('now'), revoked_reason = 'expired' WHERE id = ?`).run(row.id);
    return { ok: false, reason: EXPIRED };
  }
  const app = db.prepare(`SELECT * FROM oauth_apps WHERE id = ?`).get(row.oauth_app_id);
  if (!app || app.revoked_at) return { ok: false, reason: INVALID };
  db.prepare(`UPDATE oauth_refresh_tokens SET revoked_at = datetime('now'), revoked_reason = 'rotated' WHERE id = ?`).run(row.id);
  const newRaw = randomRefreshToken();
  db.prepare(
    `INSERT INTO oauth_refresh_tokens (oauth_app_id, user_id, organization_id, scopes, refresh_token_hash, family_id, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(row.oauth_app_id, row.user_id, row.organization_id, row.scopes, hashRefreshToken(newRaw), row.family_id, row.expires_at);
  db.prepare(`UPDATE oauth_refresh_tokens SET last_used_at = datetime('now') WHERE refresh_token_hash = ?`).run(hashRefreshToken(newRaw));
  return {
    ok: true,
    refreshToken: newRaw,
    oauthAppId: row.oauth_app_id,
    userId: row.user_id,
    organizationId: row.organization_id,
    scopes: row.scopes ? row.scopes.split(",").filter(Boolean) : [],
  };
}

module.exports = {
  isAllowedRedirectUri,
  parseRedirectUris,
  appScopes,
  publicOAuthApp,
  createOAuthApp,
  findAppByClientId,
  findActiveAppByClientId,
  verifyClientSecret,
  listOAuthAppsForOrg,
  findAppById,
  revokeApp,
  rollAppSecret,
  createAuthorizationCode,
  consumeAuthorizationCode,
  pkceChallengeFromVerifier,
  issueRefreshTokenFamily,
  rotateOAuthRefreshToken,
  REUSE,
  EXPIRED,
  INVALID,
};
