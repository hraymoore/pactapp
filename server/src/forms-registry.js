// Loads the government/tax forms registry from server/data-static/
// forms.json — the single source of truth per the forms-registry rules.
// This module is a thin read layer: it never writes to the file. See
// scripts/check-forms.js (repo root) for the separate, automated "does
// the URL still load" check, which writes its own report rather than
// editing this registry.
//
// Deliberately NOT under server/data/ — that path is Render's mounted
// persistent disk (also where pact.sqlite and uploaded files live), and
// a disk mount starts empty and never gets anything baked into the
// deployed image, so a git-tracked read-only file placed there is
// invisible at runtime (confirmed in production: ENOENT on this exact
// file, which is why the forms/packets pages came back empty).
const fs = require("fs");
const path = require("path");

const FORMS_PATH = path.join(__dirname, "..", "data-static", "forms.json");

function loadForms() {
  const raw = fs.readFileSync(FORMS_PATH, "utf8");
  return JSON.parse(raw);
}

function getAllForms() {
  return loadForms();
}

function getFormById(id) {
  return loadForms().find((f) => f.id === id) || null;
}

function getAgencies() {
  return [...new Set(loadForms().map((f) => f.agency))].sort();
}

function getCategories() {
  return [...new Set(loadForms().map((f) => f.category))].sort();
}

function searchForms({ q, agency, category } = {}) {
  let forms = loadForms();
  if (agency && agency !== "All") forms = forms.filter((f) => f.agency === agency);
  if (category && category !== "All") forms = forms.filter((f) => f.category === category);
  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    forms = forms.filter((f) =>
      [f.name, f.category, f.shortDescription, f.notes || ""].some((s) => s.toLowerCase().includes(needle))
    );
  }
  return forms.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

module.exports = { loadForms, getAllForms, getFormById, getAgencies, getCategories, searchForms };
