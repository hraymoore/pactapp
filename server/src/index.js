require("dotenv").config();

const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");

const db = require("./db");
const { seedTemplates, applyTemplateContentUpdates } = require("./seed-templates");
const { seedReferenceForms, applyReferenceFormUpdates } = require("./seed-reference-forms");
const { seedRolePermissions } = require("./services/role-permissions");
const { attachUser } = require("./middleware/auth");

seedTemplates(db);
applyTemplateContentUpdates(db);
seedReferenceForms(db);
applyReferenceFormUpdates(db);
seedRolePermissions();

const app = express();
app.disable("x-powered-by");
// Behind a reverse proxy (Render/Railway/Fly/nginx) in production, so
// req.protocol and req.secure reflect the original client connection —
// needed for secure cookies and correct https:// URLs in signing links.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

const WEBSITE_DIR = path.join(__dirname, "..", "..", "website");

app.use(cookieParser());
app.use(attachUser);

app.use("/api/auth", require("./routes/auth"));
app.use("/api/auth/oauth", require("./routes/oauth"));
app.use("/api/templates", require("./routes/templates"));
app.use("/api/reference-forms", require("./routes/reference-forms"));
app.use("/api/packets", require("./routes/packets"));
app.use("/api/document-requests", require("./routes/document-requests"));
app.use("/api/template-requests", require("./routes/template-requests"));
app.use("/api/wishlist", require("./routes/wishlist"));
app.use("/api/quotes", require("./routes/quotes"));
app.use("/api/intake-forms", require("./routes/intake-forms"));
app.use("/api/contracts", require("./routes/contracts"));
app.use("/api/sign", require("./routes/sign"));
app.use("/api/ai", require("./routes/ai"));
app.use("/api/billing", require("./routes/billing"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/contractor-payments", require("./routes/contractor-payments"));
app.use("/api/archive", require("./routes/archive"));
app.use("/api/renewals", require("./routes/renewals"));
app.use("/api/calendar", require("./routes/calendar"));
app.use("/api/identity", require("./routes/identity"));
app.use("/api/purchases", require("./routes/purchases"));
app.use("/api/organizations", require("./routes/organizations"));
app.use("/api/attorney-review", require("./routes/attorney-review"));
app.use("/api/terms", require("./routes/terms"));
app.use("/api/esign-consent", require("./routes/esign-consent"));
app.use("/api/mfa", require("./routes/mfa"));
app.use("/api/internal", require("./routes/internal"));
app.use("/api/v1", require("./routes/api-v1"));
app.use("/api/oauth-apps", require("./routes/oauth-apps"));
app.use("/api/status", require("./routes/status"));
app.use("/api/careers", require("./routes/careers-api"));
// Also at the conventional bare path, for an external uptime monitor
// (Better Stack/Instatus/Statuspage) to point at — same DB-connectivity
// check status.html's own poller already uses via /api/status.
app.use("/healthz", require("./routes/status"));

// /careers and /careers/<role-slug> are clean paths (no .html, no query
// string) so each role has its own real, shareable, sitemap-able URL —
// the first non-API routes in this app that aren't just a static file.
// Both serve the same careers.html; its own JS reads the slug (if any)
// from location.pathname and renders the landing list or that one
// role's detail view.
app.get(["/careers", "/careers/:slug"], (req, res) => {
  res.sendFile(path.join(WEBSITE_DIR, "careers.html"));
});

// dotfiles: "allow" — express.static hides dot-directories by default,
// which would otherwise 404 /.well-known/assetlinks.json (needed to verify
// domain ownership for the Android Trusted Web Activity).
app.use(express.static(WEBSITE_DIR, { dotfiles: "allow" }));

app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));
app.use((req, res) => res.status(404).sendFile(path.join(WEBSITE_DIR, "404.html")));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`[pact] server listening on http://localhost:${PORT}`);
  console.log(`[pact] AI drafting/analysis:  ${process.env.ANTHROPIC_API_KEY ? "connected" : "not configured"}`);
  console.log(`[pact] Billing (Stripe):      ${process.env.STRIPE_SECRET_KEY ? "connected" : "not configured"}`);
  // Checkout itself only needs STRIPE_SECRET_KEY, but subscription
  // renewals/cancellations/payment failures are only ever learned about
  // through the webhook — this line is the only startup-time signal
  // that gap exists, since dashboard.html's post-checkout confirm-
  // session call (routes/billing.js POST /confirm-session) covers the
  // initial tier assignment either way.
  console.log(
    `[pact] Stripe webhook secret: ${process.env.STRIPE_WEBHOOK_SECRET ? "configured" : "not configured — subscription renewals/cancellations won't sync"}`
  );
  console.log(`[pact] Identity verification: ${process.env.STRIPE_SECRET_KEY ? "connected" : "not configured"}`);
  console.log(`[pact] Email (SMTP):          ${process.env.SMTP_HOST ? "connected" : "not configured"}`);
  console.log(`[pact] Scheduled job trigger: ${process.env.INTERNAL_JOB_SECRET ? "configured" : "not configured — /api/internal/* routes will refuse all requests"}`);
});
