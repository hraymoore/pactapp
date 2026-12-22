# Pact — standing direction for Claude Code sessions

This file holds durable instructions from Ray (the product owner) that
should carry forward across sessions, not just the one they were given
in. Read it at the start of any work on this repo. When Ray gives a new
"always remember"-style standing instruction, add it here rather than
only acting on it once.

## What Pact is

Pact is a **contract management platform**, not just a contract-template
store. A template library is one feature of that; the platform's job is
broader: host agreements, timestamp everything that happens to them, and
make the whole lifecycle (draft → fill in → sign → store → reuse) easier
than doing it in a Word doc and email. Keep this framing in mind when
scoping a feature request — "where does this fit in the lifecycle of an
agreement" is usually the right lens, not just "does this template
exist yet."

## Standing product direction (2026-12-22)

1. **Host, timestamp, and repurpose uploaded contracts into better,
   more efficient ones.** The Archive feature already hosts an upload,
   timestamps it, extracts its text for search, and hashes it for
   integrity (see `server/src/services/archive.js`). The forward
   direction is to go further: use an uploaded contract as raw material
   to produce something *more efficient* for the person who uploaded it
   — not just store it as-is.

2. **Build editable and fillable contracts of all sorts.** Two
   different things, both wanted:
   - *Editable*: the existing template-library model (body text with
     `[BRACKET]` placeholders a user edits before sending/signing —
     see `server/src/seed-templates.js`).
   - *Fillable*: real interactive form fields (AcroForm PDFs), for
     document types that are naturally forms rather than negotiated
     prose — see the tuition-reimbursement packet
     (`Tuition Reimbursement Pre-Approval Request`,
     `Tuition Reimbursement Request`) for the pattern: a flat/printable
     PDF plus a true fillable PDF generated from the same stored body
     text, never two independently-maintained copies.
   When adding a new administrative-form-style template (not a
   negotiated agreement), consider whether it should get a fillable
   counterpart, the same way those two do.

3. **Once people start uploading their own contracts, scan them,
   de-brand them, and make variants out of them.** Not built yet — this
   is a roadmap direction, not a shipped feature. When it's built, the
   pipeline should be: scan an uploaded document for its real structure
   and clauses → strip out the uploader's own identifying details
   (company name, specific dollar figures/dates/parties) → replace them
   with the same `[BRACKET]` placeholder convention every other Pact
   template already uses → offer the result back as a new reusable
   template or a variant of an existing one. This is exactly the
   technique used by hand this session to turn a real company's
   "Educational Loan Agreement and Wage Assignment" into a generic Pact
   template (`[EMPLOYER NAME]` in place of the real company name,
   `[STATE]` in place of its governing-law state) — the goal is to make
   that a repeatable, eventually automated pipeline instead of a
   one-off manual pass.

4. **Keep terminology current as the library grows.** When genericizing
   a real document, or writing a new template: prefer the existing
   `[BRACKET]` placeholder convention over hardcoding a business's
   specific terms; keep genre names and field names consistent with
   what's already in `seed-templates.js` rather than inventing new ones
   for the same concept (check for an existing genre/column/placeholder
   name before adding a new one — this codebase has already hit a few
   naming collisions this way, e.g. "business" tier vs. "business"
   account type, and a near-duplicate "Statement of Work" template).

5. **Pact AI should keep up as the library and the range of questions
   grow.** `routes/ai.js` / `services/ai-guardrails.js` shouldn't be
   built around today's fixed template list — as new contract types and
   new kinds of user questions get added, the AI drafting/analysis/chat
   feature is expected to generalize to them, not lag behind as a
   static feature built once. Keep the guardrails (no legal advice,
   Family Law hard-block, full audit logging) intact no matter how far
   this grows.

See `docs/PRODUCT-PLAN.md` for what's live vs. still a placeholder, and
`docs/DEPLOYMENT.md`/`docs/ANDROID-PLAYSTORE.md` for infrastructure —
this file is specifically for standing direction from Ray, not a
feature-status tracker.
