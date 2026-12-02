const crypto = require("crypto");
const db = require("../db");
const { logAudit } = require("./signing");
const { stateName } = require("../us-states");
const { businessPartyLabel } = require("./organizations");
const { enqueueEvent } = require("./webhooks");

function contentHash(body) {
  return crypto.createHash("sha256").update(body, "utf8").digest("hex");
}

// A generic ('ALL'-state) template's governing-law clause carries a
// [STATE] placeholder — see buildBody() in seed-templates.js. Deep,
// state-specific templates already name their state directly and don't
// need this. Auto-inserting it here means the user never has to remember
// to fill it in themselves.
function applyGoverningLaw(body, stateCode) {
  if (!stateCode) return body;
  return body.replace(/\[STATE\]/g, stateName(stateCode));
}

// Shared by normal contract creation (routes/contracts.js) and one-time
// purchase fulfillment (services/purchases.js) so both produce an
// identical contract + owner-party + audit-log shape. Tier/payment
// authorization is the caller's job — this just creates the row.
function createContractFromTemplate({ ownerId, ownerName, ownerEmail, name, template, state, organizationId, sourceNote, isTest = false }) {
  let body = template ? template.body : "[Start drafting your contract here.]";
  const genre = template ? template.genre : null;
  const aiRestricted = template ? template.ai_restricted : 0;
  body = applyGoverningLaw(body, state);

  const info = db
    .prepare(
      "INSERT INTO contracts (owner_id, name, genre, body, status, template_id, content_hash, state, ai_restricted, organization_id, is_test) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)"
    )
    .run(
      ownerId,
      name,
      genre,
      body,
      template ? template.id : null,
      contentHash(body),
      state || null,
      aiRestricted ? 1 : 0,
      organizationId || null,
      isTest ? 1 : 0
    );
  const contractId = info.lastInsertRowid;

  // Enterprise/business accounts get this snapshotted as "Legal Name on
  // behalf of Business Name" at creation time (see businessPartyLabel) —
  // snapshotted, not a live join, same as ownerName/ownerEmail already
  // are, so a later account rename never rewrites how an existing
  // contract reads.
  const partyName = businessPartyLabel(ownerId, organizationId) || ownerName;

  db.prepare(
    "INSERT INTO contract_parties (contract_id, user_id, name, email, role, signed_at) VALUES (?, ?, ?, ?, 'owner', NULL)"
  ).run(contractId, ownerId, partyName, ownerEmail);

  logAudit(
    contractId,
    { name: partyName, email: ownerEmail },
    "created",
    sourceNote || `Contract "${name}" created${template ? " from a template" : ""}.`
  );

  if (organizationId) {
    const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(contractId);
    enqueueEvent(organizationId, "contract.created", publicContractForWebhook(contract), { isTest });
  }

  return contractId;
}

// A deliberately small, webhook-specific projection — not the API's
// own publicContract() from routes/api-v1.js, since pulling in that
// module here would reach back into the whole /v1 router just for a
// shape helper. Same spirit: identifiers and status, never body text.
function publicContractForWebhook(contract) {
  return {
    id: contract.id,
    name: contract.name,
    status: contract.status,
    genre: contract.genre,
    state: contract.state,
    template_id: contract.template_id,
    organization_id: contract.organization_id,
    created_at: contract.created_at,
  };
}

module.exports = { contentHash, createContractFromTemplate, applyGoverningLaw };
