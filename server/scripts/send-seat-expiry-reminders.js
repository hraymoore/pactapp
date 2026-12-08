// A team seat (organization_members) can carry a planned access_end_date --
// typically set for a contractor's engagement -- so access doesn't just
// linger past when it was meant to. This reminds the seat holder AND the
// org owner 7 days before that date; it does not revoke anything itself,
// since that's a deliberate action for the owner/admin to take from the
// Team page, not something this job should do silently.
const db = require("../src/db");
const { sendMail, mailerConfigured } = require("../src/services/mailer");

const REMINDER_WINDOW_DAYS = 7;

function run() {
  const rows = db
    .prepare(
      `SELECT om.id, om.organization_id, om.user_id, om.role, om.access_end_date,
              member.name AS member_name, member.email AS member_email,
              org.name AS org_name, owner.email AS owner_email, owner.name AS owner_name
       FROM organization_members om
       JOIN users member ON member.id = om.user_id
       JOIN organizations org ON org.id = om.organization_id
       JOIN users owner ON owner.id = org.owner_user_id
       WHERE om.access_end_date IS NOT NULL
         AND om.status = 'active'
         AND om.last_access_end_reminder_sent_at IS NULL
         AND date(om.access_end_date) <= date('now', '+' || ? || ' days')
         AND date(om.access_end_date) > date('now')`
    )
    .all(REMINDER_WINDOW_DAYS);

  for (const row of rows) {
    const memberText =
      `Your access to ${row.org_name} on Pact is set to end on ${row.access_end_date}.\n\n` +
      "If you expect to keep working past that date, ask an owner or admin on the team to extend it " +
      "from the Team page before it lapses.\n\n" +
      `Pact: ${process.env.PUBLIC_URL || "https://www.pactappstore.com"}/dashboard.html`;
    sendMail({ to: row.member_email, subject: `Pact: your access to ${row.org_name} ends ${row.access_end_date}`, text: memberText });

    const ownerText =
      `${row.member_name || row.member_email}'s seat on ${row.org_name} is set to end on ${row.access_end_date}.\n\n` +
      "Extend or remove the seat from the Team page if that date needs to change.\n\n" +
      `Pact: ${process.env.PUBLIC_URL || "https://www.pactappstore.com"}/team.html`;
    sendMail({ to: row.owner_email, subject: `Pact: a team seat on ${row.org_name} ends ${row.access_end_date}`, text: ownerText });

    if (!mailerConfigured()) {
      console.log(`[pact] (SMTP not configured) Would remind ${row.member_email} and owner ${row.owner_email} -- seat on ${row.org_name} ends ${row.access_end_date}.`);
    } else {
      console.log(`[pact] Seat-expiry reminder sent for ${row.member_email} on ${row.org_name} (ends ${row.access_end_date}).`);
    }
    db.prepare("UPDATE organization_members SET last_access_end_reminder_sent_at = datetime('now') WHERE id = ?").run(row.id);
  }

  if (rows.length === 0) console.log("[pact] No team seats due for an access-end reminder.");
  return { reminded: rows.length };
}

module.exports = { run };

// See send-annual-pass-reminders.js's bottom comment -- same reason this
// is invoked in-process via POST /api/internal/run-seat-expiry-reminders
// (routes/internal.js) in production, with scripts/ping-seat-expiry-
// reminders.js actually scheduled on Render. Direct invocation still works
// for local development.
if (require.main === module) {
  require("dotenv").config();
  run();
}
