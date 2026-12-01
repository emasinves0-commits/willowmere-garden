// crops.js — the crop catalogue: growth schedules, prices, seasons and companion rules.
// Every crop pays off on a different schedule, so what you plant today is a bet on the calendar.

export const SEASON_DAYS = 28;
export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];

// favoured: the season whose sun the crop loves (grows 1 extra stage-step and sells +50%).
// thirst: moisture the crop drinks each night. feed: soil richness it uses up (negative = it feeds the soil).
// companion: crop id that, planted next door, gives this crop a growth sparkle (see world.js).
export const CROPS = [
  { id: "radish",     name: "Radish",     days: 2, seedCost: 1, sell: 4,  yieldN: 2, thirst: 1, feed: 0,  favoured: "Spring", companion: "carrot",   colour: "#d94f6a", leaf: "#4e9b47" },
  { id: "carrot",     name: "Carrot",     days: 3, seedCost: 2, sell: 6,  yieldN: 2, thirst: 1, feed: 1,  favoured: "Spring", companion: "radish",   colour: "#e07b2a", leaf: "#57a639" },
  { id: "wheat",      name: "Wheat",      days: 4, seedCost: 2, sell: 7,  yieldN: 3, thirst: 1, feed: 1,  favoured: "Summer", companion: "lavender", colour: "#d9a441", leaf: "#b7a13e" },
  { id: "tomato",     name: "Tomato",     days: 5, seedCost: 3, sell: 12, yieldN: 3, thirst: 2, feed: 2,  favoured: "Summer", companion: "lavender", colour: "#c93a2e", leaf: "#3e7d32" },
  { id: "lavender",   name: "Lavender",   days: 6, seedCost: 3, sell: 14, yieldN: 2, thirst: 1, feed: -1, favoured: "Summer", companion: "tomato",   colour: "#8b6cc9", leaf: "#7d9b76" },
  { id: "strawberry", name: "Strawberry", days: 7, seedCost: 4, sell: 18, yieldN: 4, thirst: 2, feed: 2,  favoured: "Spring", companion: "lavender", colour: "#e0445e", leaf: "#3f8f3a" },
  { id: "pumpkin",    name: "Pumpkin",    days: 8, seedCost: 4, sell: 24, yieldN: 2, thirst: 2, feed: 3,  favoured: "Autumn", companion: "wheat",    colour: "#e08a1e", leaf: "#4c8a3f" },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Growth stages every crop passes through; the renderer draws each stage differently.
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

/** Sell price of one harvested unit, with the in-season bonus. */
export function sellPrice(crop, season) {
  return season === crop.favoured ? Math.round(crop.sell * 1.5) : crop.sell;
}
