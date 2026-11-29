// Scheduled job (same indirection as send-expiration-reminders.js — see
// its bottom comment): permanently deletes a submitted intake form's
// encrypted answers once that link's retention window (set per-form,
// counted from submission) has passed. Run in-process via POST
// /api/internal/run-intake-form-purge, not directly on a Render Cron Job
// (no access to the real database there).
const { purgeExpiredAnswers } = require("../src/services/intake-forms");

function run() {
  const { purged } = purgeExpiredAnswers();
  console.log(purged > 0 ? `[pact] Purged answers for ${purged} intake form link(s) past their retention window.` : "[pact] No intake form answers due for purge.");
  return { purged };
}

module.exports = { run };

if (require.main === module) {
  require("dotenv").config();
  run();
}
