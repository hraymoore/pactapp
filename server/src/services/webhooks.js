// Webhooks for the Enterprise API, brief Phase 4: HTTPS delivery of
// account-side events (contract/template lifecycle) to an org's own
// endpoint, HMAC-signed so the receiver can verify authenticity,
// retried with backoff, auto-disabled on sustained failure.
const crypto = require("crypto");
const https = require("https");
const http = require("http");
const db = require("../db");
const { isEnterpriseOrg, logOrgAudit } = require("./enterprise-org");
const { mailerConfigured, sendMail } = require("./mailer");
const { encryptSecret, decryptSecret } = require("./webhook-crypto");
const { isValidWebhookUrlShape, resolveSafeAddress } = require("./webhook-ssrf");

// Versioned in name only for now ("resource.action") — there's a
// single API version (v1) to version against, so a numeric scheme
// would have nothing to distinguish yet; add one if v2 ever exists.
const EVENT_TYPES = [
  "contract.created",
  "contract.updated",
  "contract.sent",
  "contract.signed",
  "template.created",
  "template.updated",
];

// Per-delivery retry backoff, totaling ~3 days before giving up on
// THAT delivery — the first attempt happens immediately on enqueue
// (see enqueueEvent), these are the gaps between every retry after it.
const RETRY_SCHEDULE_SECONDS = [5 * 60, 30 * 60, 2 * 3600, 6 * 3600, 12 * 3600, 24 * 3600, 48 * 3600, 72 * 3600];
const PREVIOUS_SECRET_OVERLAP_MS = 24 * 60 * 60 * 1000;
// Consecutive fully-exhausted deliveries (not single failed attempts)
// before the ENDPOINT itself auto-disables — one bad event shouldn't
// kill an otherwise-healthy integration, but a sustained pattern should.
const AUTO_DISABLE_THRESHOLD = 5;
const DELIVERY_TIMEOUT_MS = 10 * 1000;

function randomSecret() {
  return `whsec_${crypto.randomBytes(32).toString("base64url")}`;
}

function appScopesList(raw) {
  return raw ? raw.split(",").filter(Boolean) : [];
}

function publicEndpoint(row) {
  return {
    id: row.id,
    url: row.url,
    description: row.description,
    environment: row.environment,
    eventTypes: appScopesList(row.event_types),
    signingSecretPrefix: row.signing_secret_prefix,
    status: row.status,
    consecutiveFailures: row.consecutive_failures,
    disabledAt: row.disabled_at,
    disabledReason: row.disabled_reason,
    createdAt: row.created_at,
    createdByUserId: row.created_by_user_id,
  };
}

async function createWebhookEndpoint({ organizationId, createdByUserId, url, description, environment, eventTypes }) {
  const shape = isValidWebhookUrlShape(url);
  if (!shape.ok) throw Object.assign(new Error(shape.reason), { status: 400 });
  const unknown = (eventTypes || []).filter((e) => !EVENT_TYPES.includes(e));
  if (unknown.length) throw Object.assign(new Error(`Unknown event type(s): ${unknown.join(", ")}`), { status: 400 });

  // Phase 7 finding: this header comment (and the one on resolveSafeAddress
  // itself) already claimed the SSRF check ran "at save time AND at
  // delivery time" -- it didn't; only delivery time actually called
  // resolveSafeAddress. Not an exploitable SSRF on its own (the delivery-
  // time IP-pinned check below still blocks the real network request
  // every time), but a member could save a private/metadata URL with no
  // error and only find out when deliveries start silently failing. This
  // makes the save path match what was already documented and tested for.
  // Only a CONFIRMED private/reserved resolution is rejected here -- an
  // unresolvable hostname is let through (delivery time will fail/retry/
  // exhaust it normally), since a lookup failure here just means "we
  // don't know yet," not "this is a known-bad destination."
  try {
    await resolveSafeAddress(shape.url.hostname);
  } catch (err) {
    if (err.blocked) throw Object.assign(new Error(err.message), { status: 400 });
  }

  const rawSecret = randomSecret();
  const info = db
    .prepare(
      `INSERT INTO webhook_endpoints (organization_id, created_by_user_id, url, description, environment, event_types, signing_secret_encrypted, signing_secret_prefix)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(organizationId, createdByUserId, url, description || null, environment, (eventTypes || []).join(","), encryptSecret(rawSecret), rawSecret.slice(0, 12));
  return { id: info.lastInsertRowid, rawSecret };
}

function listWebhookEndpointsForOrg(organizationId, createdByUserId) {
  const rows = createdByUserId
    ? db.prepare(`SELECT * FROM webhook_endpoints WHERE organization_id = ? AND created_by_user_id = ? ORDER BY created_at DESC`).all(organizationId, createdByUserId)
    : db.prepare(`SELECT * FROM webhook_endpoints WHERE organization_id = ? ORDER BY created_at DESC`).all(organizationId);
  return rows.map(publicEndpoint);
}

function findEndpointById(organizationId, endpointId) {
  return db.prepare(`SELECT * FROM webhook_endpoints WHERE id = ? AND organization_id = ?`).get(endpointId, organizationId);
}

function rollEndpointSecret(organizationId, endpointId) {
  const endpoint = findEndpointById(organizationId, endpointId);
  if (!endpoint) return null;
  const rawSecret = randomSecret();
  db.prepare(
    `UPDATE webhook_endpoints
     SET previous_signing_secret_encrypted = signing_secret_encrypted,
         previous_secret_expires_at = ?,
         signing_secret_encrypted = ?,
         signing_secret_prefix = ?
     WHERE id = ?`
  ).run(new Date(Date.now() + PREVIOUS_SECRET_OVERLAP_MS).toISOString(), encryptSecret(rawSecret), rawSecret.slice(0, 12), endpointId);
  return { rawSecret };
}

function setEndpointEnabled(organizationId, endpointId, enabled) {
  const info = db
    .prepare(`UPDATE webhook_endpoints SET status = ?, disabled_at = ?, disabled_reason = ?, consecutive_failures = 0 WHERE id = ? AND organization_id = ?`)
    .run(enabled ? "enabled" : "disabled", enabled ? null : new Date().toISOString(), enabled ? null : "Disabled manually.", endpointId, organizationId);
  return info.changes > 0;
}

function deleteEndpoint(organizationId, endpointId) {
  const info = db.prepare(`DELETE FROM webhook_endpoints WHERE id = ? AND organization_id = ?`).run(endpointId, organizationId);
  return info.changes > 0;
}

function listDeliveries(organizationId, endpointId, limit = 50) {
  const endpoint = findEndpointById(organizationId, endpointId);
  if (!endpoint) return null;
  return db
    .prepare(`SELECT * FROM webhook_deliveries WHERE webhook_endpoint_id = ? ORDER BY id DESC LIMIT ?`)
    .all(endpointId, limit);
}

// --- Signing --------------------------------------------------------------

// Stripe's own documented scheme: t=<unix_ts>,v1=<hmac of "t.body">
// [,v0=<same, but with the PREVIOUS secret, only while it's still in
// its 24h overlap window>]. Recomputed fresh on every delivery attempt
// — t is never reused from an earlier try, so a receiver's own 5-
// minute replay-window check never rejects a legitimate retry just
// because it happened hours after the original attempt.
function signPayload(endpoint, bodyString, timestamp) {
  const secret = decryptSecret(endpoint.signing_secret_encrypted);
  const v1 = crypto.createHmac("sha256", secret).update(`${timestamp}.${bodyString}`).digest("hex");
  let header = `t=${timestamp},v1=${v1}`;
  if (endpoint.previous_signing_secret_encrypted && endpoint.previous_secret_expires_at && new Date(endpoint.previous_secret_expires_at).getTime() > Date.now()) {
    const previousSecret = decryptSecret(endpoint.previous_signing_secret_encrypted);
    const v0 = crypto.createHmac("sha256", previousSecret).update(`${timestamp}.${bodyString}`).digest("hex");
    header += `,v0=${v0}`;
  }
  return header;
}

// --- Enqueue + deliver ------------------------------------------------------

// Thin, per the brief — only non-sensitive identifiers, mirroring what
// routes/api-v1.js's own publicContract/publicTemplate already choose
// to expose, never raw contract body text or anything SSN/EIN/bank-
// adjacent (nothing in this app's contract/template rows is, but the
// shape here is deliberately minimal regardless).
function buildEventPayload(eventId, eventType, dataObject) {
  return JSON.stringify({ id: eventId, type: eventType, created: Math.floor(Date.now() / 1000), data: { object: dataObject } });
}

// Called from the handful of chokepoints that create/change a
// contract or template (see services/contract-factory.js,
// services/signing.js, routes/api-v1.js) — never fired for a
// non-Enterprise org (no endpoint could exist to receive it anyway,
// since registering one is itself Enterprise-gated) or when nothing
// is actually subscribed.
function enqueueEvent(organizationId, eventType, dataObject, { isTest = false } = {}) {
  if (!organizationId || !isEnterpriseOrg(organizationId)) return [];
  const environment = isTest ? "test" : "live";
  const endpoints = db
    .prepare(`SELECT * FROM webhook_endpoints WHERE organization_id = ? AND environment = ? AND status = 'enabled'`)
    .all(organizationId, environment)
    .filter((e) => {
      const subscribed = appScopesList(e.event_types);
      return subscribed.length === 0 || subscribed.includes(eventType);
    });
  if (endpoints.length === 0) return [];

  const eventId = `evt_${crypto.randomBytes(16).toString("base64url")}`;
  const payload = buildEventPayload(eventId, eventType, dataObject);
  const deliveryIds = endpoints.map((endpoint) => {
    const info = db
      .prepare(`INSERT INTO webhook_deliveries (webhook_endpoint_id, event_id, event_type, payload) VALUES (?, ?, ?, ?)`)
      .run(endpoint.id, eventId, eventType, payload);
    return info.lastInsertRowid;
  });
  // Fire-and-forget: the request handler that triggered this (a
  // contract create/send, a signature) must not block on a third
  // party's network round trip. The retry cron is the backstop for
  // anything that doesn't land on this first, immediate attempt.
  for (const id of deliveryIds) setImmediate(() => attemptDelivery(id).catch(() => {}));
  return deliveryIds;
}

function notifyAdminsOfDisable(endpoint) {
  if (!mailerConfigured()) return;
  const admins = db
    .prepare(`SELECT u.email FROM organization_members m JOIN users u ON u.id = m.user_id WHERE m.organization_id = ? AND m.role IN ('owner', 'admin') AND m.status != 'removed'`)
    .all(endpoint.organization_id);
  const text = `Your webhook endpoint ${endpoint.url} has been automatically disabled after ${AUTO_DISABLE_THRESHOLD} consecutive failed events. Re-enable it from Settings > Developers once the issue is fixed.`;
  for (const admin of admins) sendMail({ to: admin.email, subject: "A webhook endpoint was disabled", text });
}

async function attemptDelivery(deliveryId) {
  const delivery = db.prepare(`SELECT * FROM webhook_deliveries WHERE id = ?`).get(deliveryId);
  if (!delivery || delivery.status !== "pending") return;
  const endpoint = db.prepare(`SELECT * FROM webhook_endpoints WHERE id = ?`).get(delivery.webhook_endpoint_id);
  if (!endpoint || endpoint.status !== "enabled") {
    db.prepare(`UPDATE webhook_deliveries SET status = 'exhausted', last_attempted_at = datetime('now') WHERE id = ?`).run(deliveryId);
    return;
  }

  let outcome;
  try {
    const url = new URL(endpoint.url);
    const resolved = await resolveSafeAddress(url.hostname); // re-checked at delivery time, not just at save time
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signPayload(endpoint, delivery.payload, timestamp);
    outcome = await sendSignedRequest(url, resolved.address, resolved.family, {
      "Content-Type": "application/json",
      "Pact-Signature": signature,
      "Pact-Event-Id": delivery.event_id,
    }, delivery.payload);
  } catch (err) {
    outcome = { ok: false, status: null, body: String(err.message || err).slice(0, 500) };
  }

  const attemptCount = delivery.attempt_count + 1;
  if (outcome.ok) {
    db.prepare(`UPDATE webhook_deliveries SET status = 'delivered', attempt_count = ?, last_attempted_at = datetime('now'), last_response_status = ?, last_response_body = ? WHERE id = ?`).run(
      attemptCount, outcome.status, (outcome.body || "").slice(0, 500), deliveryId
    );
    db.prepare(`UPDATE webhook_endpoints SET consecutive_failures = 0 WHERE id = ?`).run(endpoint.id);
    return;
  }

  const willRetry = attemptCount - 1 < RETRY_SCHEDULE_SECONDS.length;
  if (willRetry) {
    const delaySeconds = RETRY_SCHEDULE_SECONDS[attemptCount - 1];
    db.prepare(`UPDATE webhook_deliveries SET attempt_count = ?, last_attempted_at = datetime('now'), last_response_status = ?, last_response_body = ?, next_attempt_at = ? WHERE id = ?`).run(
      attemptCount, outcome.status, (outcome.body || "").slice(0, 500), new Date(Date.now() + delaySeconds * 1000).toISOString(), deliveryId
    );
    return;
  }

  db.prepare(`UPDATE webhook_deliveries SET status = 'exhausted', attempt_count = ?, last_attempted_at = datetime('now'), last_response_status = ?, last_response_body = ? WHERE id = ?`).run(
    attemptCount, outcome.status, (outcome.body || "").slice(0, 500), deliveryId
  );
  const failures = endpoint.consecutive_failures + 1;
  if (failures >= AUTO_DISABLE_THRESHOLD) {
    db.prepare(`UPDATE webhook_endpoints SET status = 'disabled', disabled_at = datetime('now'), disabled_reason = ?, consecutive_failures = ? WHERE id = ?`).run(
      `Auto-disabled after ${AUTO_DISABLE_THRESHOLD} consecutive failed events.`, failures, endpoint.id
    );
    logOrgAudit({ organizationId: endpoint.organization_id, action: "webhook_endpoint.auto_disabled", detail: `url=${endpoint.url}` });
    notifyAdminsOfDisable(endpoint);
  } else {
    db.prepare(`UPDATE webhook_endpoints SET consecutive_failures = ? WHERE id = ?`).run(failures, endpoint.id);
  }
}

// Processes every delivery whose next_attempt_at has arrived — the
// retry backstop, run by the Render Cron Job (see
// scripts/send-webhook-deliveries.js). The immediate, fire-and-forget
// attempt in enqueueEvent handles the common "it worked the first
// time" case; this is what actually guarantees the 3-day retry window
// when it doesn't.
async function processDueDeliveries() {
  const due = db.prepare(`SELECT id FROM webhook_deliveries WHERE status = 'pending' AND next_attempt_at <= datetime('now')`).all();
  for (const row of due) await attemptDelivery(row.id);
  return due.length;
}

function resendDelivery(organizationId, endpointId, deliveryId) {
  const endpoint = findEndpointById(organizationId, endpointId);
  if (!endpoint) return null;
  const original = db.prepare(`SELECT * FROM webhook_deliveries WHERE id = ? AND webhook_endpoint_id = ?`).get(deliveryId, endpointId);
  if (!original) return null;
  const info = db
    .prepare(`INSERT INTO webhook_deliveries (webhook_endpoint_id, event_id, event_type, payload) VALUES (?, ?, ?, ?)`)
    .run(endpoint.id, original.event_id, original.event_type, original.payload);
  setImmediate(() => attemptDelivery(info.lastInsertRowid).catch(() => {}));
  return info.lastInsertRowid;
}

function sendTestEvent(organizationId, endpointId) {
  const endpoint = findEndpointById(organizationId, endpointId);
  if (!endpoint) return null;
  const eventId = `evt_test_${crypto.randomBytes(12).toString("base64url")}`;
  const payload = buildEventPayload(eventId, "webhook.test", { message: "This is a test event from Pact." });
  const info = db
    .prepare(`INSERT INTO webhook_deliveries (webhook_endpoint_id, event_id, event_type, payload) VALUES (?, ?, 'webhook.test', ?)`)
    .run(endpoint.id, eventId, payload);
  setImmediate(() => attemptDelivery(info.lastInsertRowid).catch(() => {}));
  return info.lastInsertRowid;
}

// --- HTTP delivery, IP-pinned to the address resolveSafeAddress just
// validated (so the connection can't resolve to a DIFFERENT, unsafe
// address than the one that was actually checked — the other half of
// the SSRF defense, not just re-checking DNS on a schedule). ---------

function sendSignedRequest(url, resolvedIp, family, headers, bodyString) {
  return new Promise((resolve) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || (url.protocol === "https:" ? 443 : 80),
        path: url.pathname + (url.search || ""),
        method: "POST",
        headers: { ...headers, "Content-Length": Buffer.byteLength(bodyString) },
        timeout: DELIVERY_TIMEOUT_MS,
        // Node's net module requests ALL resolved addresses by default
        // (Happy Eyeballs-style `lookupAndConnectMultiple`), which calls
        // this with options.all=true and expects an ARRAY back — the
        // plain single-address 3-arg dns.lookup callback shape only
        // applies when options.all is falsy. Handling only one shape
        // silently threw ERR_INVALID_IP_ADDRESS on every delivery.
        lookup: (_hostname, options, callback) => {
          if (options && options.all) return callback(null, [{ address: resolvedIp, family }]);
          callback(null, resolvedIp, family);
        },
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const body = Buffer.concat(chunks).toString("utf8");
          resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, body });
        });
      }
    );
    req.on("timeout", () => req.destroy(new Error("Request timed out.")));
    req.on("error", (err) => resolve({ ok: false, status: null, body: String(err.message || err) }));
    req.write(bodyString);
    req.end();
  });
}

module.exports = {
  EVENT_TYPES,
  AUTO_DISABLE_THRESHOLD,
  publicEndpoint,
  createWebhookEndpoint,
  listWebhookEndpointsForOrg,
  findEndpointById,
  rollEndpointSecret,
  setEndpointEnabled,
  deleteEndpoint,
  listDeliveries,
  enqueueEvent,
  attemptDelivery,
  processDueDeliveries,
  resendDelivery,
  sendTestEvent,
};
