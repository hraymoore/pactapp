const express = require("express");
const router = express.Router();
router.use(express.json());
const db = require("../db");
const { requireAuth, requireTier } = require("../middleware/auth");
const { getAllPacketDefs, getPacketDefById, resolveItemsForState } = require("../packets-registry");
const { getFormById } = require("../forms-registry");
const { isValidStateCode } = require("../us-states");

// Starter gets a small number of active packets at once; Everyday and
// above are unlimited, per the brief. Archiving a packet frees its slot.
const STARTER_ACTIVE_PACKET_LIMIT = 3;
const PAID_TIERS = ["starter", "everyday", "pro", "business"];

function itemDisplayMeta(item) {
  if (!item.applicable) return { name: item.label, officialUrl: null, templateName: null };
  if (item.type === "template") {
    const template = db.prepare("SELECT id, name, min_tier FROM templates WHERE name = ?").get(item.effectiveRef);
    return { name: item.label || item.effectiveRef, templateId: template ? template.id : null, templateMinTier: template ? template.min_tier : null, officialUrl: null };
  }
  if (item.type === "form") {
    const form = getFormById(item.effectiveRef);
    return { name: item.label || (form ? form.name : item.effectiveRef), officialUrl: form ? form.officialUrl : null, formAgency: form ? form.agency : null };
  }
  return { name: item.label, officialUrl: null };
}

// "Done" is deliberately a loose bucket across the brief's 5-stage
// checklist (not started/requested/received/signed/filed): once something
// has actually been requested of someone or received/signed/filed, it's no
// longer "missing," even though the finer-grained status is still tracked
// and shown.
const OPEN_STATUSES = new Set(["not_started", "requested"]);

router.get("/definitions", (req, res) => {
  const defs = getAllPacketDefs().map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    itemCount: p.items.length,
    requiredItemCount: p.items.filter((i) => i.required).length,
  }));
  res.json({ packets: defs });
});

router.get("/definitions/:id", (req, res) => {
  const def = getPacketDefById(req.params.id);
  if (!def) return res.status(404).json({ error: "Packet not found." });
  res.json({ packet: def });
});

router.get("/", requireAuth, (req, res) => {
  const { includeArchived } = req.query;
  const rows = db
    .prepare(
      `SELECT * FROM packet_instances WHERE user_id = ? ${includeArchived ? "" : "AND archived_at IS NULL"} ORDER BY created_at DESC`
    )
    .all(req.user.id);

  const instances = rows.map((row) => {
    const def = getPacketDefById(row.packet_def_id);
    const items = db.prepare("SELECT status FROM packet_items WHERE packet_instance_id = ?").all(row.id);
    const total = items.length;
    const done = items.filter((i) => !OPEN_STATUSES.has(i.status)).length;
    return {
      id: row.id,
      name: row.name,
      packetDefId: row.packet_def_id,
      packetDefName: def ? def.name : row.packet_def_id,
      state: row.state,
      createdAt: row.created_at,
      archivedAt: row.archived_at,
      progress: { done, total },
    };
  });
  res.json({ packets: instances });
});

router.post("/", requireAuth, requireTier(PAID_TIERS), (req, res) => {
  const { packetDefId, name, state } = req.body || {};
  const def = getPacketDefById(packetDefId);
  if (!def) return res.status(404).json({ error: "Packet not found." });
  if (!name || !name.trim()) return res.status(400).json({ error: "Give this packet a name." });
  if (state && !isValidStateCode(state)) return res.status(400).json({ error: "That's not a valid state." });

  if (req.user.tier === "starter") {
    const { count } = db
      .prepare("SELECT COUNT(*) as count FROM packet_instances WHERE user_id = ? AND archived_at IS NULL")
      .get(req.user.id);
    if (count >= STARTER_ACTIVE_PACKET_LIMIT) {
      return res.status(403).json({
        error: `Starter is limited to ${STARTER_ACTIVE_PACKET_LIMIT} active packets at a time. Archive one or upgrade to Everyday for unlimited packets.`,
        limit: STARTER_ACTIVE_PACKET_LIMIT,
      });
    }
  }

  const resolvedItems = resolveItemsForState(def, state || null);

  db.exec("BEGIN");
  try {
    const instanceInfo = db
      .prepare("INSERT INTO packet_instances (user_id, packet_def_id, name, state) VALUES (?, ?, ?, ?)")
      .run(req.user.id, def.id, name.trim(), state || null);
    const instanceId = instanceInfo.lastInsertRowid;

    const insertItem = db.prepare("INSERT INTO packet_items (packet_instance_id, item_key) VALUES (?, ?)");
    for (const item of resolvedItems) {
      if (item.applicable) insertItem.run(instanceId, item.id);
    }
    db.exec("COMMIT");
    res.status(201).json({ id: instanceId });
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
});

function loadOwnedInstance(req, res) {
  const row = db.prepare("SELECT * FROM packet_instances WHERE id = ?").get(req.params.id);
  if (!row || row.user_id !== req.user.id) {
    res.status(404).json({ error: "Packet not found." });
    return null;
  }
  return row;
}

router.get("/:id", requireAuth, (req, res) => {
  const instance = loadOwnedInstance(req, res);
  if (!instance) return;
  const def = getPacketDefById(instance.packet_def_id);
  if (!def) return res.status(404).json({ error: "This packet's definition no longer exists." });

  const resolvedItems = resolveItemsForState(def, instance.state);
  const statusRows = db.prepare("SELECT * FROM packet_items WHERE packet_instance_id = ?").all(instance.id);
  const statusByKey = new Map(statusRows.map((r) => [r.item_key, r]));

  const items = resolvedItems
    .filter((item) => item.applicable)
    .map((item) => {
      const statusRow = statusByKey.get(item.id);
      const meta = itemDisplayMeta(item);
      return {
        id: item.id,
        label: item.label || meta.name,
        type: item.type,
        hint: item.hint || null,
        required: !!item.required,
        status: statusRow ? statusRow.status : "not_started",
        contractId: statusRow ? statusRow.contract_id : null,
        ...meta,
      };
    });

  const missing = items.filter((i) => i.required && OPEN_STATUSES.has(i.status));
  const done = items.filter((i) => !OPEN_STATUSES.has(i.status)).length;

  res.json({
    packet: {
      id: instance.id,
      name: instance.name,
      packetDefId: instance.packet_def_id,
      packetDefName: def.name,
      packetDefDescription: def.description,
      state: instance.state,
      createdAt: instance.created_at,
      archivedAt: instance.archived_at,
      items,
      missing,
      progress: { done, total: items.length },
    },
  });
});

router.patch("/:id/items/:itemKey", requireAuth, (req, res) => {
  const instance = loadOwnedInstance(req, res);
  if (!instance) return;
  const { status, contractId } = req.body || {};
  const validStatuses = ["not_started", "requested", "received", "signed", "filed"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(", ")}.` });
  }
  const row = db
    .prepare("SELECT id FROM packet_items WHERE packet_instance_id = ? AND item_key = ?")
    .get(instance.id, req.params.itemKey);
  if (!row) return res.status(404).json({ error: "Packet item not found." });

  db.prepare("UPDATE packet_items SET status = ?, contract_id = ?, updated_at = datetime('now') WHERE id = ?").run(
    status,
    contractId || null,
    row.id
  );
  res.json({ ok: true });
});

router.delete("/:id", requireAuth, (req, res) => {
  const instance = loadOwnedInstance(req, res);
  if (!instance) return;
  db.prepare("UPDATE packet_instances SET archived_at = datetime('now') WHERE id = ?").run(instance.id);
  res.json({ ok: true });
});

module.exports = router;
