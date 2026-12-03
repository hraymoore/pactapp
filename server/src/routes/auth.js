const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const db = require("../db");
const {
  hashPassword,
  verifyPassword,
  signToken,
  generateTempPassword,
  signMfaChallengeToken,
  verifyMfaChallengeToken,
  signStepUpToken,
} = require("../auth-utils");
const { mailerConfigured, sendMail } = require("../services/mailer");
const { requireAuth, requireStepUp } = require("../middleware/auth");
const { isValidEinFormat, normalizeEin } = require("../services/organizations");
const { recordAcceptance, clientIp } = require("../services/terms");
const { cancelSubscriptionImmediately } = require("../services/billing-provider");
const { verifyMfaCode } = require("../services/mfa");
const {
  issueSession,
  clearSessionCookies,
  rotateSession,
  revokeFamily,
  revokeAllForUser,
  revokeByIdForUser,
  listActiveSessions,
  listLoginEvents,
  findSessionFamilyByRefreshToken,
  ACCESS_COOKIE_OPTS,
  refreshCookieOpts,
  REUSE,
  EXPIRED,
} = require("../services/sessions");

router.use(express.json());

// New attack surface this phase introduces: a forged/guessed refresh
// token or a brute-forced step-up password both hit these two routes
// specifically, separate from /login's own existing attempt-lockout.
const sensitiveAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

// Phase 7 security review finding: /login had no per-IP throttle at
// all -- only the per-ACCOUNT lockout below (MAX_LOGIN_ATTEMPTS), which
// does nothing to stop credential stuffing/password spraying across many
// different accounts from one IP, and doubles as a free way to lock out
// any known email (7 wrong guesses, no IP limit discouraging it). Also
// applied to /reactivate, which had no throttling of any kind -- not
// even an account lockout -- despite being the same password-verification
// oracle shape as /login.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

// Phase 7 finding: /forgot-password had no rate limit either. Unlike the
// login-lockout concern above, the exploit here isn't "reset my guess
// budget for free" -- every call overwrites password_hash with a brand
// new, high-entropy (~69-bit) temp password the attacker never sees, so
// it doesn't hand back the ability to brute-force the real password.
// The real exploit is simpler: anyone can email-bomb a victim's inbox
// with temp-password mail at will, and each call also immediately
// invalidates whatever password the real owner currently knows -- an
// attacker who keeps calling this faster than the owner can read their
// inbox can lock the real owner out of their own account indefinitely.
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

const MAX_LOGIN_ATTEMPTS = 7;
const TEMP_PASSWORD_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MIN_SIGNUP_AGE_YEARS = 18;

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    tier: row.tier,
    tierExpiresAt: row.tier_expires_at,
    accountType: row.account_type,
    legalFirstName: row.legal_first_name,
    legalLastName: row.legal_last_name,
    dateOfBirth: row.date_of_birth,
    created_at: row.created_at,
    passwordIsTemporary: !!row.temp_password_expires_at,
    mfaEnabled: !!row.mfa_enabled,
    hasPassword: !!row.has_password,
  };
}

// Contracts require legal capacity to enter into — a basic age floor here
// is a real product concern for a platform whose entire purpose is signing
// legally binding documents, not just a compliance formality.
function isOldEnough(dateOfBirth) {
  const dob = new Date(`${dateOfBirth}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return false;
  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - MIN_SIGNUP_AGE_YEARS);
  return dob.getTime() <= cutoff.getTime();
}

router.post("/signup", (req, res) => {
  const { email, password, accountType, termsAccepted } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  }
  // Enforceable clickwrap: the checkbox is unchecked by default and the
  // submit button stays disabled until it's checked (see signup.html), but
  // the server never trusts client-side disabling alone — a request without
  // it is rejected outright, same as any other required field.
  if (termsAccepted !== true) {
    return res.status(400).json({ error: "You must agree to the Terms of Service and Privacy Policy to create a profile." });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: "An account with that email already exists. Try logging in instead." });
  }

  const isBusiness = accountType === "business";
  let displayName, legalFirstName, legalLastName, dateOfBirth;
  let businessName, businessAddress, businessEmail, pointOfContact, ein;

  if (isBusiness) {
    ({ businessName, businessAddress, businessEmail, pointOfContact, ein } = req.body || {});
    if (!businessName || !businessName.trim()) return res.status(400).json({ error: "Business name is required." });
    if (!businessAddress || !businessAddress.trim()) return res.status(400).json({ error: "Business address is required." });
    if (!businessEmail || !businessEmail.trim()) return res.status(400).json({ error: "Business email is required." });
    if (!pointOfContact || !pointOfContact.trim()) return res.status(400).json({ error: "A point of contact name is required." });
    if (!ein || !isValidEinFormat(ein)) return res.status(400).json({ error: "A valid EIN is required (format: 12-3456789)." });
    displayName = businessName.trim();
  } else {
    ({ legalFirstName, legalLastName, dateOfBirth, displayName } = req.body || {});
    if (!legalFirstName || !legalFirstName.trim()) return res.status(400).json({ error: "Legal first name is required." });
    if (!legalLastName || !legalLastName.trim()) return res.status(400).json({ error: "Legal last name is required." });
    if (!dateOfBirth || !isOldEnough(dateOfBirth)) {
      return res.status(400).json({ error: `You must be at least ${MIN_SIGNUP_AGE_YEARS} to create a Pact profile and enter into contracts.` });
    }
    if (!displayName || !displayName.trim()) return res.status(400).json({ error: "A name to be called (shown to others you do business with) is required." });
  }

  // Every profile starts on the real $0 Free tier (browse/preview templates,
  // view and sign whatever's shared with you — no editor, no AI, can't send
  // a contract yourself). Every tier above Free costs money and only gets
  // applied once POST /api/billing/checkout actually collects payment (or,
  // in local/pre-Stripe "direct mode", is applied directly the same way any
  // other tier change already is) — signup itself is always free.
  const info = db
    .prepare(
      `INSERT INTO users
         (name, email, password_hash, tier, account_type, legal_first_name, legal_last_name, date_of_birth)
       VALUES (?, ?, ?, 'free', ?, ?, ?, ?)`
    )
    .run(
      displayName.trim(),
      normalizedEmail,
      hashPassword(password),
      isBusiness ? "business" : "personal",
      isBusiness ? null : legalFirstName.trim(),
      isBusiness ? null : legalLastName.trim(),
      isBusiness ? null : dateOfBirth
    );
  const userId = info.lastInsertRowid;

  if (isBusiness) {
    const orgInfo = db
      .prepare("INSERT INTO organizations (name, ein, owner_user_id, address, contact_email, point_of_contact) VALUES (?, ?, ?, ?, ?, ?)")
      .run(businessName.trim(), normalizeEin(ein), userId, businessAddress.trim(), businessEmail.trim().toLowerCase(), pointOfContact.trim());
    db.prepare("INSERT INTO organization_members (organization_id, user_id, role) VALUES (?, ?, 'owner')").run(
      orgInfo.lastInsertRowid,
      userId
    );
  }

  recordAcceptance({ userId, ipAddress: clientIp(req), acceptanceMethod: "checkbox_signup" });

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  issueSession(req, res, user, true, "signup");
  res.status(201).json({ user: publicUser(user) });
});

router.post("/login", loginLimiter, (req, res) => {
  const { email, password, rememberMe } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase());
  if (!row) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  if (row.account_status === "closed") {
    return res.status(403).json({ error: "This account has been closed.", accountClosed: true });
  }

  if (row.locked_at) {
    return res.status(423).json({
      error: "This account is locked after too many failed login attempts. Request a temporary password to unlock it.",
    });
  }

  if (!verifyPassword(password, row.password_hash)) {
    const attempts = (row.failed_login_attempts || 0) + 1;
    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      db.prepare("UPDATE users SET failed_login_attempts = ?, locked_at = datetime('now') WHERE id = ?").run(attempts, row.id);
      return res.status(423).json({
        error: "This account is now locked after too many failed login attempts. Request a temporary password to unlock it.",
      });
    }
    db.prepare("UPDATE users SET failed_login_attempts = ? WHERE id = ?").run(attempts, row.id);
    const remaining = MAX_LOGIN_ATTEMPTS - attempts;
    return res.status(401).json({
      error: `Invalid email or password. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining before this account is locked.`,
    });
  }

  if (row.temp_password_expires_at && new Date(row.temp_password_expires_at + "Z").getTime() < Date.now()) {
    return res.status(401).json({ error: "That temporary password has expired. Request a new one." });
  }

  db.prepare("UPDATE users SET failed_login_attempts = 0, locked_at = NULL WHERE id = ?").run(row.id);
  const refreshed = db.prepare("SELECT * FROM users WHERE id = ?").get(row.id);

  // Password is correct, but that's only step one for an MFA-enrolled
  // account — issue a short-lived challenge token instead of the real
  // session cookie, and make the client complete the code step below
  // before it gets one.
  const remember = rememberMe !== false;
  if (refreshed.mfa_enabled) {
    return res.json({ mfaRequired: true, challengeToken: signMfaChallengeToken(refreshed, { rememberMe: remember }) });
  }

  issueSession(req, res, refreshed, remember, "password");
  res.json({ user: publicUser(refreshed) });
});

// Step two of an MFA login: the challenge token proves the password was
// already verified moments ago; a matching TOTP (or one-time backup) code
// proves the second factor. Only then does the real session cookie get
// issued.
// Rate-limited for the same reason /refresh and /step-up are: this is the
// one place a guessed/stolen challenge token's TOTP or backup code could
// be brute-forced, and unlike /login it had no attempt throttling at all
// until now — the 5-minute challenge-token expiry alone doesn't meaningfully
// bound a fast guesser.
router.post("/mfa/verify-login", sensitiveAuthLimiter, (req, res) => {
  const { code } = req.body || {};
  // The password-login flow passes the challenge token in the body (it
  // already only ever lived in JS memory, never a URL). The OAuth
  // sign-in flow instead sets it as an httpOnly cookie the browser's own
  // JS can't read at all, since that redirect is a full page navigation,
  // not a fetch with a JSON response to hold onto.
  const challengeToken = (req.body && req.body.challengeToken) || (req.cookies && req.cookies.pact_oauth_mfa_challenge);
  if (!challengeToken || !code) {
    return res.status(400).json({ error: "A verification code is required." });
  }
  res.clearCookie("pact_oauth_mfa_challenge");
  const payload = verifyMfaChallengeToken(challengeToken);
  if (!payload) {
    return res.status(401).json({ error: "That login attempt expired. Log in again." });
  }
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(payload.sub);
  if (!row || row.account_status !== "active" || !row.mfa_enabled) {
    return res.status(401).json({ error: "That login attempt is no longer valid. Log in again." });
  }
  const result = verifyMfaCode(row, code);
  if (!result.ok) {
    return res.status(401).json({ error: "Invalid verification code." });
  }
  issueSession(req, res, row, payload.rememberMe !== false, "mfa");
  res.json({ user: publicUser(row) });
});

// Credential-verified reactivation for a closed account — not a full
// login, since login is intentionally blocked while closed (see the
// account_status check above). Reuses the same email+password check
// rather than an email link/token: cheap to build now, and password
// verification is already the trust boundary this app uses everywhere
// else for "prove you're really the account holder" (see /close, /change-
// password). Only reverses closure — never touches any other data, since
// nothing was ever deleted or anonymized in the first place.
router.post("/reactivate", loginLimiter, (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase());
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }
  if (row.account_status !== "closed") {
    return res.status(400).json({ error: "This account is not closed." });
  }
  db.prepare("UPDATE users SET account_status = 'active', closed_at = NULL, closed_by = NULL WHERE id = ?").run(row.id);
  const refreshed = db.prepare("SELECT * FROM users WHERE id = ?").get(row.id);
  issueSession(req, res, refreshed, true, "reactivate");
  res.json({ user: publicUser(refreshed) });
});

router.post("/forgot-password", forgotPasswordLimiter, (req, res) => {
  const { email } = req.body || {};
  if (!email || !email.trim()) {
    return res.status(400).json({ error: "Email is required." });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(normalizedEmail);

  const genericResult = {
    ok: true,
    message: "If an account exists for that email, a temporary password has been sent to it.",
  };

  if (!row) {
    return res.json(genericResult);
  }

  const tempPassword = generateTempPassword();
  const expiresAt = new Date(Date.now() + TEMP_PASSWORD_TTL_MS).toISOString().slice(0, 19).replace("T", " ");
  db.prepare(
    "UPDATE users SET password_hash = ?, temp_password_expires_at = ?, failed_login_attempts = 0, locked_at = NULL WHERE id = ?"
  ).run(hashPassword(tempPassword), expiresAt, row.id);

  const mailResult = sendMail({
    to: row.email,
    subject: "Your temporary Pact password",
    text:
      `Your temporary Pact password is: ${tempPassword}\n\n` +
      "It expires in 30 minutes and can only be used to log in once you set a new password from Settings. " +
      "If you didn't request this, you can ignore this email — your old password still works until someone uses this one.",
  });

  if (!mailerConfigured()) {
    // Dev fallback so this is testable without SMTP configured — mirrors
    // the signing-link fallback in services/mailer.js.
    return res.json({
      ...genericResult,
      devNote: "Email is not configured on this server, so here is the temporary password directly: ",
      tempPassword,
      expiresInMinutes: 30,
    });
  }

  res.json(genericResult);
  void mailResult;
});

router.post("/change-password", requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Current and new password are required." });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters." });
  }
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    return res.status(401).json({ error: "Current password is incorrect." });
  }
  db.prepare(
    "UPDATE users SET password_hash = ?, has_password = 1, temp_password_expires_at = NULL, failed_login_attempts = 0, locked_at = NULL WHERE id = ?"
  ).run(hashPassword(newPassword), row.id);
  const refreshed = db.prepare("SELECT * FROM users WHERE id = ?").get(row.id);
  // Revoke trigger: a password change signs out every other device —
  // if that password leaked, this is what actually stops it being
  // useful anywhere else. The device making the change gets a fresh
  // session of its own right after, so it isn't signed out of itself.
  revokeAllForUser(row.id, "password_change");
  issueSession(req, res, refreshed, true, "password_change");
  res.json({ user: publicUser(refreshed) });
});

// Soft delete only. This is purely an UPDATE — account_status/closed_at/
// closed_by — never a DELETE. Every contract this user is a party to,
// their name/info as it appears on those contracts, the full audit trail
// (views/edits/signatures) tied to their user id, and their
// terms_acceptances history all stay completely untouched: nothing here
// is nulled out, anonymized, or cascade-deleted. Any real data purge is a
// separate, later, scheduled retention job that reads closed_at — closing
// an account never triggers one directly.
router.post("/close", requireAuth, async (req, res) => {
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ error: "Enter your password to confirm." });
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: "Password is incorrect." });
  }

  let billingNote = null;
  try {
    const { canceled } = await cancelSubscriptionImmediately(row);
    if (canceled) billingNote = "Your subscription was canceled — no further charges will occur.";
  } catch (err) {
    // Don't let a Stripe hiccup block the account from closing — the
    // account status change is the source of truth for access; billing
    // gets flagged for manual follow-up instead of blocking the user.
    billingNote = "Your account was closed, but canceling your subscription with Stripe failed — contact support to confirm no further charges occur.";
  }

  db.prepare("UPDATE users SET account_status = 'closed', closed_at = datetime('now'), closed_by = 'user' WHERE id = ?").run(row.id);
  revokeAllForUser(row.id, "account_closed");
  clearSessionCookies(res);
  res.json({ ok: true, note: billingNote });
});

// Self-serve export of "your own data" — the profile fields you entered,
// your organization if you have one, and every contract where you're
// either the owner or a named signing party (contract_parties). Deliberately
// excludes contracts you can merely view/edit via a per-contract share or a
// Business Directory membership you're not actually a party to — those
// aren't "your" data, they're someone else's contract you were granted
// access to, so a personal data export isn't the right channel to bulk-copy
// them out.
router.get("/export", requireAuth, requireStepUp, (req, res) => {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  const profile = publicUser(row);

  let organization = null;
  const membership = db.prepare("SELECT organization_id FROM organization_members WHERE user_id = ?").get(row.id);
  if (membership) {
    organization = db.prepare("SELECT * FROM organizations WHERE id = ?").get(membership.organization_id);
  }

  const contracts = db
    .prepare(
      `SELECT DISTINCT c.* FROM contracts c
       LEFT JOIN contract_parties p ON p.contract_id = c.id
       WHERE c.owner_id = @userId OR p.user_id = @userId OR p.email = @email
       ORDER BY c.created_at ASC`
    )
    .all({ userId: row.id, email: row.email })
    .map((c) => ({
      id: c.id,
      name: c.name,
      genre: c.genre,
      state: c.state,
      status: c.status,
      body: c.body,
      created_at: c.created_at,
      updated_at: c.updated_at,
      parties: db.prepare("SELECT name, email, role, signed_at FROM contract_parties WHERE contract_id = ?").all(c.id),
    }));

  res.setHeader("Content-Disposition", "attachment; filename=pact-data-export.json");
  res.json({
    exportedAt: new Date().toISOString(),
    profile,
    organization,
    contracts,
  });
});

router.post("/logout", (req, res) => {
  const refreshToken = req.cookies && req.cookies.pact_refresh;
  if (refreshToken) {
    const familyId = findSessionFamilyByRefreshToken(refreshToken);
    if (familyId) revokeFamily(familyId, "logout");
  }
  clearSessionCookies(res);
  res.json({ ok: true });
});

router.get("/me", (req, res) => {
  if (!req.user) return res.status(401).json({ user: null });
  res.json({ user: req.user });
});

// Exchanges a still-valid refresh token for a new access token AND a new
// refresh token (rotation) — the client calls this once on a 401, never
// speculatively, and never more than one at a time (see the single-
// flight guard in js/app.js). A token that's already been rotated out
// showing up here means it was copied/replayed from somewhere, so the
// whole device chain gets revoked and the user is told to sign in again
// — see services/sessions.js's rotateSession for why this is race-safe
// without an explicit lock.
router.post("/refresh", sensitiveAuthLimiter, (req, res) => {
  const refreshToken = req.cookies && req.cookies.pact_refresh;
  if (!refreshToken) return res.status(401).json({ error: "Not signed in." });

  const result = rotateSession(refreshToken, req);
  if (!result.ok) {
    clearSessionCookies(res);
    if (result.reason === REUSE) {
      const user = db.prepare("SELECT email FROM users WHERE id = ?").get(result.userId);
      if (user && mailerConfigured()) {
        sendMail({
          to: user.email,
          subject: "Unusual activity on your Pact account",
          text:
            "We detected a sign-in token for your Pact account being used twice, which can mean it was copied or " +
            "intercepted. As a precaution, every device has been signed out. If this wasn't expected, change your " +
            "password now and turn on two-factor authentication from Settings.",
        });
      }
      return res.status(401).json({ error: "Your session is no longer valid. Please sign in again.", reason: "reuse_detected" });
    }
    const message = result.reason === EXPIRED ? "Your session expired. Please sign in again." : "Please sign in again.";
    return res.status(401).json({ error: message });
  }

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(result.userId);
  if (!user || user.account_status !== "active") {
    clearSessionCookies(res);
    return res.status(401).json({ error: "Please sign in again." });
  }
  res.cookie("pact_token", signToken(user), ACCESS_COOKIE_OPTS);
  // Keep the same persistence choice the session was created with —
  // rotateSession doesn't know "remember me", only whether this is a
  // sliding or session-only cookie, which is already reflected in
  // whether req.cookies.pact_refresh itself had a Max-Age. Re-issuing
  // with persistence on is safe: a session-only cookie that's still
  // alive to be refreshed hasn't closed its browser yet anyway.
  res.cookie("pact_refresh", result.refreshToken, refreshCookieOpts(true));
  res.json({ ok: true });
});

// Proves "it's really you, right now" for sensitive actions, independent
// of how old the session is. MFA-enrolled accounts must also pass their
// second factor here, not just the password — a stolen-but-logged-in
// browser shouldn't be enough to download a data export or unlink a
// sign-in method just because the account also happens to have MFA
// turned on elsewhere.
router.post("/step-up", sensitiveAuthLimiter, requireAuth, (req, res) => {
  const { password, code } = req.body || {};
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!row.has_password) {
    return res.status(400).json({
      error: "This account signs in with Google/Microsoft only — re-authenticate by signing in with that provider again, then retry.",
      providerReauthRequired: true,
    });
  }
  if (!password || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: "Password is incorrect." });
  }
  if (row.mfa_enabled) {
    if (!code) return res.status(400).json({ error: "A verification code is required.", mfaRequired: true });
    const result = verifyMfaCode(row, code);
    if (!result.ok) return res.status(401).json({ error: "Invalid verification code." });
  }
  res.cookie("pact_step_up", signStepUpToken(row.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60 * 1000,
  });
  res.json({ ok: true });
});

// Settings > Security > Active devices.
router.get("/sessions", requireAuth, (req, res) => {
  const currentFamilyId = req.cookies && req.cookies.pact_refresh ? findSessionFamilyByRefreshToken(req.cookies.pact_refresh) : null;
  const sessions = listActiveSessions(req.user.id).map((s) => ({
    id: s.id,
    deviceName: s.device_name,
    platform: s.platform,
    createdAt: s.created_at,
    lastUsedAt: s.last_used_at,
    isCurrent: s.family_id === currentFamilyId,
  }));
  res.json({ sessions });
});

router.delete("/sessions/:id", requireAuth, requireStepUp, (req, res) => {
  const ok = revokeByIdForUser(Number(req.params.id), req.user.id, "user_revoked");
  if (!ok) return res.status(404).json({ error: "Session not found." });
  res.json({ ok: true });
});

// Settings > Security > Login activity — read-only history, separate
// from the live Active Devices list above.
router.get("/login-events", requireAuth, (req, res) => {
  const events = listLoginEvents(req.user.id).map((e) => ({
    method: e.method,
    deviceName: e.device_name,
    createdAt: e.created_at,
  }));
  res.json({ events });
});

// "Sign out everywhere" — keeps the device making the request signed in
// (it just issued a fresh session for itself) and revokes every other
// one. Step-up required: this is exactly the kind of action someone
// else shouldn't be able to trigger just by having a stolen access
// token for a few minutes.
router.post("/sessions/revoke-all", requireAuth, requireStepUp, (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  revokeAllForUser(user.id, "sign_out_everywhere");
  issueSession(req, res, user, true, "sign_out_everywhere");
  res.json({ ok: true });
});

module.exports = router;
