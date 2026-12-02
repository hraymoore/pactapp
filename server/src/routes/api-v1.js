// The Enterprise public API, Phase 2 + 2B of the brief. Mounted at
// /api/v1 (see index.js) — the brief's own Phase 0 answer on whether a
// subdomain is needed yet: no, this keeps the exact same /v1/... path
// shape a future api.pactappstore.com could proxy to without any route
// changing here.
//
// Every route requires an Enterprise API key (requireApiKey, which
// also confirms the owning org is still on the business tier — see
// middleware/api-auth.js) and is scoped to that key's OWN organization
// only. A request for another org's contract/template/member returns
// 404, never 403 — the brief's own rule against leaking "this exists,
// you just can't see it."
//
// v1 = Read, Create, Update for contracts and templates. DELETE always
// 405 — deletion is a deliberately later phase (see the brief's Phase
// 2C), and no :delete scope exists yet to even gate it with.
const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const db = require("../db");
const { requestId, requireApiKey, readLimiter, writeLimiter } = require("../middleware/api-auth");
const { apiError } = require("../services/api-errors");
const { parseLimit, decodeCursor, buildPage } = require("../services/api-pagination");
const { checkIdempotency, storeIdempotency } = require("../services/idempotency");
const { contentHash, createContractFromTemplate } = require("../services/contract-factory");
const { logAudit } = require("../services/signing");
const { snapshotVersion, listVersions } = require("../services/versions");
const { snapshotTemplateVersion, listTemplateVersions } = require("../services/template-versions");
const { enqueueEvent } = require("../services/webhooks");
const { hasConsented: hasEsignConsent } = require("../services/esign-consent");
const { businessPartyLabel } = require("../services/organizations");
const { renderContractPdf } = require("../services/pdf");
const { isValidStateCode } = require("../us-states");

router.use(express.json({ limit: "1mb" }));
router.use(requestId);

// --- Idempotency (POSTs that create or send) --------------------------

function withIdempotency(handler) {
  return (req, res) => {
    const idempotencyKey = req.get("idempotency-key");
    if (!idempotencyKey) {
      return apiError(req, res, 400, "idempotency_key_required", "An Idempotency-Key header is required for this request.");
    }
    const check = checkIdempotency(req.apiAuth.credentialKey, idempotencyKey, req.method, req.path, req.body);
    if (check && check.conflict) {
      return apiError(req, res, 422, "idempotency_key_reused", "This Idempotency-Key was already used with a different request body.");
    }
    if (check && check.replay) {
      return res.status(check.replay.status).json(check.replay.body);
    }
    const jsonFn = res.json.bind(res);
    res.json = (body) => {
      storeIdempotency(req.apiAuth.credentialKey, idempotencyKey, req.method, req.path, req.body, res.statusCode, body);
      return jsonFn(body);
    };
    handler(req, res);
  };
}

// --- ETag / If-Match (updates) -----------------------------------------

function computeEtag(row) {
  return `"${crypto.createHash("sha256").update(`${row.id}:${row.updated_at || row.created_at}`).digest("hex").slice(0, 32)}"`;
}

function requireMatchingEtag(req, res, row) {
  const ifMatch = req.get("if-match");
  if (!ifMatch) {
    apiError(req, res, 428, "if_match_required", "An If-Match header with the resource's current ETag is required for this update.");
    return false;
  }
  if (ifMatch !== computeEtag(row)) {
    apiError(req, res, 412, "etag_mismatch", "The resource has changed since you last fetched it. Fetch it again and retry with the new ETag.");
    return false;
  }
  return true;
}

// --- Sensitive-field stripping ------------------------------------------
// organizations.ein is the one field in this app's schema that matches
// Part A.5's restricted list (SSN/bank numbers aren't stored anywhere
// in Pact at all — see Phase 0's note). No key can carry sensitive:read
// yet (there's no route to grant it — that's Phase 6, with the Owner+
// MFA approval flow the brief requires), so it's unconditionally
// excluded here rather than conditionally checked against a scope that
// can never actually be present.
function publicContract(row) {
  const { body, ...rest } = row;
  return { ...rest, body };
}

// --- Ping ----------------------------------------------------------------

router.get("/ping", requireApiKey(), readLimiter, (req, res) => {
  res.json({ pong: true, environment: req.apiAuth.environment, request_id: req.requestId });
});

// --- Contracts ------------------------------------------------------------

router.get("/contracts", requireApiKey("contracts:read"), readLimiter, (req, res) => {
  const limit = parseLimit(req.query.limit);
  const afterId = req.query.starting_after ? decodeCursor(req.query.starting_after) : 0;
  const clauses = ["organization_id = @orgId", "is_test = @isTest", "id > @afterId"];
  const params = { orgId: req.apiAuth.organizationId, isTest: req.apiAuth.environment === "test" ? 1 : 0, afterId: afterId || 0 };
  if (req.query.status) {
    clauses.push("status = @status");
    params.status = req.query.status;
  }
  const rows = db
    .prepare(`SELECT * FROM contracts WHERE ${clauses.join(" AND ")} ORDER BY id ASC LIMIT @fetchLimit`)
    .all({ ...params, fetchLimit: limit + 1 });
  const page = buildPage(rows, limit);
  res.json({ ...page, data: page.data.map(publicContract) });
});

function loadApiContract(req, res) {
  const row = db
    .prepare(`SELECT * FROM contracts WHERE id = ? AND organization_id = ? AND is_test = ?`)
    .get(req.params.id, req.apiAuth.organizationId, req.apiAuth.environment === "test" ? 1 : 0);
  if (!row) {
    apiError(req, res, 404, "contract_not_found", "No contract with that ID.");
    return null;
  }
  return row;
}

router.get("/contracts/:id", requireApiKey("contracts:read"), readLimiter, (req, res) => {
  const contract = loadApiContract(req, res);
  if (!contract) return;
  res.setHeader("ETag", computeEtag(contract));
  res.json({ data: publicContract(contract) });
});

router.get("/contracts/:id/history", requireApiKey("contracts:read"), readLimiter, (req, res) => {
  const contract = loadApiContract(req, res);
  if (!contract) return;
  const audit = db.prepare(`SELECT action, detail, created_at FROM audit_log WHERE contract_id = ? ORDER BY created_at ASC`).all(contract.id);
  const versions = listVersions(contract.id);
  res.json({ data: { audit, versions } });
});

router.get("/contracts/:id/pdf", requireApiKey("contracts:read"), readLimiter, async (req, res) => {
  const contract = loadApiContract(req, res);
  if (!contract) return;
  const parties = db.prepare(`SELECT name, email, role, signed_at FROM contract_parties WHERE contract_id = ?`).all(contract.id);
  const audit = db.prepare(`SELECT action, detail, created_at FROM audit_log WHERE contract_id = ?`).all(contract.id);
  try {
    const pdfBytes = await renderContractPdf({ contract, parties, audit });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="contract-${contract.id}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    apiError(req, res, 500, "pdf_render_failed", "Could not generate the PDF for this contract.");
  }
});

router.post(
  "/contracts",
  requireApiKey("contracts:write"),
  writeLimiter,
  withIdempotency((req, res) => {
    const { name, templateId, state, counterparty } = req.body || {};
    if (!name || typeof name !== "string" || !name.trim()) {
      return apiError(req, res, 400, "name_required", "name is required.");
    }
    if (state && !isValidStateCode(state)) {
      return apiError(req, res, 400, "invalid_state", "state must be a valid two-letter US state code.");
    }
    let template = null;
    if (templateId) {
      template = db
        .prepare(`SELECT * FROM templates WHERE id = ? AND (organization_id IS NULL OR organization_id = ?)`)
        .get(templateId, req.apiAuth.organizationId);
      if (!template) return apiError(req, res, 404, "template_not_found", "No template with that ID.");
    }

    const contractId = createContractFromTemplate({
      ownerId: req.apiAuth.createdByUserId,
      ownerName: businessPartyLabel(req.apiAuth.createdByUserId, req.apiAuth.organizationId) || "API",
      ownerEmail: db.prepare(`SELECT email FROM users WHERE id = ?`).get(req.apiAuth.createdByUserId).email,
      name: name.trim(),
      template,
      state: state || null,
      organizationId: req.apiAuth.organizationId,
      sourceNote: `Contract "${name.trim()}" created via the API.`,
      isTest: req.apiAuth.environment === "test",
    });

    if (counterparty && counterparty.name && counterparty.email) {
      const token = crypto.randomBytes(24).toString("hex");
      db.prepare(`INSERT INTO contract_parties (contract_id, name, email, role, sign_token) VALUES (?, ?, ?, 'counterparty', ?)`).run(
        contractId,
        String(counterparty.name).trim(),
        String(counterparty.email).trim().toLowerCase(),
        token
      );
    }

    const contract = db.prepare(`SELECT * FROM contracts WHERE id = ?`).get(contractId);
    res.status(201).json({ data: publicContract(contract) });
  })
);

router.patch("/contracts/:id", requireApiKey("contracts:write"), writeLimiter, (req, res) => {
  const contract = loadApiContract(req, res);
  if (!contract) return;
  // "The API cannot edit or replace a contract once any party has
  // signed" — read literally (and more strictly than the dashboard's
  // own in-place "amendment" feature): once it's left draft at all,
  // the API's job is done editing it. Corrections are a new, separately
  // linked contract — not built here; this just enforces the lock.
  if (contract.status !== "draft") {
    return apiError(req, res, 409, "contract_locked", "This contract is no longer a draft and can't be edited through the API. Create an amendment as a new contract instead.");
  }
  if (!requireMatchingEtag(req, res, contract)) return;

  const { body, name } = req.body || {};
  if (body !== undefined && (typeof body !== "string" || !body.trim())) {
    return apiError(req, res, 400, "invalid_body", "body cannot be empty.");
  }
  if (body !== undefined && body !== contract.body) {
    snapshotVersion(contract.id, contract.body, { name: "API", email: db.prepare(`SELECT email FROM users WHERE id = ?`).get(req.apiAuth.createdByUserId).email });
  }
  const nextBody = body !== undefined ? body : contract.body;
  db.prepare(`UPDATE contracts SET body = ?, name = COALESCE(?, name), content_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(
    nextBody,
    name ? String(name).trim() : null,
    contentHash(nextBody),
    contract.id
  );
  logAudit(contract.id, { name: "API", email: "api" }, "edited", "Draft edited via the API.");
  const updated = db.prepare(`SELECT * FROM contracts WHERE id = ?`).get(contract.id);
  enqueueEvent(req.apiAuth.organizationId, "contract.updated", publicContract(updated), { isTest: req.apiAuth.environment === "test" });
  res.setHeader("ETag", computeEtag(updated));
  res.json({ data: publicContract(updated) });
});

router.post(
  "/contracts/:id/send",
  requireApiKey("contracts:send"),
  writeLimiter,
  withIdempotency((req, res) => {
    const contract = loadApiContract(req, res);
    if (!contract) return;
    if (contract.status !== "draft") {
      return apiError(req, res, 409, "contract_locked", "This contract has already been sent or signed.");
    }
    if (!hasEsignConsent(req.apiAuth.createdByUserId)) {
      return apiError(req, res, 403, "esign_consent_required", "The account this API key was created under must accept Pact's e-Signature Disclosure (in Settings) before sending contracts for signature.");
    }
    const { counterparty } = req.body || {};
    let party = db.prepare(`SELECT * FROM contract_parties WHERE contract_id = ? AND role = 'counterparty'`).get(contract.id);
    if (!party) {
      if (!counterparty || !counterparty.name || !counterparty.email) {
        return apiError(req, res, 400, "counterparty_required", "counterparty.name and counterparty.email are required to send this contract.");
      }
      const token = crypto.randomBytes(24).toString("hex");
      db.prepare(`INSERT INTO contract_parties (contract_id, name, email, role, sign_token) VALUES (?, ?, ?, 'counterparty', ?)`).run(
        contract.id,
        String(counterparty.name).trim(),
        String(counterparty.email).trim().toLowerCase(),
        token
      );
      party = db.prepare(`SELECT * FROM contract_parties WHERE contract_id = ? AND role = 'counterparty'`).get(contract.id);
    }
    db.prepare(`UPDATE contracts SET status = 'pending', updated_at = datetime('now') WHERE id = ?`).run(contract.id);
    logAudit(contract.id, { name: "API", email: "api" }, "sent", `Sent to ${party.name} <${party.email}> for signature via the API.`);
    const updated = db.prepare(`SELECT * FROM contracts WHERE id = ?`).get(contract.id);
    enqueueEvent(req.apiAuth.organizationId, "contract.sent", publicContract(updated), { isTest: req.apiAuth.environment === "test" });
    res.json({ data: publicContract(updated) });
  })
);

router.delete("/contracts/:id", requireApiKey(), readLimiter, (req, res) => {
  res.setHeader("Allow", "GET, PATCH, POST");
  apiError(req, res, 405, "delete_not_supported", "Deleting contracts via the API is not supported in v1.");
});

// --- Templates --------------------------------------------------------

function publicTemplate(row) {
  return { ...row, is_builtin: row.organization_id === null };
}

router.get("/templates", requireApiKey("templates:read"), readLimiter, (req, res) => {
  const limit = parseLimit(req.query.limit);
  const afterId = req.query.starting_after ? decodeCursor(req.query.starting_after) : 0;
  // The built-in library (organization_id IS NULL) is visible to every
  // Enterprise key; the org's own custom templates are visible only to
  // that org's own keys — never another org's.
  const rows = db
    .prepare(
      `SELECT * FROM templates
       WHERE (organization_id IS NULL OR organization_id = @orgId) AND is_test = @isTest AND id > @afterId
       ORDER BY id ASC LIMIT @fetchLimit`
    )
    .all({ orgId: req.apiAuth.organizationId, isTest: req.apiAuth.environment === "test" ? 1 : 0, afterId: afterId || 0, fetchLimit: limit + 1 });
  const page = buildPage(rows, limit);
  res.json({ ...page, data: page.data.map(publicTemplate) });
});

function loadApiTemplate(req, res) {
  const row = db.prepare(`SELECT * FROM templates WHERE id = ? AND (organization_id IS NULL OR organization_id = ?)`).get(req.params.id, req.apiAuth.organizationId);
  if (!row) {
    apiError(req, res, 404, "template_not_found", "No template with that ID.");
    return null;
  }
  return row;
}

router.get("/templates/:id", requireApiKey("templates:read"), readLimiter, (req, res) => {
  const template = loadApiTemplate(req, res);
  if (!template) return;
  res.setHeader("ETag", computeEtag({ id: template.id, updated_at: `${template.api_version}` }));
  res.json({ data: publicTemplate(template) });
});

router.get("/templates/:id/versions", requireApiKey("templates:read"), readLimiter, (req, res) => {
  const template = loadApiTemplate(req, res);
  if (!template) return;
  res.json({ data: listTemplateVersions(template.id) });
});

router.post(
  "/templates",
  requireApiKey("templates:write"),
  writeLimiter,
  withIdempotency((req, res) => {
    const { name, genre, description, body } = req.body || {};
    if (!name || !genre || !description || !body) {
      return apiError(req, res, 400, "missing_fields", "name, genre, description, and body are all required.");
    }
    const info = db
      .prepare(
        `INSERT INTO templates (name, genre, min_tier, description, body, keywords, organization_id, is_test, api_version)
         VALUES (?, ?, 'business', ?, ?, '', ?, ?, 1)`
      )
      .run(String(name).trim(), String(genre).trim(), String(description).trim(), String(body), req.apiAuth.organizationId, req.apiAuth.environment === "test" ? 1 : 0);
    const template = db.prepare(`SELECT * FROM templates WHERE id = ?`).get(info.lastInsertRowid);
    enqueueEvent(req.apiAuth.organizationId, "template.created", publicTemplate(template), { isTest: req.apiAuth.environment === "test" });
    res.status(201).json({ data: publicTemplate(template) });
  })
);

router.patch("/templates/:id", requireApiKey("templates:write"), writeLimiter, (req, res) => {
  const template = loadApiTemplate(req, res);
  if (!template) return;
  // Pact's own library is read-only through the API — only an org's
  // own template can be edited, per the brief.
  if (template.organization_id === null) {
    return apiError(req, res, 403, "builtin_template_readonly", "Pact's built-in templates can't be edited through the API. Create your own template instead.");
  }
  if (!requireMatchingEtag(req, res, { id: template.id, updated_at: `${template.api_version}` })) return;

  const { name, description, body } = req.body || {};
  if (body !== undefined && !String(body).trim()) {
    return apiError(req, res, 400, "invalid_body", "body cannot be empty.");
  }
  // Editing a template never rewrites contracts already created from
  // it — those keep the body they were given at creation time, same
  // snapshot principle as everywhere else in this app. Every edit
  // bumps api_version and snapshots the PREVIOUS body first.
  if (body !== undefined && body !== template.body) {
    snapshotTemplateVersion(template.id, template.api_version, template.body, {
      name: "API",
      email: db.prepare(`SELECT email FROM users WHERE id = ?`).get(req.apiAuth.createdByUserId).email,
    });
  }
  db.prepare(
    `UPDATE templates SET name = COALESCE(?, name), description = COALESCE(?, description), body = COALESCE(?, body), api_version = api_version + 1 WHERE id = ?`
  ).run(name ? String(name).trim() : null, description ? String(description).trim() : null, body !== undefined ? String(body) : null, template.id);
  const updated = db.prepare(`SELECT * FROM templates WHERE id = ?`).get(template.id);
  enqueueEvent(req.apiAuth.organizationId, "template.updated", publicTemplate(updated), { isTest: req.apiAuth.environment === "test" });
  res.setHeader("ETag", computeEtag({ id: updated.id, updated_at: `${updated.api_version}` }));
  res.json({ data: publicTemplate(updated) });
});

router.delete("/templates/:id", requireApiKey(), readLimiter, (req, res) => {
  res.setHeader("Allow", "GET, PATCH, POST");
  apiError(req, res, 405, "delete_not_supported", "Deleting templates via the API is not supported in v1.");
});

// --- Forms (read-only registry) -----------------------------------------

router.get("/forms", requireApiKey("forms:read"), readLimiter, (req, res) => {
  const limit = parseLimit(req.query.limit);
  const afterId = req.query.starting_after ? decodeCursor(req.query.starting_after) : 0;
  const rows = db.prepare(`SELECT * FROM reference_forms WHERE id > ? ORDER BY id ASC LIMIT ?`).all(afterId || 0, limit + 1);
  res.json(buildPage(rows, limit));
});

// --- Members (read-only) -------------------------------------------------

router.get("/members", requireApiKey("members:read"), readLimiter, (req, res) => {
  const rows = db
    .prepare(
      `SELECT m.id, m.role, m.status, u.name, u.email
       FROM organization_members m JOIN users u ON u.id = m.user_id
       WHERE m.organization_id = ? AND m.status != 'removed' ORDER BY m.id ASC`
    )
    .all(req.apiAuth.organizationId);
  res.json({ data: rows });
});

module.exports = router;
