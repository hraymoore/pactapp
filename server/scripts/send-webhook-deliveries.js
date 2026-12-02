// Scheduled job: processes every webhook delivery whose next_attempt_at
// has arrived (see services/webhooks.js's RETRY_SCHEDULE_SECONDS). The
// FIRST attempt at a new event already happens immediately, fire-and-
// forget, when the event is enqueued (services/webhooks.js's
// enqueueEvent) — this cron is what actually guarantees the brief's
// "retry with backoff for up to 3 days" for anything that doesn't
// succeed on that first try. Needs a frequent schedule (every 5
// minutes is reasonable, matching the shortest retry gap) to be worth
// much — ask before adding the Render Cron Job, same as every other
// scheduled job in this app.
const { processDueDeliveries } = require("../src/services/webhooks");

async function run() {
  const count = await processDueDeliveries();
  console.log(count > 0 ? `[pact] Processed ${count} due webhook delivery attempt(s).` : "[pact] No webhook deliveries due.");
  return { processed: count };
}

module.exports = { run };

if (require.main === module) {
  require("dotenv").config();
  run();
}
