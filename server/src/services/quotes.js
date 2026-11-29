// Proposal/quote builder: a payee drafts an itemized quote (description,
// quantity, unit price per line) and sends it to a prospective client who
// may not have a Pact account yet — same public-token-is-access model as
// document_requests and contract_parties.sign_token. On acceptance this
// auto-creates a real contract with payment terms pre-filled from the
// quote's total, reusing the existing single-structure payment flow rather
// than inventing a parallel one.
const crypto = require("crypto");
const db = require("../db");
const { sendMail } = require("./mailer");
const { createContractFromTemplate } = require("./contract-factory");
const payments = require("./payments");

const EXPIRES_IN_DAYS = 30;

function publicUrl() {
  return process.env.PUBLIC_URL || "https://www.pactappstore.com";
}

// Line items are the source of truth for the total — a client-computed
// total is never trusted. Quantities/unit prices are validated and
// re-summed here every time a quote is created or edited.
function normalizeLineItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    const err = new Error("A quote needs at least one line item.");
    err.status = 400;
    throw err;
  }
  return rawItems.map((raw, i) => {
    const description = String(raw.description || "").trim();
    const quantity = Number(raw.quantity);
    const unitPriceCents = Number(raw.unitPriceCents);
    if (!description) {
      const err = new Error(`Line item ${i + 1} needs a description.`);
      err.status = 400;
      throw err;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      const err = new Error(`Line item ${i + 1}'s quantity must be a positive whole number.`);
      err.status = 400;
      throw err;
    }
    if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
      const err = new Error(`Line item ${i + 1}'s unit price must be a whole number of cents.`);
      err.status = 400;
      throw err;
    }
    return { description, quantity, unitPriceCents, lineTotalCents: quantity * unitPriceCents };
  });
}

function totalOf(items) {
  return items.reduce((sum, it) => sum + it.lineTotalCents, 0);
}

function lineItemsForQuote(quoteId) {
  return db.prepare("SELECT * FROM quote_line_items WHERE quote_id = ? ORDER BY position ASC, id ASC").all(quoteId);
}

function getQuote(id) {
  return db.prepare("SELECT * FROM quotes WHERE id = ?").get(id);
}

// A quote past its expiration reads as 'expired' even before anything
// has run to flip the stored column — same "compute on read" shortcut
// document_requests.js uses, so a background sweep isn't required just
// to keep the status column honest for quotes nobody has opened since.
function effectiveStatus(quote) {
  if ((quote.status === "sent" || quote.status === "opened") && quote.expires_at && new Date(quote.expires_at).getTime() < Date.now()) {
    return "expired";
  }
  return quote.status;
}

function getQuoteWithItems(id) {
  const quote = getQuote(id);
  if (!quote) return null;
  return { ...quote, status: effectiveStatus(quote), lineItems: lineItemsForQuote(id) };
}

function listQuotesForOwner(ownerId) {
  const rows = db.prepare("SELECT * FROM quotes WHERE owner_id = ? ORDER BY created_at DESC").all(ownerId);
  return rows.map((q) => ({ ...q, status: effectiveStatus(q) }));
}

function writeLineItems(quoteId, items) {
  db.prepare("DELETE FROM quote_line_items WHERE quote_id = ?").run(quoteId);
  const insert = db.prepare(
    "INSERT INTO quote_line_items (quote_id, position, description, quantity, unit_price_cents, line_total_cents) VALUES (?, ?, ?, ?, ?, ?)"
  );
  items.forEach((it, i) => insert.run(quoteId, i, it.description, it.quantity, it.unitPriceCents, it.lineTotalCents));
}

function createQuote(ownerId, organizationId, input) {
  const title = String(input.title || "").trim();
  if (!title) {
    const err = new Error("Give this quote a title.");
    err.status = 400;
    throw err;
  }
  const clientName = String(input.clientName || "").trim();
  const clientEmail = String(input.clientEmail || "").trim().toLowerCase();
  if (!clientName || !clientEmail) {
    const err = new Error("The prospective client's name and email are required.");
    err.status = 400;
    throw err;
  }
  const items = normalizeLineItems(input.lineItems);
  const totalCents = totalOf(items);

  const info = db
    .prepare(
      "INSERT INTO quotes (owner_id, organization_id, title, client_name, client_email, message, state, currency, total_cents) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .run(
      ownerId,
      organizationId || null,
      title,
      clientName,
      clientEmail,
      input.message ? String(input.message).trim() : null,
      input.state || null,
      (input.currency || "usd").toLowerCase(),
      totalCents
    );
  const quoteId = info.lastInsertRowid;
  writeLineItems(quoteId, items);
  return getQuoteWithItems(quoteId);
}

function requireDraft(quote) {
  if (quote.status !== "draft") {
    const err = new Error("This quote has already been sent and can no longer be edited — revoke it and start a new one instead.");
    err.status = 409;
    throw err;
  }
}

function updateQuote(quote, input) {
  requireDraft(quote);
  const title = String(input.title || "").trim();
  if (!title) {
    const err = new Error("Give this quote a title.");
    err.status = 400;
    throw err;
  }
  const clientName = String(input.clientName || "").trim();
  const clientEmail = String(input.clientEmail || "").trim().toLowerCase();
  if (!clientName || !clientEmail) {
    const err = new Error("The prospective client's name and email are required.");
    err.status = 400;
    throw err;
  }
  const items = normalizeLineItems(input.lineItems);
  const totalCents = totalOf(items);

  db.prepare(
    "UPDATE quotes SET title = ?, client_name = ?, client_email = ?, message = ?, state = ?, currency = ?, total_cents = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(title, clientName, clientEmail, input.message ? String(input.message).trim() : null, input.state || null, (input.currency || "usd").toLowerCase(), totalCents, quote.id);
  writeLineItems(quote.id, items);
  return getQuoteWithItems(quote.id);
}

function deleteQuote(quote) {
  requireDraft(quote);
  db.prepare("DELETE FROM quotes WHERE id = ?").run(quote.id);
}

function sendQuote(quote, actingUser, req) {
  requireDraft(quote);
  if (lineItemsForQuote(quote.id).length === 0) {
    const err = new Error("Add at least one line item before sending this quote.");
    err.status = 400;
    throw err;
  }
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    "UPDATE quotes SET status = 'sent', token = ?, expires_at = ?, sent_at = datetime('now'), updated_at = datetime('now') WHERE id = ?"
  ).run(token, expiresAt, quote.id);

  const base = req ? `${req.protocol}://${req.get("host")}` : publicUrl();
  const link = `${base}/quote.html?token=${token}`;
  const mailResult = sendMail({
    to: quote.client_email,
    subject: `${actingUser.name} sent you a quote: ${quote.title}`,
    text: `${actingUser.name} sent you a quote on Pact for "${quote.title}" (${(quote.total_cents / 100).toFixed(2)} ${quote.currency.toUpperCase()}).\n\nReview and respond here: ${link}`,
  });
  return { link, emailSent: mailResult.sent, emailNote: mailResult.note };
}

function revokeQuote(quote) {
  if (quote.status !== "sent" && quote.status !== "opened") {
    const err = new Error("Only a quote that's awaiting a response can be revoked.");
    err.status = 409;
    throw err;
  }
  db.prepare("UPDATE quotes SET status = 'revoked', responded_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(quote.id);
}

function getQuoteByToken(token) {
  const quote = db.prepare("SELECT * FROM quotes WHERE token = ?").get(token);
  if (!quote) return null;
  const status = effectiveStatus(quote);
  if (status === "sent") {
    db.prepare("UPDATE quotes SET status = 'opened', opened_at = datetime('now') WHERE id = ?").run(quote.id);
    return { ...quote, status: "opened", lineItems: lineItemsForQuote(quote.id) };
  }
  return { ...quote, status, lineItems: lineItemsForQuote(quote.id) };
}

// Builds the services agreement a quote turns into — original Pact
// wording (not copied from a proprietary form), in the same numbered-
// section / [STATE]-placeholder style as the browsable template catalog
// (see seed-templates.js), but already filled in with the real deal data
// instead of blanks, since it's generated from a specific accepted quote.
function buildQuoteAgreementBody({ title, providerName, clientName, lineItems, currency, message }) {
  const fmt = (c) => `${(c / 100).toFixed(2)} ${currency.toUpperCase()}`;
  const itemLines = lineItems.map((li, i) => `  ${i + 1}. ${li.description} — Qty ${li.quantity} x ${fmt(li.unit_price_cents)} = ${fmt(li.line_total_cents)}`).join("\n");
  const total = totalOf(lineItems.map((li) => ({ lineTotalCents: li.line_total_cents })));

  const sections = [
    `SERVICES AGREEMENT — ${title}`,
    "",
    `This Agreement is entered into by and between ${clientName} ("Client") and ${providerName} ("Provider"), based on a quote Client accepted through Pact.`,
    "",
    "1. SCOPE OF WORK",
    "Provider will deliver the following, itemized below:",
    itemLines,
    "",
    `Total agreed price: ${fmt(total)}.`,
    "",
    "2. CHANGES TO SCOPE",
    "Any work beyond the items listed above is outside this Agreement and requires a new quote or a written change order before Provider begins it.",
    "",
    "3. PAYMENT",
    "Payment terms for this Agreement are set out below and are processed through Pact's Payment panel.",
    "",
    "4. INDEPENDENT CONTRACTOR STATUS",
    "Provider is an independent contractor, not an employee of Client, and is responsible for its own taxes, insurance, and equipment.",
    "",
    "5. TERMINATION",
    "Either party may terminate this Agreement with 14 days' written notice. Client will pay Provider for all itemized work completed up to the termination date.",
    "",
    "6. GOVERNING LAW",
    "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
    "",
    "7. SIGNATURES",
    "By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.",
  ];
  if (message) sections.push("", `Note from Provider: ${message}`);
  sections.push(
    "",
    "[This is a starting-point draft generated from an accepted Pact quote, not legal advice. Review before relying on it for a high-stakes engagement.]"
  );
  return sections.join("\n");
}

// Accepting a quote drafts the contract and sets its payment terms, but
// deliberately does NOT flip it to 'pending' or email a sign link yet —
// sending for signature still goes through the owner's normal "Send"
// action in the dashboard, which is also where Pact's e-signature
// consent gate lives (routes/contracts.js POST /:id/send). That route
// already handles "the counterparty party row already exists" cleanly,
// so nothing there needs to change.
function acceptQuoteByToken(token, { name, email }) {
  const quote = db.prepare("SELECT * FROM quotes WHERE token = ?").get(token);
  if (!quote) {
    const err = new Error("This link isn't valid.");
    err.status = 404;
    throw err;
  }
  const status = effectiveStatus(quote);
  if (status !== "sent" && status !== "opened") {
    const err = new Error(
      status === "expired" ? "This quote has expired." : `This quote has already been ${status}.`
    );
    err.status = 409;
    throw err;
  }
  const acceptingName = String(name || quote.client_name || "").trim();
  const acceptingEmail = String(email || quote.client_email || "").trim().toLowerCase();
  if (!acceptingName || !acceptingEmail) {
    const err = new Error("Your name and email are required to accept this quote.");
    err.status = 400;
    throw err;
  }

  const owner = db.prepare("SELECT * FROM users WHERE id = ?").get(quote.owner_id);
  const lineItems = lineItemsForQuote(quote.id);
  const body = buildQuoteAgreementBody({
    title: quote.title,
    providerName: owner.name,
    clientName: acceptingName,
    lineItems,
    currency: quote.currency,
    message: quote.message,
  });

  const contractId = createContractFromTemplate({
    ownerId: owner.id,
    ownerName: owner.name,
    ownerEmail: owner.email,
    name: quote.title,
    template: { id: null, body, genre: "Quote-Generated Agreement", ai_restricted: 0 },
    state: quote.state,
    organizationId: quote.organization_id,
    sourceNote: `Contract drafted from an accepted quote ("${quote.title}").`,
  });

  const counterpartyToken = crypto.randomBytes(24).toString("hex");
  db.prepare(
    "INSERT INTO contract_parties (contract_id, name, email, role, sign_token) VALUES (?, ?, ?, 'counterparty', ?)"
  ).run(contractId, acceptingName, acceptingEmail, counterpartyToken);

  const contract = db.prepare("SELECT * FROM contracts WHERE id = ?").get(contractId);
  payments.setPaymentTerms(
    contract,
    { totalAmountCents: quote.total_cents, structure: "single", payeeEmail: owner.email, currency: quote.currency },
    { name: owner.name, email: owner.email }
  );

  db.prepare(
    "UPDATE quotes SET status = 'accepted', responded_at = datetime('now'), resulting_contract_id = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(contractId, quote.id);

  sendMail({
    to: owner.email,
    subject: `Quote accepted: ${quote.title}`,
    text: `${acceptingName} <${acceptingEmail}> accepted your quote "${quote.title}". Pact drafted a contract for it with the agreed payment terms pre-filled — open it on your dashboard and send it for signature when you're ready.`,
  });

  return contractId;
}

function declineQuoteByToken(token, { reason }) {
  const quote = db.prepare("SELECT * FROM quotes WHERE token = ?").get(token);
  if (!quote) {
    const err = new Error("This link isn't valid.");
    err.status = 404;
    throw err;
  }
  const status = effectiveStatus(quote);
  if (status !== "sent" && status !== "opened") {
    const err = new Error(
      status === "expired" ? "This quote has expired." : `This quote has already been ${status}.`
    );
    err.status = 409;
    throw err;
  }
  db.prepare(
    "UPDATE quotes SET status = 'declined', decline_reason = ?, responded_at = datetime('now'), updated_at = datetime('now') WHERE id = ?"
  ).run(reason ? String(reason).trim() : null, quote.id);

  const owner = db.prepare("SELECT * FROM users WHERE id = ?").get(quote.owner_id);
  sendMail({
    to: owner.email,
    subject: `Quote declined: ${quote.title}`,
    text: `${quote.client_name} <${quote.client_email}> declined your quote "${quote.title}".${reason ? ` Reason: ${reason}` : ""}`,
  });
}

module.exports = {
  createQuote,
  getQuote,
  getQuoteWithItems,
  listQuotesForOwner,
  updateQuote,
  deleteQuote,
  sendQuote,
  revokeQuote,
  getQuoteByToken,
  acceptQuoteByToken,
  declineQuoteByToken,
  effectiveStatus,
};
