// Not a standalone script when run in production — see the note at the
// bottom of this file for why. For a scheduled job to run daily. The real
// logic — finding every recurring contract whose next billing cycle is
// due and requesting payment for it, exactly the way a payee's manual
// "Request Payment" click does — lives in services/recurring-billing.js's
// runRecurringBillingSweep, which this just calls.
const { runRecurringBillingSweep } = require("../src/services/recurring-billing");

async function run() {
  const { requested, skipped } = await runRecurringBillingSweep();
  if (requested === 0 && skipped.length === 0) console.log("[pact] No recurring contracts are due for a billing cycle.");
  return { requested, skipped: skipped.length };
}

module.exports = { run };

// Render Cron Jobs run as their own separate service with no access to
// the web service's persistent disk (and therefore no access to the real
// production database) — running this file directly there would silently
// operate on an empty, throwaway database. In production this is invoked
// in-process, with real DB access, via POST /api/internal/run-recurring-
// billing (routes/internal.js) — see scripts/ping-recurring-billing.js,
// which is what's actually scheduled on Render. Running this file directly
// still works for local development, where the DB really is on disk right
// next to it.
if (require.main === module) {
  require("dotenv").config();
  run().then((result) => console.log("[pact]", JSON.stringify(result)));
}
