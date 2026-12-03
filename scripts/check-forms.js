#!/usr/bin/env node
// Checks every officialUrl in server/data-static/forms.json: requests
// it, records the HTTP status and any revision date it can find on the
// page, and writes a JSON report. Rule 5: runs from one command
// (`node scripts/check-forms.js` from the repo root), is safe to
// schedule weekly, and is strictly read-only — it never edits the
// registry. A human still decides whether a flagged row needs a fix;
// this script only flags.
//
// Exits non-zero if any URL failed, so a weekly cron job can alert on that.
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const FORMS_PATH = path.join(ROOT, "server", "data-static", "forms.json");
const REPORT_DIR = path.join(ROOT, "scripts", "reports");
const TIMEOUT_MS = 15000;

// Best-effort patterns for the "Rev. MM-YYYY" / "Revised Month YYYY" style
// notices IRS/USCIS pages often show. A miss just means revisionHint is
// null — the HTTP status check is the part this script actually relies on.
const REVISION_PATTERNS = [
  /\(Rev\.\s*([A-Za-z0-9\-\/]+)\)/i,
  /Revised\s+([A-Za-z]+\s+\d{4})/i,
  /Rev(?:ision)?\s*[:\-]\s*((?:[A-Za-z]+\.?\s*)?\d{1,2}[\/\-]\d{2,4})/i,
];

function findRevisionHint(html) {
  for (const re of REVISION_PATTERNS) {
    const m = html.match(re);
    if (m) return m[0].trim().slice(0, 80);
  }
  return null;
}

async function checkForm(form) {
  const result = {
    id: form.id,
    name: form.name,
    officialUrl: form.officialUrl,
    httpStatus: null,
    ok: false,
    finalUrl: null,
    lastModifiedHeader: null,
    revisionHint: null,
    error: null,
    checkedAt: new Date().toISOString(),
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(form.officialUrl, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "PactFormsLinkChecker/1.0 (+https://www.pactappstore.com)" },
    });
    result.httpStatus = res.status;
    result.ok = res.status >= 200 && res.status < 400;
    result.finalUrl = res.url || form.officialUrl;
    result.lastModifiedHeader = res.headers.get("last-modified") || null;
    if (result.ok) {
      const html = await res.text();
      result.revisionHint = findRevisionHint(html);
    }
  } catch (err) {
    result.error = err.name === "AbortError" ? `Timed out after ${TIMEOUT_MS}ms` : err.message;
  } finally {
    clearTimeout(timer);
  }
  return result;
}

// Only entries with a real, loadable URL get checked -- Pact's own
// templates (agency: "Pact", action: "template") have no external page to
// verify and were never meant to carry a lastVerified date at all.
async function run() {
  const forms = JSON.parse(fs.readFileSync(FORMS_PATH, "utf8")).filter((f) => f.action !== "template");
  const results = [];

  for (const form of forms) {
    // Sequential, not parallel — polite to the agencies' own servers and
    // keeps console output in a stable, readable order.
    process.stdout.write(`Checking ${form.id} — ${form.officialUrl} ... `);
    const result = await checkForm(form);
    console.log(result.ok ? `OK (${result.httpStatus})` : `FAILED (${result.httpStatus || result.error})`);
    results.push(result);
  }

  const failed = results.filter((r) => !r.ok);
  const report = {
    checkedAt: new Date().toISOString(),
    totalForms: results.length,
    failedCount: failed.length,
    results,
  };

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const reportPath = path.join(REPORT_DIR, `check-forms-${new Date().toISOString().slice(0, 10)}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log(`\n${results.length - failed.length}/${results.length} forms OK. Report written to ${path.relative(ROOT, reportPath)}`);
  if (failed.length > 0) {
    console.log("\nFailed:");
    failed.forEach((r) => console.log(`  - ${r.id}: ${r.officialUrl} — ${r.error || r.httpStatus}`));
    process.exitCode = 1;
  }

  // A report file on Render's web dyno isn't somewhere Ray would ever
  // see it (and server/data-static/ isn't on the persistent disk mount —
  // see forms-registry.js), so the only part of "list them for me" that
  // actually reaches a human on a schedule is this email, reusing the
  // same mailer.js path as every other "something needs your attention"
  // notification in this app (webhook auto-disable, usage anomaly alerts).
  if (failed.length > 0) {
    const { mailerConfigured, sendMail } = require("../server/src/services/mailer");
    const to = process.env.FORMS_CHECK_ALERT_EMAIL;
    if (to && mailerConfigured()) {
      const lines = failed.map((r) => `- ${r.name} (${r.id}): ${r.officialUrl} — ${r.error || `HTTP ${r.httpStatus}`}`);
      sendMail({
        to,
        subject: `Pact: ${failed.length} government form link(s) need a look`,
        text:
          `The weekly forms-link check found ${failed.length} of ${results.length} officialUrl(s) that didn't load:\n\n` +
          lines.join("\n") +
          `\n\nThese stay undated (no "Verified" line shown) until someone checks the form and the description still matches, ` +
          `then updates lastVerified in server/data-static/forms.json.`,
      });
    }
  }

  return { totalForms: results.length, failedCount: failed.length, failed: failed.map((r) => ({ id: r.id, url: r.officialUrl, error: r.error || r.httpStatus })) };
}

module.exports = { run };

if (require.main === module) {
  run().catch((err) => {
    console.error("check-forms.js crashed:", err);
    process.exitCode = 1;
  });
}
