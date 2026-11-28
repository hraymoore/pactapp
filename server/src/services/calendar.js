// The Compliance Calendar (B7): one merged, per-user list of every
// upcoming date Pact knows about — contract/lease renewal dates (already
// tracked by services/renewals.js) and recurring compliance deadlines
// (1099-NEC/W-2, quarterly payroll and estimated tax, state annual
// reports) inferred from the packets the user has actually started.
//
// A compliance deadline surfaces onto the calendar only when a live
// packet instance's resolved items reference its form — e.g. starting
// "Hire a Contractor" is what puts the 1099-NEC deadline on that user's
// calendar, the same way starting "Start a Business" puts the state
// annual report and quarterly estimated tax deadlines on it. This is
// deliberately narrower than showing every generic deadline to every
// user regardless of context.
const db = require("../db");
const { getUpcomingRenewals, daysUntil } = require("./renewals");
const { getPacketDefById, resolveItemsForState } = require("../packets-registry");
const { getFormById } = require("../forms-registry");
const { getAllDeadlines, getDeadlinesByFormId, nextOccurrence } = require("../compliance-deadlines-registry");
const { isReminderEnabled, setReminderPref } = require("./calendar-reminder-prefs");
const { sendMail, mailerConfigured } = require("./mailer");

const REMINDER_INTERVALS_DAYS = [90, 60, 30, 7];

// Every (packet instance, applicable form-type item) pair for a user's
// non-archived packets, regardless of whether a compliance-deadline
// entry actually matches that form — the caller decides what to do with
// each pair.
function getPacketFormItemsForUser(user) {
  const instances = db.prepare("SELECT * FROM packet_instances WHERE user_id = ? AND archived_at IS NULL").all(user.id);
  const pairs = [];
  for (const instance of instances) {
    const def = getPacketDefById(instance.packet_def_id);
    if (!def) continue;
    const resolved = resolveItemsForState(def, instance.state);
    for (const item of resolved) {
      if (item.applicable && item.type === "form" && item.effectiveRef) {
        pairs.push({ instance, item });
      }
    }
  }
  return pairs;
}

// Every compliance-deadline occurrence that applies to this user right
// now, one per (packet instance, deadline) pair — a user running two
// different packets that both reference, say, Form 941 sees it twice,
// once per packet context, since each is a genuinely separate reason
// the deadline applies to them.
function getComplianceItemsForUser(user) {
  const pairs = getPacketFormItemsForUser(user);
  const items = [];
  for (const { instance, item } of pairs) {
    const deadlines = getDeadlinesByFormId(item.effectiveRef);
    for (const deadline of deadlines) {
      const date = nextOccurrence(deadline.recurrence);
      const form = getFormById(deadline.relatedFormId);
      items.push({
        itemType: "compliance",
        key: deadline.id,
        title: deadline.title,
        description: deadline.description,
        date,
        daysUntil: daysUntil(date),
        linkUrl: form ? form.officialUrl : null,
        linkLabel: form ? form.name : null,
        source: deadline.source,
        lastVerified: deadline.lastVerified,
        notes: deadline.notes || null,
        viaPacketInstanceId: instance.id,
        viaPacketName: instance.name,
        remindersEnabled: isReminderEnabled(user.id, "compliance", deadline.id),
      });
    }
  }
  return items;
}

function renewalItemsForUser(user) {
  return getUpcomingRenewals(user).map((r) => ({
    itemType: r.subject_type,
    key: r.id,
    title: r.name,
    description: null,
    date: r.expires_at,
    daysUntil: r.daysUntil,
    linkUrl: `/dashboard.html${r.subject_type === "contract" ? `?contract=${r.id}` : ""}`,
    linkLabel: r.subject_type === "contract" ? "Open contract" : "Open in Archive",
    source: null,
    lastVerified: null,
    notes: null,
    viaPacketInstanceId: null,
    viaPacketName: null,
    remindersEnabled: isReminderEnabled(user.id, r.subject_type, r.id),
    isOwner: r.isOwner,
    autoRenews: !!r.auto_renews,
  }));
}

function getUpcomingCalendarItems(user) {
  return [...renewalItemsForUser(user), ...getComplianceItemsForUser(user)].sort((a, b) => a.daysUntil - b.daysUntil);
}

function hasComplianceReminderBeenSent(userId, deadlineId, packetInstanceId, occurrenceDate, intervalDays) {
  return !!db
    .prepare(
      `SELECT 1 FROM compliance_reminders_sent
       WHERE user_id = ? AND deadline_id = ? AND packet_instance_id = ? AND occurrence_date = ? AND interval_days = ?`
    )
    .get(userId, deadlineId, packetInstanceId, occurrenceDate, intervalDays);
}

function markComplianceReminderSent(userId, deadlineId, packetInstanceId, occurrenceDate, intervalDays) {
  db.prepare(
    `INSERT OR IGNORE INTO compliance_reminders_sent (user_id, deadline_id, packet_instance_id, occurrence_date, interval_days)
     VALUES (?, ?, ?, ?, ?)`
  ).run(userId, deadlineId, packetInstanceId, occurrenceDate, intervalDays);
}

// The scheduled job's real logic for compliance-deadline emails —
// mirrors services/renewals.js's runReminderSweep, but iterates every
// user with at least one active packet instead of every contract, since
// a compliance deadline's "subject" is (user, packet instance, deadline)
// rather than a single database row with its own expiration column.
function runComplianceReminderSweep() {
  const users = db
    .prepare(
      `SELECT DISTINCT u.id, u.name, u.email FROM users u
       JOIN packet_instances pi ON pi.user_id = u.id
       WHERE pi.archived_at IS NULL`
    )
    .all();

  let sent = 0;
  for (const user of users) {
    for (const item of getComplianceItemsForUser(user)) {
      if (!item.remindersEnabled) continue;
      const applicable = REMINDER_INTERVALS_DAYS.filter(
        (intervalDays) =>
          item.daysUntil <= intervalDays &&
          !hasComplianceReminderBeenSent(user.id, item.key, item.viaPacketInstanceId, item.date, intervalDays)
      );
      if (applicable.length === 0) continue;
      const intervalDays = Math.min(...applicable);
      const horizon = intervalDays === 7 ? "within a week" : `in about ${intervalDays} days`;

      sendMail({
        to: user.email,
        subject: `Pact: "${item.title}" is due ${item.daysUntil < 0 ? "(overdue)" : horizon} (${item.date})`,
        text:
          `${item.description}\n\nThis is due ${item.date}, surfaced by your "${item.viaPacketName}" packet.\n\n` +
          `Pact links to official forms for convenience. This is not tax or legal advice. Confirm which forms apply to you with a tax professional or attorney.\n\n` +
          `Open your Compliance Calendar in Pact: ${process.env.PUBLIC_URL || "https://www.pactappstore.com"}/calendar.html`,
      });
      if (!mailerConfigured()) {
        console.log(`[pact] (SMTP not configured) Would send ${intervalDays}-day compliance reminder to ${user.email} for "${item.title}".`);
      } else {
        console.log(`[pact] Sent ${intervalDays}-day compliance reminder to ${user.email} for "${item.title}".`);
      }
      applicable.forEach((d) => markComplianceReminderSent(user.id, item.key, item.viaPacketInstanceId, item.date, d));
      sent += 1;
    }
  }
  return { sent };
}

module.exports = {
  getAllDeadlines,
  getUpcomingCalendarItems,
  getComplianceItemsForUser,
  runComplianceReminderSweep,
  isReminderEnabled,
  setReminderPref,
};
