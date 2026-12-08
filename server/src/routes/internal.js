const express = require("express");
const router = express.Router();

router.use(express.json());

// Guards both endpoints below with a shared secret rather than a normal
// user session — these are triggered by an external Render Cron Job
// (scripts/ping-*-reminders.js), which has no Pact login of its own, only
// this header. INTERNAL_JOB_SECRET must be set to the same value here and
// on each cron job's environment; unset, both routes fail closed.
function requireInternalSecret(req, res, next) {
  const expected = process.env.INTERNAL_JOB_SECRET;
  if (!expected) return res.status(501).json({ error: "INTERNAL_JOB_SECRET is not configured." });
  if (req.headers["x-internal-secret"] !== expected) {
    return res.status(403).json({ error: "Invalid or missing internal secret." });
  }
  next();
}

// Runs the same reminder logic as `npm run reminders`/`npm run annual-
// pass-reminders`, but in-process inside the always-running web service —
// which is what actually has access to the production database. See the
// note at the bottom of each script for why this indirection exists.
router.post("/run-expiration-reminders", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-expiration-reminders");
  res.json({ ok: true, ...run() });
});

router.post("/run-annual-pass-reminders", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-annual-pass-reminders");
  res.json({ ok: true, ...run() });
});

router.post("/run-archive-purge", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-archive-purge");
  res.json({ ok: true, ...run() });
});

router.post("/run-compliance-reminders", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-compliance-reminders");
  res.json({ ok: true, ...run() });
});

router.post("/run-signing-reminders", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-signing-reminders");
  res.json({ ok: true, ...run() });
});

router.post("/run-seat-expiry-reminders", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-seat-expiry-reminders");
  res.json({ ok: true, ...run() });
});

router.post("/run-careers-application-purge", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-careers-application-purge");
  res.json({ ok: true, ...run() });
});

// Unlike the other jobs here, this one is async (it calls out to Stripe
// per due contract), so the route awaits it rather than calling run()
// synchronously.
router.post("/run-recurring-billing", requireInternalSecret, async (req, res) => {
  const { run } = require("../../scripts/send-recurring-billing");
  res.json({ ok: true, ...(await run()) });
});

router.post("/run-intake-form-purge", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-intake-form-purge");
  res.json({ ok: true, ...run() });
});

router.post("/run-ownership-transfers", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-ownership-transfers");
  res.json({ ok: true, ...run() });
});

// Async like run-recurring-billing above — each due delivery is a real
// network call to a third party.
router.post("/run-webhook-deliveries", requireInternalSecret, async (req, res) => {
  const { run } = require("../../scripts/send-webhook-deliveries");
  res.json({ ok: true, ...(await run()) });
});

router.post("/run-audit-log-purge", requireInternalSecret, (req, res) => {
  const { run } = require("../../scripts/send-audit-log-purge");
  res.json({ ok: true, ...run() });
});

// check-forms.js lives at the repo root (not server/scripts/ like every
// other job here) since the brief names it to be run directly as
// `node scripts/check-forms.js` from the repo root, independent of the
// server. Each check is a real network call to an external agency site,
// so this is async like the webhook/billing jobs above.
router.post("/run-check-forms", requireInternalSecret, async (req, res) => {
  const { run } = require("../../../scripts/check-forms");
  res.json({ ok: true, ...(await run()) });
});

module.exports = router;
