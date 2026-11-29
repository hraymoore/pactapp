// Recurring/subscription billing for retainer clients — the automated
// half of contract_payment_terms.structure='recurring' (see services/
// payments.js for setup/pause/resume/cancel). A daily sweep finds every
// contract whose next cycle is due, creates a Stripe PaymentIntent for it
// exactly the way a payee's manual "Request Payment" click does today,
// and advances the next-charge date — so from cycle 2 onward, neither
// party has to remember to do anything. The payer's existing "Pay Now"
// button needs no changes at all: it already fetches whatever the latest
// payment_requested event is, which this sweep produces the same way a
// manual request does.
const db = require("../db");
const { logAudit } = require("./signing");
const { sendMail } = require("./mailer");
const { billingConfigured, createPaymentRequestIntent } = require("./billing-provider");
const { getPaymentTerms, getContractParties, findPartyUser, recordPaymentEvent, computeApplicationFeeCents } = require("./payments");

function addInterval(dateStr, interval) {
  const d = new Date(dateStr + "T00:00:00Z");
  if (interval === "weekly") {
    d.setUTCDate(d.getUTCDate() + 7);
  } else {
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return d.toISOString().slice(0, 10);
}

function dueContracts() {
  const today = new Date().toISOString().slice(0, 10);
  return db
    .prepare(
      `SELECT c.* FROM contracts c
       JOIN contract_payment_terms t ON t.contract_id = c.id
       WHERE t.structure = 'recurring' AND t.recurring_status = 'active'
         AND t.recurring_next_charge_at <= ? AND c.status = 'signed'`
    )
    .all(today);
}

// One contract's cycle — isolated in its own try/catch by the sweep so
// one payee's disconnected Stripe account, say, doesn't stop every other
// contract's cycle from being requested that day. A contract that can't
// be charged today (billing not configured, payee not payout-ready, no
// payer account) is left with its next_charge_at untouched, so the very
// next day's sweep retries it rather than silently skipping a cycle.
async function requestNextCycle(contract) {
  const terms = getPaymentTerms(contract.id);
  if (!terms || terms.structure !== "recurring" || terms.recurring_status !== "active") {
    return { ok: false, reason: "not an active recurring contract" };
  }
  if (!billingConfigured()) return { ok: false, reason: "billing not configured" };

  const { owner, counterparty } = getContractParties(contract.id);
  const payeeParty = terms.payee_party_id === owner.id ? owner : counterparty;
  const payerParty = payeeParty === owner ? counterparty : owner;

  const payeeUser = findPartyUser(payeeParty);
  const payerUser = findPartyUser(payerParty);
  if (!payeeUser || !payeeUser.stripe_connected_account_id || !payeeUser.stripe_charges_enabled) {
    return { ok: false, reason: "payee not payout-ready" };
  }
  if (!payerUser) return { ok: false, reason: "payer has no Pact account" };

  const amountCents = terms.total_amount_cents;
  const applicationFeeCents = computeApplicationFeeCents(amountCents);

  const intent = await createPaymentRequestIntent({
    amountCents,
    currency: terms.currency,
    payeeAccountId: payeeUser.stripe_connected_account_id,
    applicationFeeCents,
    metadata: { contractId: String(contract.id), payerUserId: String(payerUser.id), payeeUserId: String(payeeUser.id) },
  });

  recordPaymentEvent({
    contractId: contract.id,
    eventType: "payment_requested",
    stripePaymentIntentId: intent.id,
    amountCents,
    currency: terms.currency,
    payerUserId: payerUser.id,
    payeeUserId: payeeUser.id,
    rawStatus: intent.status,
  });
  logAudit(contract.id, null, "payment_requested", `Pact automatically requested this cycle's payment of ${(amountCents / 100).toFixed(2)} ${terms.currency.toUpperCase()}.`);
  sendMail({
    to: payerUser.email,
    subject: `Payment due: ${contract.name}`,
    text: `Your next recurring payment of ${(amountCents / 100).toFixed(2)} ${terms.currency.toUpperCase()} on "${contract.name}" is due. Open the contract on Pact to pay.`,
  });

  db.prepare("UPDATE contract_payment_terms SET recurring_next_charge_at = ? WHERE contract_id = ?").run(
    addInterval(terms.recurring_next_charge_at, terms.recurring_interval),
    contract.id
  );
  return { ok: true };
}

async function runRecurringBillingSweep() {
  const contracts = dueContracts();
  let requested = 0;
  const skipped = [];
  for (const contract of contracts) {
    try {
      const result = await requestNextCycle(contract);
      if (result.ok) {
        requested += 1;
      } else {
        skipped.push({ contractId: contract.id, reason: result.reason });
        console.log(`[pact] recurring billing: skipped contract #${contract.id} (${result.reason}).`);
      }
    } catch (err) {
      skipped.push({ contractId: contract.id, reason: err.message });
      console.error(`[pact] recurring billing: error on contract #${contract.id}:`, err.message);
    }
  }
  return { requested, skipped };
}

module.exports = { runRecurringBillingSweep, addInterval };
