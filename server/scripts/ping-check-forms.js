// What's actually scheduled on Render — see ping-audit-log-purge.js's
// comment for why this indirection exists (the always-running web service
// is what actually has a working outbound internet path; this sandbox's
// own dev/CI environment may not). Weekly is plenty for government forms
// that change on their own slow schedule.
const baseUrl = process.env.PACT_BASE_URL || "https://pactapp.onrender.com";
const secret = process.env.INTERNAL_JOB_SECRET;

if (!secret) {
  console.error("[pact] INTERNAL_JOB_SECRET is not set on this cron job — cannot authenticate to the web service.");
  process.exit(1);
}

fetch(`${baseUrl}/api/internal/run-check-forms`, {
  method: "POST",
  headers: { "X-Internal-Secret": secret },
})
  .then(async (r) => {
    const body = await r.text();
    console.log(`[pact] run-check-forms responded ${r.status}: ${body}`);
    if (!r.ok) process.exit(1);
  })
  .catch((err) => {
    console.error("[pact] Failed to reach run-check-forms:", err.message);
    process.exit(1);
  });
