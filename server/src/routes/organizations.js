const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const db = require("../db");
const { upload: taxDocumentUpload, TAX_DOCUMENT_UPLOAD_DIR } = require("../services/tax-document-uploads");
const { requireAuth, hasValidStepUp } = require("../middleware/auth");
const { isValidEinFormat, normalizeEin, getMembership, requireMembership, teamMemberLimit } = require("../services/organizations");
const {
  isEnterpriseOrg,
  hasPermission,
  assertMfaSatisfied,
  invitationsSentToday,
  listPendingInvitations,
  createInvitation,
  revokeInvitation,
  findInvitationByToken,
  acceptInvitation,
  changeMemberRole,
  suspendMember,
  reactivateMember,
  offboardingPreview,
  removeMember,
  pendingOwnershipTransferFor,
  requestOwnershipTransfer,
  acceptOwnershipTransfer,
  cancelOwnershipTransfer,
  finalizeDueOwnershipTransfers,
  listOrgAuditLog,
  logOrgAudit,
  verifyOrgAuditLog,
  MAX_INVITES_PER_DAY,
} = require("../services/enterprise-org");
const { getUsageSummary } = require("../services/api-usage");
const { logAudit } = require("../services/signing");
const {
  DEFAULT_EXPIRY_DAYS,
  MAX_EXPIRY_DAYS,
  resolveExpiresAt,
  createApiKey,
  listApiKeysForOrg,
  findApiKeyById,
  revokeApiKey,
  rollApiKey,
  publicApiKey,
  isValidIpAllowlistEntry,
} = require("../services/api-keys");
const { validateScopes } = require("../services/api-scopes");
const {
  createOAuthApp,
  listOAuthAppsForOrg,
  findAppById,
  revokeApp,
  rollAppSecret,
  publicOAuthApp,
  parseRedirectUris,
} = require("../services/oauth-apps");
const {
  EVENT_TYPES: WEBHOOK_EVENT_TYPES,
  publicEndpoint: publicWebhookEndpoint,
  createWebhookEndpoint,
  listWebhookEndpointsForOrg,
  findEndpointById,
  rollEndpointSecret,
  setEndpointEnabled,
  deleteEndpoint: deleteWebhookEndpoint,
  listDeliveries,
  resendDelivery,
  sendTestEvent,
} = require("../services/webhooks");

router.use(express.json());
router.use(requireAuth);

function orgWithRole(org, userId) {
  const membership = getMembership(org.id, userId);
  const owner = db.prepare("SELECT tier FROM users WHERE id = ?").get(org.owner_user_id);
  const memberCount = db
    .prepare("SELECT COUNT(*) as n FROM organization_members WHERE organization_id = ? AND status != 'removed'")
    .get(org.id).n;
  const limit = teamMemberLimit(owner ? owner.tier : "free");
  return {
    ...org,
    myRole: membership ? membership.role : null,
    memberCount,
    memberLimit: Number.isFinite(limit) ? limit : null, // null = unlimited; Infinity doesn't survive JSON
    isEnterprise: owner ? owner.tier === "business" : false,
    // The org's plan tier (via its owner) — same thing effectiveTierFor
    // (services/organizations.js) uses server-side so a team member's
    // paid-feature gates inherit the org's plan instead of needing their
    // own separate personal subscription. Exposed here so client-side
    // UI (e.g. dashboard.html's Pact AI panel) can show the same thing
    // the server will actually allow, rather than hiding a feature a
    // team member genuinely has access to.
    ownerTier: owner ? owner.tier : null,
  };
}

// Single-use invitation acceptance — registered before any /:id route so
// Express never has a chance to match "invitations" itself as an :id.
// Public in the sense of "no org membership required yet" (the whole
// point), but still requires being logged in to SOME Pact account —
// matches "they create a Free profile or sign in with Google/Microsoft"
// first, per the brief.
router.post("/invitations/accept", (req, res) => {
  const { token } = req.body || {};
  if (!token) return res.status(400).json({ error: "An invitation token is required." });
  try {
    const org = acceptInvitation({ rawToken: token, acceptingUser: req.user });
    res.json({ ok: true, organization: orgWithRole(org, req.user.id) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Lets the accept-invite page show what the token is actually for (org
// name, role) before the user commits. Still behind requireAuth like
// every other route in this file — a brand-new visitor following the
// email link signs up or logs in first (same ?next= redirect pattern
// used elsewhere), then this renders once they're authenticated.
router.get("/invitations/preview", (req, res) => {
  const { token } = req.query || {};
  const invitation = token && findInvitationByToken(String(token));
  if (!invitation) return res.status(404).json({ error: "That invitation link is invalid, expired, or already used." });
  const org = db.prepare("SELECT name FROM organizations WHERE id = ?").get(invitation.organization_id);
  res.json({ organizationName: org ? org.name : "an organization", role: invitation.role, email: invitation.email });
});

// Team-invite and role-management are the two permissions the site audit
// calls out as needing MFA once an admin's account has real money/scale
// behind it (Everyday tier and above) — Free/Starter admins aren't gated,
// since those tiers don't carry a paid team seat structure worth protecting
// this way yet.
const MFA_REQUIRED_TIERS = ["everyday", "pro", "business"];
function requireMfaForOrgAdmin(req, res, next) {
  if (MFA_REQUIRED_TIERS.includes(req.user.tier) && !req.user.mfaEnabled) {
    return res.status(403).json({
      error: "Team invites and role changes require two-factor authentication on your account. Turn it on in Settings first.",
      mfaRequired: true,
    });
  }
  next();
}

// The organizations the current user belongs to, with their role in each —
// almost always one, but nothing stops someone being a member of several.
router.get("/", (req, res) => {
  const rows = db
    .prepare(
      `SELECT o.* FROM organizations o
       JOIN organization_members m ON m.organization_id = o.id
       WHERE m.user_id = ?
       ORDER BY o.created_at ASC`
    )
    .all(req.user.id);
  res.json({ organizations: rows.map((o) => orgWithRole(o, req.user.id)) });
});

router.post("/", (req, res) => {
  // Free/Starter cap at 1 team member on the pricing page — there's no
  // one to share a Business directory with below Everyday, so the
  // feature itself starts there.
  if (teamMemberLimit(req.user.tier) <= 1) {
    return res.status(403).json({
      error: "Business accounts (a shared contract directory with team members) require the Everyday tier or above. Upgrade to create one.",
      upgradeRequired: true,
    });
  }

  const { name, ein, address, contactEmail, pointOfContact } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: "Business name is required." });
  if (ein && !isValidEinFormat(ein)) {
    return res.status(400).json({ error: "EIN should look like 12-3456789." });
  }

  const info = db
    .prepare(
      "INSERT INTO organizations (name, ein, owner_user_id, address, contact_email, point_of_contact) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(
      name.trim(),
      ein ? normalizeEin(ein) : null,
      req.user.id,
      address ? address.trim() : null,
      contactEmail ? contactEmail.trim().toLowerCase() : null,
      pointOfContact ? pointOfContact.trim() : null
    );
  const organizationId = info.lastInsertRowid;

  db.prepare("INSERT INTO organization_members (organization_id, user_id, role) VALUES (?, ?, 'owner')").run(
    organizationId,
    req.user.id
  );

  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(organizationId);
  res.status(201).json({ organization: orgWithRole(org, req.user.id) });
});

router.get("/:id", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  finalizeDueOwnershipTransfers(); // lazy catch-up in case the cron hasn't run yet
  const members = db
    .prepare(
      `SELECT m.id, m.role, m.status, m.created_at, u.id as user_id, u.name, u.email
       FROM organization_members m JOIN users u ON u.id = m.user_id
       WHERE m.organization_id = ? AND m.status != 'removed' ORDER BY m.created_at ASC`
    )
    .all(org.id);
  const refreshedOrg = db.prepare("SELECT * FROM organizations WHERE id = ?").get(org.id);
  const response = { organization: orgWithRole(refreshedOrg, req.user.id), members };
  if (isEnterpriseOrg(org.id)) {
    response.pendingInvitations = listPendingInvitations(org.id);
    response.pendingOwnershipTransfer = pendingOwnershipTransferFor(org.id);
  }
  res.json(response);
});

router.put("/:id", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner", "admin"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  const { name, ein, address, contactEmail, pointOfContact, requireMfaForAll } = req.body || {};
  if (ein && !isValidEinFormat(ein)) {
    return res.status(400).json({ error: "EIN should look like 12-3456789." });
  }
  // requireMfaForAll is an Enterprise-only org setting (the brief's
  // "Optional org setting: Require MFA for all members"); silently
  // ignored for Everyday/Professional rather than erroring, same as any
  // other field nobody sent (COALESCE pattern below) — and Owner-only,
  // since it changes every other member's access requirements.
  if (typeof requireMfaForAll === "boolean" && isEnterpriseOrg(org.id)) {
    try {
      requireMembership(org.id, req.user.id, ["owner"]);
      db.prepare("UPDATE organizations SET require_mfa_for_all = ? WHERE id = ?").run(requireMfaForAll ? 1 : 0, org.id);
    } catch (err) {
      return res.status(err.status || 500).json({ error: err.message });
    }
  }
  db.prepare(
    `UPDATE organizations SET
       name = COALESCE(?, name), ein = COALESCE(?, ein), address = COALESCE(?, address),
       contact_email = COALESCE(?, contact_email), point_of_contact = COALESCE(?, point_of_contact)
     WHERE id = ?`
  ).run(
    name ? name.trim() : null,
    ein ? normalizeEin(ein) : null,
    address ? address.trim() : null,
    contactEmail ? contactEmail.trim().toLowerCase() : null,
    pointOfContact ? pointOfContact.trim() : null,
    org.id
  );
  const updated = db.prepare("SELECT * FROM organizations WHERE id = ?").get(org.id);
  res.json({ organization: orgWithRole(updated, req.user.id) });
});

// The shared contract directory — every contract created under this
// organization, from any member, not just the ones the caller happens to
// own. Any member can see the full directory; edit rights still follow
// resolveAccess() in routes/contracts.js when they open one.
router.get("/:id/contracts", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }

  const { status, genre, state } = req.query;
  const clauses = ["c.organization_id = @orgId"];
  const params = { orgId: org.id };
  if (status && status !== "All") {
    clauses.push("c.status = @status");
    params.status = status;
  }
  if (genre && genre !== "All") {
    clauses.push("c.genre = @genre");
    params.genre = genre;
  }
  if (state && state !== "All") {
    clauses.push("c.state = @state");
    params.state = state;
  }

  const rows = db
    .prepare(
      `SELECT c.*, u.name as owner_name FROM contracts c
       JOIN users u ON u.id = c.owner_id
       WHERE ${clauses.join(" AND ")}
       ORDER BY c.updated_at DESC`
    )
    .all(params);
  const withParties = rows.map((c) => ({
    ...c,
    parties: db.prepare("SELECT id, name, email, role, signed_at FROM contract_parties WHERE contract_id = ?").all(c.id),
  }));
  res.json({ contracts: withParties });
});

// Members — invite an existing Pact profile by email, same "must already
// have an account" rule as per-contract sharing. owner/admin only; only an
// owner can grant the admin role (an admin can only add plain members).
router.post("/:id/members", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  if (isEnterpriseOrg(org.id)) {
    return res.status(400).json({
      error: "This organization uses invitations instead of adding members directly — use POST /:id/invitations.",
      useInvitations: true,
    });
  }
  if (MFA_REQUIRED_TIERS.includes(req.user.tier) && !req.user.mfaEnabled) {
    return res.status(403).json({
      error: "Team invites and role changes require two-factor authentication on your account. Turn it on in Settings first.",
      mfaRequired: true,
    });
  }
  let membership;
  try {
    membership = requireMembership(org.id, req.user.id, ["owner", "admin"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }

  // The team-member cap is the ORG OWNER's tier, not the inviter's —
  // it's the owner's plan that pays for the Business feature and its
  // seat count, same as businessPartyLabel() already keys the
  // Enterprise-only party-label behavior off the owner's tier rather
  // than the current caller's.
  const owner = db.prepare("SELECT tier FROM users WHERE id = ?").get(org.owner_user_id);
  const limit = teamMemberLimit(owner ? owner.tier : "free");
  const currentCount = db
    .prepare("SELECT COUNT(*) as n FROM organization_members WHERE organization_id = ?")
    .get(org.id).n;
  if (currentCount >= limit) {
    return res.status(403).json({
      error: `This Business is at its ${limit}-member limit for the owner's current tier. Upgrade the owner's plan to add more.`,
      upgradeRequired: true,
    });
  }

  const { email, role } = req.body || {};
  const chosenRole = ["admin", "member"].includes(role) ? role : "member";
  if (chosenRole === "admin" && membership.role !== "owner") {
    return res.status(403).json({ error: "Only the owner can grant the admin role." });
  }
  if (!email) return res.status(400).json({ error: "Email is required." });

  const target = db.prepare("SELECT * FROM users WHERE email = ? AND account_status = 'active'").get(email.trim().toLowerCase());
  if (!target) {
    return res.status(404).json({ error: "No Pact account found for that email — they'll need to create one first." });
  }
  if (getMembership(org.id, target.id)) {
    return res.status(409).json({ error: `${target.name} is already a member.` });
  }

  db.prepare("INSERT INTO organization_members (organization_id, user_id, role) VALUES (?, ?, ?)").run(
    org.id,
    target.id,
    chosenRole
  );
  res.status(201).json({ ok: true });
});

router.put("/:id/members/:memberId", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  const enterprise = isEnterpriseOrg(org.id);
  let membership;
  try {
    // Legacy keeps its original owner-only restriction (checked again
    // explicitly below); Enterprise lets Admin manage non-Owner roles too.
    membership = requireMembership(org.id, req.user.id, enterprise ? ["owner", "admin"] : ["owner"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  const target = db
    .prepare("SELECT * FROM organization_members WHERE id = ? AND organization_id = ?")
    .get(req.params.memberId, org.id);
  if (!target) return res.status(404).json({ error: "Member not found." });

  if (!enterprise) {
    if (MFA_REQUIRED_TIERS.includes(req.user.tier) && !req.user.mfaEnabled) {
      return res.status(403).json({
        error: "Team invites and role changes require two-factor authentication on your account. Turn it on in Settings first.",
        mfaRequired: true,
      });
    }
    const { role } = req.body || {};
    if (!["owner", "admin", "member"].includes(role)) {
      return res.status(400).json({ error: "role must be 'owner', 'admin' or 'member'." });
    }
    if (target.role === "owner" && role !== "owner") {
      const otherOwners = db
        .prepare("SELECT COUNT(*) as n FROM organization_members WHERE organization_id = ? AND role = 'owner' AND id != ?")
        .get(org.id, target.id).n;
      if (otherOwners === 0) {
        return res.status(400).json({ error: "An organization needs at least one owner — promote someone else first." });
      }
    }
    db.prepare("UPDATE organization_members SET role = ? WHERE id = ?").run(role, target.id);
    return res.json({ ok: true });
  }

  // Enterprise: 6-role matrix, step-up required to grant Admin, and the
  // real 14-day-grace MFA rule (not the old blanket tier check above).
  try {
    assertMfaSatisfied(org.id, membership, req.user);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, mfaRequired: err.mfaRequired, graceEndsAt: err.graceEndsAt });
  }
  const { role } = req.body || {};
  if (role === "admin" && !hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  try {
    changeMemberRole({ organizationId: org.id, targetUserId: target.user_id, newRole: role, actingUserId: req.user.id, actingMembership: membership });
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Every route on this resource keys :memberId by organization_members.id
// (the membership row), never users.id — matches the pre-existing PUT/
// DELETE /:id/members/:memberId convention those two routes already
// shipped with, so one path segment means one thing everywhere it appears.
function resolveMemberUserId(organizationId, memberId) {
  const row = db.prepare("SELECT user_id FROM organization_members WHERE id = ? AND organization_id = ?").get(memberId, organizationId);
  if (!row) throw Object.assign(new Error("Member not found."), { status: 404 });
  return row.user_id;
}

router.post("/:id/members/:memberId/suspend", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id, ["owner", "admin"]);
    assertMfaSatisfied(org.id, membership, req.user);
    const targetUserId = resolveMemberUserId(org.id, req.params.memberId);
    suspendMember({ organizationId: org.id, targetUserId, actingUserId: req.user.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, mfaRequired: err.mfaRequired });
  }
});

router.post("/:id/members/:memberId/reactivate", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id, ["owner", "admin"]);
    assertMfaSatisfied(org.id, membership, req.user);
    const targetUserId = resolveMemberUserId(org.id, req.params.memberId);
    reactivateMember({ organizationId: org.id, targetUserId, actingUserId: req.user.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, mfaRequired: err.mfaRequired });
  }
});

router.get("/:id/members/:memberId/offboarding-preview", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner", "admin"]);
    if (!isEnterpriseOrg(org.id)) return res.status(403).json({ error: "This feature requires the Enterprise tier.", upgradeRequired: true });
    const targetUserId = resolveMemberUserId(org.id, req.params.memberId);
    res.json(offboardingPreview({ organizationId: org.id, targetUserId }));
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.delete("/:id/members/:memberId", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  const enterprise = isEnterpriseOrg(org.id);
  let membership;
  try {
    membership = requireMembership(org.id, req.user.id, ["owner", "admin"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  const target = db
    .prepare("SELECT * FROM organization_members WHERE id = ? AND organization_id = ?")
    .get(req.params.memberId, org.id);
  if (!target) return res.status(404).json({ error: "Member not found." });

  if (!enterprise) {
    if (target.role === "owner") {
      const otherOwners = db
        .prepare("SELECT COUNT(*) as n FROM organization_members WHERE organization_id = ? AND role = 'owner' AND id != ?")
        .get(org.id, target.id).n;
      if (otherOwners === 0) {
        return res.status(400).json({ error: "Can't remove the only owner — promote someone else first." });
      }
    }
    db.prepare("DELETE FROM organization_members WHERE id = ?").run(target.id);
    return res.json({ ok: true });
  }

  try {
    assertMfaSatisfied(org.id, membership, req.user);
    const { transferAssetsTo } = req.body || {};
    removeMember({ organizationId: org.id, targetUserId: target.user_id, actingUserId: req.user.id, transferAssetsToUserId: transferAssetsTo || null });
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, mfaRequired: err.mfaRequired });
  }
});

// --- Invitations (Enterprise only) ---------------------------------------

router.get("/:id/invitations", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner", "admin"]);
    if (!isEnterpriseOrg(org.id)) return res.status(403).json({ error: "This feature requires the Enterprise tier.", upgradeRequired: true });
    res.json({ invitations: listPendingInvitations(org.id), sentToday: invitationsSentToday(org.id), dailyLimit: MAX_INVITES_PER_DAY });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/invitations", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  let membership;
  try {
    membership = requireMembership(org.id, req.user.id, ["owner", "admin"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  if (!isEnterpriseOrg(org.id)) return res.status(403).json({ error: "This feature requires the Enterprise tier.", upgradeRequired: true });
  try {
    assertMfaSatisfied(org.id, membership, req.user);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, mfaRequired: err.mfaRequired, graceEndsAt: err.graceEndsAt });
  }
  const { email, role, note } = req.body || {};
  if (role === "admin" && membership.role !== "owner") {
    return res.status(403).json({ error: "Only the owner can grant the admin role." });
  }
  if (role === "admin" && !hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  // Team-member cap is the ORG OWNER's tier, not the inviter's — same
  // reasoning as POST /:id/members above (owner is always 'business'
  // for an Enterprise org anyway, so this is really just Infinity, but
  // kept consistent rather than special-cased away).
  const owner = db.prepare("SELECT tier FROM users WHERE id = ?").get(org.owner_user_id);
  const limit = teamMemberLimit(owner ? owner.tier : "free");
  const currentCount = db.prepare("SELECT COUNT(*) as n FROM organization_members WHERE organization_id = ? AND status != 'removed'").get(org.id).n;
  if (currentCount >= limit) {
    return res.status(403).json({ error: `This Business is at its ${limit}-member limit.`, upgradeRequired: true });
  }
  try {
    const invitation = createInvitation({ organizationId: org.id, email, role, invitedByUserId: req.user.id, note });
    res.status(201).json({ ok: true, invitation: { id: invitation.id, email: invitation.email, role: invitation.role, expiresAt: invitation.expiresAt } });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.delete("/:id/invitations/:invitationId", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner", "admin"]);
    revokeInvitation({ organizationId: org.id, invitationId: Number(req.params.invitationId), actingUserId: req.user.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// --- Ownership transfer (Enterprise only) --------------------------------

router.get("/:id/transfer-ownership", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id);
    finalizeDueOwnershipTransfers();
    res.json({ pendingTransfer: pendingOwnershipTransferFor(org.id) || null });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Requires step-up (password + MFA, since requireStepUp's own check
// already covers MFA when the account has it) per "Transfer ownership:
// requires password + MFA."
router.post("/:id/transfer-ownership", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  if (!isEnterpriseOrg(org.id)) return res.status(403).json({ error: "This feature requires the Enterprise tier.", upgradeRequired: true });
  try {
    requireMembership(org.id, req.user.id, ["owner"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  if (!hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  const { newOwnerUserId } = req.body || {};
  try {
    const transfer = requestOwnershipTransfer({ organizationId: org.id, fromUserId: req.user.id, toUserId: Number(newOwnerUserId) });
    res.status(201).json({ ok: true, transfer });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/transfer-ownership/:transferId/accept", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id);
    const transfer = acceptOwnershipTransfer({ transferId: Number(req.params.transferId), acceptingUserId: req.user.id });
    res.json({ ok: true, transfer });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/transfer-ownership/:transferId/cancel", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id);
    cancelOwnershipTransfer({ transferId: Number(req.params.transferId), actingUserId: req.user.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// --- Audit log (Enterprise only) ------------------------------------------

router.get("/:id/audit-log", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner", "admin"]);
    if (!isEnterpriseOrg(org.id)) return res.status(403).json({ error: "This feature requires the Enterprise tier.", upgradeRequired: true });
    res.json({ entries: listOrgAuditLog(org.id) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Self-check for the hash chain — lets an Owner/Admin confirm the log
// hasn't been tampered with, rather than just trusting it silently.
router.get("/:id/audit-log/verify", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner", "admin"]);
    if (!isEnterpriseOrg(org.id)) return res.status(403).json({ error: "This feature requires the Enterprise tier.", upgradeRequired: true });
    res.json(verifyOrgAuditLog(org.id));
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// audit:export is Owner-only in the role matrix (role-permissions.js) --
// Admin has audit:view but not audit:export, unlike the two routes above
// which both require only audit:view. Checked with hasPermission rather
// than a hardcoded requireMembership role list so this route can't drift
// from the matrix the way it once did (Admin could export before this).
router.get("/:id/audit-log/export", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id);
    if (!isEnterpriseOrg(org.id)) return res.status(403).json({ error: "This feature requires the Enterprise tier.", upgradeRequired: true });
    if (!hasPermission(org.id, membership, "audit:export")) {
      return res.status(403).json({ error: "Exporting the audit log requires the Owner role." });
    }
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  const format = req.query.format === "json" ? "json" : "csv";
  const entries = listOrgAuditLog(org.id, 10000);
  logOrgAudit({ organizationId: org.id, actorUserId: req.user.id, action: "audit_log.exported", detail: `format=${format}, entries=${entries.length}`, ip: req.ip, userAgent: req.get("user-agent") });
  if (format === "json") {
    res.setHeader("Content-Disposition", `attachment; filename="audit-log-${org.id}.json"`);
    return res.json({ entries });
  }
  const header = "id,created_at,action,actor_user_id,actor_label,detail,ip_hint,user_agent";
  const escapeCsv = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const lines = entries.map((e) => [e.id, e.created_at, e.action, e.actor_user_id, e.actor_label, e.detail, e.ip_hint, e.user_agent].map(escapeCsv).join(","));
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="audit-log-${org.id}.csv"`);
  res.send([header, ...lines].join("\n"));
});

// --- Usage dashboard (Enterprise only, Phase 6) --------------------------

router.get("/:id/usage", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id);
    if (!isEnterpriseOrg(org.id)) return res.status(403).json({ error: "This feature requires the Enterprise tier.", upgradeRequired: true });
    if (!developerToolsAccess(org, membership).any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
    res.json({ daily: getUsageSummary(org.id, 14) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
});

// --- Developer tools: API keys + OAuth apps (Enterprise only, Phase 3) --
//
// developer_tools:manage_all (Owner/Admin) sees and manages every key/
// app in the org; developer_tools:manage_own (Developer) only ever
// sees and manages the ones IT created — never another member's, even
// within the same org (a 403, not a 404 — this is a same-org
// permission boundary, not the cross-org existence leak the brief's
// 404 rule is about). Creating or rolling a secret requires step-up
// (password re-entry) since both actions reveal a new raw secret,
// mirroring "granting Admin requires step-up" from Phase 1.

function developerToolsAccess(org, membership) {
  const manageAll = hasPermission(org.id, membership, "developer_tools:manage_all");
  const manageOwn = hasPermission(org.id, membership, "developer_tools:manage_own");
  return { manageAll, manageOwn, any: manageAll || manageOwn };
}

function requireDeveloperOrg(org) {
  if (!isEnterpriseOrg(org.id)) {
    const err = new Error("API keys and OAuth apps require the Enterprise tier.");
    err.status = 403;
    err.upgradeRequired = true;
    throw err;
  }
}

router.get("/:id/api-keys", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
    const access = developerToolsAccess(org, membership);
    if (!access.any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
    res.json({ apiKeys: listApiKeysForOrg(org.id, access.manageAll ? null : req.user.id) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
});

router.post("/:id/api-keys", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
    if (!developerToolsAccess(org, membership).any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
  if (!hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  const { name, environment, scopes, expiresInDays, ipAllowlist } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: "A name is required." });
  if (environment !== "live" && environment !== "test") return res.status(400).json({ error: "environment must be 'live' or 'test'." });
  const { valid, invalid, scopes: cleanScopes } = validateScopes(scopes);
  if (!valid) return res.status(400).json({ error: `Unknown scope(s): ${invalid.join(", ")}` });
  const allowlistEntries = (Array.isArray(ipAllowlist) ? ipAllowlist : []).map((s) => String(s).trim()).filter(Boolean);
  for (const entry of allowlistEntries) {
    if (!isValidIpAllowlistEntry(entry)) return res.status(400).json({ error: `'${entry}' is not a valid IP address or IPv4 CIDR range.` });
  }
  try {
    const expiresAt = resolveExpiresAt(expiresInDays);
    const created = createApiKey({ organizationId: org.id, createdByUserId: req.user.id, name: String(name).trim(), scopes: cleanScopes, environment, expiresAt });
    if (allowlistEntries.length) db.prepare(`UPDATE api_keys SET ip_allowlist = ? WHERE id = ?`).run(allowlistEntries.join(","), created.id);
    logOrgAudit({ organizationId: org.id, actorUserId: req.user.id, action: "api_key.created", detail: `name=${name} environment=${environment}`, ip: req.ip, userAgent: req.get("user-agent") });
    res.status(201).json({ ok: true, rawKey: created.rawKey, apiKey: publicApiKey(findApiKeyById(org.id, created.id)) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

router.post("/:id/api-keys/:keyId/roll", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  let membership;
  try {
    membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
  const access = developerToolsAccess(org, membership);
  if (!access.any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
  const key = findApiKeyById(org.id, req.params.keyId);
  if (!key) return res.status(404).json({ error: "API key not found." });
  if (!access.manageAll && key.created_by_user_id !== req.user.id) {
    return res.status(403).json({ error: "You can only manage API keys you created yourself." });
  }
  if (!hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  const rolled = rollApiKey(org.id, key.id, req.user.id);
  if (!rolled) return res.status(404).json({ error: "API key not found or already revoked." });
  logOrgAudit({ organizationId: org.id, actorUserId: req.user.id, action: "api_key.rolled", detail: `name=${key.name}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ ok: true, rawKey: rolled.rawKey, apiKey: publicApiKey(findApiKeyById(org.id, rolled.id)) });
});

router.delete("/:id/api-keys/:keyId", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  let membership;
  try {
    membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
  const access = developerToolsAccess(org, membership);
  if (!access.any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
  const key = findApiKeyById(org.id, req.params.keyId);
  if (!key) return res.status(404).json({ error: "API key not found." });
  if (!access.manageAll && key.created_by_user_id !== req.user.id) {
    return res.status(403).json({ error: "You can only manage API keys you created yourself." });
  }
  revokeApiKey(org.id, key.id);
  logOrgAudit({ organizationId: org.id, actorUserId: req.user.id, action: "api_key.revoked", detail: `name=${key.name}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ ok: true });
});

// --- OAuth apps -----------------------------------------------------------

router.get("/:id/oauth-apps", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
    const access = developerToolsAccess(org, membership);
    if (!access.any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
    res.json({ oauthApps: listOAuthAppsForOrg(org.id, access.manageAll ? null : req.user.id) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
});

router.post("/:id/oauth-apps", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
    if (!developerToolsAccess(org, membership).any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
  if (!hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  const { name, redirectUris, scopes } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: "A name is required." });
  const uris = (Array.isArray(redirectUris) ? redirectUris : String(redirectUris || "").split("\n")).map((s) => String(s).trim()).filter(Boolean);
  if (uris.length === 0) return res.status(400).json({ error: "At least one redirect URI is required." });
  for (const uri of uris) {
    if (!/^https:\/\//.test(uri) && !/^http:\/\/localhost(:\d+)?\//.test(uri)) {
      return res.status(400).json({ error: `Redirect URI '${uri}' must be https:// (http://localhost is allowed for local development).` });
    }
  }
  const { valid, invalid, scopes: cleanScopes } = validateScopes(scopes);
  if (!valid) return res.status(400).json({ error: `Unknown scope(s): ${invalid.join(", ")}` });
  const created = createOAuthApp({ organizationId: org.id, createdByUserId: req.user.id, name: String(name).trim(), redirectUris: uris, scopes: cleanScopes });
  logOrgAudit({ organizationId: org.id, actorUserId: req.user.id, action: "oauth_app.created", detail: `name=${name}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.status(201).json({ ok: true, clientId: created.clientId, clientSecret: created.rawSecret, oauthApp: publicOAuthApp(findAppById(org.id, created.id)) });
});

router.post("/:id/oauth-apps/:appId/roll-secret", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  let membership;
  try {
    membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
  const access = developerToolsAccess(org, membership);
  if (!access.any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
  const app = findAppById(org.id, req.params.appId);
  if (!app) return res.status(404).json({ error: "OAuth app not found." });
  if (!access.manageAll && app.created_by_user_id !== req.user.id) {
    return res.status(403).json({ error: "You can only manage OAuth apps you created yourself." });
  }
  if (!hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  const rolled = rollAppSecret(org.id, app.id);
  if (!rolled) return res.status(404).json({ error: "OAuth app not found or already revoked." });
  logOrgAudit({ organizationId: org.id, actorUserId: req.user.id, action: "oauth_app.secret_rolled", detail: `name=${app.name}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ ok: true, clientId: rolled.clientId, clientSecret: rolled.rawSecret });
});

router.delete("/:id/oauth-apps/:appId", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  let membership;
  try {
    membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
  const access = developerToolsAccess(org, membership);
  if (!access.any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
  const app = findAppById(org.id, req.params.appId);
  if (!app) return res.status(404).json({ error: "OAuth app not found." });
  if (!access.manageAll && app.created_by_user_id !== req.user.id) {
    return res.status(403).json({ error: "You can only manage OAuth apps you created yourself." });
  }
  revokeApp(org.id, app.id);
  logOrgAudit({ organizationId: org.id, actorUserId: req.user.id, action: "oauth_app.revoked", detail: `name=${app.name}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ ok: true });
});

// --- Webhook endpoints ------------------------------------------------

router.get("/:id/webhook-endpoints", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
    const access = developerToolsAccess(org, membership);
    if (!access.any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
    res.json({ webhookEndpoints: listWebhookEndpointsForOrg(org.id, access.manageAll ? null : req.user.id), eventTypes: WEBHOOK_EVENT_TYPES });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
});

router.post("/:id/webhook-endpoints", async (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    const membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
    if (!developerToolsAccess(org, membership).any) return res.status(403).json({ error: "You don't have access to developer tools for this organization." });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
  }
  if (!hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  const { url, description, environment, eventTypes } = req.body || {};
  if (!url) return res.status(400).json({ error: "A URL is required." });
  if (environment !== "live" && environment !== "test") return res.status(400).json({ error: "environment must be 'live' or 'test'." });
  try {
    const created = await createWebhookEndpoint({ organizationId: org.id, createdByUserId: req.user.id, url: String(url).trim(), description, environment, eventTypes });
    logOrgAudit({ organizationId: org.id, actorUserId: req.user.id, action: "webhook_endpoint.created", detail: `url=${url}`, ip: req.ip, userAgent: req.get("user-agent") });
    res.status(201).json({ ok: true, signingSecret: created.rawSecret, webhookEndpoint: publicWebhookEndpoint(findEndpointById(org.id, created.id)) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

function loadWebhookEndpointAccess(req, res) {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) {
    res.status(404).json({ error: "Organization not found." });
    return null;
  }
  let membership;
  try {
    membership = requireMembership(org.id, req.user.id);
    requireDeveloperOrg(org);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message, upgradeRequired: err.upgradeRequired });
    return null;
  }
  const access = developerToolsAccess(org, membership);
  if (!access.any) {
    res.status(403).json({ error: "You don't have access to developer tools for this organization." });
    return null;
  }
  const endpoint = findEndpointById(org.id, req.params.endpointId);
  if (!endpoint) {
    res.status(404).json({ error: "Webhook endpoint not found." });
    return null;
  }
  if (!access.manageAll && endpoint.created_by_user_id !== req.user.id) {
    res.status(403).json({ error: "You can only manage webhook endpoints you created yourself." });
    return null;
  }
  return { org, endpoint };
}

router.post("/:id/webhook-endpoints/:endpointId/roll-secret", (req, res) => {
  const ctx = loadWebhookEndpointAccess(req, res);
  if (!ctx) return;
  if (!hasValidStepUp(req)) {
    return res.status(403).json({ error: "Please re-enter your password to continue.", stepUpRequired: true });
  }
  const rolled = rollEndpointSecret(ctx.org.id, ctx.endpoint.id);
  if (!rolled) return res.status(404).json({ error: "Webhook endpoint not found." });
  logOrgAudit({ organizationId: ctx.org.id, actorUserId: req.user.id, action: "webhook_endpoint.secret_rolled", detail: `url=${ctx.endpoint.url}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ ok: true, signingSecret: rolled.rawSecret });
});

router.post("/:id/webhook-endpoints/:endpointId/enable", (req, res) => {
  const ctx = loadWebhookEndpointAccess(req, res);
  if (!ctx) return;
  setEndpointEnabled(ctx.org.id, ctx.endpoint.id, true);
  logOrgAudit({ organizationId: ctx.org.id, actorUserId: req.user.id, action: "webhook_endpoint.enabled", detail: `url=${ctx.endpoint.url}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ ok: true });
});

router.post("/:id/webhook-endpoints/:endpointId/disable", (req, res) => {
  const ctx = loadWebhookEndpointAccess(req, res);
  if (!ctx) return;
  setEndpointEnabled(ctx.org.id, ctx.endpoint.id, false);
  logOrgAudit({ organizationId: ctx.org.id, actorUserId: req.user.id, action: "webhook_endpoint.disabled", detail: `url=${ctx.endpoint.url}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ ok: true });
});

router.delete("/:id/webhook-endpoints/:endpointId", (req, res) => {
  const ctx = loadWebhookEndpointAccess(req, res);
  if (!ctx) return;
  deleteWebhookEndpoint(ctx.org.id, ctx.endpoint.id);
  logOrgAudit({ organizationId: ctx.org.id, actorUserId: req.user.id, action: "webhook_endpoint.deleted", detail: `url=${ctx.endpoint.url}`, ip: req.ip, userAgent: req.get("user-agent") });
  res.json({ ok: true });
});

router.get("/:id/webhook-endpoints/:endpointId/deliveries", (req, res) => {
  const ctx = loadWebhookEndpointAccess(req, res);
  if (!ctx) return;
  res.json({ deliveries: listDeliveries(ctx.org.id, ctx.endpoint.id) });
});

router.post("/:id/webhook-endpoints/:endpointId/deliveries/:deliveryId/resend", (req, res) => {
  const ctx = loadWebhookEndpointAccess(req, res);
  if (!ctx) return;
  const id = resendDelivery(ctx.org.id, ctx.endpoint.id, req.params.deliveryId);
  if (!id) return res.status(404).json({ error: "Delivery not found." });
  res.status(202).json({ ok: true, deliveryId: id });
});

router.post("/:id/webhook-endpoints/:endpointId/send-test", (req, res) => {
  const ctx = loadWebhookEndpointAccess(req, res);
  if (!ctx) return;
  const id = sendTestEvent(ctx.org.id, ctx.endpoint.id);
  res.status(202).json({ ok: true, deliveryId: id });
});

// Tax documents (W-9s) -- restricted to Owner and Billing only, per B4:
// "collect a W-9 before first payment, store in a restricted area visible
// only to Owner/Billing roles, never in the general contract archive."
// requireMembership(..., ["owner", "billing"]) covers both org shapes:
// legacy orgs only ever have the 'owner' role in that list to match (no
// 'billing' role exists there), Enterprise orgs can also use the real
// Billing role from the 6-role matrix.
function loadTaxDocumentAccess(req, res) {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) {
    res.status(404).json({ error: "Organization not found." });
    return null;
  }
  try {
    requireMembership(org.id, req.user.id, ["owner", "billing"]);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
    return null;
  }
  return { org };
}

router.get("/:id/tax-documents", (req, res) => {
  const ctx = loadTaxDocumentAccess(req, res);
  if (!ctx) return;
  const rows = db
    .prepare(
      `SELECT id, contract_id, contractor_name, contractor_email, original_filename, mime_type, size_bytes, created_at
       FROM tax_documents WHERE organization_id = ? ORDER BY created_at DESC`
    )
    .all(ctx.org.id);
  res.json({ taxDocuments: rows });
});

router.post("/:id/tax-documents", (req, res, next) => {
  const ctx = loadTaxDocumentAccess(req, res);
  if (!ctx) return;
  taxDocumentUpload.single("w9")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: "A W-9 file is required." });
    const { contractorName, contractorEmail, contractId } = req.body || {};
    if (!contractorName || !contractorEmail) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: "contractorName and contractorEmail are required." });
    }
    const result = db
      .prepare(
        `INSERT INTO tax_documents
           (organization_id, contract_id, contractor_name, contractor_email, original_filename, mime_type, size_bytes, storage_path, uploaded_by_user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        ctx.org.id,
        contractId || null,
        contractorName.trim(),
        contractorEmail.trim().toLowerCase(),
        req.file.originalname,
        req.file.mimetype,
        req.file.size,
        req.file.filename,
        req.user.id
      );
    res.status(201).json({ ok: true, id: Number(result.lastInsertRowid) });
  });
});

router.get("/:id/tax-documents/:docId/download", (req, res) => {
  const ctx = loadTaxDocumentAccess(req, res);
  if (!ctx) return;
  const doc = db.prepare("SELECT * FROM tax_documents WHERE id = ? AND organization_id = ?").get(req.params.docId, ctx.org.id);
  if (!doc) return res.status(404).json({ error: "Tax document not found." });
  res.download(path.join(TAX_DOCUMENT_UPLOAD_DIR, doc.storage_path), doc.original_filename);
});

router.delete("/:id/tax-documents/:docId", (req, res) => {
  const ctx = loadTaxDocumentAccess(req, res);
  if (!ctx) return;
  const doc = db.prepare("SELECT * FROM tax_documents WHERE id = ? AND organization_id = ?").get(req.params.docId, ctx.org.id);
  if (!doc) return res.status(404).json({ error: "Tax document not found." });
  db.prepare("DELETE FROM tax_documents WHERE id = ?").run(doc.id);
  fs.unlink(path.join(TAX_DOCUMENT_UPLOAD_DIR, doc.storage_path), () => {});
  res.json({ ok: true });
});

module.exports = router;
