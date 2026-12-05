const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const { getMembership, effectiveTierFor } = require("../services/organizations");
const intakeForms = require("../services/intake-forms");

router.use(express.json());

const TIER_ORDER = ["free", "starter", "everyday", "pro", "business"];

// Building and sending an intake form is the same "reach outside Pact"
// action contract/quote creation is tier-gated on — a Free profile can
// still open and fill out a form sent to it, just not build or send one.
// organizationId lets a member of a paid org's plan build one without
// their own separate personal subscription — see effectiveTierFor.
function requirePaidTier(req, res, organizationId) {
  const tier = effectiveTierFor(req.user.id, req.user.tier, organizationId);
  if (TIER_ORDER.indexOf(tier) < TIER_ORDER.indexOf("starter")) {
    res.status(403).json({
      error: "You need an active paid plan to build and send an intake form. Free profiles can still fill out a form sent to them — see Pricing.",
    });
    return false;
  }
  return true;
}

// ---- Recipient-side (public, token-only — the client may never have a
// Pact account; possessing the token is the entire access control, same
// shape as routes/sign.js and document-requests.js) ----

router.get("/by-token/:token", (req, res) => {
  const link = intakeForms.getLinkByToken(req.params.token);
  if (!link) return res.status(404).json({ error: "This link isn't valid." });
  const form = intakeForms.getFormWithFields(link.form_id);
  const owner = db.prepare("SELECT name, email FROM users WHERE id = ?").get(form.owner_id);
  res.json({
    link: { status: link.status, recipientName: link.recipient_name, recipientEmail: link.recipient_email, expiresAt: link.expires_at },
    form: {
      title: form.title,
      description: form.description,
      fields: form.fields.map((f) => ({
        key: f.field_key,
        label: f.label,
        fieldType: f.field_type,
        options: f.options,
        required: f.required,
        showIfFieldKey: f.show_if_field_key,
        showIfValue: f.show_if_value,
      })),
    },
    owner,
  });
});

router.post("/by-token/:token/submit", (req, res) => {
  const link = db.prepare("SELECT * FROM intake_form_links WHERE token = ?").get(req.params.token);
  if (!link) return res.status(404).json({ error: "This link isn't valid." });
  try {
    intakeForms.submitAnswers(link, (req.body && req.body.answers) || {});
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// ---- Owner-side (authenticated) ----

router.use(requireAuth);

function loadOwnedForm(req, res) {
  const form = intakeForms.getFormWithFields(Number(req.params.id));
  if (!form || form.owner_id !== req.user.id) {
    res.status(404).json({ error: "Form not found." });
    return null;
  }
  return form;
}

function loadOwnedLink(req, res, form) {
  const link = db.prepare("SELECT * FROM intake_form_links WHERE id = ?").get(Number(req.params.linkId));
  if (!link || link.form_id !== form.id) {
    res.status(404).json({ error: "Link not found." });
    return null;
  }
  return { ...link, status: intakeForms.effectiveLinkStatus(link) };
}

router.get("/", (req, res) => {
  res.json({ forms: intakeForms.listFormsForOwner(req.user.id) });
});

router.get("/:id", (req, res) => {
  const form = loadOwnedForm(req, res);
  if (!form) return;
  res.json({ form, links: intakeForms.linksForForm(form.id) });
});

router.post("/", (req, res) => {
  const { organizationId } = req.body || {};
  if (organizationId && !getMembership(organizationId, req.user.id)) {
    return res.status(403).json({ error: "You are not a member of that organization." });
  }
  if (!requirePaidTier(req, res, organizationId)) return;
  try {
    const form = intakeForms.createForm(req.user.id, organizationId || null, req.body || {});
    res.status(201).json({ form });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.put("/:id", (req, res) => {
  const form = loadOwnedForm(req, res);
  if (!form) return;
  try {
    const updated = intakeForms.updateForm(form, req.body || {});
    res.json({ form: updated });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.delete("/:id", (req, res) => {
  const form = loadOwnedForm(req, res);
  if (!form) return;
  intakeForms.deleteForm(form);
  res.json({ ok: true });
});

router.post("/:id/links", (req, res) => {
  const form = loadOwnedForm(req, res);
  if (!form) return;
  if (!requirePaidTier(req, res)) return;
  try {
    const result = intakeForms.sendFormToClient(form, req.user, req.body || {}, req);
    res.status(201).json({ ok: true, ...result });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.get("/:id/links/:linkId", (req, res) => {
  const form = loadOwnedForm(req, res);
  if (!form) return;
  const link = loadOwnedLink(req, res, form);
  if (!link) return;
  res.json({ link, answers: intakeForms.answersForDisplay(link) });
});

router.post("/:id/links/:linkId/revoke", (req, res) => {
  const form = loadOwnedForm(req, res);
  if (!form) return;
  const link = loadOwnedLink(req, res, form);
  if (!link) return;
  try {
    intakeForms.revokeLink(link);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/links/:linkId/answers/:fieldKey/reveal", (req, res) => {
  const form = loadOwnedForm(req, res);
  if (!form) return;
  const link = loadOwnedLink(req, res, form);
  if (!link) return;
  try {
    const value = intakeForms.revealAnswer(link, req.params.fieldKey, req.user.id);
    res.json({ value });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
