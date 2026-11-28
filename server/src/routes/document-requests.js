const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const { fieldEncryptionConfigured, encryptField, decryptField, maskValue } = require("../services/field-encryption");
const { malwareScanConfigured, scanBuffer } = require("../services/malware-scan-provider");
const { archiveEncryptionConfigured, encryptBuffer, decryptBuffer } = require("../services/archive-encryption");
const { sniffFileType } = require("../services/file-sniff");
const { sendMail } = require("../services/mailer");

const STORAGE_DIR = process.env.PACT_DOCUMENT_REQUEST_DIR || path.join(__dirname, "..", "..", "data", "document-requests");
fs.mkdirSync(STORAGE_DIR, { recursive: true });
const TMP_DIR = path.join(STORAGE_DIR, "tmp");
fs.mkdirSync(TMP_DIR, { recursive: true });

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15MB, matching contract uploads
const DEFAULT_LINK_DAYS = 14;
const DEFAULT_RETENTION_DAYS = Number(process.env.DOCUMENT_REQUEST_DEFAULT_RETENTION_DAYS || 90);

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, TMP_DIR),
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString("hex")),
  }),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
});

router.use(express.json());

function publicUrl() {
  return process.env.PUBLIC_URL || "https://www.pactappstore.com";
}

function loadOwnedRequest(req, res) {
  const row = db.prepare("SELECT * FROM document_requests WHERE id = ?").get(req.params.id);
  if (!row || row.sender_user_id !== req.user.id) {
    res.status(404).json({ error: "Request not found." });
    return null;
  }
  return row;
}

// A request past its expiration is treated as expired even if nothing
// has run to flip its stored status yet — this runs on every read of a
// request so "expired" is always accurate without needing a background
// job just to keep the status column honest.
function effectiveStatus(row) {
  if (row.status === "pending" || row.status === "opened") {
    if (new Date(row.expires_at).getTime() < Date.now()) return "expired";
  }
  return row.status;
}

function fieldsForRequest(requestId) {
  return db.prepare("SELECT * FROM document_request_fields WHERE request_id = ? ORDER BY id").all(requestId);
}

// ---- Recipient-side (public, token-only — the recipient may never have
// a Pact account at all; possessing the token is the entire access
// control, same shape as sign.js's counterparty links) ----

function loadRequestByToken(req, res) {
  const row = db.prepare("SELECT * FROM document_requests WHERE token = ?").get(req.params.token);
  if (!row) {
    res.status(404).json({ error: "This link isn't valid." });
    return null;
  }
  return row;
}

router.get("/by-token/:token", (req, res) => {
  const row = loadRequestByToken(req, res);
  if (!row) return;
  let status = effectiveStatus(row);

  if (status === "pending") {
    db.prepare("UPDATE document_requests SET status = 'opened', opened_at = datetime('now') WHERE id = ?").run(row.id);
    status = "opened";
  }

  const sender = db.prepare("SELECT name FROM users WHERE id = ?").get(row.sender_user_id);
  const fields =
    row.kind === "fields"
      ? fieldsForRequest(row.id).map((f) => ({ key: f.field_key, label: f.label, sensitive: !!f.is_sensitive }))
      : null;

  res.json({
    request: {
      title: row.title,
      message: row.message,
      senderName: sender ? sender.name : "A Pact user",
      kind: row.kind,
      status,
      fields,
      expiresAt: row.expires_at,
    },
  });
});

router.post("/by-token/:token/submit", (req, res) => {
  const row = loadRequestByToken(req, res);
  if (!row) return;
  const status = effectiveStatus(row);
  if (status !== "pending" && status !== "opened") {
    return res.status(400).json({ error: `This request is ${status} and can no longer accept a submission.` });
  }
  if (row.kind !== "fields") return res.status(400).json({ error: "This request expects a file upload, not form fields." });

  const { values } = req.body || {};
  if (!values || typeof values !== "object") return res.status(400).json({ error: "Missing field values." });

  try {
    if (!fieldEncryptionConfigured()) {
      const err = new Error("Field encryption isn't configured — this request can't accept a submission right now.");
      err.status = 501;
      throw err;
    }

    const fields = fieldsForRequest(row.id);
    const missing = fields.filter((f) => !(f.field_key in values) || !String(values[f.field_key]).trim());
    if (missing.length > 0) {
      return res.status(400).json({ error: `Missing a value for: ${missing.map((f) => f.label).join(", ")}.` });
    }

    db.exec("BEGIN");
    try {
      const update = db.prepare("UPDATE document_request_fields SET encrypted_value = ?, submitted_at = datetime('now') WHERE id = ?");
      for (const f of fields) {
        update.run(encryptField(values[f.field_key]), f.id);
      }
      const purgeAfter = new Date(Date.now() + row.retention_days * 24 * 60 * 60 * 1000).toISOString();
      db.prepare("UPDATE document_requests SET status = 'received', received_at = datetime('now'), purge_after = ? WHERE id = ?").run(
        purgeAfter,
        row.id
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const sender = db.prepare("SELECT name, email FROM users WHERE id = ?").get(row.sender_user_id);
    if (sender) {
      sendMail({
        to: sender.email,
        subject: `${row.recipient_email} responded to your Pact request`,
        text: `${row.recipient_email} has completed "${row.title}". View it securely in your Pact dashboard.`,
      });
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

function handleSingleUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
}

router.post("/by-token/:token/upload", handleSingleUpload, async (req, res) => {
  const row = loadRequestByToken(req, res);
  if (!row) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return;
  }
  const status = effectiveStatus(row);
  if (status !== "pending" && status !== "opened") {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: `This request is ${status} and can no longer accept a submission.` });
  }
  if (row.kind !== "upload") {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: "This request expects form fields, not a file upload." });
  }
  if (!req.file) return res.status(400).json({ error: "No file uploaded." });

  const tempPath = req.file.path;
  try {
    if (!malwareScanConfigured() || !archiveEncryptionConfigured()) {
      const err = new Error("File uploads aren't available for this request right now — the sender needs to configure malware scanning and encryption.");
      err.status = 501;
      throw err;
    }

    const buffer = fs.readFileSync(tempPath);
    const sniffed = sniffFileType(buffer);
    if (!sniffed) {
      const err = new Error("That file type isn't supported. Upload a PDF, Word doc, plain text file, or image.");
      err.status = 400;
      throw err;
    }

    const scan = await scanBuffer(buffer, req.file.originalname);
    if (!scan.clean) {
      const err = new Error(`This file was flagged by malware scanning (${scan.threats.join(", ")}) and was not stored.`);
      err.status = 422;
      throw err;
    }

    const { ciphertext, iv, authTag } = encryptBuffer(buffer);
    const storageFilename = `${crypto.randomBytes(20).toString("hex")}.enc`;
    fs.writeFileSync(path.join(STORAGE_DIR, storageFilename), ciphertext);

    const purgeAfter = new Date(Date.now() + row.retention_days * 24 * 60 * 60 * 1000).toISOString();
    db.exec("BEGIN");
    try {
      db.prepare(
        `INSERT INTO document_request_uploads
           (request_id, original_filename, mime_type, size_bytes, storage_path, encryption_iv, encryption_auth_tag)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(row.id, req.file.originalname, sniffed.type, buffer.length, storageFilename, iv, authTag);
      db.prepare("UPDATE document_requests SET status = 'received', received_at = datetime('now'), purge_after = ? WHERE id = ?").run(
        purgeAfter,
        row.id
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const sender = db.prepare("SELECT name, email FROM users WHERE id = ?").get(row.sender_user_id);
    if (sender) {
      sendMail({
        to: sender.email,
        subject: `${row.recipient_email} responded to your Pact request`,
        text: `${row.recipient_email} has uploaded a file for "${row.title}". View it securely in your Pact dashboard.`,
      });
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  } finally {
    fs.unlink(tempPath, () => {});
  }
});

// ---- Sender-side (authenticated) ----

router.use(requireAuth);

router.post("/", (req, res) => {
  const { recipientEmail, title, message, kind, fieldsSpec, retentionDays, expiresInDays } = req.body || {};

  if (!recipientEmail || !recipientEmail.trim()) return res.status(400).json({ error: "A recipient email is required." });
  if (!title || !title.trim()) return res.status(400).json({ error: "Give this request a title." });
  if (!["fields", "upload"].includes(kind)) return res.status(400).json({ error: "kind must be 'fields' or 'upload'." });
  if (kind === "fields") {
    if (!Array.isArray(fieldsSpec) || fieldsSpec.length === 0) {
      return res.status(400).json({ error: "List at least one field to request." });
    }
    for (const f of fieldsSpec) {
      if (!f.key || !f.label) return res.status(400).json({ error: "Each field needs a key and a label." });
    }
  }

  try {
    if (kind === "fields" && !fieldEncryptionConfigured()) {
      const err = new Error(
        "Field encryption isn't configured yet — requests that collect sensitive fields are disabled until FIELD_ENCRYPTION_KEY is set."
      );
      err.status = 501;
      throw err;
    }

    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + (Number(expiresInDays) || DEFAULT_LINK_DAYS) * 24 * 60 * 60 * 1000).toISOString();
    const retention = Number(retentionDays) || DEFAULT_RETENTION_DAYS;

    db.exec("BEGIN");
    try {
      const info = db
        .prepare(
          `INSERT INTO document_requests
             (sender_user_id, recipient_email, title, message, kind, fields_spec, token, retention_days, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          req.user.id,
          recipientEmail.trim().toLowerCase(),
          title.trim(),
          message || null,
          kind,
          kind === "fields" ? JSON.stringify(fieldsSpec) : null,
          token,
          retention,
          expiresAt
        );
      const requestId = info.lastInsertRowid;

      if (kind === "fields") {
        const insertField = db.prepare(
          "INSERT INTO document_request_fields (request_id, field_key, label, is_sensitive) VALUES (?, ?, ?, ?)"
        );
        for (const f of fieldsSpec) insertField.run(requestId, f.key, f.label, f.sensitive ? 1 : 0);
      }

      db.exec("COMMIT");

      const link = `${publicUrl()}/request.html?token=${token}`;
      sendMail({
        to: recipientEmail.trim(),
        subject: `${req.user.name} is requesting a document via Pact`,
        text: `${req.user.name} has asked you to complete "${title.trim()}" on Pact.\n\n${message ? message + "\n\n" : ""}Open this secure link to respond: ${link}\n\nThis link expires ${new Date(expiresAt).toLocaleDateString()}.`,
      });

      res.status(201).json({ id: requestId, link });
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.get("/", (req, res) => {
  const rows = db
    .prepare("SELECT * FROM document_requests WHERE sender_user_id = ? ORDER BY created_at DESC")
    .all(req.user.id);
  res.json({
    requests: rows.map((r) => ({
      id: r.id,
      title: r.title,
      recipientEmail: r.recipient_email,
      kind: r.kind,
      status: effectiveStatus(r),
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      receivedAt: r.received_at,
    })),
  });
});

router.get("/:id", (req, res) => {
  const row = loadOwnedRequest(req, res);
  if (!row) return;

  const status = effectiveStatus(row);
  let fields = null;
  let upload_ = null;

  if (row.kind === "fields") {
    fields = fieldsForRequest(row.id).map((f) => {
      const submitted = !!f.encrypted_value;
      let value = null;
      if (submitted && !f.is_sensitive) {
        // Non-sensitive fields (e.g. a name) are still encrypted at rest
        // for defense in depth, but carry none of rule 8's masking/
        // logged-reveal requirements, so they're decrypted for display
        // like any other stored value.
        value = decryptField(f.encrypted_value);
      } else if (submitted && f.is_sensitive) {
        value = maskValue(decryptField(f.encrypted_value));
      }
      return { key: f.field_key, label: f.label, sensitive: !!f.is_sensitive, submitted, value };
    });
  } else {
    const u = db.prepare("SELECT id, original_filename, mime_type, size_bytes, uploaded_at FROM document_request_uploads WHERE request_id = ?").get(row.id);
    upload_ = u || null;
  }

  res.json({
    request: {
      id: row.id,
      title: row.title,
      message: row.message,
      recipientEmail: row.recipient_email,
      kind: row.kind,
      status,
      retentionDays: row.retention_days,
      purgeAfter: row.purge_after,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      openedAt: row.opened_at,
      receivedAt: row.received_at,
      revokedAt: row.revoked_at,
      fields,
      upload: upload_,
    },
  });
});

router.post("/:id/revoke", (req, res) => {
  const row = loadOwnedRequest(req, res);
  if (!row) return;
  const status = effectiveStatus(row);
  if (status === "received" || status === "revoked") {
    return res.status(400).json({ error: `This request is already ${status} and can't be revoked.` });
  }
  db.prepare("UPDATE document_requests SET status = 'revoked', revoked_at = datetime('now') WHERE id = ?").run(row.id);
  res.json({ ok: true });
});

// The only place a sensitive value is ever decrypted after submission —
// every call is logged (rule 8's "log every view").
router.post("/:id/fields/:fieldKey/reveal", (req, res) => {
  const row = loadOwnedRequest(req, res);
  if (!row) return;
  const field = db
    .prepare("SELECT * FROM document_request_fields WHERE request_id = ? AND field_key = ?")
    .get(row.id, req.params.fieldKey);
  if (!field || !field.encrypted_value) return res.status(404).json({ error: "This field hasn't been submitted yet." });

  const value = decryptField(field.encrypted_value);
  db.prepare("INSERT INTO document_request_views (request_id, viewer_user_id, field_key) VALUES (?, ?, ?)").run(
    row.id,
    req.user.id,
    field.field_key
  );
  res.json({ value });
});

router.get("/:id/download", (req, res) => {
  const row = loadOwnedRequest(req, res);
  if (!row) return;
  if (row.kind !== "upload") return res.status(400).json({ error: "This request has no file to download." });
  const u = db.prepare("SELECT * FROM document_request_uploads WHERE request_id = ?").get(row.id);
  if (!u) return res.status(404).json({ error: "No file has been uploaded yet." });

  const ciphertext = fs.readFileSync(path.join(STORAGE_DIR, u.storage_path));
  const plaintext = decryptBuffer(ciphertext, u.encryption_iv, u.encryption_auth_tag);
  res.setHeader("Content-Type", u.mime_type);
  res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(u.original_filename)}"`);
  res.send(plaintext);
});

module.exports = router;
