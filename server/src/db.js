const path = require("path");
const fs = require("fs");
const { DatabaseSync } = require("node:sqlite");

const DB_PATH = process.env.PACT_DB_PATH || path.join(__dirname, "..", "data", "pact.sqlite");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  genre TEXT NOT NULL,
  min_tier TEXT NOT NULL,
  description TEXT NOT NULL,
  body TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT ''
);

-- Official government/tax forms (W-9, 1099-NEC, I-9, etc.) — deliberately
-- NOT templates: a template is something Pact lets you draft, edit and
-- e-sign; these are fixed-layout forms issued by a government agency, filed
-- with that agency (or kept on file, in the I-9's case) under rules Pact
-- doesn't control, and revised on the agency's own schedule. Pact never
-- hosts a copy of the PDF itself — official_url always points straight at
-- the issuing agency's own current version, so a form here is never stale
-- the way a locally-cached copy would eventually become. See
-- seed-reference-forms.js and routes/reference-forms.js.
CREATE TABLE IF NOT EXISTS reference_forms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  agency TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  official_url TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  genre TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  template_id INTEGER,
  content_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  locked_at TEXT
);

CREATE TABLE IF NOT EXISTS contract_parties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  sign_token TEXT UNIQUE,
  signed_at TEXT,
  signature_name TEXT,
  signature_ip TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  actor_name TEXT,
  actor_email TEXT,
  action TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS identity_verifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  provider TEXT NOT NULL,
  external_session_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  verified_name TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One-time, non-subscription purchases: $3.99 for a blank, download-only
-- copy of a template; $7.99 for a blank copy you can edit in Pact's editor
-- (which creates a normal row in contracts, linked back here via
-- contract_id, once the purchase is fulfilled).
CREATE TABLE IF NOT EXISTS purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  template_id INTEGER NOT NULL REFERENCES templates(id),
  purchase_type TEXT NOT NULL CHECK (purchase_type IN ('download', 'edit')),
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  stripe_session_id TEXT UNIQUE,
  contract_id INTEGER REFERENCES contracts(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Files uploaded to a contract: either the original document a contract
-- was created from (an "upload" instead of picking a template), or a
-- supporting file (a scan, exhibit, reference doc) added afterward by any
-- authorized party. storage_path points into server/data/uploads/, named
-- by a random id, never the original filename, to avoid path traversal
-- and collisions.
CREATE TABLE IF NOT EXISTS contract_attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  uploaded_by_user_id INTEGER NOT NULL REFERENCES users(id),
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  is_original_source INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Sharing a specific contract with another existing Pact profile, separate
-- from being a signing party (contract_parties) or the owner. 'view' can
-- read and download; 'edit' can also change the draft body (subject to the
-- same signed-lock/audit rules as everyone else). Only the owner can
-- create/revoke shares, send for signature, or manage parties.
CREATE TABLE IF NOT EXISTS contract_shares (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  shared_by_user_id INTEGER NOT NULL REFERENCES users(id),
  shared_with_user_id INTEGER NOT NULL REFERENCES users(id),
  permission TEXT NOT NULL CHECK (permission IN ('view', 'edit')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (contract_id, shared_with_user_id)
);

-- Every AI draft/analyze/chat call, successful or blocked, with the acting
-- user and (when scoped to one) the contract — the durable, user-indexed
-- record the guardrails require independent of any single contract's own
-- audit_log. contract_id is nullable because a freeform draft ("draft me
-- a lawn care agreement") has no contract yet when the call happens.
CREATE TABLE IF NOT EXISTS ai_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  contract_id INTEGER REFERENCES contracts(id) ON DELETE SET NULL,
  interaction_type TEXT NOT NULL CHECK (interaction_type IN ('draft', 'analyze', 'chat')),
  blocked INTEGER NOT NULL DEFAULT 0,
  input_summary TEXT NOT NULL,
  output_summary TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- A business account: a shared contract pool + member roster, distinct
-- from the one-contract-at-a-time sharing above. ein is self-reported and
-- format-validated only (no free third-party EIN/KYB verification exists
-- today — see identity-provider.js's Stripe-Identity precedent for how a
-- real vendor would slot in later) so it's clearly labeled as such in the
-- UI, never presented as verified.
CREATE TABLE IF NOT EXISTS organizations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  ein TEXT,
  owner_user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 'owner' (created it / billing, can do anything, cannot be removed unless
-- ownership transfers first), 'admin' (manage members, edit any org
-- contract), 'member' (view every org contract in the shared directory,
-- edit only the ones they personally created — same as being that
-- contract's owner_id).
CREATE TABLE IF NOT EXISTS organization_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (organization_id, user_id)
);

-- A snapshot of contracts.body taken immediately before every save
-- (pre-signature edit or post-signature amendment alike), so a redline/
-- diff view has something real to compare the current text against —
-- audit_log records THAT something changed, this records WHAT it was.
CREATE TABLE IF NOT EXISTS contract_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  saved_by_name TEXT,
  saved_by_email TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- A request to have a licensed attorney review one contract. Pact doesn't
-- run a two-sided attorney marketplace yet (no attorney accounts, no
-- state-licensing match, no automated assignment) — this is the request
-- side only; status is moved along manually until that's built for real.
CREATE TABLE IF NOT EXISTS attorney_review_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  requested_by_user_id INTEGER NOT NULL REFERENCES users(id),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'completed', 'canceled')),
  amount_cents INTEGER NOT NULL,
  stripe_session_id TEXT UNIQUE,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Append-only clickwrap evidence trail — never UPDATE or DELETE a row here
-- (no code path does). One row per acceptance event, not per user, so a
-- user who re-accepts after a Terms update keeps every prior acceptance on
-- file. terms_version must match services/terms.js's CURRENT_TERMS_VERSION
-- exactly for the acceptance to satisfy the current gate.
CREATE TABLE IF NOT EXISTS terms_acceptances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  terms_version TEXT NOT NULL,
  accepted_at TEXT NOT NULL DEFAULT (datetime('now')),
  ip_address TEXT,
  acceptance_method TEXT NOT NULL DEFAULT 'checkbox_signup'
);

-- "Who viewed it" for the contract audit trail, alongside audit_log's
-- "who edited/signed it" — one row per (contract, viewer email), updated
-- in place on repeat views rather than one row per page load, since the
-- useful fact is "has X seen this and when," not a full clickstream.
CREATE TABLE IF NOT EXISTS contract_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  viewer_name TEXT,
  viewer_email TEXT NOT NULL,
  first_viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
  view_count INTEGER NOT NULL DEFAULT 1,
  UNIQUE (contract_id, viewer_email)
);

-- Append-only, same evidentiary pattern as terms_acceptances — the E-SIGN
-- Act disclosure/consent is a one-time gate per registered Pact user (any
-- row at all satisfies it, not a version match like Terms), required
-- before they send OR sign a contract in-app for the first time. Scoped to
-- registered users only: an outside counterparty signing via the public
-- token link (routes/sign.js) has no user_id and isn't gated here — that
-- flow already carries its own per-signature "I consent to sign
-- electronically" checkbox, which is adequate consent for that one
-- transaction without an ongoing Pact account relationship to attach a
-- record to.
CREATE TABLE IF NOT EXISTS esign_consent_acceptances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  consent_version TEXT NOT NULL,
  accepted_at TEXT NOT NULL DEFAULT (datetime('now')),
  ip_address TEXT
);

-- Payment terms agreed by both parties as part of a contract's signed
-- text (see services/payments.js renderPaymentTermsBlock, which writes
-- these into contracts.body so they're part of what gets signed). One row
-- per contract — milestone structures (multiple scheduled payments) are
-- Phase 2 and would need a child table, not a change to this one.
-- payee/payer are resolved to a contract_parties row, not directly to a
-- users row: a counterparty's contract_parties entry has no user_id (see
-- contracts.js resolveAccess, which matches by email instead) until they
-- actually have a Pact account, so the real user is looked up by email at
-- the moment it's needed (requesting or paying), never cached here.
CREATE TABLE IF NOT EXISTS contract_payment_terms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL UNIQUE REFERENCES contracts(id) ON DELETE CASCADE,
  total_amount_cents INTEGER NOT NULL CHECK (total_amount_cents > 0),
  currency TEXT NOT NULL DEFAULT 'usd',
  structure TEXT NOT NULL DEFAULT 'single' CHECK (structure IN ('single', 'deposit_plus_balance', 'recurring')),
  deposit_amount_cents INTEGER,
  due_date TEXT,
  close_on_full_payment INTEGER NOT NULL DEFAULT 0,
  payee_party_id INTEGER NOT NULL REFERENCES contract_parties(id),
  payer_party_id INTEGER NOT NULL REFERENCES contract_parties(id),
  -- Recurring/subscription billing for retainer clients — total_amount_
  -- cents above is reused as the per-cycle amount when structure =
  -- 'recurring'. See services/payments.js's recurring-billing functions.
  recurring_interval TEXT CHECK (recurring_interval IN ('weekly', 'monthly')),
  recurring_status TEXT CHECK (recurring_status IN ('active', 'paused', 'canceled')),
  recurring_next_charge_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Append-only payment ledger — never UPDATE or DELETE a row here (no code
-- path does). A reversal (refund, lost dispute) is a new row, not an edit
-- to the original 'payment_succeeded' row, so the full history stays
-- visible. stripe_event_id is UNIQUE so a retried webhook delivery can't
-- double-record the same event (see routes/billing.js's webhook handler,
-- which treats a UNIQUE-constraint error here as an already-processed
-- no-op). source distinguishes a Stripe-verified event from the mutual
-- "paid outside Pact" confirmation flow, which never touches Stripe at all.
CREATE TABLE IF NOT EXISTS payment_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  stripe_event_id TEXT UNIQUE,
  stripe_payment_intent_id TEXT,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  payer_user_id INTEGER REFERENCES users(id),
  payee_user_id INTEGER REFERENCES users(id),
  occurred_at TEXT NOT NULL DEFAULT (datetime('now')),
  raw_status TEXT,
  source TEXT NOT NULL DEFAULT 'stripe' CHECK (source IN ('stripe', 'off_platform_confirmed')),
  created_by_user_id INTEGER REFERENCES users(id),
  created_by_ip TEXT
);

-- One PDF per successful payment (full or partial) — never deleted or
-- regenerated even if a later refund/dispute affects that same payment;
-- the contract view shows a banner pointing at payment history instead of
-- touching the original certificate. data_hash is a SHA-256 of the
-- certificate's data fields (not the PDF bytes) so a later alteration of
-- those fields can be detected independent of the file itself.
CREATE TABLE IF NOT EXISTS payment_certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  payment_event_id INTEGER NOT NULL REFERENCES payment_events(id) ON DELETE CASCADE,
  pdf_file_ref TEXT NOT NULL,
  data_hash TEXT NOT NULL,
  issued_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Level 4.3: Certificate of Completion, one per contract, issued the
-- moment every party has signed. Mirrors payment_certificates' exact
-- shape (random-filename PDF on the persistent disk + a SHA-256 of the
-- fields printed on it, computed by the caller before rendering).
CREATE TABLE IF NOT EXISTS completion_certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL UNIQUE REFERENCES contracts(id) ON DELETE CASCADE,
  pdf_file_ref TEXT NOT NULL,
  data_hash TEXT NOT NULL,
  issued_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- "Paid outside Pact" (cash/check/other) — a proposal only takes effect
-- once the OTHER party confirms, so one party alone can never mark a
-- contract paid. One open proposal per contract at a time; confirming it
-- writes a payment_events row (source = 'off_platform_confirmed') and
-- clears this row's relevance (left in place as a historical record
-- rather than deleted).
CREATE TABLE IF NOT EXISTS off_platform_payment_confirmations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  proposed_by_user_id INTEGER NOT NULL REFERENCES users(id),
  proposed_at TEXT NOT NULL DEFAULT (datetime('now')),
  amount_cents INTEGER NOT NULL,
  note TEXT,
  confirmed_by_user_id INTEGER REFERENCES users(id),
  confirmed_at TEXT
);

-- An uploaded copy of a contract signed before Pact or outside it
-- entirely — deliberately NOT a row in contracts: it has no parties,
-- signatures, audit-trail-of-execution, or Pact certificate, and must
-- never be presented as if it did (see services/archive.js's persistent
-- "Uploaded Archive Copy" badge, enforced everywhere an archive item is
-- rendered). storage_path points into server/data/archive/, named by a
-- random id; the file on disk is AES-256-GCM ciphertext (encryption_iv/
-- encryption_auth_tag below are what decrypts it) — this is genuinely new
-- relative to contract_attachments, which stores files unencrypted on
-- disk today; it does not retrofit encryption onto that existing feature.
-- sha256_hash is computed over the ORIGINAL plaintext bytes at upload
-- time and never recomputed — it proves the file hasn't changed since
-- upload, not that the underlying contract is genuine or enforceable.
CREATE TABLE IF NOT EXISTS archive_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_user_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  category TEXT,
  governing_state TEXT,
  counterparty_names TEXT,
  effective_date TEXT,
  expiration_date TEXT,
  auto_renews INTEGER NOT NULL DEFAULT 0,
  total_value_cents INTEGER,
  tags TEXT,
  notes TEXT,
  ai_suggested_fields TEXT,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  encryption_iv TEXT NOT NULL,
  encryption_auth_tag TEXT NOT NULL,
  sha256_hash TEXT NOT NULL,
  uploaded_at TEXT NOT NULL,
  extracted_text TEXT,
  extraction_note TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'quarantined')),
  expiration_reminder_sent_at TEXT,
  deleted_at TEXT,
  purged_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Full-text search over archive metadata + OCR'd/extracted document text.
-- Kept in sync by application code (services/archive.js), not SQL
-- triggers, matching how the rest of this schema favors plain, traceable
-- statements over implicit database logic. archive_item_id is UNINDEXED
-- (just a lookup key, never matched against).
CREATE VIRTUAL TABLE IF NOT EXISTS archive_fts USING fts5(
  archive_item_id UNINDEXED,
  title, category, governing_state, counterparty_names, tags, notes, extracted_text
);

-- Same evidentiary purpose as audit_log, but scoped to archive_item_id
-- instead of contract_id, and explicitly carrying user_id + ip_address —
-- the spec for archive uploads calls for logging "user ID, timestamp, and
-- IP" on every action, stricter than audit_log's name/email-only shape.
CREATE TABLE IF NOT EXISTS archive_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  archive_item_id INTEGER NOT NULL REFERENCES archive_items(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  actor_name TEXT,
  actor_email TEXT,
  ip_address TEXT,
  action TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 'teammate' shares can be view/edit/admin (matching the Business
-- Directory's organization_members role vocabulary conceptually, but
-- scoped per-item rather than per-organization); 'counterparty' shares
-- are forced to 'view' server-side regardless of what's requested (see
-- services/archive.js shareArchiveItem) — a counterparty gets read-only
-- access to a copy of their own contract, never edit rights over someone
-- else's archive.
CREATE TABLE IF NOT EXISTS archive_shares (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  archive_item_id INTEGER NOT NULL REFERENCES archive_items(id) ON DELETE CASCADE,
  shared_by_user_id INTEGER NOT NULL REFERENCES users(id),
  shared_with_user_id INTEGER NOT NULL REFERENCES users(id),
  permission TEXT NOT NULL CHECK (permission IN ('view', 'edit', 'admin')),
  share_type TEXT NOT NULL DEFAULT 'teammate' CHECK (share_type IN ('teammate', 'counterparty')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (archive_item_id, shared_with_user_id)
);

-- Idempotency ledger for renewal/expiration reminders, shared by native
-- contracts and archive items (subject_type distinguishes them — there's
-- no FK here on purpose, since it points at one of two different tables).
-- Superseded contracts.expiration_reminder_sent_at / archive_items.
-- expiration_reminder_sent_at (single-timestamp columns from before
-- multiple configurable intervals existed): those columns are left in
-- place but unused by reminder logic going forward, to avoid a disruptive
-- migration for a column that's otherwise harmless to leave alone. One
-- row per (subject, interval) that's actually been sent — see
-- services/renewals.js for why this makes "90/60/30/7 days before"
-- naturally fire once each as the countdown crosses each threshold,
-- and why clearing a subject's rows here (on a date change) lets the
-- same thresholds fire again against the new date.
CREATE TABLE IF NOT EXISTS renewal_reminders_sent (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('contract', 'archive_item')),
  subject_id INTEGER NOT NULL,
  interval_days INTEGER NOT NULL,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (subject_type, subject_id, interval_days)
);

-- A user's suggestion for a new template, found elsewhere (a link to a
-- real-world example, or a description of one) or just a gap they hit.
-- draft_body/draft_description hold whatever's being worked on before
-- publish — generated via Pact AI, written by hand by whoever reviews the
-- queue, or both — and are never shown to the requester until published,
-- so a draft-in-progress doesn't leak admin-review content. Publishing
-- inserts a real row into templates and records its id here so the
-- requester's own history can link straight to it.
CREATE TABLE IF NOT EXISTS template_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requested_by_user_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  genre_suggestion TEXT,
  source_url TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'drafting', 'ready_for_review', 'published', 'rejected')),
  draft_body TEXT,
  draft_description TEXT,
  draft_genre TEXT,
  draft_min_tier TEXT,
  draft_keywords TEXT,
  admin_notes TEXT,
  published_template_id INTEGER REFERENCES templates(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- A user's in-progress run of a packet (see server/data-static/packets.json for the
-- actual definitions — "packets are defined in data, so new ones need no
-- code"). state is the optional 2-letter code used to resolve any
-- state-dependent items (e.g. a state withholding form) at creation time;
-- it is never re-resolved later even if packets.json changes, so a user's
-- existing packet doesn't shift under them.
CREATE TABLE IF NOT EXISTS packet_instances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  packet_def_id TEXT NOT NULL,
  name TEXT NOT NULL,
  state TEXT,
  organization_id INTEGER REFERENCES organizations(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  archived_at TEXT
);

-- One row per item the packet resolved as applicable at creation time.
-- item_key matches that item's id in the packet definition. status is
-- the brief's 5-stage checklist: not started, requested, received,
-- signed, filed. contract_id is set once the user creates (or links) an
-- actual contract for a template-type item, so the UI can deep-link to it.
CREATE TABLE IF NOT EXISTS packet_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  packet_instance_id INTEGER NOT NULL REFERENCES packet_instances(id),
  item_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'requested', 'received', 'signed', 'filed')),
  contract_id INTEGER REFERENCES contracts(id),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- A sender asking someone else (the "recipient," who may never sign up
-- for Pact at all — see services/field-encryption.js) to fill in or
-- upload a document. token is the recipient's sole credential — a long
-- random string, never a sequential id, since possessing it is exactly
-- the access control (same shape as sign.js's token-based counterparty
-- links). retention_days/purge_after implement rule 8's "give users a
-- retention setting" — purge_after is computed once the request is
-- received, not at creation, since retention counts from when the
-- sensitive data actually started existing.
CREATE TABLE IF NOT EXISTS document_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender_user_id INTEGER NOT NULL REFERENCES users(id),
  recipient_email TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('fields', 'upload')),
  fields_spec TEXT,
  token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'opened', 'received', 'revoked', 'expired')),
  retention_days INTEGER NOT NULL DEFAULT 90,
  purge_after TEXT,
  purged_at TEXT,
  expires_at TEXT NOT NULL,
  opened_at TEXT,
  received_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per field the sender's fields_spec defined, for a kind='fields'
-- request. encrypted_value is NULL until the recipient submits it, and is
-- always the packed AES-256-GCM string from field-encryption.js — never
-- plaintext, and never decrypted except through the audited "reveal"
-- endpoint (see document_request_views below).
CREATE TABLE IF NOT EXISTS document_request_fields (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES document_requests(id),
  field_key TEXT NOT NULL,
  label TEXT NOT NULL,
  is_sensitive INTEGER NOT NULL DEFAULT 0,
  encrypted_value TEXT,
  submitted_at TEXT
);

-- A kind='upload' request's submitted file. Stored exactly like
-- archive_items (sniff -> malware scan -> AES-256-GCM encrypt, via the
-- existing malware-scan-provider.js and archive-encryption.js — reused
-- as-is rather than duplicated) since an outside recipient's upload is at
-- least as risky as a self-upload. purged_at mirrors document_requests'
-- own retention purge.
CREATE TABLE IF NOT EXISTS document_request_uploads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES document_requests(id),
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  encryption_iv TEXT NOT NULL,
  encryption_auth_tag TEXT NOT NULL,
  uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
  purged_at TEXT
);

-- "Log every view" (rule 8): one row per time anyone actually decrypts
-- and sees a sensitive field's real value after it's been submitted —
-- not the recipient typing it in the first time (that's input, not a
-- view of stored data), and not the masked value rendering, only an
-- explicit reveal.
CREATE TABLE IF NOT EXISTS document_request_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES document_requests(id),
  viewer_user_id INTEGER REFERENCES users(id),
  field_key TEXT NOT NULL,
  viewed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- "User can turn each off" (B7) — one row per calendar item a user has
-- explicitly muted, across every item type the Compliance Calendar
-- shows (a contract/lease renewal, an archived upload's expiration, or
-- a recurring compliance deadline). item_key is that subject's id for
-- 'contract'/'archive_item', or the compliance-deadlines.json entry id
-- for 'compliance' — muting a compliance deadline is by its id alone,
-- not per-packet-instance, since turning off "1099-NEC reminders" means
-- turning it off regardless of which packet surfaced it. Absence of a
-- row means reminders are on (the default) — a row only ever exists to
-- record an opt-out, never an explicit opt-in.
CREATE TABLE IF NOT EXISTS calendar_reminder_prefs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  item_type TEXT NOT NULL CHECK (item_type IN ('contract', 'archive_item', 'compliance')),
  item_key TEXT NOT NULL,
  reminders_enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, item_type, item_key)
);

-- Threshold-crossed tracking for compliance-deadline email reminders,
-- the compliance-deadline counterpart to renewal_reminders_sent. Unlike
-- a contract's expiration date, a compliance deadline recurs every
-- year, so occurrence_date is part of the uniqueness key — each year's
-- occurrence gets its own fresh set of 90/60/30/7-day reminders rather
-- than being permanently "already sent" after the first year.
CREATE TABLE IF NOT EXISTS compliance_reminders_sent (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  deadline_id TEXT NOT NULL,
  packet_instance_id INTEGER NOT NULL REFERENCES packet_instances(id),
  occurrence_date TEXT NOT NULL,
  interval_days INTEGER NOT NULL,
  UNIQUE (user_id, deadline_id, packet_instance_id, occurrence_date, interval_days)
);

-- "Request a form or template" (B9) — a public, vote-based wishlist,
-- distinct from the existing template_requests table (that one is a
-- single-suggestion-at-a-time admin AI-drafting queue for templates
-- only; this one is a community board covering both forms and
-- templates, with no drafting workflow at all). requested_by_user_id
-- is whoever's submission created the row; every voter, including
-- them, also gets a wishlist_votes row (see services/wishlist.js) so
-- vote count is never "N-1 votes plus the original requester."
CREATE TABLE IF NOT EXISTS wishlist_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('form', 'template')),
  name TEXT NOT NULL,
  why TEXT,
  state TEXT,
  example_url TEXT,
  requested_by_user_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'dismissed')),
  admin_notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per (request, voter) — the UNIQUE constraint is what makes a
-- second submission of the same name a vote instead of a duplicate row,
-- and what makes voting idempotent/toggleable rather than stackable.
CREATE TABLE IF NOT EXISTS wishlist_votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wishlist_request_id INTEGER NOT NULL REFERENCES wishlist_requests(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (wishlist_request_id, user_id)
);

-- Proposal/quote builder: a payee drafts an itemized quote and sends it
-- to a prospective client who may not have a Pact account yet (same
-- public-token-is-access shape as document_requests/contract_parties.
-- sign_token). On acceptance, services/quotes.js spins up a real
-- contract from the itemized total — see createContractFromQuote.
-- total_cents is denormalized (recomputed from quote_line_items on every
-- write) so reads don't need a JOIN, same convention as contracts.
-- amount_paid_cents being denormalized elsewhere.
CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  organization_id INTEGER REFERENCES organizations(id),
  title TEXT NOT NULL,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  message TEXT,
  state TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  total_cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'opened', 'accepted', 'declined', 'expired', 'revoked')),
  token TEXT UNIQUE,
  decline_reason TEXT,
  expires_at TEXT,
  sent_at TEXT,
  opened_at TEXT,
  responded_at TEXT,
  resulting_contract_id INTEGER REFERENCES contracts(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quote_line_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id INTEGER NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  line_total_cents INTEGER NOT NULL
);

-- Client intake forms with conditional branching — a reusable form
-- TEMPLATE (built once) sent via its own tokenized public link to each
-- new client, as opposed to document_requests' one fixed fields_spec
-- sent to one recipient. show_if_field_key/show_if_value give a field a
-- single "only show this if an earlier choice-type field equals X" rule
-- — intentionally one level, no AND/OR chains, matching the complexity
-- real intake forms (new-client questionnaires) actually need.
CREATE TABLE IF NOT EXISTS intake_forms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  organization_id INTEGER REFERENCES organizations(id),
  title TEXT NOT NULL,
  description TEXT,
  retention_days INTEGER NOT NULL DEFAULT 90,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS intake_form_fields (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id INTEGER NOT NULL REFERENCES intake_forms(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  field_key TEXT NOT NULL,
  label TEXT NOT NULL,
  field_type TEXT NOT NULL CHECK (field_type IN ('text', 'textarea', 'select', 'radio', 'checkbox', 'date')),
  options TEXT,
  required INTEGER NOT NULL DEFAULT 0,
  sensitive INTEGER NOT NULL DEFAULT 0,
  show_if_field_key TEXT,
  show_if_value TEXT,
  UNIQUE (form_id, field_key)
);

-- One row per client the form is sent to — the same form_id is reused
-- across many links/clients, each getting their own token/expiry/status
-- and own set of answers.
CREATE TABLE IF NOT EXISTS intake_form_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id INTEGER NOT NULL REFERENCES intake_forms(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  recipient_name TEXT,
  recipient_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'opened', 'submitted', 'revoked', 'expired')),
  expires_at TEXT NOT NULL,
  opened_at TEXT,
  submitted_at TEXT,
  purge_after TEXT,
  purged_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Every answer is encrypted at rest (defense in depth), same as
-- document_request_fields.encrypted_value — masking only applies on
-- read, and only for fields flagged sensitive. See services/
-- field-encryption.js and routes/intake-forms.js's reveal route.
CREATE TABLE IF NOT EXISTS intake_form_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL REFERENCES intake_form_links(id) ON DELETE CASCADE,
  field_key TEXT NOT NULL,
  encrypted_value TEXT,
  UNIQUE (link_id, field_key)
);

-- One row per time anyone actually decrypts and sees a sensitive
-- answer's real value after submission — same shape and intent as
-- document_request_views: who/what/when, never the value itself.
CREATE TABLE IF NOT EXISTS intake_form_answer_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL REFERENCES intake_form_links(id) ON DELETE CASCADE,
  viewer_user_id INTEGER NOT NULL REFERENCES users(id),
  field_key TEXT NOT NULL,
  viewed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Multi-party internal approval routing: an ordered chain of org
-- teammates who must sign off before an organization's contract can be
-- sent out for external signature. "Internal" is the operative word —
-- approvers are always this contract's own organization's members, not
-- outside counterparties, so this rides on the org-membership access
-- model already in resolveAccess() (routes/contracts.js) rather than a
-- public-token scheme like sign.js/document_requests.
-- content_hash snapshots the contract body at the moment approval was
-- requested — see services/approvals.js's canSend(), which refuses to
-- let an approved-but-since-edited contract slip through on its old
-- approval.
CREATE TABLE IF NOT EXISTS contract_approvals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  requested_by_user_id INTEGER NOT NULL REFERENCES users(id),
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'canceled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT
);

-- Steps are worked strictly in position order — a step only becomes
-- actionable once every earlier step in the same chain has approved;
-- see currentActionableStep() in services/approvals.js.
CREATE TABLE IF NOT EXISTS contract_approval_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  approval_id INTEGER NOT NULL REFERENCES contract_approvals(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  approver_user_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  comment TEXT,
  decided_at TEXT,
  UNIQUE (approval_id, position)
);

-- One row per (provider, provider account) ever linked to a Pact user.
-- Linked by the provider's own stable subject id, never by email —
-- emails change, and an unverified provider email proves nothing about
-- who owns it. provider_subject holds the Google 'sub' claim, or for
-- Microsoft the combination the login route builds from 'tid'+'oid'
-- (falling back to 'sub'), since a bare Microsoft 'sub' is only unique
-- per application, not per tenant.
CREATE TABLE IF NOT EXISTS auth_identities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'microsoft', 'apple')),
  provider_subject TEXT NOT NULL,
  email_at_link TEXT,
  email_verified_at_link INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_used_at TEXT,
  UNIQUE (provider, provider_subject)
);

-- The only server-side session state — today's auth is a bare JWT with
-- nothing to revoke. One row per refresh token actually issued (never
-- per access token, which stays short-lived and stateless). family_id
-- is shared by every refresh token descended from one login, so reuse
-- of an already-rotated-out token can revoke the whole chain at once.
-- refresh_token_hash only: never store a refresh token in the clear,
-- same reasoning as password_hash.
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  device_name TEXT,
  platform TEXT,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  family_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_used_at TEXT NOT NULL DEFAULT (datetime('now')),
  idle_expires_at TEXT NOT NULL,
  absolute_expires_at TEXT NOT NULL,
  revoked_at TEXT,
  revoked_reason TEXT,
  ip_hint TEXT,
  user_agent TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_family ON sessions(family_id);

-- Append-only sign-in history for Settings > Security > Login activity —
-- deliberately separate from the sessions table above, which is mutable
-- session STATE (rotates, gets revoked) and answers "what can sign me
-- out right now," not "what happened." A row is written once, on every
-- successful login (password, MFA-completed, or OAuth), and never
-- updated or deleted by anything else in this app.
CREATE TABLE IF NOT EXISTS login_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  device_name TEXT,
  ip_hint TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_login_events_user ON login_events(user_id, created_at DESC);

-- Enterprise org features (Enterprise API brief, Phase 1). Everyday/
-- Professional orgs keep using organization_members exactly as before
-- (role in 'owner'/'admin'/'member', direct-add-by-email, no status) —
-- none of this touches their behavior. Only an Enterprise-tier org
-- (owner's users.tier = 'business') is ever offered the extra roles,
-- token-based invitations, or anything below; routes enforce that, not
-- this schema.

-- A role's permission set, seeded at boot from role-permissions.js and
-- kept here (rather than only in code) so it's inspectable/adjustable
-- without a deploy, per the brief's own "keep roles in a data file/table"
-- instruction. One row per (role, permission) granted.
CREATE TABLE IF NOT EXISTS role_permissions (
  role TEXT NOT NULL,
  permission TEXT NOT NULL,
  PRIMARY KEY (role, permission)
);

-- Single-use, expiring invitations — the token a brand-new (or existing)
-- email clicks to join an org, as opposed to organization_members' old
-- "add an existing Pact user by email directly" path, which Everyday/
-- Professional still uses unchanged. token_hash only (never the raw
-- token), same reasoning as every other token this app hands out.
CREATE TABLE IF NOT EXISTS organization_invitations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  invited_by INTEGER NOT NULL REFERENCES users(id),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_org_invitations_org ON organization_invitations(organization_id);
-- At most one LIVE (not accepted, not revoked) invitation per (org, email)
-- at a time — re-inviting the same address replaces rather than piles up.
CREATE UNIQUE INDEX IF NOT EXISTS idx_org_invitations_live_email
  ON organization_invitations(organization_id, email)
  WHERE accepted_at IS NULL AND revoked_at IS NULL;

-- Owner -> new-owner handoff. A row exists only while a transfer is in
-- flight; completed/canceled ones stay for history. completes_at is set
-- once the new owner accepts (now + 24h) — nothing finalizes before
-- then, which is the "cooling-off" the brief asks for.
CREATE TABLE IF NOT EXISTS ownership_transfers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  from_user_id INTEGER NOT NULL REFERENCES users(id),
  to_user_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending_acceptance' CHECK (status IN ('pending_acceptance', 'pending_cooldown', 'completed', 'canceled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  accepted_at TEXT,
  completes_at TEXT,
  canceled_at TEXT,
  canceled_by INTEGER REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_ownership_transfers_org ON ownership_transfers(organization_id);

-- Append-only, account/org-level audit log — distinct from the existing
-- audit_log table, which is scoped to one contract's own history
-- (signing, approvals, payments). This one covers the org/account-wide
-- actions the brief calls out: invites, role changes, removals, key/
-- webhook/OAuth-app lifecycle, sensitive:read access, logins, failed
-- auth, exports. Never updated or deleted by anything in this app —
-- that's what "append-only" means here; nothing enforces it at the SQL
-- level beyond that no code path does an UPDATE or DELETE on it.
CREATE TABLE IF NOT EXISTS org_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
  actor_user_id INTEGER REFERENCES users(id),
  actor_label TEXT,
  action TEXT NOT NULL,
  detail TEXT,
  ip_hint TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_org_audit_log_org ON org_audit_log(organization_id, created_at DESC);

-- Enterprise API brief, Phase 2. API keys are Enterprise-only (same
-- gate as everything else from this brief) and belong to an org and
-- the member who created them, per Phase 1's "keys are owned by an org
-- and a member" rule and Phase 3's revoke-on-removal cascade. Built
-- with the fuller column set Phase 3 actually specifies (ip allow-
-- list, expiry, last-used tracking) now rather than adding them in a
-- second rebuild later — Phase 2 only exercises a subset of them.
CREATE TABLE IF NOT EXISTS api_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  description TEXT,
  environment TEXT NOT NULL CHECK (environment IN ('live', 'test')),
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  scopes TEXT NOT NULL DEFAULT '',
  ip_allowlist TEXT,
  expires_at TEXT,
  last_used_at TEXT,
  last_used_ip TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_api_keys_org ON api_keys(organization_id);

-- One row per (credential, Idempotency-Key) actually used on a POST
-- that creates or sends something. A replay within the 24h window
-- returns the stored response verbatim instead of repeating the side
-- effect; request_fingerprint catches the same idempotency key being
-- reused with a genuinely different request body, which is a caller
-- bug, not a safe replay. Cleanup is read-time (queries only ever look
-- at rows newer than 24h); nothing needs to delete old rows for
-- correctness. credential_key (e.g. "apikey:123" / "oauth:45") rather
-- than a strict api_keys FK, since Phase 3 adds a second credential
-- type (OAuth app access tokens) that can hit these same idempotent
-- routes and has no api_keys row to reference at all.
CREATE TABLE IF NOT EXISTS idempotency_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  credential_key TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_fingerprint TEXT NOT NULL,
  response_status INTEGER NOT NULL,
  response_body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (credential_key, idempotency_key)
);

-- A version snapshot taken immediately before an API-driven template
-- edit overwrites templates.body — mirrors contract_versions/
-- services/versions.js exactly, same reasoning (a redline needs
-- something real to diff against, not just "something changed").
CREATE TABLE IF NOT EXISTS template_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id INTEGER NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  body TEXT NOT NULL,
  saved_by_name TEXT,
  saved_by_email TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_template_versions_template ON template_versions(template_id);

-- Enterprise API brief, Phase 3. OAuth apps are org-owned, same as API
-- keys — an app belongs to one org, and the only people who can ever
-- consent to it reading that org's data are that org's own members
-- (with a developer_tools permission), not a cross-tenant app
-- marketplace. redirect_uris is newline-separated; every authorize
-- request must match one of them EXACTLY (no prefix/wildcard matching
-- — the standard OAuth open-redirect defense).
CREATE TABLE IF NOT EXISTS oauth_apps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  client_id TEXT NOT NULL UNIQUE,
  client_secret_hash TEXT NOT NULL,
  redirect_uris TEXT NOT NULL,
  scopes TEXT NOT NULL DEFAULT '',
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_oauth_apps_org ON oauth_apps(organization_id);

-- Single-use, short-lived (10 min), PKCE-bound. code_hash never stores
-- the raw code, same pattern as every other token this app hands out.
CREATE TABLE IF NOT EXISTS oauth_authorization_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  oauth_app_id INTEGER NOT NULL REFERENCES oauth_apps(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL UNIQUE,
  redirect_uri TEXT NOT NULL,
  scopes TEXT NOT NULL DEFAULT '',
  code_challenge TEXT NOT NULL,
  code_challenge_method TEXT NOT NULL DEFAULT 'S256',
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Refresh tokens for the Authorization Code grant only — mirrors
-- services/sessions.js's family/rotation/reuse-detection design exactly
-- (new row per rotation, old one marked 'rotated' rather than deleted,
-- so a replayed old token is a detectable REUSE that revokes the whole
-- family). Client Credentials grant deliberately has no refresh token
-- here: per RFC 6749, a server-to-server caller just re-authenticates
-- with its own client secret for a new access token.
CREATE TABLE IF NOT EXISTS oauth_refresh_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  oauth_app_id INTEGER NOT NULL REFERENCES oauth_apps(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  scopes TEXT NOT NULL DEFAULT '',
  refresh_token_hash TEXT NOT NULL UNIQUE,
  family_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  revoked_reason TEXT,
  last_used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_oauth_refresh_family ON oauth_refresh_tokens(family_id);

-- Enterprise API brief, Phase 4. Unlike api_keys/oauth_apps' secrets
-- (bearer credentials we only ever need to COMPARE, so a hash is
-- enough), a webhook's signing secret is used by US to HMAC-sign every
-- outgoing delivery — it must be recoverable, so it's stored encrypted
-- (services/webhook-crypto.js's AES-256-GCM), never as a hash.
-- previous_signing_secret_encrypted/previous_secret_expires_at support
-- "secret rotation with 24h overlap": for that window, deliveries are
-- signed with BOTH the current and previous secret (Stripe's own
-- documented convention), giving the org time to switch their
-- verification code over before the old secret stops being honored.
CREATE TABLE IF NOT EXISTS webhook_endpoints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id INTEGER NOT NULL REFERENCES users(id),
  url TEXT NOT NULL,
  description TEXT,
  environment TEXT NOT NULL CHECK (environment IN ('live', 'test')),
  event_types TEXT NOT NULL DEFAULT '',
  signing_secret_encrypted TEXT NOT NULL,
  signing_secret_prefix TEXT NOT NULL,
  previous_signing_secret_encrypted TEXT,
  previous_secret_expires_at TEXT,
  status TEXT NOT NULL DEFAULT 'enabled' CHECK (status IN ('enabled', 'disabled')),
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  disabled_at TEXT,
  disabled_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_webhook_endpoints_org ON webhook_endpoints(organization_id);

-- One row per event delivery ATTEMPT SET (not per attempt — attempts
-- are tracked by attempt_count/next_attempt_at on the same row, so the
-- delivery log reads as one line per logical delivery, same as every
-- real webhook provider's dashboard). event_id is the value sent in
-- the Pact-Event-Id header and the payload's own "id" field — stable
-- across retries of the SAME delivery, so a receiver can dedupe.
CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  webhook_endpoint_id INTEGER NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'failed', 'exhausted')),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_attempted_at TEXT,
  last_response_status INTEGER,
  last_response_body TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_endpoint ON webhook_deliveries(webhook_endpoint_id);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_due ON webhook_deliveries(status, next_attempt_at);

-- Enterprise API brief, Phase 6. One row per (org, day, environment) —
-- a request's authentication (middleware/api-auth.js's requireApiKey)
-- increments request_count unconditionally once a real credential is
-- identified, and error_count for anything that credential then gets
-- rejected for (missing scope, org dropped out of Enterprise) — never
-- for a flat-out missing/invalid credential, which has no reliable
-- organization to attribute to. This is deliberately a request-volume
-- proxy at the auth layer, not a full per-route analytics log; good
-- enough for a usage dashboard and a simple error-rate anomaly check
-- without a row-per-request table to ever have to prune.
CREATE TABLE IF NOT EXISTS api_usage_daily (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('live', 'test')),
  request_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  alert_sent_at TEXT,
  UNIQUE (organization_id, date, environment)
);
CREATE INDEX IF NOT EXISTS idx_api_usage_daily_org ON api_usage_daily(organization_id, date);

-- A contractor's W-9, collected before their first payment. Deliberately
-- its own table and its own storage directory (see
-- services/tax-document-uploads.js), never contract_attachments/the
-- shared uploads dir -- a W-9 carries an SSN or EIN and has no business
-- sitting in the general contract archive next to ordinary attachments
-- that any contract-level viewer/editor can see. routes/tax-documents.js
-- restricts every read to the org's Owner or Billing role only.
CREATE TABLE IF NOT EXISTS tax_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  contract_id INTEGER REFERENCES contracts(id),
  contractor_name TEXT NOT NULL,
  contractor_email TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  uploaded_by_user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_tax_documents_org ON tax_documents(organization_id);

-- Careers-page applications/interest submissions (B5). Resumes are
-- stored on disk in their own directory (services/careers-uploads.js),
-- never the customer contract-attachments dir or data/uploads -- an
-- applicant's resume isn't a Pact customer's contract data and must never
-- appear anywhere in that archive. status/deletion_requested_at support
-- B5's "delete unselected applicants after 12 months, honor deletion
-- requests" retention rule (see scripts/send-careers-application-purge.js).
CREATE TABLE IF NOT EXISTS careers_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_slug TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  portfolio_url TEXT,
  note TEXT,
  resume_original_filename TEXT,
  resume_mime_type TEXT,
  resume_size_bytes INTEGER,
  resume_storage_path TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'selected', 'closed')),
  deletion_requested_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_careers_applications_created ON careers_applications(created_at);
`);

// contract_payment_terms.structure's CHECK constraint can't be widened
// with ALTER TABLE ADD COLUMN — SQLite has no ALTER COLUMN or DROP
// CONSTRAINT, so adding 'recurring' support for an already-deployed
// database (this table's CREATE TABLE above already has it for a brand
// new one) needs the standard rebuild recipe: a new table with the
// correct schema, copy every row across, drop the old table, rename the
// new one into place. Guarded by checking the table's own stored CREATE
// TABLE text in sqlite_master, so this runs its rebuild at most once —
// every boot after the first sees 'recurring' already there and no-ops.
{
  const existing = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'contract_payment_terms'").get();
  if (existing && !existing.sql.includes("'recurring'")) {
    db.exec(`
      CREATE TABLE contract_payment_terms_rebuilt (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        contract_id INTEGER NOT NULL UNIQUE REFERENCES contracts(id) ON DELETE CASCADE,
        total_amount_cents INTEGER NOT NULL CHECK (total_amount_cents > 0),
        currency TEXT NOT NULL DEFAULT 'usd',
        structure TEXT NOT NULL DEFAULT 'single' CHECK (structure IN ('single', 'deposit_plus_balance', 'recurring')),
        deposit_amount_cents INTEGER,
        due_date TEXT,
        close_on_full_payment INTEGER NOT NULL DEFAULT 0,
        payee_party_id INTEGER NOT NULL REFERENCES contract_parties(id),
        payer_party_id INTEGER NOT NULL REFERENCES contract_parties(id),
        recurring_interval TEXT CHECK (recurring_interval IN ('weekly', 'monthly')),
        recurring_status TEXT CHECK (recurring_status IN ('active', 'paused', 'canceled')),
        recurring_next_charge_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO contract_payment_terms_rebuilt
        (id, contract_id, total_amount_cents, currency, structure, deposit_amount_cents, due_date, close_on_full_payment, payee_party_id, payer_party_id, created_at, updated_at)
      SELECT id, contract_id, total_amount_cents, currency, structure, deposit_amount_cents, due_date, close_on_full_payment, payee_party_id, payer_party_id, created_at, updated_at
      FROM contract_payment_terms;
      DROP TABLE contract_payment_terms;
      ALTER TABLE contract_payment_terms_rebuilt RENAME TO contract_payment_terms;
    `);
  }
}

// organization_members.role's CHECK constraint is in the same position:
// widening it from the original 3 roles ('owner', 'admin', 'member') to
// the Enterprise API brief's 6 needs the same rebuild recipe. Everyday/
// Professional orgs never get offered anything beyond the original 3 —
// only the new columns (status/invited_by/invited_at/accepted_at/
// removed_at) matter to them, backfilled so every existing row reads as
// an active member that's always been one (accepted_at = created_at),
// which is simply true for every row that predates this migration.
{
  const existing = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'organization_members'").get();
  if (existing && !existing.sql.includes("'developer'")) {
    db.exec(`
      CREATE TABLE organization_members_rebuilt (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id),
        role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'developer', 'contracts_manager', 'billing', 'viewer')),
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('invited', 'active', 'suspended', 'removed')),
        invited_by INTEGER REFERENCES users(id),
        invited_at TEXT,
        accepted_at TEXT,
        removed_at TEXT,
        mfa_grace_started_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE (organization_id, user_id)
      );
      INSERT INTO organization_members_rebuilt
        (id, organization_id, user_id, role, status, invited_at, accepted_at, created_at, mfa_grace_started_at)
      SELECT id, organization_id, user_id, role, 'active', created_at, created_at, created_at, created_at
      FROM organization_members;
      DROP TABLE organization_members;
      ALTER TABLE organization_members_rebuilt RENAME TO organization_members;
      CREATE INDEX IF NOT EXISTS idx_org_members_org ON organization_members(organization_id);
      CREATE INDEX IF NOT EXISTS idx_org_members_user ON organization_members(user_id);
    `);
  }
}

// idempotency_records.api_key_id (NOT NULL, FK to api_keys) can't be
// relaxed with ALTER TABLE — same rebuild recipe, to generalize it to
// credential_key (TEXT, "apikey:<id>" or "oauth:<id>") now that Phase 3
// adds OAuth app access tokens as a second credential type that can hit
// the same idempotent /v1 routes with no api_keys row to reference.
// Guarded on the column actually being named api_key_id still; any row
// that existed under the old schema (extremely unlikely — this table
// only shipped hours earlier, in the same brief, with no UI yet to
// generate real traffic) survives remapped rather than dropped.
{
  const existing = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'idempotency_records'").get();
  if (existing && existing.sql.includes("api_key_id")) {
    db.exec(`
      CREATE TABLE idempotency_records_rebuilt (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        credential_key TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        request_fingerprint TEXT NOT NULL,
        response_status INTEGER NOT NULL,
        response_body TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE (credential_key, idempotency_key)
      );
      INSERT INTO idempotency_records_rebuilt
        (id, credential_key, idempotency_key, request_fingerprint, response_status, response_body, created_at)
      SELECT id, 'apikey:' || api_key_id, idempotency_key, request_fingerprint, response_status, response_body, created_at
      FROM idempotency_records;
      DROP TABLE idempotency_records;
      ALTER TABLE idempotency_records_rebuilt RENAME TO idempotency_records;
    `);
  }
}

// Migrations for columns added after the initial CREATE TABLE (existing
// deployed databases already have a users table without these). SQLite
// (3.35+, bundled with node:sqlite) supports IF NOT EXISTS on ADD COLUMN;
// the try/catch is defense-in-depth for older builds.
for (const stmt of [
  "ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE users ADD COLUMN locked_at TEXT",
  "ALTER TABLE users ADD COLUMN temp_password_expires_at TEXT",
  "ALTER TABLE templates ADD COLUMN state TEXT NOT NULL DEFAULT 'ALL'",
  "ALTER TABLE templates ADD COLUMN ai_restricted INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE contracts ADD COLUMN state TEXT",
  "ALTER TABLE contracts ADD COLUMN ai_restricted INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE users ADD COLUMN stripe_customer_id TEXT",
  "ALTER TABLE users ADD COLUMN stripe_subscription_id TEXT",
  "ALTER TABLE users ADD COLUMN stripe_subscription_status TEXT",
  "ALTER TABLE contracts ADD COLUMN organization_id INTEGER REFERENCES organizations(id)",
  "ALTER TABLE contracts ADD COLUMN expires_at TEXT",
  "ALTER TABLE contracts ADD COLUMN auto_renews INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE contracts ADD COLUMN expiration_reminder_sent_at TEXT",
  // 'personal' vs 'business' at signup. A personal profile's `name` is a
  // display alias ("name to be called") separate from its legal name; a
  // business profile's `name` is the business name itself, and business
  // signup also provisions an `organizations` row below so it gets the
  // full Business Directory (team invites, shared contract pool) for free
  // instead of a second, disconnected "business profile" concept.
  "ALTER TABLE users ADD COLUMN account_type TEXT NOT NULL DEFAULT 'personal'",
  "ALTER TABLE users ADD COLUMN legal_first_name TEXT",
  "ALTER TABLE users ADD COLUMN legal_last_name TEXT",
  "ALTER TABLE users ADD COLUMN date_of_birth TEXT",
  "ALTER TABLE organizations ADD COLUMN address TEXT",
  "ALTER TABLE organizations ADD COLUMN contact_email TEXT",
  "ALTER TABLE organizations ADD COLUMN point_of_contact TEXT",
  // Soft delete only — closing an account NEVER deletes or nulls a row.
  // Every contract, signature, audit entry and terms_acceptances record
  // tied to a closed user's id stays exactly as it was, so a counterparty
  // still sees the correct name on a contract signed before closure.
  // Actual data deletion, if any is ever built, is a separate scheduled
  // retention job that reads closed_at — never something close-time does.
  "ALTER TABLE users ADD COLUMN account_status TEXT NOT NULL DEFAULT 'active'",
  "ALTER TABLE users ADD COLUMN closed_at TEXT",
  "ALTER TABLE users ADD COLUMN closed_by TEXT",
  // TOTP-based MFA. mfa_secret is written as soon as enrollment starts
  // (services/mfa.js needs it on-hand to check the code the user types
  // back), but mfa_enabled only flips to 1 once that first code is
  // verified — an abandoned enrollment never leaves a half-armed account.
  // mfa_backup_codes is a JSON array of bcrypt hashes, one-time-use,
  // consumed (removed from the array) on use; regenerated wholesale only
  // by turning MFA off and back on.
  "ALTER TABLE users ADD COLUMN mfa_enabled INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE users ADD COLUMN mfa_secret TEXT",
  "ALTER TABLE users ADD COLUMN mfa_enabled_at TEXT",
  "ALTER TABLE users ADD COLUMN mfa_backup_codes TEXT",
  // Set only for a tier reached via a one-time "annual pass" payment
  // (routes/billing.js POST /checkout-annual) rather than a recurring
  // Stripe subscription — NULL for free/unpaid accounts and for anyone on
  // an ordinary monthly subscription, since Stripe itself keeps those
  // renewed. scripts/send-annual-pass-reminders.js reads this column to
  // email a renewal reminder before it lapses and to downgrade the
  // account to Free once it does.
  "ALTER TABLE users ADD COLUMN tier_expires_at TEXT",
  "ALTER TABLE users ADD COLUMN annual_pass_reminder_sent_at TEXT",
  // Stripe Connect Express account for a user who wants to RECEIVE a
  // payment through Pact (see services/payments.js). charges_enabled
  // gates "Request Payment"; payouts_enabled just reflects whether Stripe
  // can actually pay them out yet — both are synced from the
  // account.updated webhook, not trusted from the client.
  "ALTER TABLE users ADD COLUMN stripe_connected_account_id TEXT",
  "ALTER TABLE users ADD COLUMN stripe_charges_enabled INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE users ADD COLUMN stripe_payouts_enabled INTEGER NOT NULL DEFAULT 0",
  // Derived from payment_events by services/payments.js's
  // recomputeContractPaymentStatus — never written directly by a route.
  // 'closed'/'reopened_reason' reuse contracts.status itself (see below)
  // rather than adding a parallel "active" status that would conflict
  // with the existing draft/pending/signed lifecycle.
  "ALTER TABLE contracts ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','partially_paid','paid_in_full','refunded','disputed'))",
  "ALTER TABLE contracts ADD COLUMN amount_paid_cents INTEGER NOT NULL DEFAULT 0",
  // Set when close_on_full_payment auto-closes a fully-executed contract
  // (status moves 'signed' -> 'closed'); cleared-by-overwrite if it's
  // later reopened and closed again for a different reason. reopened_
  // reason records why a closed contract's status moved back to 'signed'
  // (currently only ever 'payment_disputed') — both are plain history
  // fields, nothing reads them to drive logic.
  "ALTER TABLE contracts ADD COLUMN closed_reason TEXT",
  "ALTER TABLE contracts ADD COLUMN reopened_reason TEXT",
  // Set on a contract_attachments row created by POST /:id/attachments/
  // reference (routes/contracts.js) instead of a real file upload —
  // storage_path holds the reference_forms row's official_url (an external
  // https:// link) rather than a filename under UPLOAD_DIR, so the download
  // route redirects instead of trying to serve a local file.
  "ALTER TABLE contract_attachments ADD COLUMN is_reference_link INTEGER NOT NULL DEFAULT 0",
  // ISO date a human last re-checked this row's description/claims against
  // the issuing agency's own guidance — shown on the form card as "Verified
  // <date>". Distinct from scripts/check-forms.js's automated URL-health
  // check, which only confirms the link still loads, not that the copy is
  // still accurate.
  "ALTER TABLE reference_forms ADD COLUMN last_verified TEXT",
  // Per-template metadata for the B4 template-library expansion. `state`
  // (added above) already covers rule 7's "states[] (or all)" concept —
  // one row per state variant, same pattern as "Arkansas Residential Lease
  // Agreement" vs the generic one — so it isn't duplicated here. `version`
  // is a simple version string Pact bumps when a template's body changes
  // in a way worth tracking; `review_needed` flags a template whose
  // content depends enough on state law that a reader should have an
  // attorney check it before relying on it in their state, separate from
  // `ai_restricted` (which limits AI-assisted edits, not human review).
  "ALTER TABLE templates ADD COLUMN version TEXT NOT NULL DEFAULT '1.0'",
  "ALTER TABLE templates ADD COLUMN review_needed INTEGER NOT NULL DEFAULT 0",
  // ISO date a human last reviewed this template's legal soundness —
  // distinct from last_verified on reference_forms, which tracks an
  // external agency's own page instead of Pact's own original wording.
  "ALTER TABLE templates ADD COLUMN last_reviewed TEXT",
  // The Contractor Payment Tracker (B8) needs to tell ACH/check/other-
  // off-platform payments apart, not just lump them all under
  // 'off_platform_confirmed' — card/payment-network payments stay
  // distinguishable by source='stripe' alone, so method is only ever set
  // for the off-platform rows. See services/contractor-payment-tracker.js.
  "ALTER TABLE off_platform_payment_confirmations ADD COLUMN method TEXT CHECK (method IN ('ach', 'check', 'other'))",
  "ALTER TABLE payment_events ADD COLUMN method TEXT CHECK (method IN ('ach', 'check', 'other'))",
  // password_hash stays NOT NULL (SQLite can't drop that via ALTER
  // without a full table rebuild, which is a lot of risk to a live
  // users table for no functional gain) — a social-only signup gets an
  // unguessable, never-handed-out placeholder hash instead (see
  // services/oauth.js), and has_password is the actual source of truth
  // login/Settings code checks, never "is password_hash set."
  "ALTER TABLE users ADD COLUMN has_password INTEGER NOT NULL DEFAULT 1",
  "ALTER TABLE users ADD COLUMN primary_login_method TEXT NOT NULL DEFAULT 'password'",
  // Enterprise API brief, Phase 1. Off by default: an org only pays the
  // MFA-for-everyone cost if its Owner opts in, same as every other
  // org-wide setting here is additive and never retroactively changes
  // behavior for an org that predates it.
  "ALTER TABLE organizations ADD COLUMN require_mfa_for_all INTEGER NOT NULL DEFAULT 0",
  // Enterprise API brief, Phase 2B. NULL organization_id = Pact's own
  // built-in library (read-only through the API, per the brief);
  // non-NULL = an org's own custom template, the only kind the API can
  // create/edit. api_version (NOT the pre-existing `version` column,
  // which is a human string label like "1.0" for the built-in
  // library's own content revisions — a different thing entirely)
  // starts real templates at 1 so the first template_versions row
  // (taken before the SECOND edit) is clearly "the original."
  "ALTER TABLE templates ADD COLUMN organization_id INTEGER REFERENCES organizations(id)",
  "ALTER TABLE templates ADD COLUMN api_version INTEGER NOT NULL DEFAULT 1",
  // Sandbox isolation for pk_test_ keys (Phase 2's "test and live data
  // never mix"): a test key only ever sees/creates is_test=1 rows, a
  // live key only ever sees/creates is_test=0 ones, enforced in
  // routes/api-v1.js on every query — never left to the client to ask
  // for the right partition.
  "ALTER TABLE contracts ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE templates ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0",
  // Enterprise API brief, Phase 6: the hash-chain columns that make
  // org_audit_log genuinely tamper-evident rather than just "nothing
  // currently updates or deletes it." See the one-time backfill right
  // below, which retroactively chains every pre-existing row too.
  "ALTER TABLE org_audit_log ADD COLUMN prev_hash TEXT",
  "ALTER TABLE org_audit_log ADD COLUMN row_hash TEXT",

  // Level 4 brief: signing lifecycle (decline/void, reminders/expiry,
  // certificate, signing order, phone signing).
  //
  // signing_due_at is deliberately a NEW, separate column from the
  // existing contracts.expires_at/auto_renews -- those are about a
  // signed contract's own renewal/expiration date (services/renewals.js,
  // the daily "pact-expiration-reminders" cron), a completely different
  // concept from "sign this by <date> or the request itself expires,"
  // which is what this brief item means. Reusing the old column would
  // have silently merged two unrelated deadlines.
  "ALTER TABLE contracts ADD COLUMN signing_due_at TEXT",
  "ALTER TABLE contracts ADD COLUMN reminder_days TEXT NOT NULL DEFAULT '[3,7,14]'",
  "ALTER TABLE contracts ADD COLUMN signing_order TEXT NOT NULL DEFAULT 'parallel' CHECK (signing_order IN ('parallel','sequential'))",
  "ALTER TABLE contracts ADD COLUMN voided_at TEXT",
  "ALTER TABLE contracts ADD COLUMN voided_reason TEXT",
  "ALTER TABLE contracts ADD COLUMN voided_by INTEGER REFERENCES users(id)",
  "ALTER TABLE contract_parties ADD COLUMN declined_at TEXT",
  "ALTER TABLE contract_parties ADD COLUMN declined_reason TEXT",
  "ALTER TABLE contract_parties ADD COLUMN sign_requested_at TEXT",
  "ALTER TABLE contract_parties ADD COLUMN last_reminder_sent_at TEXT",
  "ALTER TABLE contract_parties ADD COLUMN reminder_thresholds_sent TEXT NOT NULL DEFAULT '[]'",
  "ALTER TABLE contract_parties ADD COLUMN reminders_stopped_at TEXT",
  // Captured at the moment of signing, for the Certificate of Completion
  // (4.3) -- "device/browser" and "how they were verified." signature_ip
  // already existed; these three are new.
  "ALTER TABLE contract_parties ADD COLUMN signature_timezone TEXT",
  "ALTER TABLE contract_parties ADD COLUMN signature_user_agent TEXT",
  "ALTER TABLE contract_parties ADD COLUMN signature_verification_method TEXT",
  // Lets a team seat (typically a contractor's) carry a planned end date,
  // so access doesn't just linger after an engagement ends. A reminder
  // fires 7 days before access_end_date (see send-seat-expiry-reminder.js);
  // last_access_end_reminder_sent_at prevents re-sending it every boot.
  "ALTER TABLE organization_members ADD COLUMN access_end_date TEXT",
  "ALTER TABLE organization_members ADD COLUMN last_access_end_reminder_sent_at TEXT",
]) {
  try {
    db.exec(stmt);
  } catch (err) {
    if (!/duplicate column/i.test(err.message)) throw err;
  }
}

// Backfills the hash chain for every org_audit_log row written before
// this phase (and is a no-op after the first boot that runs it — once
// every row has a row_hash, the WHERE clause matches nothing). Chains
// PER organization_id, in id order, exactly how services/enterprise-
// org.js's logOrgAudit computes the chain going forward, so the
// backfilled history and all new writes form one continuous,
// verifiable chain with no special-casing needed at verify time.
{
  const needsBackfill = db.prepare(`SELECT 1 FROM org_audit_log WHERE row_hash IS NULL LIMIT 1`).get();
  if (needsBackfill) {
    const { computeAuditRowHash } = require("./services/audit-hash");
    const orgIds = db.prepare(`SELECT DISTINCT organization_id FROM org_audit_log`).all().map((r) => r.organization_id);
    const updateStmt = db.prepare(`UPDATE org_audit_log SET prev_hash = ?, row_hash = ? WHERE id = ?`);
    for (const organizationId of orgIds) {
      const rows = db.prepare(`SELECT * FROM org_audit_log WHERE organization_id = ? ORDER BY id ASC`).all(organizationId);
      let prevHash = null;
      for (const row of rows) {
        const rowHash = computeAuditRowHash(prevHash, row.organization_id, row.actor_user_id, row.actor_label, row.action, row.detail);
        updateStmt.run(prevHash, rowHash, row.id);
        prevHash = rowHash;
      }
    }
  }
}

// One-time data migration, not a schema change: 'none' was the sentinel
// for "no active plan" before Free became a real tier with real
// capabilities (template preview/download, viewing/signing shared
// contracts). Idempotent — a no-op once no row has tier='none' left.
db.exec("UPDATE users SET tier = 'free' WHERE tier = 'none'");

module.exports = db;
