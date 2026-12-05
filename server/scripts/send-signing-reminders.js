// Not a standalone script when run in production — see the note at the
// bottom of this file. Sends a nudge to any unsigned counterparty whose
// contract has crossed one of its configured reminder-day thresholds
// since being sent. The real logic lives in
// services/signing-reminders.js's runSigningReminderSweep, which this
// just calls.
const { runSigningReminderSweep } = require("../src/services/signing-reminders");

function run() {
  const { sent } = runSigningReminderSweep();
  if (sent === 0) console.log("[pact] No contracts due for a signing reminder.");
  return { sent };
}

module.exports = { run };

// Render Cron Jobs run as their own separate service with no access to
// the web service's persistent disk (and therefore no access to the real
// production database) — running this file directly there would silently
// operate on an empty, throwaway database. In production this is invoked
// in-process, with real DB access, via POST /api/internal/run-signing-
// reminders (routes/internal.js) — see scripts/ping-signing-reminders.js,
// which is what's actually scheduled on Render. Running this file directly
// (`npm run signing-reminders-local`) still works for local development.
if (require.main === module) {
  require("dotenv").config();
  run();
}
