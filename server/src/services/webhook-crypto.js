// Webhook signing secrets are the one secret in this app that must be
// RECOVERABLE, not just hash-comparable: we are the ones who use it
// (to HMAC-sign every outgoing delivery), not a bearer credential a
// caller presents back to us. AES-256-GCM via Node's own `crypto`
// module — a standard, audited primitive, not invented crypto; GCM's
// built-in auth tag also means a tampered ciphertext fails to decrypt
// rather than silently returning garbage.
const crypto = require("crypto");

let warned = false;
function getKey() {
  const configured = process.env.WEBHOOK_SECRET_ENCRYPTION_KEY;
  if (configured) {
    const key = Buffer.from(configured, "base64");
    if (key.length === 32) return key;
  }
  if (!warned) {
    console.warn(
      "[pact] WEBHOOK_SECRET_ENCRYPTION_KEY is not set (or isn't 32 bytes base64) — using an insecure " +
      "development key. Set WEBHOOK_SECRET_ENCRYPTION_KEY (openssl rand -base64 32) in server/.env before " +
      "deploying this anywhere real."
    );
    warned = true;
  }
  return crypto.createHash("sha256").update("pact-dev-only-insecure-webhook-key").digest();
}

// iv:authTag:ciphertext, each base64 — one self-contained string to
// store in a single TEXT column.
function encryptSecret(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString("base64"), authTag.toString("base64"), ciphertext.toString("base64")].join(":");
}

function decryptSecret(encoded) {
  const [ivB64, tagB64, ciphertextB64] = encoded.split(":");
  const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextB64, "base64")), decipher.final()]).toString("utf8");
}

module.exports = { encryptSecret, decryptSecret };
