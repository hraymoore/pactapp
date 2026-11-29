// Loads the packet definitions from server/data-static/packets.json —
// the single source of truth, so a new packet needs no code (per rule
// 4's "packets are defined in data" requirement). This module is a thin
// read layer: it never writes to the file. Packet *instances* (a user's
// actual progress through a packet) live in the packet_instances/
// packet_items tables instead — see routes/packets.js.
//
// Deliberately NOT under server/data/ — see forms-registry.js's comment
// on why (that path is Render's mounted persistent disk, which starts
// empty and never contains whatever was baked into the deployed image).
const fs = require("fs");
const path = require("path");

const PACKETS_PATH = path.join(__dirname, "..", "data-static", "packets.json");

function loadPacketDefs() {
  const raw = fs.readFileSync(PACKETS_PATH, "utf8");
  return JSON.parse(raw);
}

function getAllPacketDefs() {
  return loadPacketDefs();
}

function getPacketDefById(id) {
  return loadPacketDefs().find((p) => p.id === id) || null;
}

// Resolves each item's effective reference for a given state (2-letter
// code, or null/undefined if the user didn't supply one): refByState[state]
// takes priority over the item's flat ref. An item with refByState but no
// entry for this state (and no flat ref fallback) resolves to
// applicable: false — e.g. Texas has no state withholding form.
function resolveItemsForState(packetDef, state) {
  return packetDef.items.map((item) => {
    const stateRef = state && item.refByState ? item.refByState[state] : undefined;
    const effectiveRef = stateRef !== undefined ? stateRef : item.ref;
    const isStateDependent = !!item.refByState;
    const applicable = !isStateDependent || effectiveRef !== undefined;
    return {
      ...item,
      effectiveRef: applicable ? effectiveRef ?? null : null,
      applicable,
    };
  });
}

module.exports = { getAllPacketDefs, getPacketDefById, resolveItemsForState };
