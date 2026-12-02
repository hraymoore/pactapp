// Authentication, scoping, and rate limiting for every /v1 route, per
// the Enterprise API brief's Phase 2. The whole /v1 surface is
// Enterprise-only — an API key can only ever belong to a business-tier
// org, since that's the org's owner's tier the key was minted under
// (see requireApiKey below): there's no separate "is this feature
// enterprise" check layered on top, the key itself can't exist for a
// lower-tier org in the first place.
const crypto = require("crypto");
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const db = require("../db");
const { findActiveApiKeyByRaw, touchApiKey, hasScope } = require("../services/api-keys");
const { apiError } = require("../services/api-errors");

function requestId(req, res, next) {
  req.requestId = crypto.randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  next();
}

// Failed-auth attempts (missing/invalid/revoked key — the ones an
// attacker guessing a key's secret portion would actually trigger
// repeatedly) are throttled separately and more strictly than
// authenticated traffic — 10/min per IP, per the brief. A plain
// express-rate-limit instance can't express this precisely: its
// built-in skipSuccessfulRequests counts ANY 4xx/5xx, which would also
// penalize a well-authenticated caller for an ordinary 403/404/409
// application error that has nothing to do with guessing keys. This
// is a small hand-rolled sliding window instead, incremented only at
// the two call sites below that are genuinely "that wasn't a real
// key" — never for a valid key that's merely missing a scope, or an
// org that dropped out of Enterprise (not a guessing attempt either).
const FAILED_AUTH_WINDOW_MS = 60 * 1000;
const FAILED_AUTH_LIMIT = 10;
const failedAuthAttempts = new Map(); // ip -> timestamps within the window

function isOverFailedAuthLimit(ip) {
  const now = Date.now();
  const attempts = (failedAuthAttempts.get(ip) || []).filter((t) => now - t < FAILED_AUTH_WINDOW_MS);
  failedAuthAttempts.set(ip, attempts);
  return attempts.length >= FAILED_AUTH_LIMIT;
}

function recordFailedAuth(ip) {
  const attempts = failedAuthAttempts.get(ip) || [];
  attempts.push(Date.now());
  failedAuthAttempts.set(ip, attempts);
}

function requireApiKey(requiredScope) {
  return (req, res, next) => {
    const ip = ipKeyGenerator(req.ip);
    if (isOverFailedAuthLimit(ip)) {
      return apiError(req, res, 429, "too_many_failed_auth_attempts", "Too many failed authentication attempts. Try again in a minute.");
    }
    const header = req.get("authorization") || "";
    const match = /^Bearer\s+(pact_(?:live|test)_\S+)$/.exec(header);
    if (!match) {
      recordFailedAuth(ip);
      return apiError(req, res, 401, "missing_api_key", "Provide your API key as 'Authorization: Bearer pact_live_...' or 'Authorization: Bearer pact_test_...'.");
    }
    const key = findActiveApiKeyByRaw(match[1]);
    if (!key) {
      recordFailedAuth(ip);
      return apiError(req, res, 401, "invalid_api_key", "That API key is invalid, revoked, or expired.");
    }
    const owner = db
      .prepare(`SELECT u.tier FROM organizations o JOIN users u ON u.id = o.owner_user_id WHERE o.id = ?`)
      .get(key.organization_id);
    if (!owner || owner.tier !== "business") {
      // The org downgraded out of Enterprise after this key was
      // issued (see Phase 1's note on ownership transfer having the
      // same effect) — the key stops working immediately, same as
      // every other Enterprise feature checks live, not at issuance.
      // Not counted as a guessing attempt: it's a real, known key.
      return apiError(req, res, 401, "org_not_enterprise", "This organization is no longer on the Enterprise tier.");
    }
    if (requiredScope && !hasScope(key, requiredScope)) {
      return apiError(req, res, 403, "missing_scope", `This API key does not have the '${requiredScope}' scope.`);
    }
    touchApiKey(key.id, req.ip);
    req.apiAuth = {
      keyId: key.id,
      organizationId: key.organization_id,
      createdByUserId: key.created_by_user_id,
      environment: key.environment,
      scopes: key.scopes ? key.scopes.split(",").filter(Boolean) : [],
    };
    next();
  };
}

// 600/min per key for reads, burst-tolerant; a stricter 60/min for the
// create/send routes, per the brief's Enterprise defaults. Keyed by
// api key id (available only after requireApiKey has run), with the
// X-RateLimit-* header family the brief names explicitly (legacy
// headers, not the newer RateLimit- draft).
function apiRateLimiter({ limit, windowMs = 60 * 1000 }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: false,
    legacyHeaders: true,
    keyGenerator: (req) => (req.apiAuth ? `key:${req.apiAuth.keyId}` : ipKeyGenerator(req.ip)),
    handler: (req, res) => {
      apiError(req, res, 429, "rate_limit_exceeded", "Rate limit exceeded. Slow down and retry after the time in the Retry-After header.");
    },
  });
}

const readLimiter = apiRateLimiter({ limit: 600 });
const writeLimiter = apiRateLimiter({ limit: 60 });

module.exports = { requestId, requireApiKey, readLimiter, writeLimiter };
