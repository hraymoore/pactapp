// Backend for the careers-page application/interest form (B5). Public and
// unauthenticated by design -- an applicant usually has no Pact account.
// No CAPTCHA/reCAPTCHA keys exist anywhere in this app's config, so bot
// defense here is a honeypot field plus the rate limiter on the route.
const fs = require("fs");
const path = require("path");
const db = require("../db");
const { sendMail, mailerConfigured } = require("./mailer");
const { RESUME_UPLOAD_DIR } = require("./careers-uploads");

const NAME_MAX_LENGTH = 200;
const NOTE_MAX_LENGTH = 2000;
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_FORMAT = /^https?:\/\/\S+$/i;

// The brief's exact required auto-reply text (B5) -- do not reword.
const AUTO_REPLY_TEXT = "Thanks — we review every submission. We'll reach out when a role opens or a project fits.";

// careers@pactappstore.com doesn't exist yet -- notifications fall back to
// support@, which does. Set CAREERS_NOTIFY_EMAIL once careers@ is live.
const NOTIFY_EMAIL = process.env.CAREERS_NOTIFY_EMAIL || "support@pactappstore.com";

function unlinkQuietly(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {});
}

// honeypot non-empty => treat the caller as a bot: report success to the
// request as usual (so an automated filler sees nothing wrong), but never
// store the submission, never email anyone, and discard any resume file
// without reading or validating anything else about the body.
function submitApplication({ roleSlug, name, email, portfolioUrl, note, consent, honeypot, resumeFile }) {
  if (honeypot) {
    unlinkQuietly(resumeFile && resumeFile.path);
    return { ok: true, filtered: true };
  }

  const fail = (message) => {
    unlinkQuietly(resumeFile && resumeFile.path);
    const err = new Error(message);
    err.status = 400;
    throw err;
  };

  const trimmedRole = String(roleSlug || "").trim();
  const trimmedName = String(name || "").trim();
  const trimmedEmail = String(email || "").trim().toLowerCase();
  const trimmedPortfolio = portfolioUrl ? String(portfolioUrl).trim() : "";
  const trimmedNote = note ? String(note).trim() : "";

  if (!trimmedRole) fail("Pick a role.");
  if (!trimmedName) fail("Name is required.");
  if (trimmedName.length > NAME_MAX_LENGTH) fail(`Name must be ${NAME_MAX_LENGTH} characters or fewer.`);
  if (!EMAIL_FORMAT.test(trimmedEmail)) fail("Enter a valid email address.");
  if (trimmedPortfolio && !URL_FORMAT.test(trimmedPortfolio)) fail("Portfolio link must be a valid http(s) URL.");
  if (trimmedNote.length > NOTE_MAX_LENGTH) fail(`Note must be ${NOTE_MAX_LENGTH} characters or fewer.`);
  // Exact consent checkbox text lives on the page itself (careers.html) —
  // this only enforces that it was actually checked.
  if (consent !== true && consent !== "true" && consent !== "on") {
    fail("You must agree to how Pact stores your application information before submitting.");
  }

  const result = db
    .prepare(
      `INSERT INTO careers_applications
         (role_slug, name, email, portfolio_url, note, resume_original_filename, resume_mime_type, resume_size_bytes, resume_storage_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      trimmedRole,
      trimmedName,
      trimmedEmail,
      trimmedPortfolio || null,
      trimmedNote || null,
      resumeFile ? resumeFile.originalname : null,
      resumeFile ? resumeFile.mimetype : null,
      resumeFile ? resumeFile.size : null,
      resumeFile ? resumeFile.filename : null
    );

  const adminText =
    `New careers application for "${trimmedRole}":\n\n` +
    `Name: ${trimmedName}\n` +
    `Email: ${trimmedEmail}\n` +
    `Portfolio: ${trimmedPortfolio || "(none)"}\n` +
    `Resume: ${resumeFile ? resumeFile.originalname : "(none attached)"}\n` +
    `Note: ${trimmedNote || "(none)"}\n\n` +
    (NOTIFY_EMAIL === "support@pactappstore.com"
      ? "(Sent to support@ because careers@pactappstore.com isn't set up yet.)"
      : "");
  sendMail({ to: NOTIFY_EMAIL, subject: `Pact careers: new application — ${trimmedRole}`, text: adminText });
  sendMail({ to: trimmedEmail, subject: "Thanks for your interest in Pact", text: AUTO_REPLY_TEXT });

  if (!mailerConfigured()) {
    console.log(`[pact] (SMTP not configured) Would notify ${NOTIFY_EMAIL} and auto-reply to ${trimmedEmail} for a "${trimmedRole}" application.`);
  }

  return { ok: true, id: Number(result.lastInsertRowid) };
}

// Deletion requests are honored outright (full row + resume removed, not
// just the resume) since the person asked to be forgotten entirely, not
// just to have their resume dropped. The 12-month policy below is softer:
// it only drops the resume file for an applicant who was never selected,
// per B5/B6 ("delete unselected applicants' resumes after 12 months").
function purgeDueApplications() {
  let deletedForRequest = 0;
  let resumesPurged = 0;

  const requested = db.prepare(`SELECT * FROM careers_applications WHERE deletion_requested_at IS NOT NULL`).all();
  for (const row of requested) {
    unlinkQuietly(row.resume_storage_path && path.join(RESUME_UPLOAD_DIR, row.resume_storage_path));
    db.prepare(`DELETE FROM careers_applications WHERE id = ?`).run(row.id);
    deletedForRequest++;
  }

  const stale = db
    .prepare(
      `SELECT * FROM careers_applications
       WHERE status != 'selected' AND resume_storage_path IS NOT NULL
         AND date(created_at) <= date('now', '-12 months')`
    )
    .all();
  for (const row of stale) {
    unlinkQuietly(path.join(RESUME_UPLOAD_DIR, row.resume_storage_path));
    db.prepare(
      `UPDATE careers_applications
       SET resume_storage_path = NULL, resume_original_filename = NULL, resume_mime_type = NULL, resume_size_bytes = NULL
       WHERE id = ?`
    ).run(row.id);
    resumesPurged++;
  }

  return { deletedForRequest, resumesPurged };
}

module.exports = { submitApplication, purgeDueApplications, AUTO_REPLY_TEXT, NOTIFY_EMAIL };
