// The Enterprise 6-role matrix, kept as data (seeded into role_permissions
// at boot) rather than hard-coded if/else chains, per the brief's own
// "keep roles in a data file/table so a role's permissions change without
// code" instruction. Only ever consulted for an Enterprise-tier org
// (owner's users.tier = 'business') — Everyday/Professional orgs keep
// using the original 3 roles (owner/admin/member) with no permission
// lookup at all, exactly as before this brief.
const db = require("../db");

// Every role gets `member:self` implicitly (can see their own membership,
// leave the org) — not listed per-role below since it's universal.
const ROLE_PERMISSIONS = {
  // Owner: everything. Exactly one per org.
  owner: [
    "billing:manage",
    "billing:view",
    "account:delete",
    "ownership:transfer",
    "members:manage",
    "members:manage_admins",
    "org_settings:manage",
    "developer_tools:manage_all",
    "audit:view",
    "audit:export",
    "sensitive:approve",
    "contracts:manage",
    "contracts:view",
  ],
  // Admin: members (not Owner), integrations, keys, webhooks, audit —
  // no billing, no ownership transfer, no account deletion. Table in the
  // brief doesn't grant Admin direct contract authorship either — that's
  // Contracts Manager's job; an Admin still sees shared contracts via
  // contracts:view like every other role does.
  admin: [
    "members:manage",
    "developer_tools:manage_all",
    "audit:view",
    "contracts:view",
  ],
  // Developer: own API keys/webhooks/OAuth apps, docs/usage — no member
  // management, no visibility into anyone else's keys.
  developer: [
    "developer_tools:manage_own",
    "contracts:view",
  ],
  // Contracts Manager: the actual contract-authoring role. No
  // integrations/keys of any kind.
  contracts_manager: [
    "contracts:manage",
    "contracts:view",
  ],
  // Billing: plan/invoices/payment methods only — explicitly no contract
  // content per the brief ("No contract content"), so contracts:view is
  // deliberately left off this role, unlike every other one.
  billing: [
    "billing:manage",
    "billing:view",
  ],
  // Viewer: read-only access to contracts shared with the org.
  viewer: [
    "contracts:view",
  ],
};

const ENTERPRISE_ROLES = Object.keys(ROLE_PERMISSIONS);

// Legacy roles from before this brief — Everyday/Professional orgs are
// never offered anything beyond these, and never get a permission-table
// lookup at all; their routes keep the original plain role === 'admin'/
// 'owner' checks untouched.
const LEGACY_ROLES = ["owner", "admin", "member"];

function seedRolePermissions() {
  const insert = db.prepare(`INSERT OR IGNORE INTO role_permissions (role, permission) VALUES (?, ?)`);
  for (const [role, permissions] of Object.entries(ROLE_PERMISSIONS)) {
    for (const permission of permissions) insert.run(role, permission);
  }
  // Rows for a permission that got removed from ROLE_PERMISSIONS above
  // (vs. ones just never granted) would otherwise linger forever — prune
  // anything not in the current map so this table never drifts from the
  // code that's supposed to be the real definition of "data-driven."
  const current = db.prepare(`SELECT role, permission FROM role_permissions`).all();
  const del = db.prepare(`DELETE FROM role_permissions WHERE role = ? AND permission = ?`);
  for (const row of current) {
    if (!ROLE_PERMISSIONS[row.role] || !ROLE_PERMISSIONS[row.role].includes(row.permission)) {
      del.run(row.role, row.permission);
    }
  }
}

function roleHasPermission(role, permission) {
  return !!db.prepare(`SELECT 1 FROM role_permissions WHERE role = ? AND permission = ?`).get(role, permission);
}

function permissionsForRole(role) {
  return db
    .prepare(`SELECT permission FROM role_permissions WHERE role = ?`)
    .all(role)
    .map((r) => r.permission);
}

module.exports = {
  ROLE_PERMISSIONS,
  ENTERPRISE_ROLES,
  LEGACY_ROLES,
  seedRolePermissions,
  roleHasPermission,
  permissionsForRole,
};
