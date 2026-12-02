const db = require("../db");
const { verifyToken, verifyStepUpToken } = require("../auth-utils");

function attachUser(req, res, next) {
  const token = req.cookies && req.cookies.pact_token;
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      const user = db
        .prepare(
          "SELECT id, name, email, tier, tier_expires_at, account_type, legal_first_name, legal_last_name, date_of_birth, created_at, temp_password_expires_at, account_status, mfa_enabled, has_password FROM users WHERE id = ?"
        )
        .get(payload.sub);
      // A closed account's token can still be cryptographically valid (JWTs
      // aren't revoked on close, they're stateless) — this per-request DB
      // check is what actually invalidates every existing session the
      // instant an account closes, without needing a separate token
      // blacklist. req.user simply never gets attached, same as being
      // logged out, so every requireAuth route rejects it automatically.
      if (user && user.account_status === "active") {
        req.user = {
          id: user.id,
          name: user.name,
          email: user.email,
          tier: user.tier,
          tierExpiresAt: user.tier_expires_at,
          accountType: user.account_type,
          legalFirstName: user.legal_first_name,
          legalLastName: user.legal_last_name,
          dateOfBirth: user.date_of_birth,
          created_at: user.created_at,
          passwordIsTemporary: !!user.temp_password_expires_at,
          mfaEnabled: !!user.mfa_enabled,
          hasPassword: !!user.has_password,
        };
      }
    }
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Log in required." });
  next();
}

function requireTier(tiers) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Log in required." });
    if (!tiers.includes(req.user.tier)) {
      return res.status(403).json({
        error: `This feature requires the ${tiers.join(" or ")} tier.`,
        requiredTiers: tiers,
        currentTier: req.user.tier,
      });
    }
    next();
  };
}

// Guards the handful of actions the brief says must ALWAYS re-prove
// identity regardless of session age (download all data, unlink a sign-
// in method, enable MFA, view an unmasked SSN/EIN field, ...). Looks for
// a pact_step_up cookie minted by POST /api/auth/step-up within the last
// 10 minutes, and checks it's for THIS user — one user's step-up proof
// can't be reused for another's request even if cookies got confused.
// Routes that already inline a fresh password check of their own
// (change-password, close account, MFA disable) don't need this too —
// that inline check already satisfies the same requirement.
// Pulled out of requireStepUp so a route that only SOMETIMES needs it
// (e.g. "require re-authentication for adding an Admin," but not for
// every org-management call) can ask the same question inline instead
// of needing the whole request gated by a fixed middleware.
function hasValidStepUp(req) {
  const token = req.cookies && req.cookies.pact_step_up;
  const payload = token && verifyStepUpToken(token);
  return !!(payload && req.user && payload.sub === req.user.id);
}

function requireStepUp(req, res, next) {
  if (!hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  next();
}

module.exports = { attachUser, requireAuth, requireTier, requireStepUp, hasValidStepUp };
