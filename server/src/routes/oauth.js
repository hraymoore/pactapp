const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const db = require("../db");
const { signMfaChallengeToken, signOAuthTransitToken, verifyOAuthTransitToken, signOAuthLinkToken, verifyOAuthLinkToken, signStepUpToken, verifyStepUpToken } = require("../auth-utils");
const { mailerConfigured, sendMail } = require("../services/mailer");
const { requireAuth, requireStepUp } = require("../middleware/auth");
const { recordAcceptance, clientIp } = require("../services/terms");
const {
  PROVIDERS,
  isProviderConfigured,
  buildAuthorizationRequest,
  completeCallback,
} = require("../services/oauth");
const { findIdentity, listIdentitiesForUser, touchIdentity, linkIdentity, canUnlink, unlinkIdentity, createSocialOnlyUser } = require("../services/auth-identities");
const { issueSession } = require("../services/sessions");

// Short-lived, single-use cookies for the OAuth round trip itself — never
// the real session cookies issueSession sets.
const TRANSIT_COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax", // must survive the provider's cross-site top-level redirect back to us
  secure: process.env.NODE_ENV === "production",
  maxAge: 10 * 60 * 1000,
};

// Generous enough for normal retries (a user bouncing back after fixing
// a typo'd Google account, etc.) while still blocking a script hammering
// the callback endpoint, which is the one place an attacker could lob
// unlimited forged `code`/`state` values at the token endpoint.
const oauthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    tier: row.tier,
    tierExpiresAt: row.tier_expires_at,
    accountType: row.account_type,
    legalFirstName: row.legal_first_name,
    legalLastName: row.legal_last_name,
    dateOfBirth: row.date_of_birth,
    created_at: row.created_at,
    passwordIsTemporary: !!row.temp_password_expires_at,
    mfaEnabled: !!row.mfa_enabled,
    hasPassword: !!row.has_password,
  };
}

function redirectUriFor(req, provider) {
  return `${req.protocol}://${req.get("host")}/api/auth/oauth/${provider}/callback`;
}

// Where to send the user back to after a link/step-up round trip. Only
// ever a same-origin relative path — never allow an open redirect through
// this, since it's attacker-reachable via the ?return= query param.
function sanitizeReturnTo(raw) {
  if (typeof raw !== "string" || !raw || raw.length > 300) return null;
  if (!/^\/(?!\/)[A-Za-z0-9\-._~!$&'()*+,;=:@%/#?]*$/.test(raw)) return null;
  return raw;
}

// Inserts a query param before any #hash fragment — `${url}?x=1` is wrong
// once `url` already has a #hash (the param would land inside the hash,
// not as a real query param). Bitten by exactly this earlier in Phase 2.
function appendParam(url, key, value) {
  const hashIndex = url.indexOf("#");
  const base = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : url.slice(hashIndex);
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}${key}=${encodeURIComponent(value)}${hash}`;
}

function assertKnownProvider(req, res, next) {
  if (!PROVIDERS[req.params.provider]) return res.status(404).json({ error: "Unknown provider." });
  next();
}

router.get("/:provider/start", oauthLimiter, assertKnownProvider, async (req, res) => {
  const { provider } = req.params;

  // "Connect Google/Microsoft" from Settings while already signed in, as
  // opposed to signing in with it. Requires the same step-up proof
  // unlinking does, per the brief ("Linking and unlinking... requires
  // re-authentication") — the Settings button always re-prompts for the
  // password (+MFA) immediately before navigating here, so this cookie
  // check should always already pass; it's checked again here as the
  // real enforcement, never trusting the client alone.
  const linkMode = req.query.mode === "link";
  // A social-only account (has_password = 0) can't produce the password
  // /api/auth/step-up normally requires, which otherwise locks it out of
  // every step-up-gated action entirely (data export, sign-out-everywhere,
  // revoking a device, unlinking) — there's nothing to step up WITH. This
  // mode re-runs the provider's own sign-in as the proof instead: requiring
  // an existing step-up to start it would be circular, so it only requires
  // being logged in already, same as linkMode.
  const stepUpMode = req.query.mode === "stepup";
  const returnTo = sanitizeReturnTo(req.query.return) || "/dashboard.html#settings/settings-devices";
  if (linkMode) {
    if (!req.user) return res.redirect("/login.html");
    if (!isProviderConfigured(provider)) return res.redirect("/dashboard.html#settings/settings-connections");
    const stepUpToken = req.cookies && req.cookies.pact_step_up;
    const stepUpPayload = stepUpToken && verifyStepUpToken(stepUpToken);
    if (!stepUpPayload || stepUpPayload.sub !== req.user.id) {
      return res.redirect("/dashboard.html#settings/settings-connections");
    }
  } else if (stepUpMode) {
    if (!req.user) return res.redirect("/login.html");
    if (!isProviderConfigured(provider)) return res.redirect(returnTo);
  } else if (!isProviderConfigured(provider)) {
    return res.redirect("/login.html?oauthError=not_configured");
  }

  try {
    const { url, state, nonce, codeVerifier } = await buildAuthorizationRequest(provider, redirectUriFor(req, provider));
    res.cookie(
      "pact_oauth_transit",
      signOAuthTransitToken({
        provider,
        state,
        nonce,
        codeVerifier,
        linkMode,
        linkUserId: linkMode ? req.user.id : undefined,
        stepUpMode,
        stepUpUserId: stepUpMode ? req.user.id : undefined,
        returnTo: linkMode || stepUpMode ? returnTo : undefined,
      }),
      TRANSIT_COOKIE_OPTS
    );
    res.redirect(url);
  } catch (err) {
    console.error(`[oauth] ${provider} start failed:`, err.message);
    res.redirect("/login.html?oauthError=failed");
  }
});

router.get("/:provider/callback", oauthLimiter, assertKnownProvider, async (req, res) => {
  const { provider } = req.params;
  const transitCookie = req.cookies && req.cookies.pact_oauth_transit;
  res.clearCookie("pact_oauth_transit");
  const transit = transitCookie && verifyOAuthTransitToken(transitCookie);
  if (!transit || transit.provider !== provider) {
    return res.redirect("/login.html?oauthError=expired");
  }

  let claims;
  try {
    const currentUrl = new URL(req.originalUrl, `${req.protocol}://${req.get("host")}`);
    claims = await completeCallback(provider, currentUrl, {
      expectedState: transit.state,
      expectedNonce: transit.nonce,
      codeVerifier: transit.codeVerifier,
    });
  } catch (err) {
    // Never log claims/tokens — only that a provider exchange failed.
    console.error(`[oauth] ${provider} callback failed:`, err.message);
    return res.redirect("/login.html?oauthError=failed");
  }

  const { subject, email, emailVerified, name } = claims;

  // Everything below is synchronous (no further `await`) once claims are
  // in hand, so it already can't interleave with another request's own
  // run of this same block — but ANY unexpected throw here (a DB error, a
  // mailer hiccup, anything) would otherwise become an unhandled rejection
  // in this async handler, which on this Node version kills the whole
  // server process, not just this one request. Wrapped so a single bad
  // request can't take the site down.
  try {
    if (transit.stepUpMode) {
      // Proves "it's really you" via the provider instead of a password —
      // the step-up a social-only account (has_password = 0) has no other
      // way to produce. Only accepted if the identity that just signed in
      // is already linked to the SAME user who started this flow; anyone
      // else's (or an unlinked) identity doesn't grant step-up for them.
      const identity = findIdentity(provider, subject);
      const returnTo = transit.returnTo || "/dashboard.html#settings/settings-devices";
      if (!identity || identity.user_id !== transit.stepUpUserId) {
        return res.redirect(appendParam(returnTo, "stepUp", "failed"));
      }
      res.cookie("pact_step_up", signStepUpToken(identity.user_id), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 10 * 60 * 1000,
      });
      return res.redirect(appendParam(returnTo, "stepUp", "1"));
    }

    if (transit.linkMode) {
      const existingIdentity = findIdentity(provider, subject);
      if (existingIdentity) {
        const already = existingIdentity.user_id === transit.linkUserId ? "already" : "in_use";
        return res.redirect(`/dashboard.html?linked=${already}#settings/settings-connections`);
      }
      linkIdentity({ userId: transit.linkUserId, provider, subject, email, emailVerified });
      const linkedUser = db.prepare("SELECT email FROM users WHERE id = ?").get(transit.linkUserId);
      if (linkedUser && mailerConfigured()) {
        sendMail({
          to: linkedUser.email,
          subject: "A sign-in method was linked to your Pact account",
          text: `A ${provider === "google" ? "Google" : "Microsoft"} account was just linked to your Pact profile. If this wasn't you, change your password immediately and contact support.`,
        });
      }
      return res.redirect("/dashboard.html?linked=1#settings/settings-connections");
    }

    // Outcome 1: known identity — sign in.
    const identity = findIdentity(provider, subject);
    if (identity) {
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(identity.user_id);
      if (!user || user.account_status !== "active") {
        return res.redirect("/login.html?oauthError=account_unavailable");
      }
      touchIdentity(identity.id);
      if (user.mfa_enabled) {
        // Pact's own MFA still applies after a social sign-in — the
        // provider's prompt doesn't substitute for it. Challenge token
        // travels in a cookie the user's own JS never touches, never a
        // URL; the existing /mfa/verify-login route picks it up from
        // there (see its cookie fallback).
        res.cookie("pact_oauth_mfa_challenge", signMfaChallengeToken(user), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          maxAge: 5 * 60 * 1000,
        });
        return res.redirect("/login.html?mfaRequired=1");
      }
      issueSession(req, res, user, true, provider);
      return res.redirect("/dashboard.html");
    }

    // Outcome 3 (checked before 2): email matches an existing account —
    // never auto-merge. The user must prove ownership of THAT account by
    // signing in to it normally, then confirm linking.
    if (email) {
      const existingByEmail = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
      if (existingByEmail) {
        res.cookie(
          "pact_oauth_pending_link",
          signOAuthLinkToken({ provider, subject, email, emailVerified }),
          TRANSIT_COOKIE_OPTS
        );
        return res.redirect("/login.html?linkPending=1");
      }
    }

    // Outcome 2: brand-new identity, no email collision — create the
    // account (email verified only if the provider verified it) and send
    // them to finish their profile. No SSN/EIN collected here; those stay
    // in the existing identity-verification flow.
    const newUser = createSocialOnlyUser({ provider, subject, email, emailVerified, displayName: name });
    issueSession(req, res, newUser, true, provider);
    res.redirect("/complete-profile.html?newAccount=1");
  } catch (err) {
    console.error(`[oauth] ${provider} callback post-processing failed:`, err.message);
    res.redirect("/login.html?oauthError=failed");
  }
});

// Finishes Outcome 3: called only once the user is authenticated (by
// password, MFA included if enabled) to the EXISTING account the social
// email matched. Reads the pending link from its own cookie — the client
// never sees or supplies the provider subject/email itself.
router.post("/complete-link", requireAuth, (req, res) => {
  const linkCookie = req.cookies && req.cookies.pact_oauth_pending_link;
  res.clearCookie("pact_oauth_pending_link");
  const pending = linkCookie && verifyOAuthLinkToken(linkCookie);
  if (!pending) {
    return res.status(400).json({ error: "That linking request expired. Try signing in with Google/Microsoft again." });
  }
  const already = findIdentity(pending.provider, pending.subject);
  if (already) {
    return res.status(409).json({ error: "That account is already linked to a Pact profile." });
  }
  linkIdentity({
    userId: req.user.id,
    provider: pending.provider,
    subject: pending.subject,
    email: pending.email,
    emailVerified: pending.emailVerified,
  });
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  const notice =
    `A ${pending.provider === "google" ? "Google" : "Microsoft"} account was just linked to your Pact profile. ` +
    "If this wasn't you, change your password immediately and contact support.";
  if (mailerConfigured()) {
    sendMail({ to: user.email, subject: "A sign-in method was linked to your Pact account", text: notice });
  }
  res.json({ ok: true, user: publicUser(user) });
});

// Finishes Outcome 2 (brand-new social account): no legal name, DOB, or
// business EIN/address is collected here — those stay in the existing
// identity-verification and Business-directory flows respectively. Just
// enough to leave the account usable: a display name and which kind of
// profile this is.
router.post("/complete-profile", requireAuth, (req, res) => {
  const { accountType, displayName, termsAccepted } = req.body || {};
  if (!["personal", "business"].includes(accountType)) {
    return res.status(400).json({ error: "accountType must be 'personal' or 'business'." });
  }
  if (!displayName || !displayName.trim()) {
    return res.status(400).json({ error: "A name to be called is required." });
  }
  if (termsAccepted !== true) {
    return res.status(400).json({ error: "You must agree to the Terms of Service, Privacy Policy, and e-Signature Disclosure." });
  }
  db.prepare("UPDATE users SET name = ?, account_type = ? WHERE id = ?").run(displayName.trim(), accountType, req.user.id);
  recordAcceptance({ userId: req.user.id, ipAddress: clientIp(req), acceptanceMethod: "checkbox_oauth_complete_profile" });
  // Name/account type live in the DB, not the JWT payload (sub + email
  // only), so no new cookie is needed for this to take effect.
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  res.json({ ok: true, user: publicUser(user) });
});

// Settings > Security > Connected sign-in methods.
router.get("/identities", requireAuth, (req, res) => {
  res.json({ identities: listIdentitiesForUser(req.user.id) });
});

// Unlinking is a sensitive action by the brief's own rule, and a user may
// only do it while another way into the account still exists (password
// or a different linked provider) — canUnlink() is the single source of
// truth for that, checked again here server-side regardless of what the
// Settings UI already hid or disabled.
router.delete("/identities/:provider", requireAuth, requireStepUp, (req, res) => {
  const { provider } = req.params;
  if (!PROVIDERS[provider]) return res.status(404).json({ error: "Unknown provider." });
  const linked = listIdentitiesForUser(req.user.id).some((i) => i.provider === provider);
  if (!linked) return res.status(404).json({ error: "That sign-in method isn't connected." });
  if (!canUnlink(req.user.id, provider)) {
    return res.status(400).json({
      error: "You need another way to sign in (a password, or a different linked provider) before removing this one.",
    });
  }
  unlinkIdentity(req.user.id, provider);
  const user = db.prepare("SELECT email FROM users WHERE id = ?").get(req.user.id);
  if (mailerConfigured()) {
    sendMail({
      to: user.email,
      subject: "A sign-in method was removed from your Pact account",
      text: `Your ${provider === "google" ? "Google" : "Microsoft"} sign-in was just unlinked from your Pact account. If this wasn't you, change your password immediately and contact support.`,
    });
  }
  res.json({ ok: true });
});

module.exports = router;
