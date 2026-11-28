const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth");
const { getUpcomingCalendarItems, setReminderPref } = require("../services/calendar");

router.use(express.json());
router.use(requireAuth);

// The unified Compliance Calendar (B7) — every contract/lease renewal
// date plus every compliance deadline inferred from the user's own
// packets, merged into one sorted list. Filtering by horizon is left to
// the client, same as /api/renewals.
router.get("/", (req, res) => {
  res.json({ items: getUpcomingCalendarItems(req.user) });
});

const VALID_ITEM_TYPES = new Set(["contract", "archive_item", "compliance"]);

// "User can turn each off" — one item at a time, identified by its
// (itemType, itemKey) pair exactly as the GET above returns it.
router.patch("/reminder-prefs", (req, res) => {
  const { itemType, itemKey, enabled } = req.body || {};
  if (!VALID_ITEM_TYPES.has(itemType)) return res.status(400).json({ error: "itemType must be 'contract', 'archive_item', or 'compliance'." });
  if (itemKey === undefined || itemKey === null || String(itemKey).trim() === "") {
    return res.status(400).json({ error: "itemKey is required." });
  }
  setReminderPref(req.user.id, itemType, itemKey, !!enabled);
  res.json({ ok: true });
});

module.exports = router;
