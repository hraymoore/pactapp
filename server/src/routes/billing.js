const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const {
  billingConfigured,
  createCheckoutSession,
  createBillingPortalSession,
  applyTierFromSession,
  confirmCheckoutSession,
  syncSubscriptionUpdate,
  downgradeOnCancellation,
  cancelSubscriptionImmediately,
  createAnnualPassCheckoutSession,
  applyAnnualPass,
  syncConnectedAccountStatus,
} = require("../services/billing-provider");
const { fulfillPurchase } = require("../services/purchases");
const { markPaid: markAttorneyReviewPaid } = require("../services/attorney-review");
const {
  handlePaymentIntentSucceeded,
  handlePaymentIntentFailed,
  handleChargeRefunded,
  handleDisputeCreated,
  handleDisputeClosed,
} = require("../services/payments");

// Free is a real tier ($0), not "no plan" — it never goes through Stripe at
// all, paid or not, so it's validated separately from TIER_PRICE_CENTS
// rather than added to it as 0 (a falsy price would break the `!TIER_
// PRICE_CENTS[tier]` unknown-tier check below).
const TIER_PRICE_CENTS = { starter: 999, everyday: 1599, pro: 2799, business: 12999 };

// Enterprise is the only tier gated by account type rather than just a
// seat limit — it's sold as a Business-account feature on the pricing
// page, and account_type is set once at signup (there's no later
// conversion flow), so this is checked at the one place a tier change
// can actually happen, for both the monthly and annual-pass paths.
function businessAccountRequiredError() {
  return {
    error: "Enterprise is only available on a Business account. Create a new Business profile from Sign Up to choose it.",
    requiresBusinessAccount: true,
  };
}

// Stripe requires the raw body for signature verification, so this route is
// registered with express.raw() ahead of the global express.json() parser
// in index.js and must not use requireAuth (Stripe calls it directly).
router.post("/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(501).json({ error: "STRIPE_WEBHOOK_SECRET is not configured." });
  }
  try {
    const Stripe = require("stripe");
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET);

    // Contract-payment events carry their own idempotency guard (payment_
    // events.stripe_event_id is UNIQUE) independent of the ones above, so a
    // retried delivery here is a harmless no-op rather than a double-record.
    try {
      if (event.type === "payment_intent.succeeded") {
        await handlePaymentIntentSucceeded(event.data.object, event.id);
      } else if (event.type === "payment_intent.payment_failed") {
        handlePaymentIntentFailed(event.data.object, event.id);
      } else if (event.type === "charge.refunded") {
        handleChargeRefunded(event.data.object, event.id);
      } else if (event.type === "charge.dispute.created") {
        handleDisputeCreated(event.data.object, event.id);
      } else if (event.type === "charge.dispute.closed") {
        handleDisputeClosed(event.data.object, event.id);
      } else if (event.type === "account.updated") {
        syncConnectedAccountStatus(db, event.data.object);
      }
    } catch (paymentErr) {
      if (!/UNIQUE constraint failed/i.test(paymentErr.message)) throw paymentErr;
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      if (session.metadata && session.metadata.type === "attorney_review") {
        markAttorneyReviewPaid(Number(session.metadata.requestId), session.id);
      } else if (session.metadata && session.metadata.type === "annual_pass") {
        applyAnnualPass(db, session);
      } else if (session.metadata && session.metadata.purchaseType) {
        const user = db.prepare("SELECT * FROM users WHERE id = ?").get(session.metadata.userId);
        if (user) {
          try {
            fulfillPurchase({
              userId: user.id,
              userName: user.name,
              userEmail: user.email,
              templateId: Number(session.metadata.templateId),
              purchaseType: session.metadata.purchaseType,
              stripeSessionId: session.id,
              state: session.metadata.state || undefined,
            });
          } catch (fulfillErr) {
            // Stripe retries webhook delivery on anything but a 2xx, and
            // can redeliver an event it already sent successfully —
            // purchases.stripe_session_id is UNIQUE, so a duplicate
            // delivery hits a constraint error here. Treat that as an
            // already-fulfilled no-op instead of failing the webhook
            // (which would just make Stripe retry forever); anything
            // else is a real error worth surfacing.
            if (!/UNIQUE constraint failed/i.test(fulfillErr.message)) throw fulfillErr;
          }
        }
      } else {
        applyTierFromSession(db, session);
      }
    } else if (event.type === "customer.subscription.updated") {
      syncSubscriptionUpdate(db, event.data.object);
    } else if (event.type === "customer.subscription.deleted") {
      downgradeOnCancellation(db, event.data.object);
    }

    res.json({ received: true });
  } catch (err) {
    res.status(400).json({ error: `Webhook signature verification failed: ${err.message}` });
  }
});

router.use(express.json());

router.get("/status", requireAuth, (req, res) => res.json({ configured: billingConfigured() }));

router.post("/checkout", requireAuth, async (req, res) => {
  const { tier } = req.body || {};

  if (tier === "business" && req.user.accountType !== "business") {
    return res.status(403).json(businessAccountRequiredError());
  }

  // Downgrading (or landing back) on Free never touches Stripe — it's not
  // a $0 subscription, it's the absence of one. If they had a real paid
  // subscription, cancel it immediately (best-effort, same as closing an
  // account) so it actually stops billing instead of running alongside a
  // Free-tier profile.
  if (tier === "free") {
    const fullUser = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    let billingNote = null;
    try {
      const { canceled } = await cancelSubscriptionImmediately(fullUser);
      if (canceled) billingNote = "Your subscription was canceled — no further charges will occur.";
    } catch (err) {
      billingNote = "Your tier was switched to Free, but canceling your subscription with Stripe failed — contact support to confirm no further charges occur.";
    }
    db.prepare("UPDATE users SET tier = 'free', tier_expires_at = NULL, annual_pass_reminder_sent_at = NULL WHERE id = ?").run(req.user.id);
    return res.json({ mode: "direct", tier: "free", note: billingNote || "You're now on the Free tier." });
  }

  if (!TIER_PRICE_CENTS[tier]) return res.status(400).json({ error: "Unknown tier." });

  if (!billingConfigured()) {
    db.prepare("UPDATE users SET tier = ?, tier_expires_at = NULL, annual_pass_reminder_sent_at = NULL WHERE id = ?").run(tier, req.user.id);
    return res.json({
      mode: "direct",
      tier,
      note: "Stripe is not configured yet — your tier was updated directly so you can keep testing. Add STRIPE_SECRET_KEY to server/.env to collect real payment.",
    });
  }

  try {
    const fullUser = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    const result = await createCheckoutSession({ tier, priceCents: TIER_PRICE_CENTS[tier], user: fullUser, req });
    if (result.mode === "updated") {
      db.prepare("UPDATE users SET tier = ?, tier_expires_at = NULL, annual_pass_reminder_sent_at = NULL WHERE id = ?").run(tier, req.user.id);
      return res.json({ mode: "updated", tier, note: "Your existing subscription was updated to the new tier — no new charge to check out." });
    }
    res.json({ mode: "stripe", url: result.url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// One-time, non-renewing "annual pass" — Professional or Enterprise
// feature access for 12 months without an ongoing Stripe subscription.
// tier_expires_at (set in applyAnnualPass / the direct-mode fallback
// below) is what scripts/send-annual-pass-reminders.js reads to remind
// before, and downgrade to Free after, that window closes.
// Priced at ~15-17% off the monthly-equivalent annual total (standard SaaS
// annual-discount range), recomputed off TIER_PRICE_CENTS whenever that
// changes — keeping annual a fixed dollar figure while monthly rises would
// silently widen the discount past what was ever intended.
const ANNUAL_PASS_PRICE_CENTS = { pro: 27900, business: 129900 };

router.post("/checkout-annual", requireAuth, async (req, res) => {
  const { tier } = req.body || {};
  if (!ANNUAL_PASS_PRICE_CENTS[tier]) {
    return res.status(400).json({ error: "Annual passes are only available for the Professional and Enterprise tiers." });
  }
  if (tier === "business" && req.user.accountType !== "business") {
    return res.status(403).json(businessAccountRequiredError());
  }

  if (!billingConfigured()) {
    db.prepare(
      "UPDATE users SET tier = ?, tier_expires_at = datetime('now', '+365 days'), annual_pass_reminder_sent_at = NULL WHERE id = ?"
    ).run(tier, req.user.id);
    return res.json({
      mode: "direct",
      tier,
      note: "Stripe is not configured yet — your tier was updated directly so you can keep testing. Add STRIPE_SECRET_KEY to server/.env to collect real payment.",
    });
  }

  try {
    const fullUser = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    const session = await createAnnualPassCheckoutSession({ tier, priceCents: ANNUAL_PASS_PRICE_CENTS[tier], user: fullUser, req });
    res.json({ mode: "stripe", url: session.url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Called by dashboard.html right after a successful Checkout redirect
// (?upgraded=1&session_id=...) — a synchronous fallback so a user's
// tier doesn't depend on checkout.session.completed ever actually
// reaching /api/billing/webhook (which requires STRIPE_WEBHOOK_SECRET
// to be set AND a webhook endpoint registered in the Stripe Dashboard;
// either gap leaves a paying customer stuck on their old tier with no
// error surfaced anywhere). Safe to call more than once — applying an
// already-applied session is just a no-op UPDATE.
router.post("/confirm-session", requireAuth, async (req, res) => {
  const { sessionId } = req.body || {};
  if (!sessionId) return res.status(400).json({ error: "sessionId is required." });
  if (!billingConfigured()) return res.status(501).json({ error: "Billing is not connected yet." });
  try {
    const result = await confirmCheckoutSession(db, sessionId, req.user.id);
    const user = db.prepare("SELECT tier FROM users WHERE id = ?").get(req.user.id);
    res.json({ ...result, tier: user.tier });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/portal", requireAuth, async (req, res) => {
  if (!billingConfigured()) {
    return res.status(501).json({ error: "Billing is not connected yet." });
  }
  try {
    const fullUser = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    const session = await createBillingPortalSession({ user: fullUser, req });
    res.json({ url: session.url });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
