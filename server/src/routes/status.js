// Public status endpoint, per the brief's Phase 6 "status/SLA page" —
// deliberately separate from the authenticated /v1/ping (Phase 2),
// which proves a specific credential works. This proves the platform
// itself is up, with no credential required, for status.html to poll.
const express = require("express");
const router = express.Router();
const db = require("../db");

router.get("/", (req, res) => {
  let databaseOk = false;
  try {
    db.prepare("SELECT 1").get();
    databaseOk = true;
  } catch (err) {
    databaseOk = false;
  }
  res.status(databaseOk ? 200 : 503).json({
    status: databaseOk ? "operational" : "degraded",
    checks: { database: databaseOk ? "ok" : "unreachable" },
    checked_at: new Date().toISOString(),
  });
});

module.exports = router;
