// Enterprise-only org management: the 6-role matrix, token-based
// invitations, suspend/remove with cascade, ownership transfer, and the
// MFA-for-owner/admin requirement. Everything here only ever applies to
// an org whose OWNER is on the business tier — Everyday/Professional
// orgs keep the original owner/admin/member, direct-add-by-email
// behavior in routes/organizations.js untouched, and never call into
// this file at all.
const crypto = require("crypto");
const db = require("../db");
const { mailerConfigured, sendMail } = require("./mailer");
const { revokeAllForUser } = require("./sessions");
const { ENTERPRISE_ROLES, LEGACY_ROLES, roleHasPermission } = require("./role-permissions");
const { computeAuditRowHash } = require("./audit-hash");

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_INVITES_PER_DAY = 50;
const MFA_GRACE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const TRANSFER_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

function httpError(status, message, extra) {
  const err = new Error(message);
  err.status = status;
  if (extra) Object.assign(err, extra);
  return err;
}

function getOrganization(organizationId) {
  return db.prepare(`SELECT * FROM organizations WHERE id = ?`).get(organizationId);
}

function ownerTier(organizationId) {
  const row = db
    .prepare(`SELECT u.tier FROM organizations o JOIN users u ON u.id = o.owner_user_id WHERE o.id = ?`)
    .get(organizationId);
  return row ? row.tier : null;
}

function isEnterpriseOrg(organizationId) {
  return ownerTier(organizationId) === "business";
}

// The one gate every route in this file sits behind — "Enterprise only.
// Every new feature is gated server-side by tier" from the brief,
// applied once here rather than re-checked ad hoc in each function.
function requireEnterpriseOrg(organizationId) {
  if (!isEnterpriseOrg(organizationId)) {
    throw httpError(403, "This feature requires the Enterprise tier.", { requiredTiers: ["business"], upgradeRequired: true });
  }
}

function hashToken(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function randomToken() {
  return crypto.randomBytes(32).toString("base64url");
}

// Tamper-evident per the brief: each row's hash covers its own content
// plus the previous row's hash (services/audit-hash.js), so altering
// or deleting any entry breaks every hash that follows it. See
// verifyOrgAuditLog below for the self-check this enables.
function logOrgAudit({ organizationId, actorUserId, actorLabel, action, detail, ip, userAgent }) {
  const last = db.prepare(`SELECT row_hash FROM org_audit_log WHERE organization_id = ? ORDER BY id DESC LIMIT 1`).get(organizationId);
  const prevHash = last ? last.row_hash : null;
  const rowHash = computeAuditRowHash(prevHash, organizationId, actorUserId, actorLabel, action, detail);
  db.prepare(
    `INSERT INTO org_audit_log (organization_id, actor_user_id, actor_label, action, detail, ip_hint, user_agent, prev_hash, row_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(organizationId, actorUserId || null, actorLabel || null, action, detail || null, ip || null, userAgent || null, prevHash, rowHash);
}

function listOrgAuditLog(organizationId, limit = 100) {
  return db
    .prepare(`SELECT * FROM org_audit_log WHERE organization_id = ? ORDER BY created_at DESC, id DESC LIMIT ?`)
    .all(organizationId, limit);
}

// Walks the WHOLE chain in id order and recomputes every hash,
// reporting the first row (if any) where it doesn't match — that row
// or an earlier one was altered, or a row between it and its
// predecessor was deleted. Doesn't require every row to trace back to
// a single "beginning of time" root: the brief's own 1-year retention
// means older rows get purged (scripts/send-audit-log-purge.js), so a
// row whose prev_hash is NULL simply starts a new, equally valid
// verification run from there — exactly what the oldest SURVIVING row
// after a purge looks like.
function verifyOrgAuditLog(organizationId) {
  const rows = db.prepare(`SELECT * FROM org_audit_log WHERE organization_id = ? ORDER BY id ASC`).all(organizationId);
  let expectedPrev = null;
  for (const row of rows) {
    if (row.prev_hash !== expectedPrev) {
      return { intact: false, brokenAtId: row.id, checked: rows.length };
    }
    const recomputed = computeAuditRowHash(row.prev_hash, row.organization_id, row.actor_user_id, row.actor_label, row.action, row.detail);
    if (recomputed !== row.row_hash) {
      return { intact: false, brokenAtId: row.id, checked: rows.length };
    }
    expectedPrev = row.row_hash;
  }
  return { intact: true, checked: rows.length };
}

// --- Roles --------------------------------------------------------------

function allowedRolesFor(organizationId) {
  return isEnterpriseOrg(organizationId) ? ENTERPRISE_ROLES : LEGACY_ROLES;
}

function hasPermission(organizationId, membership, permission) {
  if (!membership || membership.status !== "active") return false;
  if (!isEnterpriseOrg(organizationId)) {
    // Legacy 3-role shortcuts for Everyday/Professional — never consults
    // role_permissions, which only ever has rows for the 6 Enterprise
    // roles plus whatever of 'owner'/'admin' those share by name.
    if (membership.role === "owner") return true;
    if (membership.role === "admin") return ["members:manage", "contracts:view", "contracts:manage"].includes(permission);
    return permission === "contracts:view" || permission === "contracts:manage"; // legacy 'member'
  }
  return roleHasPermission(membership.role, permission);
}

// --- MFA requirement (owner/admin after a 14-day grace, or org-wide) ----

function mfaRequirementStatus(organizationId, membership, user) {
  if (!membership || membership.status !== "active") return { required: false };
  const org = getOrganization(organizationId);
  if (org && org.require_mfa_for_all) {
    return { required: true, graceEndsAt: null, reason: "org_requires_mfa_for_all" };
  }
  if (membership.role !== "owner" && membership.role !== "admin") return { required: false };
  if (!membership.mfa_grace_started_at) return { required: false };
  const graceEndsAt = new Date(membership.mfa_grace_started_at + "Z").getTime() + MFA_GRACE_MS;
  return { required: Date.now() >= graceEndsAt, graceEndsAt: new Date(graceEndsAt).toISOString(), reason: "owner_admin_grace_expired" };
}

// Call before any permission-gated action; throws if the member needs
// MFA and doesn't have it, rather than letting the caller forget to check.
function assertMfaSatisfied(organizationId, membership, user) {
  const status = mfaRequirementStatus(organizationId, membership, user);
  if (status.required && !user.mfaEnabled) {
    throw httpError(403, "This role requires two-factor authentication on your account. Turn it on in Settings first.", {
      mfaRequired: true,
      graceEndsAt: status.graceEndsAt,
    });
  }
}

// --- Invitations ----------------------------------------------------------

function invitationsSentToday(organizationId) {
  return db
    .prepare(`SELECT COUNT(*) as n FROM organization_invitations WHERE organization_id = ? AND created_at >= datetime('now', '-1 day')`)
    .get(organizationId).n;
}

function listPendingInvitations(organizationId) {
  return db
    .prepare(
      `SELECT id, email, role, invited_by, note, created_at, expires_at
       FROM organization_invitations
       WHERE organization_id = ? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > datetime('now')
       ORDER BY created_at DESC`
    )
    .all(organizationId);
}

function createInvitation({ organizationId, email, role, invitedByUserId, note }) {
  requireEnterpriseOrg(organizationId);
  if (!ENTERPRISE_ROLES.includes(role)) throw httpError(400, "Unknown role.");
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail) throw httpError(400, "Email is required.");

  if (invitationsSentToday(organizationId) >= MAX_INVITES_PER_DAY) {
    throw httpError(429, `This organization has reached its limit of ${MAX_INVITES_PER_DAY} invitations per day. Try again tomorrow.`);
  }

  const existingMember = db
    .prepare(
      `SELECT om.id FROM organization_members om JOIN users u ON u.id = om.user_id
       WHERE om.organization_id = ? AND om.status = 'active' AND u.email = ?`
    )
    .get(organizationId, normalizedEmail);
  if (existingMember) throw httpError(409, "That email already belongs to an active member.");

  const rawToken = randomToken();
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS).toISOString();

  // Re-inviting the same still-pending email replaces the old invitation
  // (idx_org_invitations_live_email enforces at most one live row), so
  // clear out any previous live one first rather than erroring.
  db.prepare(
    `UPDATE organization_invitations SET revoked_at = datetime('now')
     WHERE organization_id = ? AND email = ? AND accepted_at IS NULL AND revoked_at IS NULL`
  ).run(organizationId, normalizedEmail);

  const info = db
    .prepare(
      `INSERT INTO organization_invitations (organization_id, email, role, token_hash, invited_by, note, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(organizationId, normalizedEmail, role, hashToken(rawToken), invitedByUserId, note || null, expiresAt);

  const org = getOrganization(organizationId);
  if (mailerConfigured()) {
    sendMail({
      to: normalizedEmail,
      subject: `You've been invited to join ${org.name} on Pact`,
      text:
        `You've been invited to join ${org.name}'s team on Pact as ${role.replace("_", " ")}.\n\n` +
        `Accept the invitation: ${process.env.PUBLIC_BASE_URL || ""}/accept-invite.html?token=${rawToken}\n\n` +
        `This link expires in 7 days and can only be used once. If you don't have a Pact profile yet, you'll be able to create one (or sign in with Google/Microsoft) as part of accepting.`,
    });
  }

  logOrgAudit({ organizationId, actorUserId: invitedByUserId, action: "invitation_created", detail: `Invited ${normalizedEmail} as ${role}.` });

  return { id: info.lastInsertRowid, email: normalizedEmail, role, expiresAt, rawToken };
}

function revokeInvitation({ organizationId, invitationId, actingUserId }) {
  const info = db
    .prepare(
      `UPDATE organization_invitations SET revoked_at = datetime('now')
       WHERE id = ? AND organization_id = ? AND accepted_at IS NULL AND revoked_at IS NULL`
    )
    .run(invitationId, organizationId);
  if (info.changes === 0) throw httpError(404, "Invitation not found or already used.");
  logOrgAudit({ organizationId, actorUserId: actingUserId, action: "invitation_revoked", detail: `Invitation #${invitationId} revoked.` });
}

// Looked up purely by the (hashed) token — never by organizationId, since
// the accepting user doesn't know the org id until the token resolves it.
function findInvitationByToken(rawToken) {
  return db
    .prepare(
      `SELECT * FROM organization_invitations
       WHERE token_hash = ? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > datetime('now')`
    )
    .get(hashToken(rawToken));
}

function acceptInvitation({ rawToken, acceptingUser }) {
  const invitation = findInvitationByToken(rawToken);
  if (!invitation) throw httpError(400, "That invitation link is invalid, expired, or already used.");
  if (invitation.email !== acceptingUser.email.toLowerCase()) {
    throw httpError(403, "This invitation was sent to a different email address. Log in as that email, or ask for a new invitation.");
  }

  const givesManagementRole = invitation.role === "owner" || invitation.role === "admin";
  const existing = db
    .prepare(`SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ?`)
    .get(invitation.organization_id, acceptingUser.id);

  if (existing) {
    db.prepare(
      `UPDATE organization_members
       SET role = ?, status = 'active', invited_by = ?, invited_at = ?, accepted_at = datetime('now'), removed_at = NULL,
           mfa_grace_started_at = CASE WHEN ? THEN datetime('now') ELSE mfa_grace_started_at END
       WHERE id = ?`
    ).run(invitation.role, invitation.invited_by, invitation.created_at, givesManagementRole ? 1 : 0, existing.id);
  } else {
    db.prepare(
      `INSERT INTO organization_members
         (organization_id, user_id, role, status, invited_by, invited_at, accepted_at, mfa_grace_started_at)
       VALUES (?, ?, ?, 'active', ?, ?, datetime('now'), ?)`
    ).run(
      invitation.organization_id,
      acceptingUser.id,
      invitation.role,
      invitation.invited_by,
      invitation.created_at,
      givesManagementRole ? new Date().toISOString() : null
    );
  }

  db.prepare(`UPDATE organization_invitations SET accepted_at = datetime('now') WHERE id = ?`).run(invitation.id);
  logOrgAudit({
    organizationId: invitation.organization_id,
    actorUserId: acceptingUser.id,
    action: "invitation_accepted",
    detail: `${acceptingUser.email} joined as ${invitation.role}.`,
  });

  return getOrganization(invitation.organization_id);
}

// --- Role changes, suspend, remove ---------------------------------------

function changeMemberRole({ organizationId, targetUserId, newRole, actingUserId, actingMembership }) {
  requireEnterpriseOrg(organizationId);
  if (!ENTERPRISE_ROLES.includes(newRole) || newRole === "owner") {
    // 'owner' is never assigned through this path — only through
    // requestOwnershipTransfer's full consent flow.
    throw httpError(400, "Unknown role.");
  }
  const target = db.prepare(`SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ?`).get(organizationId, targetUserId);
  if (!target || target.status === "removed") throw httpError(404, "Member not found.");
  if (target.role === "owner") throw httpError(400, "The owner's role can only change via an ownership transfer.");
  if (newRole === "admin" && actingMembership.role !== "owner") {
    throw httpError(403, "Only the owner can grant the admin role.");
  }

  const wasManagement = target.role === "owner" || target.role === "admin";
  const isManagement = newRole === "admin";
  db.prepare(
    `UPDATE organization_members
     SET role = ?, mfa_grace_started_at = CASE WHEN ? AND NOT ? THEN datetime('now') ELSE mfa_grace_started_at END
     WHERE id = ?`
  ).run(newRole, isManagement ? 1 : 0, wasManagement ? 1 : 0, target.id);

  logOrgAudit({
    organizationId,
    actorUserId: actingUserId,
    action: "member_role_changed",
    detail: `Member #${targetUserId} role changed from ${target.role} to ${newRole}.`,
  });
}

function suspendMember({ organizationId, targetUserId, actingUserId }) {
  requireEnterpriseOrg(organizationId);
  const target = db.prepare(`SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ?`).get(organizationId, targetUserId);
  if (!target || target.status === "removed") throw httpError(404, "Member not found.");
  if (target.role === "owner") throw httpError(400, "The owner cannot be suspended.");
  db.prepare(`UPDATE organization_members SET status = 'suspended' WHERE id = ?`).run(target.id);
  logOrgAudit({ organizationId, actorUserId: actingUserId, action: "member_suspended", detail: `Member #${targetUserId} suspended.` });
}

function reactivateMember({ organizationId, targetUserId, actingUserId }) {
  requireEnterpriseOrg(organizationId);
  const target = db.prepare(`SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ? AND status = 'suspended'`).get(organizationId, targetUserId);
  if (!target) throw httpError(404, "No suspended member found.");
  db.prepare(`UPDATE organization_members SET status = 'active' WHERE id = ?`).run(target.id);
  logOrgAudit({ organizationId, actorUserId: actingUserId, action: "member_reactivated", detail: `Member #${targetUserId} reactivated.` });
}

// What an Owner/Admin sees before removing someone — "what they own,"
// with options to transfer or revoke. api_keys/oauth_apps/webhook
// endpoints are all real counts as of Phase 3/4.
function offboardingPreview({ organizationId, targetUserId }) {
  const ownedContracts = db
    .prepare(`SELECT COUNT(*) as n FROM contracts WHERE organization_id = ? AND owner_id = ?`)
    .get(organizationId, targetUserId).n;
  const apiKeys = db
    .prepare(`SELECT COUNT(*) as n FROM api_keys WHERE organization_id = ? AND created_by_user_id = ? AND revoked_at IS NULL`)
    .get(organizationId, targetUserId).n;
  const oauthApps = db
    .prepare(`SELECT COUNT(*) as n FROM oauth_apps WHERE organization_id = ? AND created_by_user_id = ? AND revoked_at IS NULL`)
    .get(organizationId, targetUserId).n;
  const webhookEndpoints = db
    .prepare(`SELECT COUNT(*) as n FROM webhook_endpoints WHERE organization_id = ? AND created_by_user_id = ?`)
    .get(organizationId, targetUserId).n;
  return {
    ownedContracts,
    apiKeys,
    webhookEndpoints,
    oauthApps,
  };
}

// Revokes everything a removed member personally created in this org
// that isn't plain contract ownership (handled separately, since
// contracts aren't deleted or reassigned just because their creator
// left — same "nothing about a contract's content changes when an
// account closes" principle already used for closed user accounts).
// transferToUserId is accepted for a future "hand these off instead of
// killing them" option but not implemented yet — every key/app/
// endpoint the removed member created is simply revoked/deleted, a
// safe default since an org that actually wants to keep using one can
// always mint a fresh one under the new owner. Deliberately queries
// webhook_endpoints directly by SQL rather than importing
// services/webhooks.js's own delete helper — that module already
// requires THIS one (for isEnterpriseOrg/logOrgAudit), so importing it
// back here would be a circular require.
function revokeDeveloperAssetsForMember({ organizationId, targetUserId, transferToUserId }) {
  const keys = db.prepare(`UPDATE api_keys SET revoked_at = datetime('now') WHERE organization_id = ? AND created_by_user_id = ? AND revoked_at IS NULL`).run(organizationId, targetUserId);
  const apps = db.prepare(`SELECT id FROM oauth_apps WHERE organization_id = ? AND created_by_user_id = ? AND revoked_at IS NULL`).all(organizationId, targetUserId);
  for (const app of apps) {
    db.prepare(`UPDATE oauth_apps SET revoked_at = datetime('now') WHERE id = ?`).run(app.id);
    db.prepare(`UPDATE oauth_refresh_tokens SET revoked_at = datetime('now'), revoked_reason = 'app_revoked' WHERE oauth_app_id = ? AND revoked_at IS NULL`).run(app.id);
  }
  const webhooks = db.prepare(`DELETE FROM webhook_endpoints WHERE organization_id = ? AND created_by_user_id = ?`).run(organizationId, targetUserId);
  return { apiKeysRevoked: keys.changes, webhooksRevoked: webhooks.changes, oauthAppsHandled: apps.length };
}

function removeMember({ organizationId, targetUserId, actingUserId, transferAssetsToUserId }) {
  requireEnterpriseOrg(organizationId);
  const target = db.prepare(`SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ?`).get(organizationId, targetUserId);
  if (!target || target.status === "removed") throw httpError(404, "Member not found.");
  if (target.role === "owner") throw httpError(400, "The owner can't be removed — transfer ownership first.");

  revokeDeveloperAssetsForMember({ organizationId, targetUserId, transferToUserId: transferAssetsToUserId });
  db.prepare(`UPDATE organization_members SET status = 'removed', removed_at = datetime('now') WHERE id = ?`).run(target.id);
  // "Ends all of that member's sessions" per the brief — a blunt
  // instrument (it signs them out of their whole Pact account, not just
  // this org's context, since sessions aren't org-scoped), but that's
  // what's specified: anything that had org-tied access shouldn't be
  // trusted to keep working silently.
  revokeAllForUser(targetUserId, "removed_from_org");

  logOrgAudit({ organizationId, actorUserId: actingUserId, action: "member_removed", detail: `Member #${targetUserId} removed.` });
}

// --- Ownership transfer ---------------------------------------------------

function pendingOwnershipTransferFor(organizationId) {
  return db
    .prepare(`SELECT * FROM ownership_transfers WHERE organization_id = ? AND status IN ('pending_acceptance', 'pending_cooldown') ORDER BY created_at DESC LIMIT 1`)
    .get(organizationId);
}

function requestOwnershipTransfer({ organizationId, fromUserId, toUserId }) {
  requireEnterpriseOrg(organizationId);
  if (fromUserId === toUserId) throw httpError(400, "Choose someone else to transfer ownership to.");
  if (pendingOwnershipTransferFor(organizationId)) throw httpError(409, "An ownership transfer is already pending for this organization.");
  const target = db.prepare(`SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ? AND status = 'active'`).get(organizationId, toUserId);
  if (!target) throw httpError(400, "The new owner must already be an active member of this organization.");

  const info = db
    .prepare(`INSERT INTO ownership_transfers (organization_id, from_user_id, to_user_id) VALUES (?, ?, ?)`)
    .run(organizationId, fromUserId, toUserId);

  const org = getOrganization(organizationId);
  const [fromUser, toUser] = [
    db.prepare(`SELECT email FROM users WHERE id = ?`).get(fromUserId),
    db.prepare(`SELECT email FROM users WHERE id = ?`).get(toUserId),
  ];
  if (mailerConfigured()) {
    const text = `A transfer of ownership for ${org.name} on Pact is pending your acceptance or awareness. If this wasn't expected, contact support immediately.`;
    if (fromUser) sendMail({ to: fromUser.email, subject: "Ownership transfer requested", text });
    if (toUser) sendMail({ to: toUser.email, subject: "You've been asked to accept ownership", text: `${text} Accept it from Settings > Team.` });
  }

  logOrgAudit({ organizationId, actorUserId: fromUserId, action: "ownership_transfer_requested", detail: `Requested transfer to member #${toUserId}.` });
  return db.prepare(`SELECT * FROM ownership_transfers WHERE id = ?`).get(info.lastInsertRowid);
}

function acceptOwnershipTransfer({ transferId, acceptingUserId }) {
  const transfer = db.prepare(`SELECT * FROM ownership_transfers WHERE id = ? AND status = 'pending_acceptance'`).get(transferId);
  if (!transfer) throw httpError(404, "No pending transfer found.");
  if (transfer.to_user_id !== acceptingUserId) throw httpError(403, "Only the proposed new owner can accept this transfer.");

  const completesAt = new Date(Date.now() + TRANSFER_COOLDOWN_MS).toISOString();
  db.prepare(`UPDATE ownership_transfers SET status = 'pending_cooldown', accepted_at = datetime('now'), completes_at = ? WHERE id = ?`).run(completesAt, transferId);

  const org = getOrganization(transfer.organization_id);
  const [fromUser, toUser] = [
    db.prepare(`SELECT email FROM users WHERE id = ?`).get(transfer.from_user_id),
    db.prepare(`SELECT email FROM users WHERE id = ?`).get(transfer.to_user_id),
  ];
  if (mailerConfigured()) {
    const text =
      `The ownership transfer for ${org.name} on Pact has been accepted and will take effect in 24 hours (at ${completesAt}), ` +
      "unless either party cancels it before then. If this wasn't expected, cancel it from Settings > Team and contact support.";
    if (fromUser) sendMail({ to: fromUser.email, subject: "Ownership transfer accepted — 24-hour notice", text });
    if (toUser) sendMail({ to: toUser.email, subject: "Ownership transfer accepted — 24-hour notice", text });
  }

  logOrgAudit({ organizationId: transfer.organization_id, actorUserId: acceptingUserId, action: "ownership_transfer_accepted", detail: `Transfer #${transferId} accepted; completes at ${completesAt}.` });
  return db.prepare(`SELECT * FROM ownership_transfers WHERE id = ?`).get(transferId);
}

function cancelOwnershipTransfer({ transferId, actingUserId }) {
  const transfer = db.prepare(`SELECT * FROM ownership_transfers WHERE id = ? AND status IN ('pending_acceptance', 'pending_cooldown')`).get(transferId);
  if (!transfer) throw httpError(404, "No pending transfer found.");
  if (actingUserId !== transfer.from_user_id && actingUserId !== transfer.to_user_id) {
    throw httpError(403, "Only one of the two parties to this transfer can cancel it.");
  }
  db.prepare(`UPDATE ownership_transfers SET status = 'canceled', canceled_at = datetime('now'), canceled_by = ? WHERE id = ?`).run(actingUserId, transferId);
  logOrgAudit({ organizationId: transfer.organization_id, actorUserId: actingUserId, action: "ownership_transfer_canceled", detail: `Transfer #${transferId} canceled.` });
}

// Finalizes any ownership transfer whose cooldown has elapsed. Called
// lazily (whenever an org is read) AND from a scheduled job
// (scripts/send-ownership-transfers.js) so it still completes even if
// nobody happens to load the org page right at the 24-hour mark.
function finalizeDueOwnershipTransfers() {
  const due = db.prepare(`SELECT * FROM ownership_transfers WHERE status = 'pending_cooldown' AND completes_at <= datetime('now')`).all();
  for (const transfer of due) {
    const newOwnerWasManagement = db
      .prepare(`SELECT role FROM organization_members WHERE organization_id = ? AND user_id = ?`)
      .get(transfer.organization_id, transfer.to_user_id);

    db.prepare(`UPDATE organizations SET owner_user_id = ? WHERE id = ?`).run(transfer.to_user_id, transfer.organization_id);
    db.prepare(`UPDATE organization_members SET role = 'admin' WHERE organization_id = ? AND user_id = ?`).run(transfer.organization_id, transfer.from_user_id);
    db.prepare(
      `UPDATE organization_members SET role = 'owner', mfa_grace_started_at = COALESCE(mfa_grace_started_at, datetime('now'))
       WHERE organization_id = ? AND user_id = ?`
    ).run(transfer.organization_id, transfer.to_user_id);
    db.prepare(`UPDATE ownership_transfers SET status = 'completed' WHERE id = ?`).run(transfer.id);

    const org = getOrganization(transfer.organization_id);
    const [fromUser, toUser] = [
      db.prepare(`SELECT email FROM users WHERE id = ?`).get(transfer.from_user_id),
      db.prepare(`SELECT email FROM users WHERE id = ?`).get(transfer.to_user_id),
    ];
    if (mailerConfigured()) {
      const text = `Ownership of ${org.name} on Pact has transferred.`;
      if (fromUser) sendMail({ to: fromUser.email, subject: "Ownership transfer complete", text });
      if (toUser) sendMail({ to: toUser.email, subject: "Ownership transfer complete", text });
    }
    logOrgAudit({ organizationId: transfer.organization_id, actorUserId: null, actorLabel: "system", action: "ownership_transfer_completed", detail: `Transfer #${transfer.id} completed.` });
    void newOwnerWasManagement;
  }
  return { finalized: due.length };
}

module.exports = {
  isEnterpriseOrg,
  requireEnterpriseOrg,
  allowedRolesFor,
  hasPermission,
  mfaRequirementStatus,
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
  revokeDeveloperAssetsForMember,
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
};
