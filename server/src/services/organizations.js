const db = require("../db");

// Format-only validation (XX-XXXXXXX, 9 digits) — self-reported, never
// checked against the IRS or any registry. There's no free third-party
// EIN/KYB verification API; see server/README.md for the paid vendors
// (Persona, Middesk) that would slot in here the same way Stripe Identity
// slots into identity-provider.js, if this business ever pays for one.
const EIN_FORMAT = /^\d{2}-?\d{7}$/;

function isValidEinFormat(ein) {
  return EIN_FORMAT.test(String(ein || "").trim());
}

function normalizeEin(ein) {
  const digits = String(ein || "").replace(/\D/g, "");
  return digits.length === 9 ? `${digits.slice(0, 2)}-${digits.slice(2)}` : ein;
}

// Matches the "Team members" row on pricing.html's comparison table
// exactly (Free 1, Starter 1, Everyday 3, Professional 10, Enterprise
// Unlimited) — that table is the one place this limit is promised to
// customers, so it's the source of truth here. Free and Starter both
// cap at 1 (just the account holder, profile-only) — the Business
// feature itself starts at Everyday. Enterprise is additionally gated
// to Business accounts only (see routes/billing.js) — that's an
// account-type rule, not a seat-count one, so it isn't expressed here.
const TEAM_MEMBER_LIMITS = { free: 1, starter: 1, everyday: 3, pro: 10, business: Infinity };

function teamMemberLimit(tier) {
  return TEAM_MEMBER_LIMITS[tier] ?? TEAM_MEMBER_LIMITS.free;
}

const TIER_ORDER = ["free", "starter", "everyday", "pro", "business"];

// A team member's day-to-day paid features (creating/sending a contract,
// quote, or intake form; using a tier-gated template) are supposed to
// come from the ORGANIZATION's plan once they've joined one -- that's
// the entire point of "Up to 3/10/Unlimited team members" on the
// pricing page. Every requirePaidTier-style gate in this app used to
// check only the acting user's OWN personal users.tier, which defaults
// to 'free' for anyone who signed up on their own and was then invited
// into someone else's paid org -- so a legitimate Enterprise team
// member hit the same "upgrade to create a contract" wall a brand-new
// Free profile would. This returns the HIGHER of the user's own tier
// and (when they're an active member of the given org) that org
// owner's tier, so a paid org's plan actually covers its members, while
// a member who separately pays for their own higher personal tier
// keeps it for work outside that org.
function effectiveTierFor(userId, userTier, organizationId) {
  if (!organizationId) return userTier;
  const membership = getMembership(organizationId, userId);
  if (!membership || membership.status !== "active") return userTier;
  const org = db.prepare("SELECT owner_user_id FROM organizations WHERE id = ?").get(organizationId);
  if (!org) return userTier;
  const owner = db.prepare("SELECT tier FROM users WHERE id = ?").get(org.owner_user_id);
  if (!owner) return userTier;
  return TIER_ORDER.indexOf(owner.tier) > TIER_ORDER.indexOf(userTier) ? owner.tier : userTier;
}

function getMembership(organizationId, userId) {
  return db
    .prepare("SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ?")
    .get(organizationId, userId);
}

function requireMembership(organizationId, userId, roles) {
  const membership = getMembership(organizationId, userId);
  // status defaults to 'active' for every pre-Phase-1 row (see the
  // db.js migration) and every row the legacy Everyday/Professional
  // invite path still creates directly — this only ever excludes an
  // Enterprise-org row that's actually 'invited', 'suspended', or
  // 'removed', which should never have passed as a member anyway.
  if (!membership || membership.status !== "active") {
    const err = new Error("You are not a member of this organization.");
    err.status = 403;
    throw err;
  }
  if (roles && !roles.includes(membership.role)) {
    const err = new Error(`This action requires the ${roles.join(" or ")} role.`);
    err.status = 403;
    throw err;
  }
  return membership;
}

// Enterprise-tier businesses get the owner party on their contracts
// branded as "Legal Name on behalf of Business Name" rather than just one
// or the other — this is an Enterprise-only distinction (the pricing page
// draws the same line for unlimited seats); Professional and below, which
// also support team members, keep the plain account name. Returns null
// when the tier/account conditions aren't met, so callers can fall back
// to the plain name unchanged.
function businessPartyLabel(userId, organizationId) {
  const user = db
    .prepare("SELECT id, name, account_type, legal_first_name, legal_last_name FROM users WHERE id = ?")
    .get(userId);
  if (!user) return null;

  let org;
  if (user.account_type === "business") {
    // A business account always owns exactly one organization, created at
    // signup — use it even when the contract wasn't explicitly tied to an
    // organizationId, since there's nothing ambiguous to resolve.
    org = db.prepare("SELECT * FROM organizations WHERE owner_user_id = ?").get(user.id);
  } else if (organizationId) {
    org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(organizationId);
  }
  if (!org) return null;

  const owner = db.prepare("SELECT tier FROM users WHERE id = ?").get(org.owner_user_id);
  if (!owner || owner.tier !== "business") return null;

  const legalName =
    user.account_type === "business"
      ? org.point_of_contact || user.name
      : user.legal_first_name && user.legal_last_name
      ? `${user.legal_first_name} ${user.legal_last_name}`
      : user.name;

  return `${legalName} on behalf of ${org.name}`;
}

module.exports = {
  isValidEinFormat,
  normalizeEin,
  getMembership,
  requireMembership,
  businessPartyLabel,
  teamMemberLimit,
  TEAM_MEMBER_LIMITS,
  effectiveTierFor,
};
