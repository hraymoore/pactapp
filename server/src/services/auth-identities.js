// Persistence + rules for linking Google/Microsoft identities to Pact
// accounts. Keyed entirely on (provider, provider_subject) — see
// auth_identities' own schema comment in db.js for why never email.
const crypto = require("crypto");
const db = require("../db");
const { hashPassword } = require("../auth-utils");

function findIdentity(provider, subject) {
  return db
    .prepare("SELECT * FROM auth_identities WHERE provider = ? AND provider_subject = ?")
    .get(provider, subject);
}

function listIdentitiesForUser(userId) {
  return db
    .prepare("SELECT id, provider, email_at_link, created_at, last_used_at FROM auth_identities WHERE user_id = ? ORDER BY created_at ASC")
    .all(userId);
}

function touchIdentity(id) {
  db.prepare("UPDATE auth_identities SET last_used_at = datetime('now') WHERE id = ?").run(id);
}

function linkIdentity({ userId, provider, subject, email, emailVerified }) {
  const info = db
    .prepare(
      `INSERT INTO auth_identities (user_id, provider, provider_subject, email_at_link, email_verified_at_link, last_used_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))`
    )
    .run(userId, provider, subject, email || null, emailVerified ? 1 : 0);
  return db.prepare("SELECT * FROM auth_identities WHERE id = ?").get(info.lastInsertRowid);
}

// A user may unlink a provider only if they still have another way in —
// a password, or a different linked provider. Never leave an account
// with zero paths to sign in.
function canUnlink(userId, provider) {
  const user = db.prepare("SELECT has_password FROM users WHERE id = ?").get(userId);
  if (!user) return false;
  const otherIdentities = db
    .prepare("SELECT COUNT(*) as n FROM auth_identities WHERE user_id = ? AND provider != ?")
    .get(userId, provider).n;
  return !!user.has_password || otherIdentities > 0;
}

function unlinkIdentity(userId, provider) {
  db.prepare("DELETE FROM auth_identities WHERE user_id = ? AND provider = ?").run(userId, provider);
}

// A password-login attempt must never succeed against this hash — it's
// 48 random bytes, hashed the same way a real password would be, and
// never handed to the user or stored anywhere else. has_password = 0 is
// the actual gate login checks; this hash only exists so password_hash's
// NOT NULL constraint (kept deliberately — see db.js) is satisfied.
function unguessablePlaceholderHash() {
  return hashPassword(crypto.randomBytes(48).toString("hex"));
}

// Creates a brand-new account for a first-time social sign-in whose
// email didn't match anyone existing. Email is marked verified only if
// the provider itself verified it (Google with email_verified=true;
// never for Microsoft, per the brief). No legal name is pulled in here —
// only a display name, pre-filled from the provider's profile but always
// user-editable on the complete-profile screen that follows.
function createSocialOnlyUser({ provider, subject, email, emailVerified, displayName }) {
  const info = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, has_password, primary_login_method, tier, account_type)
       VALUES (?, ?, ?, 0, ?, 'free', 'personal')`
    )
    .run(displayName || "Pact User", email, unguessablePlaceholderHash(), provider);
  const userId = info.lastInsertRowid;
  linkIdentity({ userId, provider, subject, email, emailVerified });
  return db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
}

module.exports = {
  findIdentity,
  listIdentitiesForUser,
  touchIdentity,
  linkIdentity,
  canUnlink,
  unlinkIdentity,
  createSocialOnlyUser,
};
