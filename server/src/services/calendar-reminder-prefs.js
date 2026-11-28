// The "turn each off" switch for every item the Compliance Calendar
// shows, shared by the calendar API and both reminder sweeps (contract/
// archive renewals in services/renewals.js, compliance deadlines in
// services/calendar.js) so the same opt-out is honored everywhere a
// reminder could fire — not just suppressed from the calendar view.
const db = require("../db");

function isReminderEnabled(userId, itemType, itemKey) {
  const row = db
    .prepare("SELECT reminders_enabled FROM calendar_reminder_prefs WHERE user_id = ? AND item_type = ? AND item_key = ?")
    .get(userId, itemType, String(itemKey));
  // No row at all means the default (on) — a row only ever exists to
  // record an opt-out, so its absence is never ambiguous.
  return !row || !!row.reminders_enabled;
}

function setReminderPref(userId, itemType, itemKey, enabled) {
  db.prepare(
    `INSERT INTO calendar_reminder_prefs (user_id, item_type, item_key, reminders_enabled, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT (user_id, item_type, item_key)
     DO UPDATE SET reminders_enabled = excluded.reminders_enabled, updated_at = excluded.updated_at`
  ).run(userId, itemType, String(itemKey), enabled ? 1 : 0);
}

module.exports = { isReminderEnabled, setReminderPref };
