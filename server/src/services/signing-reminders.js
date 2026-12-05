const db = require("../db");
const { sendMail, mailerConfigured } = require("./mailer");
const { logAudit } = require("./signing");

// Level 4.2. Distinct from services/renewals.js's REMINDER_INTERVALS_DAYS:
// that one counts DOWN to a signed contract's own renewal/expiration date.
// This one counts UP from the moment a contract was sent out for
// signature (contract_parties.sign_requested_at) -- "nudge them again if
// they still haven't signed after N days" -- and the thresholds are
// per-contract (contracts.reminder_days), sender-configurable at /send
// time, defaulting to [3, 7, 14].
const DEFAULT_REMINDER_DAYS = [3, 7, 14];

function parseDayList(json, fallback) {
  try {
    const arr = JSON.parse(json);
    return Array.isArray(arr) ? arr.filter((n) => Number.isFinite(n) && n > 0) : fallback;
  } catch {
    return fallback;
  }
}

function daysSince(dateStr) {
  if (!dateStr) return null;
  const ms = Date.now() - new Date(dateStr.replace(" ", "T") + "Z").getTime();
  return Math.floor(ms / 86400000);
}

function signUrlFor(token) {
  return `${process.env.PUBLIC_URL || "https://www.pactappstore.com"}/sign.html?token=${token}`;
}

function stopRemindersUrlFor(token) {
  return `${process.env.PUBLIC_URL || "https://www.pactappstore.com"}/stop-reminders.html?token=${token}`;
}

// The scheduled job's real logic — every pending contract's unsigned,
// undeclined counterparty who hasn't opted out and hasn't hit their
// configured deadline yet, checked against however many threshold days
// have already been crossed since they were sent the request. Mirrors
// runReminderSweep's "send only the smallest unsent threshold, but mark
// every applicable one consumed" shape, for the same reason: a job that's
// skipped a day (or run against a party whose deadline was already a
// week out on day one) shouldn't fire several backlogged reminders at
// once, or re-fire a smaller one later after a larger one already went
// out.
function runSigningReminderSweep() {
  const rows = db
    .prepare(
      `SELECT cp.id as party_id, cp.name as party_name, cp.email as party_email, cp.sign_token,
              cp.sign_requested_at, cp.reminder_thresholds_sent,
              c.id as contract_id, c.name as contract_name, c.reminder_days, c.signing_due_at,
              owner.name as owner_name
       FROM contract_parties cp
       JOIN contracts c ON c.id = cp.contract_id
       JOIN contract_parties owner ON owner.contract_id = c.id AND owner.role = 'owner'
       WHERE cp.role = 'counterparty'
         AND cp.signed_at IS NULL
         AND cp.declined_at IS NULL
         AND cp.reminders_stopped_at IS NULL
         AND cp.sign_requested_at IS NOT NULL
         AND c.status = 'pending'
         AND (c.signing_due_at IS NULL OR c.signing_due_at > datetime('now'))`
    )
    .all();

  let sent = 0;
  for (const row of rows) {
    const elapsed = daysSince(row.sign_requested_at);
    const thresholds = parseDayList(row.reminder_days, DEFAULT_REMINDER_DAYS);
    const alreadySent = parseDayList(row.reminder_thresholds_sent, []);
    const applicable = thresholds.filter((d) => elapsed >= d && !alreadySent.includes(d));
    if (applicable.length === 0) continue;
    const intervalDays = Math.min(...applicable);

    sendMail({
      to: row.party_email,
      subject: `Reminder: "${row.contract_name}" is waiting for your signature`,
      text:
        `${row.owner_name} is still waiting on your signature for "${row.contract_name}" -- sent ${elapsed} day${elapsed === 1 ? "" : "s"} ago.\n\n` +
        `Review and sign: ${signUrlFor(row.sign_token)}` +
        (row.signing_due_at ? `\n\nThis request expires ${row.signing_due_at}.` : "") +
        `\n\nDon't want these reminders? ${stopRemindersUrlFor(row.sign_token)}`,
    });
    if (!mailerConfigured()) {
      console.log(`[pact] (SMTP not configured) Would send ${intervalDays}-day signing reminder to ${row.party_email} for contract #${row.contract_id}.`);
    } else {
      console.log(`[pact] Sent ${intervalDays}-day signing reminder to ${row.party_email} for contract #${row.contract_id}.`);
    }

    const merged = Array.from(new Set([...alreadySent, ...applicable])).sort((a, b) => a - b);
    db.prepare(
      "UPDATE contract_parties SET last_reminder_sent_at = datetime('now'), reminder_thresholds_sent = ? WHERE id = ?"
    ).run(JSON.stringify(merged), row.party_id);
    logAudit(
      row.contract_id,
      null,
      "reminder_sent",
      `${intervalDays}-day signing reminder sent to ${row.party_email} (scheduled).`
    );
    sent += 1;
  }
  return { sent };
}

module.exports = { DEFAULT_REMINDER_DAYS, runSigningReminderSweep, daysSince, parseDayList };
