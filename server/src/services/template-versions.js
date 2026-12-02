// Version history for an org's own custom templates (API-created
// only — the built-in library is read-only through the API and has no
// history of its own here). Mirrors services/versions.js's contract
// pattern exactly: snapshot the body right before it's overwritten.
const db = require("../db");

function snapshotTemplateVersion(templateId, version, body, actor) {
  db.prepare(
    `INSERT INTO template_versions (template_id, version, body, saved_by_name, saved_by_email) VALUES (?, ?, ?, ?, ?)`
  ).run(templateId, version, body, (actor && actor.name) || null, (actor && actor.email) || null);
}

function listTemplateVersions(templateId) {
  return db
    .prepare(`SELECT id, version, saved_by_name, saved_by_email, created_at FROM template_versions WHERE template_id = ? ORDER BY version DESC`)
    .all(templateId);
}

module.exports = { snapshotTemplateVersion, listTemplateVersions };
