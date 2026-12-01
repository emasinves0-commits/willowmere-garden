// shots.js — screenshot scenes behind ?shot=cover|water|market|autumn.
// Each scene plays the real rules forward (plant, water, end days) so the frame
// is a garden the game itself grew — never a mock-up.
import { CROP_BY_ID } from "./crops.js";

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

/**
 * Stage a named screenshot scene in `world` and return the view hints
 * (tool, gardener bed, whether the can is pouring) for the frame.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === "water") {
    // Early Spring: first sowings, gardener mid-pour over a thirsty tomato bed.
    sow(world, 0, 0, "radish"); sow(world, 1, 0, "carrot"); sow(world, 2, 0, "wheat");
    sow(world, 0, 1, "tomato"); sow(world, 1, 1, "lavender"); sow(world, 2, 1, "strawberry");
    sow(world, 3, 1, "pumpkin"); sow(world, 4, 0, "radish"); sow(world, 5, 0, "carrot");
    growDays(world, 2);
    sow(world, 3, 0, "tomato"); sow(world, 4, 1, "wheat"); sow(world, 0, 2, "carrot");
    world.bedAt(0, 1).moisture = 0;
    return { tool: "water", bed: { col: 0, row: 1 }, watering: true, seed: "tomato" };
  }
  if (name === "market") {
    // Mid-Summer: a full basket, orders waiting, pumpkins swelling for autumn.
    world.seasonIndex = 1;
    const plan = [
      ["radish", 0, 0], ["carrot", 1, 0], ["wheat", 2, 0], ["tomato", 3, 0], ["lavender", 4, 0], ["strawberry", 5, 0], ["pumpkin", 6, 0], ["wheat", 7, 0],
      ["tomato", 0, 1], ["lavender", 1, 1], ["carrot", 2, 1], ["strawberry", 3, 1], ["pumpkin", 4, 1], ["radish", 5, 1], ["wheat", 6, 1], ["tomato", 7, 1],
      ["pumpkin", 0, 2], ["wheat", 1, 2], ["lavender", 2, 2], ["tomato", 3, 2], ["carrot", 4, 2], ["strawberry", 5, 2], ["radish", 6, 2], ["pumpkin", 7, 2],
    ];
    for (const [id, c, r] of plan) sow(world, c, r, id);
    growDays(world, 9);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 8; col++) world.harvest(col, row);
    world.sellBasket("radish");
    const replant = [
      ["pumpkin", 0, 0], ["tomato", 1, 0], ["wheat", 2, 0], ["lavender", 3, 0], ["carrot", 4, 0], ["strawberry", 5, 0], ["radish", 6, 0], ["pumpkin", 7, 0],
      ["tomato", 0, 1], ["lavender", 1, 1], ["wheat", 2, 1], ["pumpkin", 3, 1], ["strawberry", 4, 1], ["carrot", 5, 1], ["tomato", 6, 1], ["wheat", 7, 1],
      ["carrot", 0, 2], ["pumpkin", 1, 2], ["radish", 2, 2], ["tomato", 3, 2], ["lavender", 4, 2], ["wheat", 5, 2], ["strawberry", 6, 2], ["carrot", 7, 2],
      ["wheat", 0, 3], ["radish", 1, 3], ["lavender", 2, 3], ["carrot", 3, 3],
    ];
    for (const [id, c, r] of replant) sow(world, c, r, id);
    growDays(world, 4);
    sow(world, 4, 3, "tomato"); sow(world, 5, 3, "pumpkin"); sow(world, 6, 3, "radish"); sow(world, 7, 3, "wheat");
    return { tool: "harvest", bed: { col: 2, row: 1 }, watering: false, seed: "pumpkin" };
  }
  if (name === "autumn") {
    // Autumn: pumpkins ready, wheat gold, the calendar nearly full.
    world.seasonIndex = 2;
    const plan = [
      ["pumpkin", 0, 0], ["wheat", 1, 0], ["pumpkin", 2, 0], ["carrot", 3, 0], ["lavender", 4, 0], ["pumpkin", 5, 0], ["wheat", 6, 0], ["tomato", 7, 0],
      ["wheat", 0, 1], ["pumpkin", 1, 1], ["strawberry", 2, 1], ["pumpkin", 3, 1], ["radish", 4, 1], ["carrot", 5, 1], ["pumpkin", 6, 1], ["lavender", 7, 1],
      ["carrot", 0, 2], ["radish", 1, 2], ["wheat", 2, 2], ["lavender", 3, 2], ["strawberry", 4, 2], ["tomato", 5, 2], ["carrot", 6, 2], ["wheat", 7, 2],
    ];
    for (const [id, c, r] of plan) sow(world, c, r, id);
    growDays(world, 12);
    sow(world, 0, 3, "radish"); sow(world, 1, 3, "carrot"); sow(world, 2, 3, "wheat");
    sow(world, 3, 3, "pumpkin"); sow(world, 4, 3, "lavender"); sow(world, 5, 3, "tomato");
    growDays(world, 2);
    world.harvest(0, 0); world.harvest(2, 0); world.harvest(1, 1); world.harvest(4, 2);
    world.day = 24;
    return { tool: "harvest", bed: { col: 2, row: 0 }, watering: false, seed: "pumpkin" };
  }
  // cover: late Spring, every crop at a different stage, basket filling, orders live.
  const early = [
    ["pumpkin", 0, 0], ["strawberry", 1, 0], ["lavender", 2, 0], ["tomato", 3, 0], ["wheat", 4, 0], ["carrot", 5, 0], ["radish", 6, 0], ["tomato", 7, 0],
    ["lavender", 0, 1], ["tomato", 1, 1], ["strawberry", 2, 1], ["pumpkin", 3, 1], ["carrot", 4, 1], ["wheat", 5, 1], ["lavender", 6, 1], ["radish", 7, 1],
  ];
  for (const [id, c, r] of early) sow(world, c, r, id);
  growDays(world, 5);
  sow(world, 0, 2, "radish"); sow(world, 1, 2, "carrot"); sow(world, 2, 2, "wheat"); sow(world, 3, 2, "tomato");
  sow(world, 4, 2, "lavender"); sow(world, 5, 2, "strawberry"); sow(world, 6, 2, "pumpkin"); sow(world, 7, 2, "radish");
  growDays(world, 2);
  sow(world, 0, 3, "carrot"); sow(world, 1, 3, "radish"); sow(world, 2, 3, "tomato"); sow(world, 3, 3, "wheat");
  sow(world, 4, 3, "lavender"); sow(world, 5, 3, "pumpkin"); sow(world, 6, 3, "strawberry"); sow(world, 7, 3, "carrot");
  sow(world, 0, 4, "wheat"); sow(world, 1, 4, "lavender"); sow(world, 2, 4, "radish"); sow(world, 3, 4, "strawberry");
  world.harvest(6, 0); world.harvest(7, 1);
  world.bedAt(3, 0).moisture = 1;
  world.seeds = { radish: 3, carrot: 2, wheat: 3, tomato: 2, lavender: 1, strawberry: 2, pumpkin: 1 };
  return { tool: "water", bed: { col: 3, row: 0 }, watering: true, seed: "tomato" };
}

export { CROP_BY_ID };
