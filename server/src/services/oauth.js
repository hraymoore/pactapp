// Google and Microsoft sign-in via the OpenID Connect Authorization Code
// flow with PKCE, using the audited `openid-client` library for every
// security-sensitive step (PKCE generation, the authorization URL, the
// code exchange, and ID token validation — signature, iss, aud, exp,
// nonce). Nothing here hand-rolls token parsing or verification.
//
// openid-client v6 ships ESM-only; this file is required by CommonJS
// routes, so it's loaded once via a cached dynamic import rather than
// `require`.
const PROVIDERS = {
  google: {
    issuer: "https://accounts.google.com",
    clientIdEnv: "GOOGLE_CLIENT_ID",
    clientSecretEnv: "GOOGLE_CLIENT_SECRET",
  },
  microsoft: {
    // "common" = multi-tenant work/school accounts AND personal
    // Microsoft accounts (Outlook.com/Hotmail), per the brief.
    issuer: "https://login.microsoftonline.com/common/v2.0",
    clientIdEnv: "MICROSOFT_CLIENT_ID",
    clientSecretEnv: "MICROSOFT_CLIENT_SECRET",
  },
};

const SCOPE = "openid email profile";

function isProviderConfigured(provider) {
  const p = PROVIDERS[provider];
  if (!p) return false;
  return !!(process.env[p.clientIdEnv] && process.env[p.clientSecretEnv]);
}

let oidcModulePromise = null;
function loadOidc() {
  if (!oidcModulePromise) oidcModulePromise = import("openid-client");
  return oidcModulePromise;
}

const configCache = new Map(); // provider -> Promise<Configuration>
async function getConfig(provider) {
  const p = PROVIDERS[provider];
  if (!p || !isProviderConfigured(provider)) return null;
  if (!configCache.has(provider)) {
    configCache.set(
      provider,
      (async () => {
        const oidc = await loadOidc();
        return oidc.discovery(
          new URL(p.issuer),
          process.env[p.clientIdEnv],
          undefined,
          oidc.ClientSecretPost(process.env[p.clientSecretEnv])
        );
      })()
    );
  }
  return configCache.get(provider);
}

// Starts a sign-in: builds the provider's authorization URL and returns
// the state/nonce/PKCE verifier the caller must round-trip (via the
// short-lived oauth-transit cookie, not a URL or anything logged).
async function buildAuthorizationRequest(provider, redirectUri) {
  const config = await getConfig(provider);
  if (!config) throw new Error(`${provider} sign-in is not configured.`);
  const oidc = await loadOidc();

  const codeVerifier = oidc.randomPKCECodeVerifier();
  const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);
  const state = oidc.randomState();
  const nonce = oidc.randomNonce();

  const url = oidc.buildAuthorizationUrl(config, {
    redirect_uri: redirectUri,
    scope: SCOPE,
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  return { url: url.toString(), state, nonce, codeVerifier };
}

// Microsoft's own docs are explicit that `email` can be absent, unverified,
// or user-changeable, and that `sub` alone isn't guaranteed unique across
// tenants for a multi-tenant app — `tid` (tenant) + `oid` (object id) is
// the actually-stable pairing. Falls back to `sub` only if a personal
// Microsoft account response is missing `oid` (home-tenant personal
// accounts sometimes are), never trusting `email` as proof of anything.
function normalizeClaims(provider, claims) {
  if (provider === "google") {
    return {
      subject: claims.sub,
      email: claims.email ? String(claims.email).toLowerCase() : null,
      emailVerified: claims.email_verified === true,
      name: claims.name || claims.given_name || null,
    };
  }
  if (provider === "microsoft") {
    const subject = `${claims.tid || "personal"}:${claims.oid || claims.sub}`;
    return {
      subject,
      email: claims.email ? String(claims.email).toLowerCase() : (claims.preferred_username || null),
      emailVerified: false, // never trusted from Microsoft, per the brief
      name: claims.name || null,
    };
  }
  throw new Error(`Unknown provider: ${provider}`);
}

// Completes a callback: exchanges the code (validating state/PKCE) and
// validates the ID token (signature, iss, aud, exp, nonce) — all inside
// openid-client. Throws on any check failure; callers must treat that as
// an authentication failure, not fall back to trusting anything in the
// request.
async function completeCallback(provider, currentUrl, { expectedState, expectedNonce, codeVerifier }) {
  const config = await getConfig(provider);
  if (!config) throw new Error(`${provider} sign-in is not configured.`);
  const oidc = await loadOidc();

  const tokens = await oidc.authorizationCodeGrant(config, currentUrl, {
    expectedState,
    expectedNonce,
    pkceCodeVerifier: codeVerifier,
    idTokenExpected: true,
  });
  const claims = tokens.claims();
  if (!claims) throw new Error("No ID token returned.");
  return normalizeClaims(provider, claims);
}

module.exports = {
  PROVIDERS,
  isProviderConfigured,
  buildAuthorizationRequest,
  completeCallback,
  normalizeClaims, // exported for tests — pure function, safe to call directly
};
