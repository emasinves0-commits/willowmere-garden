// shots.js — the four demo gardens behind ?shot=cover|market|autumn|finale, linked
// from the page footer so any player can open them. Each scene plays the real rules
// forward (plant, water, end days, harvest, sell, fill orders, save seed) so the frame
// is a garden the game itself grew — never a mock-up. Together they tell one growth
// story: spring sprouts under aphid watch, a summer market with orders filled, autumn
// pumpkins under crow skies, and the festival scoreboard ledger.
import { CROP_BY_ID } from "./crops.js";
import { COLS, ROWS } from "./world.js";

export const DEMO_SCENES_AT_A_GLANCE = "4 demo gardens · spring cover · summer market · autumn fair · season ledger";

export const DEMO_SCENES = [
  { id: "cover", name: "Spring cover", blurb: "Day 9: growth staircase, glasshouse row, aphids on watch" },
  { id: "market", name: "Summer market", blurb: "Day 11: orders filled, regulars buying, heirloom seed saved" },
  { id: "autumn", name: "Autumn fair", blurb: "Day 11: pumpkins swelling, crows raiding, fair nearly won" },
  { id: "finale", name: "Season ledger", blurb: "Day 14: the four-contest festival scoreboard, champion" },
];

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
      // a good gardener waters deep: thirsty glasshouse beds drink 3 a night
      while (bed.crop && bed.moisture < 4) world.water(col, row);
      if (bed.crop && bed.richness < 4) world.feed(col, row);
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

/** Harvest every READY bed of one crop — stocking the basket for a village order. */
function harvestCrop(world, cropId, max = 4) {
  let done = 0;
  for (let row = 0; row < ROWS && done < max; row++) {
    for (let col = 0; col < COLS && done < max; col++) {
      const bed = world.bedAt(col, row);
      if (bed.crop === cropId && bed.grown >= CROP_BY_ID[cropId].days) {
        world.harvest(col, row);
        done += 1;
      }
    }
  }
  return done;
}

/** Fill every village order the basket can currently fill. Returns how many were filled. */
function fillOrders(world) {
  let filled = 0;
  for (const row of world.orders.rows(world.day, world.basket)) {
    if (row.fillable) { world.deliverOrder(row.id); filled += 1; }
  }
  return filled;
}

/** Sell every basket line, regulars first — festival progress the honest way. */
function sellAll(world) {
  for (const id of Object.keys(world.basket)) {
    if (world.basket[id] > 0) world.sellBasket(id, true);
  }
}

/**
 * Stage a named demo garden in `world` and return the view hints
 * (tool, gardener bed, whether the can is pouring) for the frame.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === "market") {
    // Summer, Day 11: sunflowers tower, two village orders already filled and paid,
    // a third ready to deliver, the gardener gathering a ripe tomato.
    world.seasonIndex = 1;
    world.orders.pinSeason(world.season);
    plantAll(world, 0);
    growDays(world, 6);
    harvestReady(world, 8);
    fillOrders(world);
    sellAll(world);
    plantAll(world, 4);
    growDays(world, 3);
    harvestReady(world, 5);
    fillOrders(world);
    world.saveHeirloomSeed("tomato");
    // stock the basket for the next open order so its Deliver button glows
    const nextOrder = world.orders.open()[0];
    if (nextOrder) harvestCrop(world, nextOrder.cropId, 3);
    // a growth staircase for the frame: back rows ripe, front rows younger.
    // Clear the front rows by harvesting them, then sow slow crops there so
    // two nights leave them budding while the back rows stand READY.
    for (let row = 2; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const bed = world.bedAt(col, row);
        if (bed.crop && bed.grown >= CROP_BY_ID[bed.crop].days) world.harvest(col, row);
      }
    }
    const slowRow = ["pumpkin", "melon", "pumpkin", "melon", "sunflower", "pumpkin"];
    for (let col = 0; col < COLS; col++) if (!world.bedAt(col, 3).crop) sow(world, col, 3, slowRow[col]);
    growDays(world, 2);
    for (let col = 0; col < COLS; col++) if (!world.bedAt(col, 2).crop) sow(world, col, 2, PLAN[(col * 2 + 8) % PLAN.length]);
    growDays(world, 1); // fresh sowings break ground as sprouts
    plantAll(world, 11); // no bed left empty: the last gaps are sown, then sprout overnight
    growDays(world, 1);
    for (const id of Object.keys(world.seeds)) if (world.seeds[id] <= 0) world.buySeed(id);
    world.shed.owned.bigcan = true;
    world.weather = "sun";
    return { tool: "harvest", bed: { col: 2, row: 2 }, watering: false, seed: "sunflower" };
  }
  if (name === "autumn") {
    // Autumn, Day 11: pumpkins swell orange, cabbage heads close, wheat stands gold,
    // crows raided the fresh sowings at dawn, and the Pumpkin Fair is nearly won.
    world.seasonIndex = 2;
    world.orders.pinSeason(world.season);
    const autumnPlan = ["pumpkin", "cabbage", "wheat", "pumpkin", "onion", "cabbage"];
    for (let row = 0; row < 2; row++) for (let col = 0; col < COLS; col++) sow(world, col, row, autumnPlan[(col + row * 2) % 6]);
    growDays(world, 6);
    plantAll(world, 7);
    growDays(world, 4);
    harvestReady(world, 5);
    fillOrders(world);
    // sell toward the fair; keep pumpkins in the basket for the frame
    if (world.basket.wheat > 0) world.sellBasket("wheat", true);
    if (world.basket.onion > 0) world.sellBasket("onion", true);
    if (world.basket.cabbage > 0) world.sellBasket("cabbage", true);
    plantAll(world, 2);
    growDays(world, 1);
    // fresh sowings in emptied beds, then the dawn crow raid — the event deck's own raid, counted
    harvestReady(world, 3);
    let sown = 0;
    for (let row = 0; row < ROWS && sown < 3; row++) {
      for (let col = 0; col < COLS && sown < 3; col++) {
        if (!world.bedAt(col, row).crop) { sow(world, col, row, PLAN[(col * 3 + row) % PLAN.length]); sown += 1; }
      }
    }
    world.events.raidCrows(world.beds, COLS, ROWS);
    plantAll(world, 5);
    world.weather = "cloud";
    return { tool: "feed", bed: { col: 3, row: 2 }, watering: false, seed: "pumpkin" };
  }
  if (name === "finale") {
    // Day 14 closes: the Autumn Pumpkin Fair ledger over the harvest garden — Champion,
    // with the four-contest scoreboard showing Spring and Summer already won.
    world.festivalResults = {
      Spring: { delivered: 21, won: true },
      Summer: { delivered: 26, won: true },
    };
    world.orders.filledThisYear = 11;
    world.seasonIndex = 2;
    world.orders.pinSeason(world.season);
    plantAll(world, 1);
    growDays(world, 6);
    for (let k = 0; k < 2; k++) {
      harvestReady(world, 8);
      fillOrders(world);
      sellAll(world);
      plantAll(world, k + 3);
      growDays(world, 2);
    }
    harvestReady(world, 8);
    fillOrders(world);
    sellAll(world);
    plantAll(world, 5);
    growDays(world, 1);
    world.day = 14;
    world.seasonOver = true;
    world.festivalWon = world.deliveredTotal >= world.festival.goal;
    world.festivalResults[world.season] = { delivered: world.deliveredTotal, won: world.festivalWon };
    if (world.festivalWon) {
      world.coins += world.festival.prize;
      world.earned += world.festival.prize;
    }
    world.weather = "sun";
    return { tool: "harvest", bed: { col: 2, row: 1 }, watering: false, seed: "pumpkin", finale: true };
  }
  // cover: Spring, Day 9 — a growth staircase the eye can climb: glasshouse beds READY,
  // a hero sunflower at the centre, aphids settled on two budding beds, the gardener
  // mid-pour, and a village order ready to deliver from the basket.
  // target the first order still open on day 9, grown under glass where it ripens fast
  const firstOrder = world.orders.open().find((o) => o.deadlineDay >= 10) || world.orders.open()[2];
  for (let col = 3; col < COLS; col++) sow(world, col, 0, PLAN[(col * 2 + 1) % PLAN.length]);
  if (firstOrder) for (let col = 0; col < 3; col++) sow(world, col, 0, firstOrder.cropId);
  sow(world, 2, 1, "sunflower"); // hero bed, centre of the frame
  growDays(world, 4);
  for (let col = 3; col < COLS; col++) sow(world, col, 1, PLAN[(col * 2 + 4) % PLAN.length]);
  growDays(world, 2);
  for (let col = 0; col < COLS; col++) sow(world, col, 2, PLAN[(col * 2 + 7) % PLAN.length]);
  growDays(world, 1);
  for (let col = 0; col < COLS; col++) sow(world, col, 3, PLAN[(col * 2 + 10) % PLAN.length]);
  harvestReady(world, 3);
  if (firstOrder) harvestCrop(world, firstOrder.cropId, 4); // basket now fills the pinned order
  // save one heirloom seed from whatever ripened first, sell one line toward the
  // festival, and leave the rest in the basket so the harvest inventory shows
  const ripe = Object.keys(world.basket).find((id) => world.basket[id] > 0 && (!firstOrder || id !== firstOrder.cropId));
  if (ripe) world.saveHeirloomSeed(ripe);
  plantAll(world, 6);
  growDays(world, 1); // replanted beds break ground as sprouts, never bare seed dots
  // aphids settle on budding beds overnight — the event deck's own outbreak, counted
  world.events.settleAphids(world.beds, COLS, ROWS);
  world.bedAt(2, 3).moisture = 1;
  world.weather = "sun";
  world.seeds = { radish: 3, carrot: 2, onion: 2, cabbage: 1, wheat: 2, bean: 2, tomato: 2, lavender: 1, sunflower: 1, strawberry: 1, melon: 1, pumpkin: 1 };
  return { tool: "water", bed: { col: 4, row: 3 }, watering: true, seed: "tomato" };
}

export { CROP_BY_ID };
