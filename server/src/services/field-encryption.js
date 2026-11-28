// Field-level encryption-at-rest for sensitive values collected through a
// Document/Form Request (SSN, EIN, bank account/routing numbers, dates of
// birth — see rule 8). AES-256-GCM with a single server-held key, same
// algorithm and posture as archive-encryption.js (which encrypts whole
// uploaded files) but operating on short strings instead of file buffers,
// and using its own key — these are two different data classes with two
// different blast radii, so they don't share a key.
//
// FIELD_ENCRYPTION_KEY is required, not best-effort: a sensitive field
// with nowhere safe to put it should refuse to be collected, not fall
// back to storing it in plaintext.
const crypto = require("crypto");

function fieldEncryptionConfigured() {
  return !!process.env.FIELD_ENCRYPTION_KEY;
}

function notConfiguredError() {
  const err = new Error(
    "Field encryption is not configured yet — requests that collect sensitive fields are disabled until it is. " +
      "Add FIELD_ENCRYPTION_KEY to server/.env (32 random bytes, hex-encoded: " +
      'node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))").'
  );
  err.status = 501;
  return err;
}

function getKey() {
  if (!fieldEncryptionConfigured()) throw notConfiguredError();
  const key = Buffer.from(process.env.FIELD_ENCRYPTION_KEY, "hex");
  if (key.length !== 32) {
    throw new Error("FIELD_ENCRYPTION_KEY must decode to exactly 32 bytes (64 hex characters) for AES-256-GCM.");
  }
  return key;
}

// Packs iv + authTag + ciphertext into one string (hex, colon-separated)
// so a single TEXT column holds a field's encrypted value — there are
// potentially many small fields per request, so three columns per field
// would be needlessly heavy compared to archive's one-file-per-row shape.
function encryptField(plaintext) {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(plaintext), "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString("hex"), authTag.toString("hex"), ciphertext.toString("hex")].join(":");
}

function decryptField(packed) {
  const key = getKey();
  const [ivHex, authTagHex, ciphertextHex] = packed.split(":");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  const plaintext = Buffer.concat([decipher.update(Buffer.from(ciphertextHex, "hex")), decipher.final()]);
  return plaintext.toString("utf8");
}

// One generic masking rule for every sensitive field type (SSN, EIN, bank
// number, DOB) per rule 8: show only the last 4 characters, mask the
// rest. Applying the same rule uniformly, rather than a bespoke format per
// field type, keeps the guarantee simple to audit ("nothing but the last
// 4 chars of anything sensitive ever renders unmasked without a logged
// reveal").
function maskValue(plaintext) {
  const str = String(plaintext);
  if (str.length <= 4) return "•".repeat(str.length);
  return "•".repeat(str.length - 4) + str.slice(-4);
}

module.exports = { fieldEncryptionConfigured, encryptField, decryptField, maskValue };
