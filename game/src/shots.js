// shots.js — screenshot scenes behind ?shot=cover|market|autumn|finale.
// Each scene plays the real rules forward (plant, water, end days, harvest, sell, save seed)
// so the frame is a garden the game itself grew — never a mock-up. The four frames tell one
// growth story: spring sprouts, summer harvest, autumn pumpkins, the festival ledger.
import { CROP_BY_ID } from "./crops.js";
import { COLS, ROWS } from "./world.js";

const PLAN = ["radish", "carrot", "onion", "cabbage", "wheat", "bean", "tomato", "lavender", "sunflower", "strawberry", "melon", "pumpkin"];

/** Sow a bed and water it twice, the way a player would. */
function sow(world, col, row, cropId) {
  world.seeds[cropId] = Math.max(world.seeds[cropId] || 0, 1);
  world.plant(col, row, cropId);
  world.water(col, row);
  world.water(col, row);
}

function tendAll(world) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const bed = world.bedAt(col, row);
      if (bed.crop && bed.moisture < 3) world.water(col, row);
      if (bed.crop && bed.richness < 3) world.feed(col, row);
    }
  }
}

/** Grow the staged garden `days` nights, tending it each morning. */
function growDays(world, days) {
  for (let i = 0; i < days; i++) {
    tendAll(world);
    world.endDay();
    if (world.seasonOver) world.nextSeason();
  }
}

/** Plant every empty bed, cycling the twelve crops so companions sit next door. */
function plantAll(world, offset = 0) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (!world.bedAt(col, row).crop) sow(world, col, row, PLAN[(col + row * 5 + offset) % PLAN.length]);
    }
  }
}

/** Harvest up to `max` beds that are truly READY, wherever they stand. */
function harvestReady(world, max) {
  let done = 0;
  for (let row = 0; row < ROWS && done < max; row++) {
    for (let col = 0; col < COLS && done < max; col++) {
      const bed = world.bedAt(col, row);
      if (bed.crop && bed.grown >= CROP_BY_ID[bed.crop].days) {
        world.harvest(col, row);
        done += 1;
      }
    }
  }
  return done;
}

/** Sell every basket line, regulars first — festival progress the honest way. */
function sellAll(world) {
  for (const id of Object.keys(world.basket)) {
    if (world.basket[id] > 0) world.sellBasket(id, true);
  }
}

/**
 * Stage a named screenshot scene in `world` and return the view hints
 * (tool, gardener bed, whether the can is pouring) for the frame.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === "market") {
    // Summer, Day 9: sunflowers tower, the basket is full, regulars are buying,
    // the gardener gathers a ripe tomato under a heatwave sky.
    world.seasonIndex = 1;
    plantAll(world, 0);
    growDays(world, 6);
    harvestReady(world, 6);
    sellAll(world);
    plantAll(world, 4);
    growDays(world, 3);
    harvestReady(world, 3);
    world.saveHeirloomSeed("tomato");
    plantAll(world, 9);
    growDays(world, 1); // fresh sowings break ground as sprouts
    for (const id of Object.keys(world.seeds)) if (world.seeds[id] <= 0) world.buySeed(id);
    world.toolsOwned.bigcan = true;
    world.weather = "sun";
    return { tool: "harvest", bed: { col: 2, row: 2 }, watering: false, seed: "sunflower" };
  }
  if (name === "autumn") {
    // Autumn, Day 11: pumpkins swell orange, cabbage heads close, wheat stands gold,
    // the Pumpkin Fair is three days away and nearly won.
    world.seasonIndex = 2;
    const autumnPlan = ["pumpkin", "cabbage", "wheat", "pumpkin", "onion", "cabbage"];
    for (let row = 0; row < 2; row++) for (let col = 0; col < COLS; col++) sow(world, col, row, autumnPlan[(col + row * 2) % 6]);
    growDays(world, 6);
    plantAll(world, 7);
    growDays(world, 4);
    harvestReady(world, 5);
    // sell the wheat and onions toward the fair; keep pumpkins in the basket for the frame
    if (world.basket.wheat > 0) world.sellBasket("wheat", true);
    if (world.basket.onion > 0) world.sellBasket("onion", true);
    if (world.basket.cabbage > 0) world.sellBasket("cabbage", true);
    plantAll(world, 2);
    world.weather = "cloud";
    return { tool: "feed", bed: { col: 3, row: 2 }, watering: false, seed: "pumpkin" };
  }
  if (name === "finale") {
    // Day 14 closes: the Autumn Pumpkin Fair ledger over the harvest garden — Champion.
    world.seasonIndex = 2;
    plantAll(world, 1);
    growDays(world, 6);
    for (let k = 0; k < 2; k++) {
      harvestReady(world, 8);
      sellAll(world);
      plantAll(world, k + 3);
      growDays(world, 2);
    }
    harvestReady(world, 8);
    sellAll(world);
    plantAll(world, 5);
    growDays(world, 1);
    world.day = 14;
    world.seasonOver = true;
    if (world.deliveredTotal >= world.festival.goal && !world.festivalWon) {
      world.festivalWon = true;
      world.coins += world.festival.prize;
      world.earned += world.festival.prize;
    }
    world.weather = "sun";
    return { tool: "harvest", bed: { col: 2, row: 1 }, watering: false, seed: "pumpkin", finale: true };
  }
  // cover: Spring, Day 9 — a growth staircase the eye can climb: glasshouse beds READY,
  // then mature, budding, and fresh sprouts at the front, gardener mid-pour.
  for (let col = 0; col < COLS; col++) sow(world, col, 0, PLAN[(col * 2 + 1) % PLAN.length]);
  growDays(world, 4);
  for (let col = 0; col < COLS; col++) sow(world, col, 1, PLAN[(col * 2 + 4) % PLAN.length]);
  growDays(world, 2);
  for (let col = 0; col < COLS; col++) sow(world, col, 2, PLAN[(col * 2 + 7) % PLAN.length]);
  growDays(world, 1);
  for (let col = 0; col < COLS; col++) sow(world, col, 3, PLAN[(col * 2 + 10) % PLAN.length]);
  harvestReady(world, 3);
  // save one heirloom seed from whatever ripened first, sell one line toward the
  // festival, and leave the rest in the basket so the harvest inventory shows
  const ripe = Object.keys(world.basket).find((id) => world.basket[id] > 0);
  if (ripe) world.saveHeirloomSeed(ripe);
  const sellable = Object.keys(world.basket).find((id) => world.basket[id] > 1);
  if (sellable) world.sellBasket(sellable, true);
  plantAll(world, 6);
  growDays(world, 1); // replanted beds break ground as sprouts, never bare seed dots
  world.bedAt(2, 3).moisture = 1;
  world.weather = "sun";
  world.seeds = { radish: 3, carrot: 2, onion: 2, cabbage: 1, wheat: 2, bean: 2, tomato: 2, lavender: 1, sunflower: 1, strawberry: 1, melon: 1, pumpkin: 1 };
  return { tool: "water", bed: { col: 4, row: 3 }, watering: true, seed: "tomato" };
}

export { CROP_BY_ID };
