# Enterprise API security review (Phase 7)

Pre-launch review of every surface added by the Enterprise API work (Phases 1-6:
organizations/roles/invitations, the `/v1` API + contracts/templates CRUD, API
keys + OAuth apps, webhooks, the integrations catalog UI, and the audit
log/usage dashboard/anomaly alerts). Scope, per the original brief: IDOR across
orgs, the role matrix, key hashing, scope enforcement, rate limits, webhook
signing/replay/SSRF, OAuth redirect/state/PKCE, revocation cascades, log
redaction, a dependency scan, and a STRIDE threat model.

This is a review document, not a feature. It records what was checked, what
was found and fixed, and what's deliberately still open. It isn't meant to be
kept current by hand going forward — treat it as a snapshot of this pass.

## Findings fixed in this phase

1. **Dependency scan — 5 vulnerabilities, including one critical.** `npm
   audit` found `proxy-addr` (critical: IP spoofing via an IPv4-mapped-IPv6
   trust-subnet bypass), plus high/moderate issues in `body-parser`, `multer`,
   `nodemailer`, and `qs`. The `proxy-addr` one mattered most on its own: this
   app trusts `req.ip` for the API-key IP allowlist, the failed-auth lockout,
   and audit-log IP hints, so a spoofable client-IP determination would have
   undermined several unrelated controls at once. Fixed via `express` 4.19.2
   → 4.22.3 (pulls a patched `qs`/`proxy-addr`/`body-parser`) and `nodemailer`
   9.0.5 → 10.6.3 (a major bump — checked our usage in `services/mailer.js`
   is limited to the long-stable `createTransport`/`sendMail` surface, and the
   Node engine is already pinned `>=22.5.0`, above nodemailer 10's `>=20`
   requirement). `npm audit` now reports 0 vulnerabilities.

2. **Role-matrix drift: Admin could export the audit log, should be
   Owner-only.** `GET /:id/audit-log/export` checked a hardcoded
   `["owner", "admin"]` role list instead of the data-driven
   `role-permissions.js` matrix, which grants `audit:export` to Owner only
   (Admin has `audit:view` but not `audit:export`). Fixed to check
   `hasPermission(org.id, membership, "audit:export")` like every other
   developer-tools route already does, instead of a route-local role list
   that can silently drift from the table that's supposed to be the single
   source of truth. (`view` and `verify` already matched the matrix — only
   `export` was wrong.)

3. **No per-IP rate limit on `/login` or `/reactivate`; none at all on
   `/forgot-password`.**
   - `/login` had only a per-ACCOUNT lockout (7 attempts); nothing stopped
     credential stuffing/password spraying across many different accounts
     from one IP, and the same gap let anyone lock out a known email for
     free (7 wrong guesses, no IP throttle discouraging it).
   - `/reactivate` — same password-verification-oracle shape as `/login` —
     had no throttling of any kind, not even an account lockout.
   - `/forgot-password` had no rate limit either. The exploit here isn't
     "reset my guess budget for free": every call overwrites `password_hash`
     with a new high-entropy (~69-bit) temp password the attacker never sees,
     so it doesn't hand back the ability to brute-force the real password.
     The real exploit is simpler — anyone can email-bomb a victim's inbox at
     will, and each call also immediately invalidates whatever password the
     real owner currently knows, so an attacker who calls it faster than the
     owner can read their inbox can lock the real owner out indefinitely.

   Fixed with two new limiters in `routes/auth.js`: `loginLimiter` (15 min /
   30, IP-keyed — applied to both `/login` and `/reactivate`) and
   `forgotPasswordLimiter` (15 min / 5, IP-keyed, tighter since it also
   triggers an email send and a forced password change).

4. **Webhook SSRF check didn't actually run at save time, despite two
   comments claiming it did.** `webhook-ssrf.js`'s header and an inline
   comment in `webhooks.js` both said the check ran "at save time AND at
   delivery time" — `resolveSafeAddress` was only ever called from
   `attemptDelivery`. Not an exploitable SSRF on its own (the delivery-time
   IP-pinned check still blocks the real network request every time), but a
   member could save `https://169.254.169.254/x` with no error and only find
   out when deliveries started silently failing. Fixed by calling
   `resolveSafeAddress` from `createWebhookEndpoint` too — but only hard-
   rejecting a **confirmed** private/reserved resolution (`err.blocked`); an
   unresolvable hostname is let through, since a DNS lookup failure just
   means "we don't know yet," not "this is a known-bad destination," and
   delivery-time retry/backoff is still the real backstop either way.

5. **Two independent reviewers both flagged non-constant-time secret
   comparisons.** `services/oauth-apps.js`'s `verifyClientSecret` used plain
   `===` on two SHA-256 hex strings, and the webhook-signature verification
   sample in `developers.html` did the same with `!==`. Neither is practically
   exploitable (SHA-256 preimage resistance already makes a timing-based
   collision search infeasible, and the OAuth token endpoint has its own
   20/min rate limit), but both were cheap to fix properly with
   `crypto.timingSafeEqual` (length-checked first, since it throws on a
   length mismatch) — worth doing since `developers.html` is the exact code
   every integrator copies.

6. **Webhook replay documentation was incomplete.** The signature-
   verification sample told receivers to check the HMAC and reject a stale
   timestamp, but never told them to dedupe by `Pact-Event-Id` — so as
   written, anyone who captured one valid delivery could replay that exact
   request within the 5-minute window and it would pass both checks. The
   server-side design was already correct (a stable event ID across retries,
   confirmed via `enqueueEvent`/`attemptDelivery`/`resendDelivery`); only the
   docs were missing the instruction. Fixed in `developers.html`.

7. **IPv4-mapped-IPv6 addresses only matched the dotted form.**
   `isPrivateOrReservedIpv6` recognized `::ffff:127.0.0.1` but not the
   equivalent hex-group form `::ffff:7f00:1`. Verified this isn't reachable
   through our own URL-parsing path today (a literal IPv6 host arrives
   bracketed and `dns.lookup` rejects it outright rather than normalizing to
   this form) — but cheap to close as defense-in-depth in case resolver
   behavior ever differs. Fixed by decoding the hex-group form too.

## Reviewed and confirmed correct (no changes)

- **IDOR across orgs.** Every nested-resource lookup (API keys, OAuth apps,
  webhook endpoints/deliveries, contracts, templates) is scoped by a
  composite `WHERE id = ? AND organization_id = ?` (or equivalent), and a
  cross-org id always 404s before any same-org permission check runs — a
  caller never learns "this exists, you just can't touch it" for another
  org's data.
- **Everything else in the role matrix.** `members:manage`,
  `ownership:transfer`, `developer_tools:manage_all/manage_own`, and
  `audit:view` all matched the data-driven table exactly; only `audit:export`
  (fixed above) drifted.
- **Revocation cascades.** Removing a member revokes all three credential
  types it can create (API keys, OAuth apps + their refresh-token families,
  webhook endpoints) and its sessions org-wide. A live Enterprise-tier
  downgrade or ownership transfer is re-checked on every single `/v1`
  request for both API keys and OAuth bearer tokens — not just at issuance —
  killing access immediately, not on next renewal.
- **Key hashing.** API keys, OAuth client secrets, OAuth refresh tokens, and
  authorization codes are all SHA-256-hashed at rest (appropriate for
  high-entropy bearer tokens — bcrypt/argon2 would be the wrong tool here,
  that's for low-entropy passwords). The one deliberate exception, the
  webhook signing secret, is reversibly encrypted (AES-256-GCM) rather than
  hashed, because it's the one secret this app has to use itself to sign
  outgoing requests. No raw secret is ever returned outside its one-time
  creation/roll response.
- **Scope enforcement.** Every `/v1` route declares a required scope drawn
  from the canonical allowlist, and `requireApiKey` checks it for both API
  keys and OAuth tokens before calling `next()`. OAuth consent can't be
  widened at token-exchange time — granted scopes come only from what was
  actually presented and approved at `/authorize/decision`, never re-read
  from a `/token` request parameter (except `client_credentials`, where
  there's no end-user consent step and the scope is correctly intersected
  with what the org admin registered the app with).
- **OAuth redirect/PKCE/state.** `redirect_uri` is checked by exact string
  match, never prefix/host-only. PKCE S256 is required (not optional) and
  verified with a real digest comparison. `state` is passed through
  losslessly with no server-side validation, which is correct — it's the
  OAuth *client's* CSRF defense for its own callback, not the authorization
  server's job to validate. The one state-changing step
  (`POST /authorize/decision`) is behind the same `requireAuth` +
  `SameSite=Lax` session-cookie protection every other state-changing route
  in this app already uses. Authorization codes are single-use, burned
  atomically before validation (not look-then-delete), and stay burned after
  a failed exchange attempt.
- **Webhook signing.** The `t=...,v1=...` HMAC scheme signs the timestamp as
  part of the signed material (not appended unsigned), and secret rotation's
  24-hour dual-signature window is a real expiry check, not "always send
  both forever."
- **Webhook SSRF at delivery time.** The address validated by
  `resolveSafeAddress` is provably the address connected to (IP-pinned via a
  custom `lookup`), closing the DNS-rebinding TOCTOU gap between check and
  connect. Redirects can't bypass it — delivery uses raw `http`/`https`
  requests with no auto-redirect-following; a 3xx is just treated as a
  failed delivery. IPv4 obfuscation (decimal/octal/hex forms) is also safe,
  since Node's URL parser normalizes all of them to dotted-decimal before
  our code ever sees them.
- **Log/audit redaction.** Every `console.*` call and all 27
  `logOrgAudit(...)` call sites were checked — none ever interpolate a raw
  key/secret/token/password/MFA code. No SSN or bank-account column exists
  anywhere in the schema. The one Part-A-restricted field that does exist
  (`organizations.ein`) is validated/stored but never logged and never
  returned by the `/v1` API surface.
- **Webhook delivery log exposure.** Receiver response bodies are stored
  (truncated to 500 chars) and readable by the org's own developer-tools
  members — standard practice (Stripe/GitHub do the same), and depends only
  on the SSRF control above holding, which it does.

## Explicitly deferred, not silently closed

- **Sensitive-field exposure (scope + MFA + masking + logging for exposing
  something like EIN via the API) was never built**, because nothing in the
  `/v1` surface exposes a sensitive field yet — `publicContract`/
  `publicTemplate` strip EIN outright. This was flagged at Phase 2 and stays
  flagged here: the mechanism itself (an elevated scope, step-up/MFA
  requirement, masking, and dedicated audit logging for the one moment a
  sensitive field is actually read) doesn't exist, and won't until some
  future phase actually needs to expose such a field.
- **Webhook delivery retries aren't tier-downgrade-aware.** `enqueueEvent`
  checks `isEnterpriseOrg` before creating *new* deliveries, so a downgraded
  org stops generating new webhook events immediately — but an
  already-queued delivery from before the downgrade will still retry on its
  existing backoff schedule. Not a privilege-escalation or data-leak issue
  (the payload is a thin, pre-built projection the org's own admin already
  configured the destination for), so this is a product-policy question
  (should in-flight retries finish or get cancelled on downgrade?) rather
  than a security finding — left for the product owner to decide, not fixed
  here.
- **`/signup` has no rate limit.** Flagged as low severity (mass fake-account
  creation/resource exhaustion, present in most apps) and left as-is rather
  than adding a limiter speculatively.
- **Webhook `send-test`/`resend` have no dedicated rate limiter.** Both
  require an authenticated session with `developer_tools` org permission
  first, so this is a malicious-insider-only vector (flooding an arbitrary
  external URL via our own server as a kind of SSRF-adjacent proxy-DoS), not
  an anonymous one. Worth a limiter as defense-in-depth if this surface gets
  more attention later; not treated as a launch blocker here.

## STRIDE threat model

| Threat | Relevant assets | Mitigations in place |
|---|---|---|
| **Spoofing** | API keys, OAuth client secrets/tokens, session cookies, client IP (used for rate limits and the API-key IP allowlist) | Secrets are high-entropy and hashed at rest; bearer tokens only ever travel over HTTPS; session cookies are httpOnly + SameSite=Lax; `req.ip` now correctly reflects the real client address end-to-end after the `proxy-addr` fix, so IP-based controls (rate limits, allowlists, audit IP hints) can't be trivially bypassed by a forged `X-Forwarded-For`. |
| **Tampering** | Audit log rows, webhook payloads in transit, API request bodies | Audit log has a per-org SHA-256 hash chain (tamper-*evident*, not tamper-proof against raw DB access — stated explicitly in the Phase 6 writeup) with a `/verify` endpoint; webhook payloads are HMAC-SHA256 signed over `timestamp.body`, so a tampered body or replayed-with-a-different-body fails verification; all SQL uses parameterized placeholders, no string-interpolated user input in any query. |
| **Repudiation** | "Who did this, and when" for every org-management/developer-tools action | `org_audit_log` records actor, action, detail, IP hint, and user agent for every sensitive action (member changes, credential creation/revocation, audit exports, anomaly alerts), with the hash chain making silent post-hoc edits detectable. Login events are tracked separately per user. |
| **Information disclosure** | Cross-org data, secrets, sensitive business fields, internal network addresses | Cross-org IDOR returns 404 everywhere, never 403 (can't distinguish "exists but not yours" from "doesn't exist"); every secret is shown exactly once at creation/roll and never returned by a list/get route; EIN is never logged or returned by the API; webhook SSRF protection (now checked at both save and delivery time) prevents using a webhook URL to probe internal network addresses or the cloud metadata endpoint. |
| **Denial of service** | Login/account-recovery endpoints, the `/v1` API, OAuth token endpoint, an org's own webhook receivers | Per-account login lockout plus (new, this phase) a per-IP limiter on `/login` and `/reactivate`; a dedicated tight limiter on `/forgot-password`; `/v1` has both a 10/min failed-auth-IP lockout and separate read/write rate limits per credential; the OAuth token endpoint has its own 20/min-per-IP limit; a misbehaving webhook endpoint auto-disables after 5 consecutive exhausted deliveries rather than retrying forever. |
| **Elevation of privilege** | Role/permission boundaries, OAuth scope grants, step-up-gated actions | The 6-role Enterprise matrix is centralized as data (`role-permissions.js`), not scattered if/else (the one drift found this phase — audit export — is now fixed to read from that same table); `developer_tools:manage_own` vs. `manage_all` is enforced identically across API keys/OAuth apps/webhooks; OAuth scopes can't be widened beyond what was consented to at exchange time; actions that reveal a new secret (API key/OAuth app creation or roll, webhook secret roll) all require step-up (password re-entry) first. |

## Testing

- `test-enterprise-phase7-security.js` (new) — a failing-test-first
  regression for every fix above: Owner can still export while Admin now
  gets 403; a webhook URL resolving to the metadata address or a literal
  loopback IP is now rejected at creation, while a public-but-unresolvable-
  in-this-sandbox hostname still saves fine; `/login` and `/reactivate` both
  429 within 32 attempts from one IP where they previously wouldn't; `/forgot-
  password` 429s within 8; a wrong OAuth client secret is still correctly
  rejected after switching to `timingSafeEqual`; IPv4-mapped-IPv6 hex-form
  addresses are now correctly classified.
- Full regression sweep: all 29 prior test scripts (every phase, backend +
  Playwright UI) re-run clean against every change in this phase, each
  against a freshly booted server to avoid the shared-IP rate-limiter
  cross-contamination a back-to-back sweep would otherwise cause. The one
  non-passing script (`test-phase5-api.js`, Google-identity linking) is a
  pre-existing sandbox gap — no Google OAuth credentials configured in this
  environment — confirmed unrelated by reproducing it identically against
  clean `master` before any Phase 7 change.
