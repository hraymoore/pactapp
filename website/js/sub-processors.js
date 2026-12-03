/* Single source of truth for Pact's sub-processor list — the vendors that
   process user data on Pact's behalf. Privacy Policy Section 4 and the
   Security page both render their sub-processor list from this same array
   at runtime instead of keeping two hand-maintained copies in sync. */
const PACT_SUB_PROCESSORS = [
  {
    name: "Stripe",
    purpose:
      "Payment processing, subscription billing, contract payments (via Stripe Connect), and (if you use it) identity verification. Stripe receives and stores your payment details, bank account details, and, for identity verification, your government-issued identification, photograph, or Social Security Number directly — Pact never receives or stores that data itself, only Stripe's verification result and payment object identifiers. For a contract payment, Stripe routes funds directly from payer to payee; Pact never holds or has custody of the money.",
  },
  {
    name: "Anthropic",
    purpose:
      "If you're on a tier with Pact AI and you use it, your prompt (and the contract text you're asking about, if any) is sent to Anthropic's API to generate a response. This only happens when you actively use an AI feature.",
  },
  {
    name: "SendGrid",
    purpose:
      "Transactional email only (password resets, signing-link notifications, attorney-review confirmations), sent via SendGrid's SMTP relay. No marketing email is sent.",
  },
  {
    name: "Cloudmersive",
    purpose:
      "Malware scanning for every file uploaded to the Archive feature, before it's stored. Cloudmersive receives the file's bytes to scan them; Pact does not store a document in the Archive at all if this scan can't be completed or finds a threat.",
  },
  {
    name: "Plausible Analytics",
    purpose:
      "Privacy-focused site analytics — no cookies, no cross-site tracking, and IP addresses are not stored. Plausible records only: page views; and these specific product events — sign-up started/completed, template opened, contract created, contract sent, contract signed, and upgrade button clicked. Contract text, names, email addresses, and contract or account IDs are never sent to Plausible.",
  },
];

function renderSubProcessorList(el) {
  if (!el) return;
  el.innerHTML = PACT_SUB_PROCESSORS.map(
    (p) => `<li><strong>${p.name}</strong> — ${p.purpose}</li>`
  ).join("");
}
