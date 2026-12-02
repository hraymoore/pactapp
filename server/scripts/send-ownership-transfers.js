// Scheduled job (same indirection as send-expiration-reminders.js — see
// its bottom comment): finalizes any pending ownership transfer whose
// 24-hour cooldown has elapsed. Also run lazily whenever an org is read
// (see routes/organizations.js's GET /:id), so a transfer still
// completes correctly even if this never ran — this cron is what makes
// it happen close to on time rather than only "whenever someone next
// opens the page."
const { finalizeDueOwnershipTransfers } = require("../src/services/enterprise-org");

function run() {
  const { finalized } = finalizeDueOwnershipTransfers();
  console.log(finalized > 0 ? `[pact] Finalized ${finalized} ownership transfer(s) past their cooldown.` : "[pact] No ownership transfers due.");
  return { finalized };
}

module.exports = { run };

if (require.main === module) {
  require("dotenv").config();
  run();
}
