// Public, unauthenticated -- a careers applicant usually has no Pact
// account. Named careers-api.js (not careers.js) to avoid colliding with
// services/careers.js in require() call sites skimming the directory.
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const { upload: resumeUpload } = require("../services/careers-uploads");
const { submitApplication } = require("../services/careers");

// Mirrors routes/auth.js's forgotPasswordLimiter shape -- a public form
// with no login wall needs its own abuse limit independent of anything
// account-based.
const applyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/apply", applyLimiter, (req, res) => {
  resumeUpload.single("resume")(req, res, (uploadErr) => {
    if (uploadErr) return res.status(400).json({ error: uploadErr.message });
    try {
      const body = req.body || {};
      const result = submitApplication({
        roleSlug: body.role,
        name: body.name,
        email: body.email,
        portfolioUrl: body.portfolioUrl,
        note: body.note,
        consent: body.consent,
        honeypot: body.website, // must match careers.html's honeypot field name
        resumeFile: req.file,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  });
});

module.exports = router;
