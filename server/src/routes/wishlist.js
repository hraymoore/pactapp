const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth");
const { isWishlistAdmin, listPublic, listAdmin, createOrVote, toggleVote, setStatus } = require("../services/wishlist");

router.use(express.json());

// Public browsing (logged out or in) — matches templates.html/forms.html's
// own "browsing is open to everyone" framing. attachUser (already run
// globally in index.js, ahead of every route) sets req.user when a
// session cookie is present, without requiring one.
router.get("/", (req, res) => {
  const { kind, limit } = req.query;
  if (kind && !["form", "template"].includes(kind)) return res.status(400).json({ error: "kind must be 'form' or 'template'." });
  try {
    res.json({ requests: listPublic({ kind, limit: limit ? Number(limit) : undefined, viewerId: req.user ? req.user.id : null }) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/", requireAuth, (req, res) => {
  const { kind, name, why, state, exampleUrl } = req.body || {};
  try {
    const { request, wasExisting } = createOrVote({
      userId: req.user.id,
      kind,
      name,
      why: why && why.trim() ? why.trim() : null,
      state: state || null,
      exampleUrl: exampleUrl && exampleUrl.trim() ? exampleUrl.trim() : null,
    });
    res.status(201).json({ request, wasExisting });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/vote", requireAuth, (req, res) => {
  try {
    const result = toggleVote(Number(req.params.id), req.user.id);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

function requireAdmin(req, res, next) {
  if (!req.user || !isWishlistAdmin(req.user)) return res.status(403).json({ error: "Not authorized." });
  next();
}

router.get("/admin", requireAuth, requireAdmin, (req, res) => {
  try {
    res.json({ requests: listAdmin() });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/status", requireAuth, requireAdmin, (req, res) => {
  const { status, adminNotes } = req.body || {};
  try {
    const request = setStatus(Number(req.params.id), status, adminNotes);
    res.json({ request });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
