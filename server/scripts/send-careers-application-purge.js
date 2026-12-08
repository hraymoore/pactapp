// Scheduled job (same indirection as send-archive-purge.js -- see its
// comment for why a Render Cron Job can't touch the real database
// directly). Honors explicit deletion requests outright, and drops
// resumes 12 months old for applicants never marked 'selected' -- see
// services/careers.js's purgeDueApplications for exactly what each does.
const { purgeDueApplications } = require("../src/services/careers");

function run() {
  const { deletedForRequest, resumesPurged } = purgeDueApplications();
  if (deletedForRequest > 0) console.log(`[pact] Deleted ${deletedForRequest} careers application(s) on request.`);
  if (resumesPurged > 0) console.log(`[pact] Purged ${resumesPurged} resume(s) past the 12-month retention window.`);
  if (deletedForRequest === 0 && resumesPurged === 0) console.log("[pact] No careers applications due for purge.");
  return { deletedForRequest, resumesPurged };
}

module.exports = { run };

if (require.main === module) {
  require("dotenv").config();
  run();
}
