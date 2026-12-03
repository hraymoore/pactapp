// Scheduled job: enforces the brief's "1yr retention" for org_audit_log
// and the api_usage_daily rows that back the usage dashboard. Purging
// org_audit_log doesn't break the hash chain for rows that remain —
// services/enterprise-org.js's verifyOrgAuditLog treats the oldest
// SURVIVING row's prev_hash as the start of a new, equally valid
// verification run (see its own comment for why).
const db = require("../src/db");

const RETENTION_DAYS = 365;

function run() {
  const auditLogResult = db.prepare(`DELETE FROM org_audit_log WHERE created_at < datetime('now', ?)`).run(`-${RETENTION_DAYS} days`);
  const usageResult = db.prepare(`DELETE FROM api_usage_daily WHERE date < date('now', ?)`).run(`-${RETENTION_DAYS} days`);
  console.log(`[pact] Purged ${auditLogResult.changes} audit log entr(ies) and ${usageResult.changes} usage row(s) older than ${RETENTION_DAYS} days.`);
  return { auditLogPurged: auditLogResult.changes, usagePurged: usageResult.changes };
}

module.exports = { run };

if (require.main === module) {
  require("dotenv").config();
  run();
}
