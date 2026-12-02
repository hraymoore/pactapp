// The one place every API key's and OAuth app's requested scopes are
// validated against, for the Enterprise API brief's Phase 3 ("API keys
// ... scopes"). Deliberately does NOT include sensitive:read — nothing
// in the /v1 surface built so far (Phase 2B) returns SSN/EIN/bank/DOB
// data at all, so there's no endpoint yet for that scope to gate; it
// belongs in whichever later phase actually exposes such a field,
// alongside the brief's Owner-approval+MFA+masking+logging requirements
// for it, not as an inert scope nobody can use for anything today.
const ALLOWED_SCOPES = [
  "contracts:read",
  "contracts:write",
  "contracts:send",
  "templates:read",
  "templates:write",
  "forms:read",
  "members:read",
];

function validateScopes(requested) {
  const scopes = Array.isArray(requested) ? requested : [];
  const invalid = scopes.filter((s) => !ALLOWED_SCOPES.includes(s));
  return { valid: invalid.length === 0, invalid, scopes: [...new Set(scopes)] };
}

module.exports = { ALLOWED_SCOPES, validateScopes };
