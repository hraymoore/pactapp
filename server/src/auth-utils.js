const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

let warned = false;
function getSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!warned) {
    console.warn(
      "[pact] JWT_SECRET is not set — using an insecure development secret. " +
      "Set JWT_SECRET in server/.env before deploying this anywhere real."
    );
    warned = true;
  }
  return "pact-dev-only-insecure-secret";
}

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

// The access token — short-lived on purpose (Phase 3 of the sign-in
// overhaul): it's sent on every request, so a stolen one should be
// worthless within minutes. Staying signed in for real now comes from
// the refresh token in services/sessions.js, never from stretching this
// one out again.
const ACCESS_TOKEN_TTL = "15m";
function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, getSecret(), { expiresIn: ACCESS_TOKEN_TTL });
}

// ~60s tolerance everywhere tokens are verified, per the brief — matters
// most here since the access token's whole life is only 15 minutes, so
// clock drift between servers is proportionally a much bigger deal than
// it ever was against the old 30-day token.
const CLOCK_TOLERANCE_SECONDS = 60;

function verifyToken(token) {
  try {
    return jwt.verify(token, getSecret(), { clockTolerance: CLOCK_TOLERANCE_SECONDS });
  } catch (err) {
    return null;
  }
}

// A separate, short-lived, purpose-tagged JWT for the gap between "password
// verified" and "TOTP code verified" during MFA login. It carries no more
// authority than proving that gap — attachUser only ever looks at tokens
// without a purpose claim, so a challenge token can't be replayed as a real
// session token even if it leaked.
const MFA_CHALLENGE_PURPOSE = "mfa_challenge";
function signMfaChallengeToken(user, extra = {}) {
  return jwt.sign({ sub: user.id, purpose: MFA_CHALLENGE_PURPOSE, ...extra }, getSecret(), { expiresIn: "5m" });
}

function verifyMfaChallengeToken(token) {
  try {
    const payload = jwt.verify(token, getSecret(), { clockTolerance: CLOCK_TOLERANCE_SECONDS });
    return payload.purpose === MFA_CHALLENGE_PURPOSE ? payload : null;
  } catch (err) {
    return null;
  }
}

// Short-lived, purpose-tagged JWT for an archive file download — "serve
// only through authenticated, short-lived signed URLs" per the archive
// spec. Carries the archive item id and the user id it was issued to, so
// the download route can't be handed to a different, unauthorized user
// even if the URL leaked within its 5-minute window.
const ARCHIVE_DOWNLOAD_PURPOSE = "archive_download";
function signArchiveDownloadToken(archiveItemId, userId) {
  return jwt.sign({ sub: userId, archiveItemId, purpose: ARCHIVE_DOWNLOAD_PURPOSE }, getSecret(), { expiresIn: "5m" });
}

function verifyArchiveDownloadToken(token) {
  try {
    const payload = jwt.verify(token, getSecret(), { clockTolerance: CLOCK_TOLERANCE_SECONDS });
    return payload.purpose === ARCHIVE_DOWNLOAD_PURPOSE ? payload : null;
  } catch (err) {
    return null;
  }
}

// Carries the PKCE verifier + state + nonce an OAuth /start issued across
// the redirect to the provider and back, in a short-lived httpOnly cookie
// rather than a DB table — it's protocol transit data, not session state,
// and never needs to outlive the few minutes a sign-in takes.
const OAUTH_TRANSIT_PURPOSE = "oauth_transit";
function signOAuthTransitToken(payload) {
  return jwt.sign({ ...payload, purpose: OAUTH_TRANSIT_PURPOSE }, getSecret(), { expiresIn: "10m" });
}

function verifyOAuthTransitToken(token) {
  try {
    const payload = jwt.verify(token, getSecret(), { clockTolerance: CLOCK_TOLERANCE_SECONDS });
    return payload.purpose === OAUTH_TRANSIT_PURPOSE ? payload : null;
  } catch (err) {
    return null;
  }
}

// Issued after a new-account OAuth sign-in whose email matched an existing
// Pact account — carries just enough to finish linking once the user
// proves ownership of THAT account by signing in to it normally. Never
// carries the email in a URL; this cookie is the only place it travels.
const OAUTH_LINK_PURPOSE = "oauth_link_pending";
function signOAuthLinkToken(payload) {
  return jwt.sign({ ...payload, purpose: OAUTH_LINK_PURPOSE }, getSecret(), { expiresIn: "10m" });
}

function verifyOAuthLinkToken(token) {
  try {
    const payload = jwt.verify(token, getSecret(), { clockTolerance: CLOCK_TOLERANCE_SECONDS });
    return payload.purpose === OAUTH_LINK_PURPOSE ? payload : null;
  } catch (err) {
    return null;
  }
}

// Proves "re-authenticated within the last 10 minutes" for sensitive
// actions (download all data, unlink a sign-in method, enable MFA, view
// an unmasked SSN/EIN field, etc.) regardless of how old the underlying
// session is — a stolen-but-still-valid refresh token shouldn't be
// enough on its own for any of those. 10 minutes, per the brief.
const STEP_UP_PURPOSE = "step_up";
function signStepUpToken(userId) {
  return jwt.sign({ sub: userId, purpose: STEP_UP_PURPOSE }, getSecret(), { expiresIn: "10m" });
}

function verifyStepUpToken(token) {
  try {
    const payload = jwt.verify(token, getSecret(), { clockTolerance: CLOCK_TOLERANCE_SECONDS });
    return payload.purpose === STEP_UP_PURPOSE ? payload : null;
  } catch (err) {
    return null;
  }
}

// Enterprise API OAuth apps (brief Phase 3): the access token a
// client_credentials or authorization_code token exchange hands back.
// Short-lived (1h, per the brief) and never stored server-side — unlike
// every other JWT in this file, which only ever proves something about
// a Pact USER, this one is a full /v1 credential in its own right, so
// middleware/api-auth.js's requireApiKey accepts either this or a
// pact_live_/pact_test_ API key. userId is null for client_credentials
// (no person involved); organizationId/scopes/oauthAppId are always set.
const OAUTH_ACCESS_PURPOSE = "oauth_access";
const OAUTH_ACCESS_TOKEN_TTL = "1h";
function signOAuthAccessToken({ userId, organizationId, oauthAppId, scopes }) {
  return jwt.sign(
    { sub: userId || null, organizationId, oauthAppId, scopes, purpose: OAUTH_ACCESS_PURPOSE },
    getSecret(),
    { expiresIn: OAUTH_ACCESS_TOKEN_TTL }
  );
}

function verifyOAuthAccessToken(token) {
  try {
    const payload = jwt.verify(token, getSecret(), { clockTolerance: CLOCK_TOLERANCE_SECONDS });
    return payload.purpose === OAUTH_ACCESS_PURPOSE ? payload : null;
  } catch (err) {
    return null;
  }
}

// Unambiguous alphabet (no 0/O/1/I/l) so a temp password read out of an
// email doesn't get mistyped.
const TEMP_PASSWORD_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
function generateTempPassword(length = 12) {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += TEMP_PASSWORD_ALPHABET[bytes[i] % TEMP_PASSWORD_ALPHABET.length];
  }
  return out;
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  generateTempPassword,
  signMfaChallengeToken,
  verifyMfaChallengeToken,
  signArchiveDownloadToken,
  verifyArchiveDownloadToken,
  signOAuthTransitToken,
  verifyOAuthTransitToken,
  signOAuthLinkToken,
  verifyOAuthLinkToken,
  signStepUpToken,
  verifyStepUpToken,
  signOAuthAccessToken,
  verifyOAuthAccessToken,
};
