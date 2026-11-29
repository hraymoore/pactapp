// The Contractor Payment Tracker (B8) — "for payers using Pact
// payments: show total paid per contractor per calendar year and flag
// when the $2,000 threshold is crossed." This is a read-only reporting
// layer over the existing payment_events ledger; it writes nothing and
// files nothing with the IRS. See routes/contractor-payments.js.
//
// Identity for "per contractor" comes from contract_payment_terms's
// payee_party_id -> contract_parties, not from payment_events.payee_
// user_id: a contractor may never have a Pact account at all, and
// contract_parties always has a name/email regardless. The *payer*
// (the logged-in user viewing this) is matched the same way routes/
// contracts.js's GET /:id/payment computes myRole — by email, against
// whichever contract_parties row is the payer on that contract's terms.
const db = require("../db");

// Only credit events actually move money (mirrors services/payments.js's
// own CREDIT_EVENTS set) — a refund or a failed/disputed charge is not
// "money paid to a contractor."
const CREDIT_EVENT_TYPES = ["payment_succeeded", "off_platform_confirmed"];

// Raised by the One Big Beautiful Bill Act starting with 2026 payments;
// $600 for 2025 and earlier (see server/data-static/forms.json's own 1099-nec entry,
// which carries the same caveat) — re-confirm against IRS.gov each
// filing season rather than treating this as permanent.
function thresholdCentsForYear(year) {
  return year >= 2026 ? 200000 : 60000;
}

function emptyBucket() {
  return { processorCents: 0, achCents: 0, checkCents: 0, otherCents: 0 };
}

// Every (contractor, year) total for contracts where `user` is the
// payer, bucketed by how the money moved. source='stripe' is always
// "card or payment network," reported by the processor on 1099-K and
// excluded from the 1099-NEC subtotal; source='off_platform_confirmed'
// is split further by its method column (added for this feature).
function getContractorPaymentSummary(user) {
  const rows = db
    .prepare(
      `SELECT
         payee_party.name AS contractor_name,
         payee_party.email AS contractor_email,
         strftime('%Y', pe.occurred_at) AS year,
         pe.source AS source,
         pe.method AS method,
         pe.amount_cents AS amount_cents
       FROM payment_events pe
       JOIN contracts c ON c.id = pe.contract_id
       JOIN contract_payment_terms cpt ON cpt.contract_id = c.id
       JOIN contract_parties payer_party ON payer_party.id = cpt.payer_party_id
       JOIN contract_parties payee_party ON payee_party.id = cpt.payee_party_id
       WHERE pe.event_type IN (${CREDIT_EVENT_TYPES.map(() => "?").join(",")})
         AND payer_party.email = ?`
    )
    .all(...CREDIT_EVENT_TYPES, user.email);

  // Keyed by `${email}::${year}` so the same contractor across multiple
  // contracts/years still aggregates correctly.
  const byKey = new Map();
  for (const row of rows) {
    const key = `${row.contractor_email}::${row.year}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        contractorName: row.contractor_name,
        contractorEmail: row.contractor_email,
        year: Number(row.year),
        ...emptyBucket(),
      });
    }
    const bucket = byKey.get(key);
    if (row.source === "stripe") {
      bucket.processorCents += row.amount_cents;
    } else if (row.method === "ach") {
      bucket.achCents += row.amount_cents;
    } else if (row.method === "check") {
      bucket.checkCents += row.amount_cents;
    } else {
      bucket.otherCents += row.amount_cents;
    }
  }

  return [...byKey.values()]
    .map((b) => {
      const reportableCents = b.achCents + b.checkCents + b.otherCents;
      const threshold = thresholdCentsForYear(b.year);
      return {
        ...b,
        reportableCents,
        totalCents: reportableCents + b.processorCents,
        thresholdCents: threshold,
        thresholdCrossed: reportableCents >= threshold,
      };
    })
    .sort((a, b) => b.year - a.year || a.contractorName.localeCompare(b.contractorName));
}

function escapeCsvField(value) {
  const str = String(value ?? "");
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

const CSV_HEADER = [
  "Contractor name",
  "Contractor email",
  "Year",
  "Reported by payment processor (card/network — do NOT include in 1099-NEC)",
  "ACH",
  "Check",
  "Other off-platform",
  "Potentially 1099-NEC-reportable total",
  "$2,000 threshold crossed",
];

// "Add a year-end export for an accountant." Dollars, not cents, since
// that's what an accountant actually wants to read — Pact's own UI is
// the only place that needs cents-precision math.
function buildCsvExport(summaryRows) {
  const dollars = (c) => (c / 100).toFixed(2);
  const lines = [CSV_HEADER.map(escapeCsvField).join(",")];
  for (const r of summaryRows) {
    lines.push(
      [
        r.contractorName,
        r.contractorEmail,
        r.year,
        dollars(r.processorCents),
        dollars(r.achCents),
        dollars(r.checkCents),
        dollars(r.otherCents),
        dollars(r.reportableCents),
        r.thresholdCrossed ? "Yes" : "No",
      ]
        .map(escapeCsvField)
        .join(",")
    );
  }
  return lines.join("\n") + "\n";
}

module.exports = { getContractorPaymentSummary, buildCsvExport, thresholdCentsForYear };
