// quests.js — the three-step quest chain: sprout, stall, heirloom keeper.
// Each finished quest pays coins and unlocks the next, so the village always has a job for you.

export const QUEST_CHAIN_AT_A_GLANCE = "3 quests · harvest → earn → heirloom · £105 in rewards";

export const QUEST_CHAIN = [
  { id: "sprout", name: "First Sprouts", goal: "Harvest 4 crops", deed: "harvest", need: 4, reward: 20 },
  { id: "stall", name: "Market Stall", goal: "Earn £120 from sales", deed: "earn", need: 120, reward: 35 },
  { id: "heirloom", name: "Heirloom Keeper", goal: "Save 3 heirloom seeds", deed: "heirloom", need: 3, reward: 50 },
];

/** The quest at a chain index, or null when the chain is complete. */
export function questAt(index) {
  return QUEST_CHAIN[index] || null;
}

/** Does a deed ("harvest" | "earn" | "heirloom") advance this quest? */
export function questAccepts(quest, deed) {
  return !!quest && quest.deed === deed;
}

/** One-line quest status for the panel: name, goal, progress, reward. */
export function questStatusText(quest, progress) {
  if (!quest) return "All 3 quests complete. The village sings your praises.";
  return `${quest.name}: ${quest.goal} (${Math.min(progress, quest.need)}/${quest.need}) · reward £${quest.reward}`;
}
