// Refresh-token session mechanics — the server-side state this app never
// had before (login used to be a bare 30-day JWT with nothing to
// revoke). One `sessions` row per refresh token ever issued, chained by
// `family_id`: rotating a token inserts a new row and marks the old one
// revoked ('rotated') rather than deleting it, so a later replay of that
// old token is still recognizable as a REUSE, not just a lookup miss —
// that's what lets reuse detection revoke the whole chain in one write.
//
// Access tokens (the short-lived JWT in the pact_token cookie) stay
// exactly as before; this module only manages the refresh side.
const crypto = require("crypto");
const db = require("../db");
const { signToken } = require("../auth-utils");

const IDLE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 30 days, sliding
const ABSOLUTE_WINDOW_MS = 90 * 24 * 60 * 60 * 1000; // 90 days, fixed from first login
const CLOCK_SKEW_MS = 60 * 1000; // tolerate ~60s of drift before calling something expired

const ACCESS_COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 15 * 60 * 1000,
};

// `rememberMe: false` omits maxAge entirely, making it a real browser-
// session cookie that disappears at browser close — "idle timeout ...
// otherwise end at browser close" from the brief. Scoped to /api/auth so
// it isn't sent on every ordinary API call, only the handful of auth
// routes that ever need to read it.
function refreshCookieOpts(rememberMe) {
  const opts = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
  };
  if (rememberMe) opts.maxAge = IDLE_WINDOW_MS;
  return opts;
}

function hashRefreshToken(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function randomRefreshToken() {
  return crypto.randomBytes(32).toString("base64url");
}

// Deliberately simple, dependency-free: good enough for an Active
// Devices label ("Chrome on Windows"), not a fingerprinting library.
function describeUserAgent(ua) {
  if (!ua) return { deviceName: "Unknown device", platform: "unknown" };
  const platform = /iphone|ipad/i.test(ua) ? "ios" : /android/i.test(ua) ? "android" : /mac os/i.test(ua) ? "mac" : /windows/i.test(ua) ? "windows" : /linux/i.test(ua) ? "linux" : "unknown";
  const browser = /edg\//i.test(ua) ? "Edge" : /chrome\//i.test(ua) ? "Chrome" : /firefox\//i.test(ua) ? "Firefox" : /safari\//i.test(ua) ? "Safari" : "a browser";
  const platformLabel = { ios: "iOS", android: "Android", mac: "Mac", windows: "Windows", linux: "Linux", unknown: "an unknown device" }[platform];
  return { deviceName: `${browser} on ${platformLabel}`, platform };
}

function deviceInfoFromRequest(req) {
  const { deviceName, platform } = describeUserAgent(req.get("user-agent"));
  return {
    deviceId: crypto.randomUUID(),
    deviceName,
    platform,
    ipHint: req.ip || null,
    userAgent: req.get("user-agent") || null,
  };
}

// Starts a brand-new session family (a fresh login) and returns the raw
// refresh token to put in the cookie — only its hash is ever persisted.
function createSession(userId, req) {
  const { deviceId, deviceName, platform, ipHint, userAgent } = deviceInfoFromRequest(req);
  const familyId = crypto.randomUUID();
  const refreshToken = randomRefreshToken();
  const now = Date.now();
  db.prepare(
    `INSERT INTO sessions
       (user_id, device_id, device_name, platform, refresh_token_hash, family_id, idle_expires_at, absolute_expires_at, ip_hint, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId,
    deviceId,
    deviceName,
    platform,
    hashRefreshToken(refreshToken),
    familyId,
    new Date(now + IDLE_WINDOW_MS).toISOString(),
    new Date(now + ABSOLUTE_WINDOW_MS).toISOString(),
    ipHint,
    userAgent
  );
  return { refreshToken, familyId, deviceName, ipHint };
}

const REUSE = "reuse"; // a revoked token was presented again — the real attack signal
const EXPIRED = "expired";
const INVALID = "invalid";

// Validates + rotates a presented refresh token in one synchronous call —
// no `await` between the read and the write, so two requests racing on
// the same token can't both see it as "still valid" (node:sqlite's
// DatabaseSync is synchronous and Node is single-threaded, so this
// function runs to completion before any other request's JS gets a
// turn). That's what makes rotation safe without an explicit lock here;
// the client still needs its own single-flight guard so concurrent
// requests don't each independently decide to refresh.
function rotateSession(rawToken, req) {
  const row = db.prepare("SELECT * FROM sessions WHERE refresh_token_hash = ?").get(hashRefreshToken(rawToken));
  if (!row) return { ok: false, reason: INVALID };

  if (row.revoked_at) {
    revokeFamily(row.family_id, "reuse_detected");
    return { ok: false, reason: REUSE, userId: row.user_id };
  }

  const now = Date.now();
  if (new Date(row.idle_expires_at).getTime() + CLOCK_SKEW_MS < now || new Date(row.absolute_expires_at).getTime() + CLOCK_SKEW_MS < now) {
    db.prepare("UPDATE sessions SET revoked_at = datetime('now'), revoked_reason = 'expired' WHERE id = ?").run(row.id);
    return { ok: false, reason: EXPIRED };
  }

  db.prepare("UPDATE sessions SET revoked_at = datetime('now'), revoked_reason = 'rotated' WHERE id = ?").run(row.id);

  const { deviceId, deviceName, platform, ipHint, userAgent } = deviceInfoFromRequest(req);
  const refreshToken = randomRefreshToken();
  // Idle window slides forward on every refresh; absolute window never
  // does — it's fixed from the session's original creation, which is
  // why it's carried forward unchanged from the row being rotated out
  // rather than recomputed from "now".
  db.prepare(
    `INSERT INTO sessions
       (user_id, device_id, device_name, platform, refresh_token_hash, family_id, idle_expires_at, absolute_expires_at, ip_hint, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.user_id,
    deviceId,
    deviceName,
    platform,
    hashRefreshToken(refreshToken),
    row.family_id,
    new Date(Math.min(now + IDLE_WINDOW_MS, new Date(row.absolute_expires_at).getTime())).toISOString(),
    row.absolute_expires_at,
    ipHint,
    userAgent
  );
  touchSessionByHash(hashRefreshToken(refreshToken));
  return { ok: true, userId: row.user_id, refreshToken };
}

function touchSessionByHash(hash) {
  db.prepare("UPDATE sessions SET last_used_at = datetime('now') WHERE refresh_token_hash = ?").run(hash);
}

function revokeFamily(familyId, reason) {
  db.prepare("UPDATE sessions SET revoked_at = datetime('now'), revoked_reason = ? WHERE family_id = ? AND revoked_at IS NULL").run(
    reason,
    familyId
  );
}

// "Sign out everywhere" (or a security-triggered revoke: password
// change, MFA change, account lock, recovery completed). `exceptFamilyId`
// lets the session doing the revoking keep itself alive when that's the
// intent (e.g. changing your password from a device you're still using).
function revokeAllForUser(userId, reason, exceptFamilyId) {
  if (exceptFamilyId) {
    db.prepare(
      "UPDATE sessions SET revoked_at = datetime('now'), revoked_reason = ? WHERE user_id = ? AND revoked_at IS NULL AND family_id != ?"
    ).run(reason, userId, exceptFamilyId);
  } else {
    db.prepare("UPDATE sessions SET revoked_at = datetime('now'), revoked_reason = ? WHERE user_id = ? AND revoked_at IS NULL").run(
      reason,
      userId
    );
  }
}

function revokeByIdForUser(sessionId, userId, reason) {
  const info = db
    .prepare("UPDATE sessions SET revoked_at = datetime('now'), revoked_reason = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL")
    .run(reason, sessionId, userId);
  return info.changes > 0;
}

// One row per still-live family — there's at most one non-revoked row
// per family_id at any time, so this doubles as "the current state of
// each session chain" for the Active Devices list.
function listActiveSessions(userId) {
  return db
    .prepare(
      `SELECT id, device_name, platform, created_at, last_used_at, ip_hint, family_id
       FROM sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY last_used_at DESC`
    )
    .all(userId);
}

function findSessionFamilyByRefreshToken(rawToken) {
  const row = db.prepare("SELECT family_id FROM sessions WHERE refresh_token_hash = ?").get(hashRefreshToken(rawToken));
  return row ? row.family_id : null;
}

// The one place every login-issuing route calls to actually log someone
// in: signs the short-lived access JWT, opens a new refresh-token
// session family, sets both cookies, and records the sign-in to the
// Login Activity log. `rememberMe` defaults true for flows the brief
// doesn't give an explicit checkbox to (signup, OAuth, reactivate) —
// only the password login form exposes "Keep me signed in" and can
// pass false for a browser-session-only cookie. `method` is a short
// label for the activity log ("password", "mfa", "google",
// "microsoft", "reactivate") — purely descriptive, carries no authority.
function issueSession(req, res, user, rememberMe = true, method = "password") {
  res.cookie("pact_token", signToken(user), ACCESS_COOKIE_OPTS);
  const { refreshToken, familyId, deviceName, ipHint } = createSession(user.id, req);
  res.cookie("pact_refresh", refreshToken, refreshCookieOpts(rememberMe));
  db.prepare("INSERT INTO login_events (user_id, method, device_name, ip_hint) VALUES (?, ?, ?, ?)").run(
    user.id,
    method,
    deviceName,
    ipHint
  );
  return familyId;
}

function listLoginEvents(userId, limit = 25) {
  // id DESC as a tiebreaker: created_at only has second resolution, and
  // a fast burst of activity (e.g. signup immediately followed by a
  // login) can land in the same second, which `ORDER BY created_at`
  // alone wouldn't order consistently.
  return db
    .prepare("SELECT method, device_name, ip_hint, created_at FROM login_events WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?")
    .all(userId, limit);
}

function clearSessionCookies(res) {
  res.clearCookie("pact_token");
  res.clearCookie("pact_refresh", { path: "/api/auth" });
}

module.exports = {
  ACCESS_COOKIE_OPTS,
  refreshCookieOpts,
  issueSession,
  clearSessionCookies,
  createSession,
  rotateSession,
  revokeFamily,
  revokeAllForUser,
  revokeByIdForUser,
  listActiveSessions,
  listLoginEvents,
  findSessionFamilyByRefreshToken,
  REUSE,
  EXPIRED,
  INVALID,
};
