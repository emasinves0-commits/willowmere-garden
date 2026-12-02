// tools.js — the tool shed: five upgrades bought with coins, each one changing how a
// tool behaves on the beds. The Big Can waters a cross of five, the Compost Bin feeds
// neighbours, the Rain Barrel catches an extra drink from every rain, the Scarecrow
// keeps crows off the seed beds, and the Beehive doubles the pollinators' rounds.

export const TOOL_SHED_AT_A_GLANCE = "5 upgrades · Big Can £40 · Compost Bin £35 · Rain Barrel £30 · Scarecrow £45 · Beehive £60";

export const TOOL_UPGRADES = [
  { id: "bigcan",     name: "Big Watering Can", cost: 40, blurb: "waters a cross of 5 beds" },
  { id: "compostbin", name: "Compost Bin",      cost: 35, blurb: "compost also feeds neighbours +1" },
  { id: "rainbarrel", name: "Rain Barrel",      cost: 30, blurb: "rain gives every bed +1 extra moisture" },
  { id: "scarecrow",  name: "Scarecrow",        cost: 45, blurb: "crows never raid the seed beds" },
  { id: "beehive",    name: "Beehive",          cost: 60, blurb: "bees pollinate 4 beds a night, not 2" },
];

export const TOOL_SHED_TOTAL = TOOL_UPGRADES.reduce((sum, t) => sum + t.cost, 0);

/** The upgrade with this id, or null. */
export function toolById(id) {
  return TOOL_UPGRADES.find((t) => t.id === id) || null;
}

/**
 * The tool shed itself: which upgrades hang on its wall, what each one does to
 * water, compost, rain, crows and bees, and the shop rows the panel renders.
 * The world asks the shed; the shed never touches a bed directly.
 */
export class ToolShed {
  constructor() {
    this.owned = {}; // toolId -> true
  }

  has(id) {
    return !!this.owned[id];
  }

  /** Buy an upgrade with the purse. Returns { ok, message, spent }. */
  buy(id, coins) {
    const tool = toolById(id);
    if (!tool) return { ok: false, message: "No such tool in the shed.", spent: 0 };
    if (this.has(id)) return { ok: false, message: `${tool.name} is already in the shed.`, spent: 0 };
    if (coins < tool.cost) return { ok: false, message: `${tool.name} costs £${tool.cost} — the purse is short.`, spent: 0 };
    this.owned[id] = true;
    return { ok: true, message: `${tool.name} bought: ${tool.blurb}.`, spent: tool.cost };
  }

  /** Beds a watering touches: one bed, or a cross of five with the Big Can. */
  waterTargets(col, row, cols, rows) {
    if (!this.has("bigcan")) return [[col, row]];
    return [[col, row], [col + 1, row], [col - 1, row], [col, row + 1], [col, row - 1]]
      .filter(([c, r]) => c >= 0 && c < cols && r >= 0 && r < rows);
  }

  /** Extra richness a feeding gives each neighbour bed: +1 with the Compost Bin, else 0. */
  compostNeighbourBonus() {
    return this.has("compostbin") ? 1 : 0;
  }

  /** Extra moisture every outdoor bed drinks from a rainy night: +1 with the Rain Barrel. */
  rainBonus(weather) {
    return weather === "rain" && this.has("rainbarrel") ? 1 : 0;
  }

  /** Do crows dare raid the seed beds tonight? Never with a Scarecrow standing guard. */
  crowsDare() {
    return !this.has("scarecrow");
  }

  /** How many flowering beds the bees can pollinate each night: 4 with the Beehive, else 2. */
  pollinatorRounds() {
    return this.has("beehive") ? 4 : 2;
  }

  /** Shop rows for the panel: every upgrade, its price, and whether the purse can reach it. */
  shopRows(coins) {
    return TOOL_UPGRADES.map((tool) => ({
      id: tool.id,
      name: tool.name,
      blurb: tool.blurb,
      cost: tool.cost,
      owned: this.has(tool.id),
      affordable: coins >= tool.cost,
    }));
  }

  /** How many of the five upgrades are in the shed (0..5), for the season ledger. */
  ownedCount() {
    return TOOL_UPGRADES.filter((t) => this.has(t.id)).length;
  }
}
