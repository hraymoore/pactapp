const express = require("express");
const router = express.Router();
const db = require("../db");

// Public, read-only — browsing a list of government forms doesn't need a
// Pact login, same as browsing templates.html's blank-template previews.
router.get("/", (req, res) => {
  const { q, agency } = req.query;
  const clauses = [];
  const params = {};

  if (agency && agency !== "All") {
    clauses.push("agency = @agency");
    params.agency = agency;
  }
  if (q && q.trim()) {
    clauses.push("(name LIKE @q OR category LIKE @q OR description LIKE @q OR keywords LIKE @q)");
    params.q = `%${q.trim()}%`;
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db.prepare(`SELECT * FROM reference_forms ${where} ORDER BY category, name`).all(params);
  res.json({ forms: rows });
});

router.get("/agencies", (req, res) => {
  const rows = db.prepare("SELECT DISTINCT agency FROM reference_forms ORDER BY agency").all();
  res.json({ agencies: rows.map((r) => r.agency) });
});

module.exports = router;
