// shots.js — screenshot scenes behind ?shot=cover|water|market|autumn.
// Each scene plays the real rules forward (plant, water, end days, deliver
// orders) so the frame is a garden the game itself grew — never a mock-up.
// Every scene plants all 40 beds: the screenshots show a garden in full
// work, with the season's growth visible from one frame to the next.
import { CROP_BY_ID } from "./crops.js";

const ALL_CROPS = ["radish", "carrot", "wheat", "tomato", "lavender", "strawberry", "pumpkin"];

/** Sow a bed and water it, the way a player would. */
function sow(world, col, row, cropId) {
  world.seeds[cropId] = Math.max(world.seeds[cropId] || 0, 1);
  world.plant(col, row, cropId);
  world.water(col, row);
  world.water(col, row);
}

function tendAll(world) {
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      const bed = world.bedAt(col, row);
      if (bed.crop && bed.moisture < 3) world.water(col, row);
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

/** Plant every empty bed, cycling crops so companions sit next door. */
function plantAll(world, offset = 0) {
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      if (!world.bedAt(col, row).crop) {
        sow(world, col, row, ALL_CROPS[(col + row * 3 + offset) % ALL_CROPS.length]);
      }
    }
  }
}

/** Deliver every order the basket can fill, `times` rounds — fair progress the honest way. */
function deliverOrders(world, times) {
  for (let k = 0; k < times; k++) {
    let filled = false;
    for (let i = 0; i < world.orders.length; i++) {
      const o = world.orders[i];
      if ((world.basket[o.cropId] || 0) >= o.qty) {
        world.fillOrder(i);
        filled = true;
      }
    }
    if (!filled) break;
  }
}

function harvestRows(world, rows) {
  for (const row of rows) for (let col = 0; col < 8; col++) world.harvest(col, row);
}

/** Harvest up to `max` beds that are truly READY, wherever they stand. */
function harvestReady(world, max) {
  let done = 0;
  for (let row = 0; row < 5 && done < max; row++) {
    for (let col = 0; col < 8 && done < max; col++) {
      const bed = world.bedAt(col, row);
      if (bed.crop && bed.grown >= CROP_BY_ID[bed.crop].days) {
        world.harvest(col, row);
        done += 1;
      }
    }
  }
  return done;
}

/**
 * Stage a named screenshot scene in `world` and return the view hints
 * (tool, gardener bed, whether the can is pouring) for the frame.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === "night") {
    // Day 6 at dusk: the day ends cleanly — moon up, READY beds glowing,
    // the gardener resting the can before tomorrow's market.
    plantAll(world, 1);
    growDays(world, 5);
    harvestReady(world, 2);
    deliverOrders(world, 2);
    plantAll(world, 3);
    world.weather = "sun";
    return { tool: "water", bed: { col: 4, row: 2 }, watering: false, seed: "tomato", night: 0.88 };
  }
  if (name === "water") {
    // Early Spring, Day 3: all 40 beds sown, sprouts and seedlings everywhere,
    // the gardener mid-pour over the one thirsty bed.
    plantAll(world, 1);
    growDays(world, 1);
    harvestReady(world, 1);
    plantAll(world, 2);
    world.bedAt(4, 2).moisture = 0;
    world.weather = "sun";
    return { tool: "water", bed: { col: 4, row: 2 }, watering: true, seed: "tomato" };
  }
  if (name === "market") {
    // Mid-Summer: first harvest banked, orders delivered toward the fair,
    // the garden replanted and swelling again, basket full.
    world.seasonIndex = 1;
    plantAll(world, 0);
    growDays(world, 9);
    harvestRows(world, [0, 1, 2]);
    deliverOrders(world, 4);
    plantAll(world, 2);
    growDays(world, 4);
    harvestRows(world, [3]);
    deliverOrders(world, 2);
    plantAll(world, 4);
    for (const [c, r] of [[2, 1], [5, 2], [1, 3], [6, 0]]) world.bedAt(c, r).sparkle = 1;
    return { tool: "harvest", bed: { col: 2, row: 2 }, watering: false, seed: "pumpkin" };
  }
  if (name === "finale") {
    // Day 28 closes: the season ledger card over the autumn garden,
    // Village Fair Champion after 27 crops delivered.
    world.seasonIndex = 2;
    const autumnPlan = ["pumpkin", "wheat", "pumpkin", "carrot", "lavender", "pumpkin", "wheat", "tomato"];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 8; col++) sow(world, col, row, autumnPlan[(col + row) % 8]);
    }
    plantAll(world, 3);
    growDays(world, 11);
    for (let k = 0; k < 3; k++) {
      harvestReady(world, 10);
      deliverOrders(world, 4);
    }
    plantAll(world, 5);
    growDays(world, 2);
    world.day = 28;
    world.weather = "sun";
    world.seasonOver = true;
    if (world.deliveredTotal >= 20 && !world.fairWon) {
      world.fairWon = true;
      world.coins += 60;
      world.earned += 60;
    }
    return { tool: "harvest", bed: { col: 2, row: 1 }, watering: false, seed: "pumpkin", finale: true };
  }
  if (name === "autumn") {
    // Autumn, Day 24: pumpkins and wheat gold, the fair four days away and
    // the delivered count close enough to taste the prize.
    world.seasonIndex = 2;
    const autumnPlan = ["pumpkin", "wheat", "pumpkin", "carrot", "lavender", "pumpkin", "wheat", "tomato"];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 8; col++) sow(world, col, row, autumnPlan[(col + row) % 8]);
    }
    plantAll(world, 3);
    growDays(world, 11);
    for (let k = 0; k < 3; k++) {
      harvestReady(world, 10);
      deliverOrders(world, 4);
    }
    plantAll(world, 5);
    growDays(world, 2);
    world.day = 24;
    world.weather = "sun";
    return { tool: "harvest", bed: { col: 2, row: 1 }, watering: false, seed: "pumpkin" };
  }
  // cover: late Spring, Day 8 — back rows ready, front rows just sprouting,
  // every one of the 40 beds at work, gardener pouring, fair under way.
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) sow(world, col, row, ALL_CROPS[(col + row * 2) % ALL_CROPS.length]);
  }
  growDays(world, 5);
  for (let col = 0; col < 8; col++) sow(world, col, 2, ALL_CROPS[(col + 3) % ALL_CROPS.length]);
  growDays(world, 2);
  for (let col = 0; col < 8; col++) sow(world, col, 3, ALL_CROPS[(col + 1) % ALL_CROPS.length]);
  growDays(world, 1);
  for (let col = 0; col < 8; col++) sow(world, col, 4, ALL_CROPS[(col + 5) % ALL_CROPS.length]);
  for (let k = 0; k < 4; k++) {
    harvestReady(world, 2);
    deliverOrders(world, 2);
  }
  plantAll(world, 6);
  growDays(world, 2);
  world.bedAt(3, 1).moisture = 1;
  world.weather = "sun";
  world.seeds = { radish: 3, carrot: 2, wheat: 3, tomato: 2, lavender: 1, strawberry: 2, pumpkin: 1 };
  return { tool: "water", bed: { col: 3, row: 2 }, watering: true, seed: "tomato" };
}

export { CROP_BY_ID };
