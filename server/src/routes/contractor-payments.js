const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth");
const { getContractorPaymentSummary, buildCsvExport } = require("../services/contractor-payment-tracker");

router.use(requireAuth);

// "Tracking aid, not tax advice" (per the feature brief) — this is a
// read-only report over Pact's own payment ledger. It never files
// anything with the IRS and never decides what a user should file.
router.get("/", (req, res) => {
  res.json({ contractors: getContractorPaymentSummary(req.user) });
});

router.get("/export", (req, res) => {
  const csv = buildCsvExport(getContractorPaymentSummary(req.user));
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="pact-contractor-payments-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
});

module.exports = router;
