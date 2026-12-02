// crops.js — the twelve-crop catalogue: growth schedules, seasons, companions, heirloom quality.
// Every crop pays off on a different schedule, so what you plant today is a bet on the calendar.
// A well-tended harvest can be saved as heirloom seed: the next generation sells for more.

export const TWELVE_CROPS_AT_A_GLANCE = "12 crops · 72 growth stages (12 × 6) · 2–10 days · heirloom seed generations";

export const CROPS = [
  { id: "radish",     name: "Radish",     days: 2,  seedCost: 1, sell: 4,  yieldN: 2, thirst: 1, feed: 0,  favoured: "Spring", companion: "carrot",    colour: "#d94f6a", leaf: "#357a2c", shape: "root" },
  { id: "carrot",     name: "Carrot",     days: 3,  seedCost: 2, sell: 6,  yieldN: 2, thirst: 1, feed: 1,  favoured: "Spring", companion: "radish",    colour: "#e07b2a", leaf: "#3f9427", shape: "root" },
  { id: "onion",      name: "Onion",      days: 4,  seedCost: 2, sell: 7,  yieldN: 2, thirst: 1, feed: 0,  favoured: "Spring", companion: "cabbage",   colour: "#c9a86a", leaf: "#4c8a3a", shape: "bulb" },
  { id: "cabbage",    name: "Cabbage",    days: 5,  seedCost: 3, sell: 10, yieldN: 2, thirst: 2, feed: 2,  favoured: "Autumn", companion: "onion",     colour: "#7fb069", leaf: "#3e7d32", shape: "head" },
  { id: "wheat",      name: "Wheat",      days: 4,  seedCost: 2, sell: 7,  yieldN: 3, thirst: 1, feed: 1,  favoured: "Summer", companion: "lavender",  colour: "#d9a441", leaf: "#9c8426", shape: "grain" },
  { id: "bean",       name: "Bean",       days: 5,  seedCost: 2, sell: 9,  yieldN: 3, thirst: 1, feed: -2, favoured: "Summer", companion: "tomato",    colour: "#5da85f", leaf: "#2f7d33", shape: "vine" },
  { id: "tomato",     name: "Tomato",     days: 6,  seedCost: 3, sell: 12, yieldN: 3, thirst: 2, feed: 2,  favoured: "Summer", companion: "lavender",  colour: "#c93a2e", leaf: "#2a6620", shape: "fruit" },
  { id: "lavender",   name: "Lavender",   days: 6,  seedCost: 3, sell: 14, yieldN: 2, thirst: 1, feed: -1, favoured: "Summer", companion: "tomato",    colour: "#8b6cc9", leaf: "#5f7f57", shape: "spike" },
  { id: "sunflower",  name: "Sunflower",  days: 7,  seedCost: 3, sell: 16, yieldN: 2, thirst: 2, feed: 2,  favoured: "Summer", companion: "bean",      colour: "#f2b705", leaf: "#3a7d2c", shape: "flower" },
  { id: "strawberry", name: "Strawberry", days: 7,  seedCost: 4, sell: 18, yieldN: 4, thirst: 2, feed: 2,  favoured: "Spring", companion: "lavender",  colour: "#e0445e", leaf: "#2c7527", shape: "berry" },
  { id: "melon",      name: "Melon",      days: 9,  seedCost: 5, sell: 26, yieldN: 2, thirst: 2, feed: 3,  favoured: "Summer", companion: "sunflower", colour: "#8fce62", leaf: "#35702c", shape: "fruit" },
  { id: "pumpkin",    name: "Pumpkin",    days: 10, seedCost: 4, sell: 24, yieldN: 2, thirst: 2, feed: 3,  favoured: "Autumn", companion: "wheat",     colour: "#e08a1e", leaf: "#35702c", shape: "fruit" },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Six growth stages; the renderer draws each stage as a different silhouette.
export const STAGES = ["seed", "sprout", "seedling", "budding", "mature", "ready"];

/** Stage index 0..5 for a plant that has grown `grown` day-steps toward `days`. */
export function stageOf(crop, grown) {
  if (grown <= 0) return 0;
  const frac = grown / crop.days;
  if (frac >= 1) return 5;
  if (frac >= 0.75) return 4;
  if (frac >= 0.5) return 3;
  if (frac >= 0.28) return 2;
  return 1;
}

/** Sell price of one harvested unit: in-season bonus, then heirloom generation bonus. */
export function sellPrice(crop, season, generation = 0) {
  const base = season === crop.favoured ? crop.sell * 1.5 : crop.sell;
  return Math.round(base * (1 + 0.25 * Math.min(generation, 3)));
}

/**
 * Heirloom quality 0..3 stars for a harvest, earned by the soil the crop grew in:
 * rich soil and steady moisture make seed worth saving for the next generation.
 */
export function heirloomStars(moisture, richness, sparkled) {
  let stars = 0;
  if (richness >= 4) stars += 1;
  if (moisture >= 3) stars += 1;
  if (sparkled && richness >= 3) stars += 1;
  return stars;
}
