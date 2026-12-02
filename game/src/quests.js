// quests.js — the village quest chain: six jobs that pay coins and unlock in order.
// Each quest watches one kind of deed (harvest, earn, pollinated harvest, heirloom seed,
// delivered crops) and pays out the moment its tally is met, so the village always has
// a next job waiting and the player always has a reason to plant one more bed.

export const QUESTS_AT_A_GLANCE = "6 quests · harvest → earn → bees → heirloom → fair → master · £285 in rewards";

export const QUEST_CHAIN = [
  { id: "sprout",    name: "First Sprouts",   goal: "Harvest 4 crops",              deed: "harvest",    need: 4,   reward: 20 },
  { id: "stall",     name: "Market Stall",    goal: "Earn £120 from sales",         deed: "earn",       need: 120, reward: 35 },
  { id: "beefriend", name: "Bee Friend",      goal: "Harvest 3 bee-pollinated beds", deed: "pollinated", need: 3,   reward: 40 },
  { id: "heirloom",  name: "Heirloom Keeper", goal: "Save 3 heirloom seeds",        deed: "heirloom",   need: 3,   reward: 50 },
  { id: "fair",      name: "Fair Supplier",   goal: "Deliver 24 crops to buyers",   deed: "delivered",  need: 24,  reward: 60 },
  { id: "master",    name: "Master Gardener", goal: "Harvest 30 more crops",        deed: "harvest",    need: 30,  reward: 80 },
];

export const QUEST_TOTAL_REWARD = QUEST_CHAIN.reduce((sum, q) => sum + q.reward, 0);

/**
 * The running quest chain: which quest is active, how far its tally has climbed,
 * and a lifetime ledger of every deed, so the scoreboard can show finished work
 * as proudly as the job in hand.
 */
export class QuestChain {
  constructor() {
    this.index = 0;       // active quest in QUEST_CHAIN
    this.progress = 0;    // tally toward the active quest's need
    this.ledger = { harvest: 0, earn: 0, pollinated: 0, heirloom: 0, delivered: 0 };
    this.rewardsPaid = 0; // coins this chain has handed over so far
  }

  /** The active quest, or null when the whole chain is complete. */
  current() {
    return QUEST_CHAIN[this.index] || null;
  }

  /** How many quests are finished (0..6). */
  finishedCount() {
    return Math.min(this.index, QUEST_CHAIN.length);
  }

  /** Is the whole chain complete? */
  complete() {
    return this.index >= QUEST_CHAIN.length;
  }

  /**
   * Record a deed. Every deed lands in the lifetime ledger; the active quest
   * climbs only when the deed is the kind it watches. Returns a payout note
   * { quest, reward, next } when this deed finishes the active quest, else null.
   */
  advance(kind, amount) {
    if (kind in this.ledger) this.ledger[kind] += amount;
    const quest = this.current();
    if (!quest || quest.deed !== kind) return null;
    this.progress += amount;
    if (this.progress < quest.need) return null;
    this.rewardsPaid += quest.reward;
    this.index += 1;
    this.progress = 0;
    return { quest, reward: quest.reward, next: this.current() };
  }

  /** One-line status for the panel: active quest, goal, tally, reward. */
  statusText() {
    const quest = this.current();
    if (!quest) return `All ${QUEST_CHAIN.length} quests complete — £${this.rewardsPaid} earned. The village sings your praises.`;
    return `Quest ${this.index + 1}/${QUEST_CHAIN.length} — ${quest.name}: ${quest.goal} (${Math.min(this.progress, quest.need)}/${quest.need}) · reward £${quest.reward}`;
  }

  /**
   * Scoreboard rows for every quest in the chain: finished quests carry a tick
   * and their reward, the active quest carries its live tally, locked quests
   * show what waits. The panel renders these as the village job board.
   */
  scoreboard() {
    return QUEST_CHAIN.map((quest, i) => {
      if (i < this.index) return { name: quest.name, state: "done", detail: `✓ £${quest.reward}` };
      if (i === this.index) return { name: quest.name, state: "now", detail: `${Math.min(this.progress, quest.need)}/${quest.need} · £${quest.reward}` };
      return { name: quest.name, state: "locked", detail: `£${quest.reward}` };
    });
  }

  /** The lifetime deed ledger as one readable line for the season ledger card. */
  ledgerText() {
    const l = this.ledger;
    return `Harvested ${l.harvest} · Delivered ${l.delivered} · Bee-pollinated ${l.pollinated} · Heirloom seeds ${l.heirloom}`;
  }
}
