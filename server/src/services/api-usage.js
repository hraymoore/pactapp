// Usage dashboard + anomaly alerting for the Enterprise API, brief
// Phase 6. Request-volume tracking at the auth layer (see
// middleware/api-auth.js's requireApiKey, the only call site) — a
// proxy for "usage," not a full per-route analytics log, kept as one
// row per (org, day, environment) so it never needs its own pruning
// job beyond the same 1-year retention as org_audit_log
// (scripts/send-audit-log-purge.js handles both tables).
const db = require("../db");
const { mailerConfigured, sendMail } = require("./mailer");
const { logOrgAudit } = require("./enterprise-org");

// A simple, explainable rule rather than real anomaly detection: a day
// with enough volume to be meaningful AND a majority-failing error
// rate is worth a human looking at. More sophisticated detection
// (volume spikes against a rolling baseline, per-key behavior,
// unusual source IPs) is real future work, not attempted here.
const ANOMALY_MIN_REQUESTS = 20;
const ANOMALY_ERROR_RATE = 0.5;

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function recordApiUsage(organizationId, environment, isError) {
  if (!organizationId) return;
  const date = todayStr();
  db.prepare(
    `INSERT INTO api_usage_daily (organization_id, date, environment, request_count, error_count)
     VALUES (?, ?, ?, 1, ?)
     ON CONFLICT(organization_id, date, environment) DO UPDATE SET
       request_count = request_count + 1,
       error_count = error_count + excluded.error_count`
  ).run(organizationId, date, environment, isError ? 1 : 0);
  checkAnomaly(organizationId, environment, date);
}

// Debounced to once per (org, day, environment) via alert_sent_at —
// without it, every single request past the threshold on a bad day
// would otherwise re-trigger an email.
function checkAnomaly(organizationId, environment, date) {
  const row = db.prepare(`SELECT * FROM api_usage_daily WHERE organization_id = ? AND date = ? AND environment = ?`).get(organizationId, date, environment);
  if (!row || row.alert_sent_at) return;
  if (row.request_count < ANOMALY_MIN_REQUESTS) return;
  const errorRate = row.error_count / row.request_count;
  if (errorRate < ANOMALY_ERROR_RATE) return;

  db.prepare(`UPDATE api_usage_daily SET alert_sent_at = datetime('now') WHERE id = ?`).run(row.id);
  const pct = Math.round(errorRate * 100);
  logOrgAudit({
    organizationId,
    action: "api_usage.anomaly_detected",
    detail: `${row.error_count}/${row.request_count} requests (${pct}%) failed today on the ${environment} API — above the ${Math.round(ANOMALY_ERROR_RATE * 100)}% alert threshold.`,
  });
  if (!mailerConfigured()) return;
  const admins = db
    .prepare(`SELECT u.email FROM organization_members m JOIN users u ON u.id = m.user_id WHERE m.organization_id = ? AND m.role IN ('owner', 'admin') AND m.status != 'removed'`)
    .all(organizationId);
  const text = `Your organization's ${environment} API traffic today is failing at an unusually high rate: ${row.error_count} of ${row.request_count} requests (${pct}%). Check your integration and the delivery/usage logs in Settings > Developers & Integrations.`;
  for (const admin of admins) sendMail({ to: admin.email, subject: "Unusual API error rate detected", text });
}

// Daily buckets for the last N days, summed across environments (the
// dashboard shows one combined trend; live vs. test is already broken
// out everywhere else in this UI). Days with no traffic are omitted —
// the caller fills gaps if it wants a continuous axis.
function getUsageSummary(organizationId, days = 14) {
  return db
    .prepare(
      `SELECT date, SUM(request_count) as requests, SUM(error_count) as errors
       FROM api_usage_daily
       WHERE organization_id = ? AND date >= date('now', ?)
       GROUP BY date ORDER BY date ASC`
    )
    .all(organizationId, `-${days} days`);
}

module.exports = { recordApiUsage, getUsageSummary, ANOMALY_MIN_REQUESTS, ANOMALY_ERROR_RATE };
