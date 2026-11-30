const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const { isValidEinFormat, normalizeEin, getMembership, requireMembership, teamMemberLimit } = require("../services/organizations");
const { logAudit } = require("../services/signing");

router.use(express.json());
router.use(requireAuth);

function orgWithRole(org, userId) {
  const membership = getMembership(org.id, userId);
  const owner = db.prepare("SELECT tier FROM users WHERE id = ?").get(org.owner_user_id);
  const memberCount = db
    .prepare("SELECT COUNT(*) as n FROM organization_members WHERE organization_id = ?")
    .get(org.id).n;
  const limit = teamMemberLimit(owner ? owner.tier : "free");
  return {
    ...org,
    myRole: membership ? membership.role : null,
    memberCount,
    memberLimit: Number.isFinite(limit) ? limit : null, // null = unlimited; Infinity doesn't survive JSON
  };
}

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
  const members = db
    .prepare(
      `SELECT m.id, m.role, m.created_at, u.id as user_id, u.name, u.email
       FROM organization_members m JOIN users u ON u.id = m.user_id
       WHERE m.organization_id = ? ORDER BY m.created_at ASC`
    )
    .all(org.id);
  res.json({ organization: orgWithRole(org, req.user.id), members });
});

router.put("/:id", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner", "admin"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  const { name, ein, address, contactEmail, pointOfContact } = req.body || {};
  if (ein && !isValidEinFormat(ein)) {
    return res.status(400).json({ error: "EIN should look like 12-3456789." });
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
router.post("/:id/members", requireMfaForOrgAdmin, (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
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

router.put("/:id/members/:memberId", requireMfaForOrgAdmin, (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  const target = db
    .prepare("SELECT * FROM organization_members WHERE id = ? AND organization_id = ?")
    .get(req.params.memberId, org.id);
  if (!target) return res.status(404).json({ error: "Member not found." });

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
  res.json({ ok: true });
});

router.delete("/:id/members/:memberId", (req, res) => {
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.params.id);
  if (!org) return res.status(404).json({ error: "Organization not found." });
  try {
    requireMembership(org.id, req.user.id, ["owner", "admin"]);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
  const target = db
    .prepare("SELECT * FROM organization_members WHERE id = ? AND organization_id = ?")
    .get(req.params.memberId, org.id);
  if (!target) return res.status(404).json({ error: "Member not found." });

  if (target.role === "owner") {
    const otherOwners = db
      .prepare("SELECT COUNT(*) as n FROM organization_members WHERE organization_id = ? AND role = 'owner' AND id != ?")
      .get(org.id, target.id).n;
    if (otherOwners === 0) {
      return res.status(400).json({ error: "Can't remove the only owner — promote someone else first." });
    }
  }

  db.prepare("DELETE FROM organization_members WHERE id = ?").run(target.id);
  res.json({ ok: true });
});

module.exports = router;
