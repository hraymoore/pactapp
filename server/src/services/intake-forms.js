// Client intake forms with conditional branching: a reusable form
// TEMPLATE (fields + a single-level "show this field only if an earlier
// choice-type field equals X" branching rule), built once and sent via
// its own tokenized public link to as many different clients as needed
// — distinct from document_requests, which is one fixed fields_spec sent
// to one recipient and not reused as a template.
const crypto = require("crypto");
const db = require("../db");
const { sendMail } = require("./mailer");
const { fieldEncryptionConfigured, encryptField, decryptField, maskValue } = require("./field-encryption");

const DEFAULT_LINK_DAYS = 14;
const DEFAULT_RETENTION_DAYS = Number(process.env.INTAKE_FORM_DEFAULT_RETENTION_DAYS || 90);
const FIELD_TYPES = ["text", "textarea", "select", "radio", "checkbox", "date"];
// Branching off a free-text/date answer is brittle (any typo breaks the
// rule) — only choice-type fields, with a closed set of possible values,
// can be the condition another field branches on.
const BRANCHABLE_TYPES = ["select", "radio", "checkbox"];

function publicUrl() {
  return process.env.PUBLIC_URL || "https://www.pactappstore.com";
}

function slugify(label, index) {
  const base = String(label || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base || `field_${index}`;
}

function parseOptions(raw) {
  // Builder UI sends a comma-separated list; each option's stored value
  // and displayed label are the same string, which keeps both the
  // builder and the show_if value-picker a plain list of strings
  // instead of needing separate value/label editing.
  if (Array.isArray(raw)) return raw.map((s) => String(s).trim()).filter(Boolean);
  return String(raw || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// Field definitions are the source of truth — validated and normalized
// here, never trusted as-is from the client. Keys are auto-slugified
// from the label (deduplicated by appending the position) so the
// builder UI never has to ask someone to type a programmatic key.
function normalizeFields(rawFields) {
  if (!Array.isArray(rawFields) || rawFields.length === 0) {
    const err = new Error("A form needs at least one field.");
    err.status = 400;
    throw err;
  }
  const seenKeys = new Set();
  const normalized = rawFields.map((raw, i) => {
    const label = String(raw.label || "").trim();
    if (!label) {
      const err = new Error(`Field ${i + 1} needs a label.`);
      err.status = 400;
      throw err;
    }
    const fieldType = FIELD_TYPES.includes(raw.fieldType) ? raw.fieldType : "text";
    let options = [];
    if (fieldType === "select" || fieldType === "radio") {
      options = parseOptions(raw.options);
      if (options.length < 2) {
        const err = new Error(`Field "${label}" needs at least two options.`);
        err.status = 400;
        throw err;
      }
    } else if (fieldType === "checkbox") {
      options = ["Yes", "No"];
    }
    let key = slugify(raw.key || label, i);
    while (seenKeys.has(key)) key = `${key}_${i}`;
    seenKeys.add(key);
    return {
      key,
      label,
      fieldType,
      options,
      required: !!raw.required,
      sensitive: !!raw.sensitive,
      showIfFieldKey: null, // resolved in a second pass once every key is known
      showIfValue: raw.showIfValue ? String(raw.showIfValue).trim() : null,
      _rawShowIfRef: raw.showIfFieldIndex,
    };
  });

  normalized.forEach((f, i) => {
    if (f._rawShowIfRef === undefined || f._rawShowIfRef === null || f._rawShowIfRef === "") return;
    const refIndex = Number(f._rawShowIfRef);
    if (!Number.isInteger(refIndex) || refIndex < 0 || refIndex >= i) {
      const err = new Error(`Field "${f.label}"'s conditional rule must reference an earlier field.`);
      err.status = 400;
      throw err;
    }
    const ref = normalized[refIndex];
    if (!BRANCHABLE_TYPES.includes(ref.fieldType)) {
      const err = new Error(`Field "${f.label}" can only branch on a dropdown, multiple-choice, or yes/no field.`);
      err.status = 400;
      throw err;
    }
    if (!f.showIfValue) {
      const err = new Error(`Field "${f.label}"'s conditional rule needs a value to match.`);
      err.status = 400;
      throw err;
    }
    f.showIfFieldKey = ref.key;
  });
  normalized.forEach((f) => delete f._rawShowIfRef);
  return normalized;
}

function fieldsForForm(formId) {
  return db.prepare("SELECT * FROM intake_form_fields WHERE form_id = ? ORDER BY position ASC, id ASC").all(formId).map((f) => ({
    ...f,
    options: f.options ? JSON.parse(f.options) : [],
    required: !!f.required,
    sensitive: !!f.sensitive,
  }));
}

function getForm(id) {
  return db.prepare("SELECT * FROM intake_forms WHERE id = ?").get(id);
}

function getFormWithFields(id) {
  const form = getForm(id);
  if (!form) return null;
  return { ...form, fields: fieldsForForm(id) };
}

function listFormsForOwner(ownerId) {
  const forms = db.prepare("SELECT * FROM intake_forms WHERE owner_id = ? ORDER BY created_at DESC").all(ownerId);
  const linkCount = db.prepare("SELECT COUNT(*) AS n FROM intake_form_links WHERE form_id = ?");
  const fieldCount = db.prepare("SELECT COUNT(*) AS n FROM intake_form_fields WHERE form_id = ?");
  return forms.map((f) => ({
    ...f,
    linkCount: linkCount.get(f.id).n,
    fieldCount: fieldCount.get(f.id).n,
  }));
}

function writeFields(formId, fields) {
  db.prepare("DELETE FROM intake_form_fields WHERE form_id = ?").run(formId);
  const insert = db.prepare(
    "INSERT INTO intake_form_fields (form_id, position, field_key, label, field_type, options, required, sensitive, show_if_field_key, show_if_value) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  fields.forEach((f, i) => {
    insert.run(
      formId,
      i,
      f.key,
      f.label,
      f.fieldType,
      f.options.length ? JSON.stringify(f.options) : null,
      f.required ? 1 : 0,
      f.sensitive ? 1 : 0,
      f.showIfFieldKey,
      f.showIfValue
    );
  });
}

function createForm(ownerId, organizationId, input) {
  const title = String(input.title || "").trim();
  if (!title) {
    const err = new Error("Give this form a title.");
    err.status = 400;
    throw err;
  }
  const fields = normalizeFields(input.fields);
  const retentionDays = Number(input.retentionDays) || DEFAULT_RETENTION_DAYS;

  const info = db
    .prepare("INSERT INTO intake_forms (owner_id, organization_id, title, description, retention_days) VALUES (?, ?, ?, ?, ?)")
    .run(ownerId, organizationId || null, title, input.description ? String(input.description).trim() : null, retentionDays);
  const formId = info.lastInsertRowid;
  writeFields(formId, fields);
  return getFormWithFields(formId);
}

function updateForm(form, input) {
  const title = String(input.title || "").trim();
  if (!title) {
    const err = new Error("Give this form a title.");
    err.status = 400;
    throw err;
  }
  const fields = normalizeFields(input.fields);
  const retentionDays = Number(input.retentionDays) || DEFAULT_RETENTION_DAYS;

  db.prepare("UPDATE intake_forms SET title = ?, description = ?, retention_days = ?, updated_at = datetime('now') WHERE id = ?").run(
    title,
    input.description ? String(input.description).trim() : null,
    retentionDays,
    form.id
  );
  writeFields(form.id, fields);
  return getFormWithFields(form.id);
}

function deleteForm(form) {
  db.prepare("DELETE FROM intake_forms WHERE id = ?").run(form.id);
}

function linksForForm(formId) {
  return db.prepare("SELECT * FROM intake_form_links WHERE form_id = ? ORDER BY created_at DESC").all(formId).map((l) => ({ ...l, status: effectiveLinkStatus(l) }));
}

function effectiveLinkStatus(link) {
  if ((link.status === "pending" || link.status === "opened") && new Date(link.expires_at).getTime() < Date.now()) {
    return "expired";
  }
  return link.status;
}

function sendFormToClient(form, actingUser, input, req) {
  const recipientName = String(input.recipientName || "").trim();
  const recipientEmail = String(input.recipientEmail || "").trim().toLowerCase();
  if (!recipientName || !recipientEmail) {
    const err = new Error("The client's name and email are required.");
    err.status = 400;
    throw err;
  }
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + DEFAULT_LINK_DAYS * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    "INSERT INTO intake_form_links (form_id, token, recipient_name, recipient_email, expires_at) VALUES (?, ?, ?, ?, ?)"
  ).run(form.id, token, recipientName, recipientEmail, expiresAt);

  const base = req ? `${req.protocol}://${req.get("host")}` : publicUrl();
  const link = `${base}/intake-form.html?token=${token}`;
  const mailResult = sendMail({
    to: recipientEmail,
    subject: `${actingUser.name} sent you a form to fill out: ${form.title}`,
    text: `${actingUser.name} asked you to fill out "${form.title}" on Pact.\n\nOpen it here: ${link}`,
  });
  return { link, emailSent: mailResult.sent, emailNote: mailResult.note };
}

function revokeLink(link) {
  if (link.status !== "pending" && link.status !== "opened") {
    const err = new Error("Only a form that's awaiting a response can be revoked.");
    err.status = 409;
    throw err;
  }
  db.prepare("UPDATE intake_form_links SET status = 'revoked' WHERE id = ?").run(link.id);
}

// Only fields currently visible under the branching rules are rendered —
// a field whose show_if condition isn't met from the given answers is
// skipped from validation and never shown to the public preview/submit
// path, matching the public page's own live show/hide logic exactly so
// the two can't disagree about what was actually asked.
function visibleFields(fields, answers) {
  return fields.filter((f) => {
    if (!f.show_if_field_key) return true;
    return String(answers[f.show_if_field_key] || "") === f.show_if_value;
  });
}

function getLinkByToken(token) {
  const link = db.prepare("SELECT * FROM intake_form_links WHERE token = ?").get(token);
  if (!link) return null;
  const status = effectiveLinkStatus(link);
  if (status === "pending") {
    db.prepare("UPDATE intake_form_links SET status = 'opened', opened_at = datetime('now') WHERE id = ?").run(link.id);
    return { ...link, status: "opened" };
  }
  return { ...link, status };
}

function answersForLink(linkId) {
  return db.prepare("SELECT * FROM intake_form_answers WHERE link_id = ?").all(linkId);
}

function submitAnswers(link, rawAnswers) {
  const status = effectiveLinkStatus(link);
  if (status !== "pending" && status !== "opened") {
    const err = new Error(status === "expired" ? "This form link has expired." : `This form has already been ${status}.`);
    err.status = 409;
    throw err;
  }
  const form = getForm(link.form_id);
  const fields = fieldsForForm(link.form_id);
  const answers = {};
  Object.keys(rawAnswers || {}).forEach((k) => (answers[k] = String(rawAnswers[k] ?? "").trim()));

  const visible = visibleFields(fields, answers);
  for (const f of visible) {
    if (f.required && !answers[f.field_key]) {
      const err = new Error(`"${f.label}" is required.`);
      err.status = 400;
      throw err;
    }
    if ((f.field_type === "select" || f.field_type === "radio") && answers[f.field_key] && !f.options.includes(answers[f.field_key])) {
      const err = new Error(`"${f.label}" has an invalid selection.`);
      err.status = 400;
      throw err;
    }
    if (f.field_type === "checkbox" && answers[f.field_key] && !["Yes", "No"].includes(answers[f.field_key])) {
      const err = new Error(`"${f.label}" must be Yes or No.`);
      err.status = 400;
      throw err;
    }
  }

  if (visible.some((f) => answers[f.field_key]) && !fieldEncryptionConfigured()) {
    const err = new Error("Field encryption isn't configured — this form can't accept a submission right now.");
    err.status = 501;
    throw err;
  }

  db.prepare("DELETE FROM intake_form_answers WHERE link_id = ?").run(link.id);
  const insert = db.prepare("INSERT INTO intake_form_answers (link_id, field_key, encrypted_value) VALUES (?, ?, ?)");
  // Only the fields actually visible at submit time are stored — an
  // answer typed into a field that got hidden again by a later change
  // is discarded, same as the public page's own rendering would show.
  for (const f of visible) {
    if (answers[f.field_key]) insert.run(link.id, f.field_key, encryptField(answers[f.field_key]));
  }

  const purgeAfter = new Date(Date.now() + form.retention_days * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("UPDATE intake_form_links SET status = 'submitted', submitted_at = datetime('now'), purge_after = ? WHERE id = ?").run(
    purgeAfter,
    link.id
  );

  const owner = db.prepare("SELECT * FROM users WHERE id = ?").get(form.owner_id);
  sendMail({
    to: owner.email,
    subject: `Form submitted: ${form.title}`,
    text: `${link.recipient_name} <${link.recipient_email}> submitted "${form.title}". Open it on Pact to review the answers.`,
  });
}

// Decrypts every answer for display — non-sensitive fields come back as
// plaintext, sensitive ones masked. Full plaintext of a sensitive answer
// never leaves this function except through revealAnswer below, which is
// the one logged path.
function answersForDisplay(link) {
  const fields = fieldsForForm(link.form_id);
  const rows = answersForLink(link.id);
  const byFieldKey = {};
  rows.forEach((r) => (byFieldKey[r.field_key] = r.encrypted_value));

  return fields.map((f) => {
    const encrypted = byFieldKey[f.field_key];
    const submitted = !!encrypted;
    let value = null;
    if (submitted && !f.sensitive) value = decryptField(encrypted);
    else if (submitted && f.sensitive) value = maskValue(decryptField(encrypted));
    return { key: f.field_key, label: f.label, fieldType: f.field_type, sensitive: f.sensitive, submitted, value };
  });
}

// The only place a sensitive answer is ever decrypted to its real value
// after submission — every call is logged (field-level PII rule: log
// every view), mirroring document_request_views exactly: who/what/when,
// never the value itself.
function revealAnswer(link, fieldKey, viewerUserId) {
  const row = db.prepare("SELECT * FROM intake_form_answers WHERE link_id = ? AND field_key = ?").get(link.id, fieldKey);
  if (!row || !row.encrypted_value) {
    const err = new Error("This field hasn't been submitted.");
    err.status = 404;
    throw err;
  }
  const value = decryptField(row.encrypted_value);
  db.prepare("INSERT INTO intake_form_answer_views (link_id, viewer_user_id, field_key) VALUES (?, ?, ?)").run(link.id, viewerUserId, fieldKey);
  return value;
}

// Retention enforcement that document_requests' own purge_after column
// never got wired up to (nothing sweeps it today) — this sweep is new,
// specific to intake forms, and is what actually deletes answers once a
// link's retention window has passed.
function purgeExpiredAnswers() {
  const due = db.prepare("SELECT * FROM intake_form_links WHERE purge_after IS NOT NULL AND purged_at IS NULL AND purge_after <= datetime('now')").all();
  for (const link of due) {
    db.prepare("DELETE FROM intake_form_answers WHERE link_id = ?").run(link.id);
    db.prepare("UPDATE intake_form_links SET purged_at = datetime('now') WHERE id = ?").run(link.id);
  }
  return { purged: due.length };
}

module.exports = {
  FIELD_TYPES,
  BRANCHABLE_TYPES,
  createForm,
  getForm,
  getFormWithFields,
  listFormsForOwner,
  updateForm,
  deleteForm,
  linksForForm,
  sendFormToClient,
  revokeLink,
  getLinkByToken,
  fieldsForForm,
  visibleFields,
  submitAnswers,
  answersForDisplay,
  revealAnswer,
  purgeExpiredAnswers,
  effectiveLinkStatus,
};
