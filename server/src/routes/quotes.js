const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const { isValidStateCode } = require("../us-states");
const { getMembership, effectiveTierFor } = require("../services/organizations");
const quotes = require("../services/quotes");

router.use(express.json());

const TIER_ORDER = ["free", "starter", "everyday", "pro", "business"];

// Sending a quote to a prospective client is the same "reach outside
// Pact" action contract creation is tier-gated on (routes/contracts.js'
// requirePaidTier) — a Free profile can still receive and respond to a
// quote sent to it, just not send one itself. organizationId lets a
// member of a paid org's plan send one without their own separate
// personal subscription — see effectiveTierFor.
function requirePaidTier(req, res, organizationId) {
  const tier = effectiveTierFor(req.user.id, req.user.tier, organizationId);
  if (TIER_ORDER.indexOf(tier) < TIER_ORDER.indexOf("starter")) {
    res.status(403).json({
      error: "You need an active paid plan to build and send a quote. Free profiles can still receive and respond to a quote sent to them — see Pricing.",
    });
    return false;
  }
  return true;
}

// ---- Recipient-side (public, token-only — the prospective client may
// never have a Pact account; possessing the token is the entire access
// control, same shape as routes/sign.js and document-requests.js) ----

router.get("/by-token/:token", (req, res) => {
  const quote = quotes.getQuoteByToken(req.params.token);
  if (!quote) return res.status(404).json({ error: "This link isn't valid." });
  const owner = db.prepare("SELECT name, email FROM users WHERE id = ?").get(quote.owner_id);
  res.json({
    quote: {
      id: quote.id,
      title: quote.title,
      message: quote.message,
      currency: quote.currency,
      totalCents: quote.total_cents,
      status: quote.status,
      clientName: quote.client_name,
      clientEmail: quote.client_email,
      expiresAt: quote.expires_at,
      lineItems: quote.lineItems.map((li) => ({
        description: li.description,
        quantity: li.quantity,
        unitPriceCents: li.unit_price_cents,
        lineTotalCents: li.line_total_cents,
      })),
    },
    owner,
  });
});

router.post("/by-token/:token/accept", (req, res) => {
  const { name, email } = req.body || {};
  try {
    const contractId = quotes.acceptQuoteByToken(req.params.token, { name, email });
    res.json({ ok: true, contractId });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/by-token/:token/decline", (req, res) => {
  const { reason } = req.body || {};
  try {
    quotes.declineQuoteByToken(req.params.token, { reason });
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// ---- Owner-side (authenticated) ----

router.use(requireAuth);

function loadOwnedQuote(req, res) {
  const quote = quotes.getQuoteWithItems(Number(req.params.id));
  if (!quote || quote.owner_id !== req.user.id) {
    res.status(404).json({ error: "Quote not found." });
    return null;
  }
  return quote;
}

router.get("/", (req, res) => {
  res.json({ quotes: quotes.listQuotesForOwner(req.user.id) });
});

router.get("/:id", (req, res) => {
  const quote = loadOwnedQuote(req, res);
  if (!quote) return;
  res.json({ quote });
});

router.post("/", (req, res) => {
  const { state, organizationId } = req.body || {};
  if (!isValidStateCode(state)) {
    return res.status(400).json({ error: "Select the state whose laws will govern the resulting contract." });
  }
  if (organizationId && !getMembership(organizationId, req.user.id)) {
    return res.status(403).json({ error: "You are not a member of that organization." });
  }
  if (!requirePaidTier(req, res, organizationId)) return;
  try {
    const quote = quotes.createQuote(req.user.id, organizationId || null, req.body || {});
    res.status(201).json({ quote });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.put("/:id", (req, res) => {
  const quote = loadOwnedQuote(req, res);
  if (!quote) return;
  if (req.body && req.body.state && !isValidStateCode(req.body.state)) {
    return res.status(400).json({ error: "Select the state whose laws will govern the resulting contract." });
  }
  try {
    const updated = quotes.updateQuote(quote, req.body || {});
    res.json({ quote: updated });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.delete("/:id", (req, res) => {
  const quote = loadOwnedQuote(req, res);
  if (!quote) return;
  try {
    quotes.deleteQuote(quote);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/send", (req, res) => {
  const quote = loadOwnedQuote(req, res);
  if (!quote) return;
  if (!requirePaidTier(req, res)) return;
  try {
    const result = quotes.sendQuote(quote, req.user, req);
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/revoke", (req, res) => {
  const quote = loadOwnedQuote(req, res);
  if (!quote) return;
  try {
    quotes.revokeQuote(quote);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
