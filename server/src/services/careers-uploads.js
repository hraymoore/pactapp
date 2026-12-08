// Multer config for careers-page resume uploads (B5) -- PDF only, 5MB
// max, its own directory. Never shared with services/uploads.js (the
// general contract-attachments config) or services/tax-document-
// uploads.js: an applicant's resume is neither a customer's contract
// attachment nor a contractor's tax document, and must never appear in
// either of those.
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");

const RESUME_UPLOAD_DIR = process.env.PACT_RESUME_UPLOAD_DIR || path.join(__dirname, "..", "..", "data", "careers-resumes");
fs.mkdirSync(RESUME_UPLOAD_DIR, { recursive: true });

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB, per B5

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, RESUME_UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, `${crypto.randomBytes(20).toString("hex")}.pdf`),
});

function fileFilter(req, file, cb) {
  if (file.mimetype !== "application/pdf") {
    return cb(new Error("Resume must be a PDF."));
  }
  cb(null, true);
}

const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } });

module.exports = { upload, RESUME_UPLOAD_DIR, MAX_UPLOAD_BYTES };
