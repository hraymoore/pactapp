// Loads the recurring compliance-deadline registry from
// server/data-static/compliance-deadlines.json — the single source of
// truth, same "data file, not hard-coded" pattern as forms-registry.js
// and packets-registry.js. This module is a thin read layer: it never
// writes to the file.
//
// Deliberately NOT under server/data/ — see forms-registry.js's comment
// on why (that path is Render's mounted persistent disk, which starts
// empty and never contains whatever was baked into the deployed image).
const fs = require("fs");
const path = require("path");

const DEADLINES_PATH = path.join(__dirname, "..", "data-static", "compliance-deadlines.json");

function loadDeadlines() {
  const raw = fs.readFileSync(DEADLINES_PATH, "utf8");
  return JSON.parse(raw);
}

function getAllDeadlines() {
  return loadDeadlines();
}

function getDeadlinesByFormId(formId) {
  return loadDeadlines().filter((d) => d.relatedFormId === formId);
}

// Every deadline here recurs on the same month/day each year (quarterly
// obligations are modeled as four separate entries, one per quarter,
// rather than a "recurrence type" field — simpler to compute and to
// read in the data file). Returns the next occurrence on or after
// `from` (a Date), as YYYY-MM-DD: this year's date if it hasn't passed
// yet, otherwise next year's.
function nextOccurrence({ month, day }, from = new Date()) {
  const todayUTC = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  let year = todayUTC.getUTCFullYear();
  let candidate = new Date(Date.UTC(year, month - 1, day));
  if (candidate.getTime() < todayUTC.getTime()) {
    year += 1;
    candidate = new Date(Date.UTC(year, month - 1, day));
  }
  return candidate.toISOString().slice(0, 10);
}

module.exports = { getAllDeadlines, getDeadlinesByFormId, nextOccurrence };
