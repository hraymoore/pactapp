// OAuth 2.0 Authorization Code + PKCE and Client Credentials for the
// Enterprise API, brief Phase 3. Named distinctly from the existing
// /api/auth/oauth (Google/Microsoft sign-IN to a Pact account) — this
// is a different concept entirely: a THIRD-PARTY APP authenticating to
// read/write an Enterprise org's /v1 data, consented to by one of that
// org's own members. Mounted at /api/oauth-apps (see index.js).
//
// GET /authorize (requires an existing Pact login) returns JSON for a
// consent page to render; POST /authorize/decision records approve/
// deny and hands back a redirectTo URL for the page to navigate to.
// Neither is itself a redirect response — simpler and avoids ever
// redirecting a raw browser GET before client_id/redirect_uri are
// confirmed trustworthy. POST /token is the standard RFC 6749 token
// endpoint, called server-to-server by the app's own backend, with the
// standard {error, error_description} shape (not the /v1 resource
// API's {error:{type,...}} shape — this endpoint IS the OAuth spec,
// not a Pact-specific resource route).
const express = require("express");
const router = express.Router();
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const { hasPermission, isEnterpriseOrg, logOrgAudit } = require("../services/enterprise-org");
const {
  findActiveAppByClientId,
  findAppByClientId,
  isAllowedRedirectUri,
  appScopes,
  verifyClientSecret,
  createAuthorizationCode,
  consumeAuthorizationCode,
  issueRefreshTokenFamily,
  rotateOAuthRefreshToken,
} = require("../services/oauth-apps");
const { signOAuthAccessToken } = require("../auth-utils");

router.use(express.json());

// Brute-forcing a client_secret, refresh token, or authorization code
// all happen against this one endpoint — a stricter, dedicated limit
// rather than relying on the /v1 surface's own per-credential limiter,
// since a request here doesn't have a credential yet.
const tokenLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: false,
  legacyHeaders: true,
  keyGenerator: (req) => ipKeyGenerator(req.ip),
});

function parseScopeParam(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  return String(raw || "").split(/[\s,]+/).filter(Boolean);
}

function activeMembershipAccess(organizationId, userId) {
  const membership = db.prepare(`SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ? AND status = 'active'`).get(organizationId, userId);
  if (!membership) return false;
  return hasPermission(organizationId, membership, "developer_tools:manage_own") || hasPermission(organizationId, membership, "developer_tools:manage_all");
}

function buildRedirect(baseUri, params) {
  const url = new URL(baseUri);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  }
  return url.toString();
}

// --- Consent -------------------------------------------------------------

router.get("/authorize", requireAuth, (req, res) => {
  const { client_id, redirect_uri, response_type, scope, state, code_challenge, code_challenge_method } = req.query;
  if (response_type !== "code") {
    return res.status(400).json({ error: "unsupported_response_type", error_description: "Only response_type=code is supported." });
  }
  const app = findActiveAppByClientId(client_id);
  if (!app) return res.status(400).json({ error: "invalid_client", error_description: "Unknown or revoked client_id." });
  if (!redirect_uri || !isAllowedRedirectUri(app, redirect_uri)) {
    return res.status(400).json({ error: "invalid_request", error_description: "redirect_uri does not match any URI registered for this app." });
  }
  const org = db.prepare(`SELECT * FROM organizations WHERE id = ?`).get(app.organization_id);
  if (!isEnterpriseOrg(app.organization_id)) {
    return res.status(400).json({ error: "temporarily_unavailable", error_description: "This organization is no longer on the Enterprise tier." });
  }
  if (!activeMembershipAccess(app.organization_id, req.user.id)) {
    return res.status(403).json({ error: "access_denied", error_description: "You don't have developer-tools access in the organization this app belongs to." });
  }
  if (code_challenge_method !== "S256" || !code_challenge) {
    return res.status(400).json({ error: "invalid_request", error_description: "A PKCE code_challenge (S256) is required." });
  }
  const requested = parseScopeParam(scope);
  const allowed = appScopes(app);
  const granted = requested.length ? requested.filter((s) => allowed.includes(s)) : allowed;
  if (requested.length && granted.length !== requested.length) {
    return res.status(400).json({ error: "invalid_scope", error_description: "Requested scope exceeds what this app is allowed." });
  }
  res.json({
    appName: app.name,
    clientId: app.client_id,
    organizationName: org.name,
    scopes: granted,
    redirectUri: redirect_uri,
    state: state || null,
    codeChallenge: code_challenge,
    codeChallengeMethod: code_challenge_method,
  });
});

router.post("/authorize/decision", requireAuth, (req, res) => {
  const { clientId, redirectUri, scope, state, codeChallenge, codeChallengeMethod, approve } = req.body || {};
  const app = findActiveAppByClientId(clientId);
  if (!app) return res.status(400).json({ error: "invalid_client", error_description: "Unknown or revoked client_id." });
  if (!redirectUri || !isAllowedRedirectUri(app, redirectUri)) {
    return res.status(400).json({ error: "invalid_request", error_description: "redirect_uri does not match any URI registered for this app." });
  }
  if (!approve) {
    return res.json({ redirectTo: buildRedirect(redirectUri, { error: "access_denied", state }) });
  }
  if (!isEnterpriseOrg(app.organization_id)) {
    return res.json({ redirectTo: buildRedirect(redirectUri, { error: "temporarily_unavailable", state }) });
  }
  if (!activeMembershipAccess(app.organization_id, req.user.id)) {
    return res.status(403).json({ error: "access_denied", error_description: "You don't have developer-tools access in the organization this app belongs to." });
  }
  if (codeChallengeMethod !== "S256" || !codeChallenge) {
    return res.json({ redirectTo: buildRedirect(redirectUri, { error: "invalid_request", error_description: "A PKCE code_challenge (S256) is required.", state }) });
  }
  const requested = parseScopeParam(scope);
  const allowed = appScopes(app);
  const granted = requested.length ? requested.filter((s) => allowed.includes(s)) : allowed;
  if (requested.length && granted.length !== requested.length) {
    return res.json({ redirectTo: buildRedirect(redirectUri, { error: "invalid_scope", state }) });
  }
  const rawCode = createAuthorizationCode({
    oauthAppId: app.id,
    userId: req.user.id,
    organizationId: app.organization_id,
    redirectUri,
    scopes: granted,
    codeChallenge,
    codeChallengeMethod,
  });
  logOrgAudit({ organizationId: app.organization_id, actorUserId: req.user.id, action: "oauth_app.authorized", detail: `app=${app.name}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ redirectTo: buildRedirect(redirectUri, { code: rawCode, state }) });
});

// --- Token endpoint (RFC 6749) --------------------------------------------

router.post("/token", tokenLimiter, (req, res) => {
  const { grant_type, client_id, client_secret, code, redirect_uri, code_verifier, refresh_token, scope } = req.body || {};

  if (grant_type === "authorization_code") {
    const app = findAppByClientId(client_id);
    if (!app || !verifyClientSecret(app, client_secret || "")) return res.status(401).json({ error: "invalid_client" });
    if (app.revoked_at) return res.status(401).json({ error: "invalid_client", error_description: "This app has been revoked." });
    const result = consumeAuthorizationCode({ rawCode: code, clientId: client_id, redirectUri: redirect_uri, codeVerifier: code_verifier });
    if (result.error) return res.status(400).json({ error: result.error, error_description: result.description });
    if (!isEnterpriseOrg(result.organizationId)) {
      return res.status(400).json({ error: "invalid_grant", error_description: "This organization is no longer on the Enterprise tier." });
    }
    const accessToken = signOAuthAccessToken({ userId: result.userId, organizationId: result.organizationId, oauthAppId: app.id, scopes: result.scopes });
    const refreshToken = issueRefreshTokenFamily({ oauthAppId: app.id, userId: result.userId, organizationId: result.organizationId, scopes: result.scopes });
    return res.json({ access_token: accessToken, token_type: "Bearer", expires_in: 3600, refresh_token: refreshToken, scope: result.scopes.join(" ") });
  }

  if (grant_type === "refresh_token") {
    const app = findAppByClientId(client_id);
    if (!app || !verifyClientSecret(app, client_secret || "")) return res.status(401).json({ error: "invalid_client" });
    const rotated = rotateOAuthRefreshToken(refresh_token);
    if (!rotated.ok) return res.status(400).json({ error: "invalid_grant", error_description: `refresh_token ${rotated.reason}` });
    if (rotated.oauthAppId !== app.id) return res.status(400).json({ error: "invalid_grant", error_description: "This refresh token was not issued to this client." });
    if (!isEnterpriseOrg(rotated.organizationId)) {
      return res.status(400).json({ error: "invalid_grant", error_description: "This organization is no longer on the Enterprise tier." });
    }
    const accessToken = signOAuthAccessToken({ userId: rotated.userId, organizationId: rotated.organizationId, oauthAppId: app.id, scopes: rotated.scopes });
    return res.json({ access_token: accessToken, token_type: "Bearer", expires_in: 3600, refresh_token: rotated.refreshToken, scope: rotated.scopes.join(" ") });
  }

  if (grant_type === "client_credentials") {
    const app = findAppByClientId(client_id);
    if (!app || !verifyClientSecret(app, client_secret || "")) return res.status(401).json({ error: "invalid_client" });
    if (app.revoked_at) return res.status(401).json({ error: "invalid_client", error_description: "This app has been revoked." });
    if (!isEnterpriseOrg(app.organization_id)) {
      return res.status(400).json({ error: "invalid_grant", error_description: "This organization is no longer on the Enterprise tier." });
    }
    const allowed = appScopes(app);
    const requested = scope ? parseScopeParam(scope) : allowed;
    const granted = requested.filter((s) => allowed.includes(s));
    if (requested.length && granted.length !== requested.length) return res.status(400).json({ error: "invalid_scope" });
    // No person consented here — the app's own creator stands in as the
    // attribution for e-sign-consent checks and audit logs, same as an
    // API key's creator already does. See middleware/api-auth.js.
    const accessToken = signOAuthAccessToken({ userId: app.created_by_user_id, organizationId: app.organization_id, oauthAppId: app.id, scopes: granted });
    return res.json({ access_token: accessToken, token_type: "Bearer", expires_in: 3600, scope: granted.join(" ") });
  }

  return res.status(400).json({ error: "unsupported_grant_type" });
});

module.exports = router;
