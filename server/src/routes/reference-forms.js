const express = require("express");
const router = express.Router();
const { searchForms, getAgencies, getCategories } = require("../forms-registry");

router.get("/", (req, res) => {
  const { q, agency, category } = req.query;
  res.json({ forms: searchForms({ q, agency, category }) });
});

router.get("/agencies", (req, res) => {
  res.json({ agencies: getAgencies() });
});

router.get("/categories", (req, res) => {
  res.json({ categories: getCategories() });
});

module.exports = router;
