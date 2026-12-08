// Multer config for W-9s, deliberately separate from services/uploads.js
// (the general contract-attachments config): its own directory, outside
// the general uploads tree, so a bug or a future "serve any upload by id"
// endpoint can never accidentally hand a W-9 to someone who only has
// access to the shared contract archive. See routes/tax-documents.js for
// the Owner/Billing-only access check.
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");

const TAX_DOCUMENT_UPLOAD_DIR = process.env.PACT_TAX_DOCUMENT_UPLOAD_DIR || path.join(__dirname, "..", "..", "data", "tax-documents");
fs.mkdirSync(TAX_DOCUMENT_UPLOAD_DIR, { recursive: true });

// A W-9 is typically a scanned/signed PDF or a photo of a signed paper
// form -- no Word/text types, unlike the general attachments config.
const ALLOWED_MIME_TYPES = new Set(["application/pdf", "image/png", "image/jpeg"]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, TAX_DOCUMENT_UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).slice(0, 10);
    cb(null, `${crypto.randomBytes(20).toString("hex")}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(new Error("Upload a PDF, PNG, or JPEG of the signed W-9."));
  }
  cb(null, true);
}

const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_UPLOAD_BYTES } });

module.exports = { upload, TAX_DOCUMENT_UPLOAD_DIR, MAX_UPLOAD_BYTES };
