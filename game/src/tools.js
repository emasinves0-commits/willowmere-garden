// tools.js — tool upgrades bought with coins; each one changes how a tool behaves on the beds.
// The Big Can waters a cross, the Compost Bin feeds neighbours, the Beehive doubles pollination.

export const TOOL_SHED_AT_A_GLANCE = "3 upgrades · Big Can £40 · Compost Bin £35 · Beehive £60";

export const TOOL_UPGRADES = [
  { id: "bigcan", name: "Big Watering Can", cost: 40, blurb: "waters a cross of 5 beds" },
  { id: "compostbin", name: "Compost Bin", cost: 35, blurb: "compost also feeds neighbours" },
  { id: "beehive", name: "Beehive", cost: 60, blurb: "bees pollinate twice as often" },
];

/** The upgrade with this id, or null. */
export function toolById(id) {
  return TOOL_UPGRADES.find((t) => t.id === id) || null;
}

/** Beds a watering touches: one bed, or a cross of five with the Big Can. */
export function waterTargets(toolsOwned, col, row, cols, rows) {
  if (!toolsOwned.bigcan) return [[col, row]];
  return [[col, row], [col + 1, row], [col - 1, row], [col, row + 1], [col, row - 1]]
    .filter(([c, r]) => c >= 0 && c < cols && r >= 0 && r < rows);
}
