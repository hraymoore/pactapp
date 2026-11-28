# Pact — Server

The real backend behind `/website`: authentication, contract storage, a
native e-signature flow, a server-enforced time-stamped audit trail, PDF
export, and pluggable AI / billing / identity / email integrations.

## Run it

```
cd server
npm install
cp .env.example .env   # fill in whatever keys you have — see below
npm start
```

Then open **http://localhost:4000** — that's the whole app. The server
serves `/website` directly (`express.static`) and mounts the API under
`/api/*`, so there's nothing separate to deploy.

Storage is a single SQLite file at `server/data/pact.sqlite`, created and
seeded (72 templates) automatically on first boot via Node's built-in
`node:sqlite` — no database server, no native build step.

## Guardrails (always on, no key required)

- A **persistent "not legal advice" disclaimer** on the contract editor, the
  Pact AI chat panel, `sign.html`, and both PDF exports.
- **Family Law drafting is hard-blocked**, not just discouraged: `routes/ai.js`
  checks `contracts.ai_restricted` (inherited from the template) or a
  divorce/custody keyword heuristic on freeform requests
  (`services/ai-guardrails.js`) **before** calling the model, and returns a
  fixed, deterministic redirect to the informational template instead —
  this works even with no `ANTHROPIC_API_KEY` set.
- **Every AI call is logged**, successful or blocked, to `ai_audit_log`
  (`GET /api/ai/audit`), and mirrored into the relevant contract's own
  `audit_log` when one is scoped to the call.
- **No raw SSN/EIN storage**, in testing or production — see Identity
  verification below.

## What's real right now (no keys required)

- **Auth** — bcrypt-hashed passwords, JWT session cookies (`server/src/auth-utils.js`); accounts lock
  after 7 failed login attempts, and `POST /api/auth/forgot-password` issues a 30-minute temporary
  password (emailed via `services/mailer.js`, or returned directly in the response when SMTP isn't
  configured, for local testing) that also clears a lockout — see `website/forgot-password.html` and
  `POST /api/auth/change-password`
- **Pact AI chat** — `POST /api/ai/chat` (Professional/Enterprise tiers) is a real multi-turn conversation,
  optionally scoped to one contract for context, that can draft, revise (with a one-click "apply to
  contract" action in the dashboard), and summarize contracts at whatever reading level/audience the user
  asks for — see `services/ai-provider.js`'s `chatWithAI`
- **Contracts** — real CRUD, scoped to the logged-in profile or named parties
- **State-based contract engine** — every contract picks a governing state at
  creation (`server/src/us-states.js`); Arkansas and Texas have deep,
  hand-written templates across 3 categories, every other state gets the
  generic templates with the governing-law clause auto-filled to that state
  (`applyGoverningLaw` in `services/contract-factory.js`) — see
  `GET /api/templates?state=`, `GET /api/templates/states`
- **Templates** — 72 templates across 20 genres, tier-gated at creation time, searchable by name/genre/description/keywords
- **Upload & attachments** — bring your own document (PDF/Word/text/image) as a contract instead of a template, plus supporting attachments on any contract
- **Sharing** — the owner can grant another existing Pact profile view or edit access to one specific contract
- **Business accounts** — `routes/organizations.js`: create a business (name + optional, self-reported
  EIN), invite existing Pact profiles as admin/member, and every contract created under it lands in one
  shared directory (`GET /api/organizations/:id/contracts`) every member can browse. `resolveAccess()` in
  `routes/contracts.js` grants owners/admins edit on any org contract, members edit only their own and view
  the rest.
- **e-Signature** — Pact's own token-based flow (`routes/sign.js` for outside
  counterparties, `POST /api/contracts/:id/sign` for the logged-in owner).
  Typed name + timestamp + IP recorded per signer; once every party has
  signed, the contract is locked (`status = 'signed'`) and every subsequent
  edit becomes a server-timestamped **amendment** in `audit_log`, not a
  silent overwrite — see `services/signing.js` and the `PUT /api/contracts/:id`
  handler.
- **PDF export** — real, generated per request with `pdf-lib`
  (`services/pdf.js`), including the signature block and full audit trail.
- **Contract health score** — rule-based clause-presence check, no AI required
  (`services/contract-health.js`, `GET /api/contracts/:id/health`).
- **Redline/version history** — every save snapshots the prior body
  (`services/versions.js`, `contract_versions` table); `GET /api/contracts/:id/versions`
  and `GET /api/contracts/:id/versions/:versionId/diff` (line-level added/removed diff via the
  `diff` package) power the editor's Version History panel.
- **Renewal/expiration reminders** — `contracts.expires_at`/`auto_renews`; the real logic lives in
  `scripts/send-expiration-reminders.js` (`run()`, exported) and emails the owner once per
  expiration date within a 7-day window, logging it to the audit trail. `npm run reminders-local`
  runs it directly for local development — in production it has to run in-process inside the web
  service instead (a separate scheduled process has no access to this service's database), so
  it's invoked via `POST /api/internal/run-expiration-reminders` (`routes/internal.js`, guarded by
  `INTERNAL_JOB_SECRET`). The Render Cron Job that's actually scheduled runs `npm run reminders`,
  which just pings that endpoint (`scripts/ping-expiration-reminders.js`).
- **Annual passes** — a one-time, non-subscription payment ($279 Professional / $1,299 Enterprise)
  that grants that tier's full feature set for 365 days (`POST /api/billing/checkout-annual`,
  `users.tier_expires_at`). Same shape as the reminders above: the real logic is
  `scripts/send-annual-pass-reminders.js` (`run()`), reachable locally via
  `npm run annual-pass-reminders-local`, and in production via
  `POST /api/internal/run-annual-pass-reminders`, pinged by the scheduled
  `npm run annual-pass-reminders` (`scripts/ping-annual-pass-reminders.js`). It emails a
  renewal reminder 14 days out and downgrades to Free automatically once it lapses.
- **Attorney review requests** (`routes/attorney-review.js`, `services/attorney-review.js`) — a
  flat $99 paid request to have a human attorney review one contract. This is request + payment
  intake only, not a two-sided marketplace: there's no attorney role, licensing match, or
  assignment system. Set `ATTORNEY_REVIEW_ADMIN_EMAIL` to your own login email to unlock
  `/attorney-queue.html` (every request, across every user) and get emailed on each new one.
- **Template requests** (`routes/template-requests.js`, `services/template-requests.js`) — any
  logged-in profile can suggest a template on `/templates.html` (a name, an optional link to an
  example they found, and notes on what it should cover). Nothing is copied from a linked source
  automatically — "Generate AI Draft" on the queue page below asks Pact AI to write an original
  template from scratch using the request as a reference, or the draft can be written by hand.
  Either way, a human reviews/edits the draft body, description, genre and tier before Publish
  inserts it as a real row in `templates` — there's no path from a submitted link straight into
  the live template library. Set `TEMPLATE_REQUEST_ADMIN_EMAIL` to your own login email to unlock
  `/template-requests-queue.html` (every request, across every user) and get emailed on each new
  one; the requester gets emailed back once their suggestion is published or rejected.

## What needs a key to go live

Every integration below fails closed with a clear message (never a fake
canned response) until its key is set in `.env`:

| Integration | Env var(s) | Behavior without it |
|---|---|---|
| Pact AI (draft/analyze) | `ANTHROPIC_API_KEY` | `501` — "Pact AI is not connected yet" |
| Billing (Stripe Checkout) | `STRIPE_SECRET_KEY` | Tier is applied directly, no payment collected |
| Identity verification | `STRIPE_SECRET_KEY` (+ `STRIPE_IDENTITY_ENABLED`) | `501` — "Identity verification is not connected yet" |
| Email (signing invitations) | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | Signing link is returned in the API response to share manually |
| Contract payments (Stripe Connect) | `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` | `501` — "Billing is not connected yet" on every payment route |
| Contract payments on the homepage | `SHOW_PAYMENTS_HOMEPAGE=true` | Section stays hidden — see below |
| Archive uploads | `MALWARE_SCAN_API_KEY`, `ARCHIVE_ENCRYPTION_KEY` | `501` on every upload — files are refused, not stored unscanned/unencrypted |

**Identity verification is deliberately routed through Stripe Identity
rather than built in-house.** Pact never collects or stores a government ID
image, selfie, or SSN itself — that data carries real compliance weight
(GLBA/FCRA-type obligations, state biometric-privacy laws, breach-notice
exposure). Stripe Identity's hosted flow captures and holds that data;
Pact's `identity_verifications` table only stores a status
(`pending`/`verified`/`failed`) and the verified name. See
`services/identity-provider.js` for the swap points if you'd rather use
Persona, Onfido, Plaid Identity Verification, or Jumio — they follow the
same "create a session, redirect, receive a webhook" shape.

## Stripe billing details worth knowing

- **One Customer per profile.** `getOrCreateCustomer` in `services/billing-provider.js`
  creates a Stripe Customer once (stored as `users.stripe_customer_id`) and reuses it for
  every checkout — required for the billing portal below and for upgrades/downgrades to
  work correctly.
- **Changing tier updates the existing subscription in place** (with proration) instead of
  starting a second one, as long as the webhook has told Pact about the first subscription
  (see below) — so `STRIPE_WEBHOOK_SECRET` isn't optional in any environment where users
  might actually upgrade or downgrade.
- **`POST /api/billing/portal`** opens Stripe's hosted Customer Portal (update card, view
  invoices, self-serve cancel) for the logged-in user's stored customer — enable it once at
  https://dashboard.stripe.com/settings/billing/portal (test mode has its own toggle) or
  Stripe returns a "no configuration" error.
- **Cancellations sync back automatically**: the webhook listens for
  `customer.subscription.deleted` and downgrades the user to `starter` — without this,
  someone who cancels (via the portal or the Stripe dashboard) would keep their paid tier
  in Pact forever.
- **Webhook delivery is idempotent**: `purchases.stripe_session_id` is `UNIQUE`, and the
  webhook handler treats a duplicate `checkout.session.completed` delivery (Stripe does
  retry) as an already-fulfilled no-op rather than erroring.

## Contract payments (Stripe Connect)

A contract can carry a payment obligation (`contract_payment_terms`), settled
either through Stripe or by mutual off-platform confirmation. The design,
end to end:

- **Pact never touches money.** A payee onboards a Stripe Connect **Express**
  account (`services/billing-provider.js` `getOrCreateConnectedAccount` /
  `createConnectOnboardingLink` — Stripe's own hosted flow collects identity
  and bank details, Pact stores only the account id). Requesting payment
  creates a **destination charge** PaymentIntent
  (`createPaymentRequestIntent`) with `transfer_data.destination` pointing at
  that account, so Stripe routes funds payer → Stripe → payee directly. The
  only money Pact ever sees is `application_fee_amount`, driven by
  `PLATFORM_FEE_PERCENT` (`0` by default).
- **Every state change comes from a verified webhook**, never the client —
  see the `payment_intent.succeeded/payment_failed`, `charge.refunded`,
  `charge.dispute.created/closed`, and `account.updated` branches added to
  `routes/billing.js`'s existing `POST /api/billing/webhook`. Each handler
  lives in `services/payments.js`, which is also where
  `contracts.payment_status`/`amount_paid_cents` are recomputed from the
  append-only `payment_events` ledger (never written directly).
- **Idempotency** is the same pattern as the Checkout webhook above:
  `payment_events.stripe_event_id` is `UNIQUE`, and a retried delivery hits
  that constraint and is treated as an already-processed no-op.
- **Auto-close/reopen**: `close_on_full_payment` closes a fully-executed
  contract (`status` `signed` → `closed`, `closed_reason = 'paid_in_full'`)
  the moment the ledger says `paid_in_full`; a `charge.dispute.created` on
  that same contract reopens it (`reopened_reason = 'payment_disputed'`).
- **"Paid outside Pact"** (`off_platform_payment_confirmations`) never
  touches Stripe — one party proposes, the *other* party confirms, and only
  then does it land in the `payment_events` ledger (`source =
  'off_platform_confirmed'`), labeled distinctly from a Stripe-verified
  payment everywhere it's shown.
- **Payment Certificates** (`payment_certificates`, PDFs under
  `server/data/payment-certificates/`, never committed) are generated on
  every successful Stripe payment via `services/pdf.js`'s
  `renderPaymentCertificatePdf` — each one's data fields are SHA-256-hashed
  (`data_hash`) so a later alteration of the PDF can be detected
  independently of the file itself. A refund or lost dispute is a new ledger
  row, never an edit to the original certificate.
- **Rate limiting**: `services/payments.js`'s `checkPaymentRequestRateLimit`
  is an in-memory per-user counter (same single-instance assumption as
  `users.failed_login_attempts`), capped at 20 payment-request creations per
  hour.

**This has not been reviewed by a licensed attorney.** Before enabling live
(non-test) Stripe keys for contract payments, confirm with counsel that this
Connect structure avoids money-transmitter licensing exposure for Pact in
every state where users will actually transact — see Terms of Service
Section 10a.

**`SHOW_PAYMENTS_HOMEPAGE`** (default off) controls whether the marketing
homepage (`index.html`) mentions contract payments at all —
`GET /api/payments/config` reports it alongside `configured`/
`publishableKey`. It is independent of `STRIPE_SECRET_KEY`/
`billingConfigured()`, which is true in test mode too: set it to `"true"`
only once live (non-test) Stripe keys are actually in place, so the
homepage never advertises a feature real users can't yet use for real
money.

## Archive uploads

A copy of a contract signed before Pact, or outside it entirely — never a
row in `contracts`, and never shown with any of the verification marks a
natively-executed contract gets. See `server/src/db.js`'s `archive_items`
comment and Terms of Service Section 8a for the full "what this is and
isn't" framing. Worth knowing:

- **Content-sniffed, not extension-trusted** (`services/file-sniff.js`):
  the five allow-listed formats (PDF, DOCX, PNG, JPEG, TIFF) are detected
  by magic bytes, so renaming a disallowed file doesn't get it past the
  upload route.
- **Malware-scanned and encrypted, both required, both fail closed**: see
  the table above. Nothing is ever stored unscanned or unencrypted — there
  is no "best-effort" mode for either, unlike most other integrations in
  this codebase.
- **Full-text search** (`archive_fts`, SQLite FTS5) indexes metadata plus
  whatever text could be extracted from the file —
  `services/document-text-extractor.js` runs Tesseract OCR on images,
  reads a PDF's own embedded text layer (via `pdf-parse`), or extracts a
  DOCX's text (via `mammoth`). **Scanned/image-only PDFs have no OCR
  fallback yet** — that needs a PDF rasterizer, which isn't implemented;
  the item still saves and is searchable by its metadata, with an
  `extraction_note` saying why no text came out of the file itself.
- **"Auto-fill with Pact AI"** (Pro/Enterprise only, `POST /api/archive/
  :id/ai-suggest`) proposes field values from that extracted text —
  `services/ai-provider.js`'s `extractArchiveMetadataWithAI` — and never
  saves them; the client only writes a suggested value to the real field
  (`PUT /api/archive/:id`) once the user clicks "Accept" on it.
- **Soft delete, 30-day trash, then a real purge** — a second scheduled
  job, `scripts/send-archive-purge.js` / `ping-archive-purge.js`, same
  internal-route indirection as the reminder jobs below. **This needs its
  own new Render Cron Job** (`npm run archive-purge`, e.g. daily) — it
  wasn't piggybacked onto the existing reminders cron job, because it's a
  different kind of job (retention purge, not "check dates and email
  someone"). Renewal/expiration reminders for archive items, by contrast,
  *were* folded into the existing `send-expiration-reminders.js` job — no
  second cron job needed for those.
- **Short-lived signed download URLs**: `GET /api/archive/:id/download-
  token` issues a 5-minute, purpose-tagged JWT (`auth-utils.js`'s
  `signArchiveDownloadToken`, same pattern as the MFA challenge token) that
  `GET /api/archive/:id/file?token=...` checks on top of the normal
  session — belt-and-suspenders for "authenticated, short-lived signed
  URLs."

## Renewal reminders

One `services/renewals.js` covers both native contracts and archive
items — "the same reminder system" rather than two parallel ones. Worth
knowing:

- **Four fixed thresholds** (`REMINDER_INTERVALS_DAYS = [90, 60, 30, 7]`),
  not one fixed window — each is tracked independently per subject in
  `renewal_reminders_sent` (`UNIQUE(subject_type, subject_id,
  interval_days)`), so a date gets up to four separate emails over its
  lead-up, each exactly once.
- **Only ever one email per sweep per subject**, even the first time a
  job sees a date that's already inside multiple thresholds at once
  (e.g. a contract created with a 55-day-out expiration is already
  within both the 90- and 60-day windows) — `runReminderSweep` sends the
  smallest (most urgent) applicable threshold and marks every applicable
  one as consumed, rather than firing the least-urgent one now and the
  next one redundantly on the very next run.
- **No lower bound on how overdue something can be** — an item that's
  long overdue and never got a reminder (the job was down, or it only
  just got an expiration date added) still gets exactly one catch-up
  reminder, not a daily nag forever after.
- **Changing a date clears its thresholds** (`clearRemindersForSubject`,
  called from `routes/contracts.js` `PUT /:id` and `routes/archive.js`
  `PUT /:id` whenever `expires_at`/`expiration_date` actually changes) —
  the old thresholds applied to the old date, not the new one.
- **`GET /api/renewals`** is the in-app "calendar of every key date" —
  every contract/archive item the caller can see that has a date at all,
  sorted by urgency, with no server-side horizon filtering (the
  dashboard's 30/90/all chips filter client-side over the same payload).
  The nav badge count on the Renewals tab (`refreshRenewalsBadge` in
  `dashboard.html`) is this same endpoint, just counting `daysUntil <=
  30` — there's no separate notification/inbox system.

## Stripe webhooks locally

`STRIPE_SECRET_KEY` alone is enough to test Checkout and Identity in
"direct/polling" mode. For real-time webhook-driven updates (subscription
changes, verification results, contract payments) instead of the
client-side polling fallback, run the Stripe CLI against your local server:

```
stripe listen --forward-to localhost:4000/api/billing/webhook \
  --events checkout.session.completed,customer.subscription.updated,customer.subscription.deleted,\
payment_intent.succeeded,payment_intent.payment_failed,charge.refunded,charge.dispute.created,charge.dispute.closed,account.updated
stripe listen --forward-to localhost:4000/api/identity/webhook
```

and put the CLI's printed signing secret in `STRIPE_WEBHOOK_SECRET`. In production, add the
same event types (plus whatever Identity needs) to the webhook endpoint you configure
in the Stripe Dashboard at https://dashboard.stripe.com/webhooks.

## Project layout

```
server/
  src/
    index.js              # Express app, mounts routes, serves /website
    db.js                 # node:sqlite schema
    seed-templates.js      # 72-template catalog
    us-states.js             # canonical state list for the state engine
    auth-utils.js           # bcrypt + JWT helpers
    middleware/auth.js       # attachUser / requireAuth / requireTier
    routes/                  # auth, templates, contracts, sign, ai, billing, payments, archive, renewals, identity, purchases, organizations, internal
    services/                # pdf, signing, contract-factory, uploads, purchases, ai-provider, ai-guardrails,
                              # billing-provider, payments, archive, archive-encryption, malware-scan-provider,
                              # document-text-extractor, file-sniff, renewals, identity-provider, mailer,
                              # organizations, contract-health, versions
  scripts/
    send-expiration-reminders.js  # thin wrapper around services/renewals.js's runReminderSweep — npm run reminders-local (local dev) or POST /api/internal/run-expiration-reminders (prod)
    send-annual-pass-reminders.js # the real logic — npm run annual-pass-reminders-local (local dev) or POST /api/internal/run-annual-pass-reminders (prod)
    send-archive-purge.js         # the real logic — npm run archive-purge-local (local dev) or POST /api/internal/run-archive-purge (prod)
    ping-expiration-reminders.js  # what Render Cron actually runs daily — npm run reminders
    ping-annual-pass-reminders.js # what Render Cron actually runs daily — npm run annual-pass-reminders
    ping-archive-purge.js         # what Render Cron actually runs daily — npm run archive-purge (needs its own new Cron Job — see "Archive uploads" above)
```
