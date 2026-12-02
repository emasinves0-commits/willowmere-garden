// world.js — the garden's rules: 24 big beds, a glasshouse row, soil that remembers, pollinators,
// heirloom seed generations and the day cycle. Quests live in quests.js, tools in tools.js,
// prices in market.js. Water and soil richness carry between days, so yesterday's choices
// shape today's growth.
import { CROPS, CROP_BY_ID, stageOf, heirloomStars } from "./crops.js";
import { SEASON_DAYS, SEASONS, SEASON_FESTIVALS, rollWeather, weatherMoistureShift } from "./seasons.js";
import { Market, moonMarketMultiplier } from "./market.js";
import { QUEST_CHAIN, questAt, questAccepts } from "./quests.js";
import { TOOL_UPGRADES, toolById, waterTargets } from "./tools.js";

export const COLS = 6;
export const ROWS = 4;
export const BED_COUNT = COLS * ROWS;
export const MAX_MOISTURE = 5;
export const MAX_RICHNESS = 5;
export const GLASSHOUSE_ROW = 0; // the top row grows under glass: frost-proof, one step faster

export const WORLD_AT_A_GLANCE =
  "24 beds · glasshouse row (frost-proof, faster, thirstier) · soil memory · pollinator bees · heirloom seeds";

export { QUEST_CHAIN, TOOL_UPGRADES };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = 7) {
    this.rand = mulberry(seed);
    this.reset();
  }

  reset() {
    this.seasonIndex = 0;
    this.day = 1;
    this.coins = 30;
    this.earned = 0;
    this.harvestedTotal = 0;
    this.deliveredTotal = 0; // crops sold or delivered this season, toward the festival
    this.festivalWon = false;
    this.seeds = { radish: 4, carrot: 3, onion: 2, wheat: 2, bean: 2, tomato: 2, lavender: 1, strawberry: 1 };
    this.generations = {}; // cropId -> heirloom generation of the seed in the tin (0 = shop seed)
    this.basket = {};
    for (const c of CROPS) { this.basket[c.id] = 0; this.generations[c.id] = 0; }
    this.beds = [];
    for (let i = 0; i < BED_COUNT; i++) {
      this.beds.push({ crop: null, grown: 0, moisture: 2, richness: 3, generation: 0, sparkle: 0, pollinated: false, wateredToday: false });
    }
    this.market = new Market(this.rand);
    this.weather = rollWeather(this.rand, this.season);
    this.forecast = [rollWeather(this.rand, this.season), rollWeather(this.rand, this.season), rollWeather(this.rand, this.season)];
    this.questIndex = 0;
    this.questProgress = 0;
    this.heirloomSaved = 0;
    this.toolsOwned = {};
    this.log = ["Spring dawns over Willowmere. Twenty-four beds are raked and ready."];
    this.seasonOver = false;
    this.lastNight = [];
    this.pollinatorVisits = [];
  }

  get season() { return SEASONS[this.seasonIndex % SEASONS.length]; }
  get festival() { return SEASON_FESTIVALS[this.season]; }
  get quest() { return questAt(this.questIndex); }

  bedAt(col, row) { return this.beds[row * COLS + col]; }
  isGlasshouse(row) { return row === GLASSHOUSE_ROW; }

  neighbours(col, row) {
    const out = [];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = col + dc, r = row + dr;
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) out.push(this.bedAt(c, r));
    }
    return out;
  }

  /** Plant a seed in an empty bed; the bed remembers the seed's heirloom generation. */
  plant(col, row, cropId) {
    const bed = this.bedAt(col, row);
    if (bed.crop) return "That bed is already growing something.";
    if ((this.seeds[cropId] || 0) <= 0) return `No ${CROP_BY_ID[cropId].name} seeds left — buy more from the seed tin.`;
    this.seeds[cropId] -= 1;
    bed.crop = cropId;
    bed.grown = 0;
    bed.generation = this.generations[cropId] || 0;
    bed.pollinated = false;
    bed.sparkle = 1;
    return `${CROP_BY_ID[cropId].name} sown. Water it, and it will sprout by morning.`;
  }

  /** Water with the can: +2 moisture on the bed (a cross of five with the Big Can). */
  water(col, row) {
    const targets = waterTargets(this.toolsOwned, col, row, COLS, ROWS);
    let soaked = true;
    for (const [c, r] of targets) {
      const bed = this.bedAt(c, r);
      if (bed.moisture < MAX_MOISTURE) soaked = false;
      bed.moisture = Math.min(MAX_MOISTURE, bed.moisture + 2);
      bed.wateredToday = true;
    }
    if (soaked) return "That soil is already soaking.";
    return this.bedAt(col, row).crop ? "Watered. The leaves perk up at once." : "Watered. Damp soil is ready for seeds.";
  }

  /** Fork compost into a bed: +2 richness (neighbours gain +1 with the Compost Bin). */
  feed(col, row) {
    const bed = this.bedAt(col, row);
    if (bed.richness >= MAX_RICHNESS) return "That soil is already rich and dark.";
    bed.richness = Math.min(MAX_RICHNESS, bed.richness + 2);
    if (this.toolsOwned.compostbin) {
      for (const n of this.neighbours(col, row)) n.richness = Math.min(MAX_RICHNESS, n.richness + 1);
    }
    return "Compost forked in. Rich soil grows crops a step faster.";
  }

  /** Harvest a READY crop into the basket; fine soil earns heirloom stars for seed saving. */
  harvest(col, row) {
    const bed = this.bedAt(col, row);
    if (!bed.crop) return "Nothing is growing in that bed.";
    const crop = CROP_BY_ID[bed.crop];
    if (bed.grown < crop.days) return `${crop.name} is still at the ${["seed", "sprout", "seedling", "budding", "mature"][stageOf(crop, bed.grown)]} stage — give it time.`;
    const stars = heirloomStars(bed.moisture, bed.richness, bed.sparkle > 0 || bed.pollinated);
    const bonus = bed.pollinated ? 1 : 0;
    const gathered = crop.yieldN + bonus + (bed.generation >= 2 ? 1 : 0);
    this.basket[crop.id] += gathered;
    this.harvestedTotal += gathered;
    bed.crop = null; bed.grown = 0; bed.pollinated = false; bed.sparkle = 0;
    bed.richness = Math.max(0, bed.richness - crop.feed);
    this.advanceQuest("harvest", gathered);
    const starText = stars ? ` ${"★".repeat(stars)} quality — save seed from the basket!` : "";
    return `Harvested ${gathered} × ${crop.name}.${starText}`;
  }

  /** Save one basket unit as heirloom seed: the tin's generation rises, future crops sell for more. */
  saveHeirloomSeed(cropId) {
    if ((this.basket[cropId] || 0) <= 0) return "No harvest in the basket to save seed from.";
    this.basket[cropId] -= 1;
    this.seeds[cropId] = (this.seeds[cropId] || 0) + 1;
    this.generations[cropId] = Math.min(3, (this.generations[cropId] || 0) + 1);
    this.heirloomSaved += 1;
    this.advanceQuest("heirloom", 1);
    return `Heirloom ${CROP_BY_ID[cropId].name} seed saved — generation ${this.generations[cropId]} now sells for more.`;
  }

  buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (this.coins < crop.seedCost) return `Not enough coins for ${crop.name} seed (£${crop.seedCost}).`;
    this.coins -= crop.seedCost;
    this.seeds[cropId] = (this.seeds[cropId] || 0) + 1;
    return `Bought ${crop.name} seed for £${crop.seedCost}.`;
  }

  /** Sell the whole basket line for a crop at today's price, or to its best regular. */
  sellBasket(cropId, toRegular = false) {
    const qty = this.basket[cropId] || 0;
    if (qty <= 0) return "Nothing of that crop in the basket.";
    const crop = CROP_BY_ID[cropId];
    const gen = this.generations[cropId] || 0;
    const regular = toRegular ? this.market.bestRegularFor(cropId) : null;
    const base = regular ? this.market.regularPrice(regular, crop, this.season, gen) : this.market.priceToday(crop, this.season, gen);
    const each = Math.round(base * moonMarketMultiplier(this.day, SEASON_DAYS));
    const total = each * qty;
    this.basket[cropId] = 0;
    this.coins += total;
    this.earned += total;
    this.deliveredTotal += qty;
    this.advanceQuest("earn", total);
    return regular
      ? `Sold ${qty} × ${crop.name} to ${regular.name} for £${total}.`
      : `Sold ${qty} × ${crop.name} at market for £${total}.`;
  }

  buyTool(toolId) {
    const tool = toolById(toolId);
    if (!tool || this.toolsOwned[toolId]) return "That tool is already in the shed.";
    if (this.coins < tool.cost) return `${tool.name} costs £${tool.cost} — the purse is short.`;
    this.coins -= tool.cost;
    this.toolsOwned[toolId] = true;
    return `${tool.name} bought: ${tool.blurb}.`;
  }

  /** Advance the quest chain when the matching deed happens; pay the reward on completion. */
  advanceQuest(kind, amount) {
    const q = this.quest;
    if (!questAccepts(q, kind)) return;
    this.questProgress += amount;
    if (this.questProgress >= q.need) {
      this.coins += q.reward;
      this.log.unshift(`Quest complete: ${q.name} (+£${q.reward}).`);
      this.questIndex += 1;
      this.questProgress = 0;
    }
  }

  /** Bees visit budding beds and mark them pollinated: +1 yield at harvest, sparkle tonight. */
  sendPollinators() {
    this.pollinatorVisits = [];
    const chances = this.toolsOwned.beehive ? 4 : 2;
    for (let i = 0; i < chances; i++) {
      const flowering = [];
      for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
        const bed = this.bedAt(col, row);
        if (bed.crop && stageOf(CROP_BY_ID[bed.crop], bed.grown) >= 3 && !bed.pollinated) flowering.push([col, row]);
      }
      if (!flowering.length) break;
      const [col, row] = flowering[Math.floor(this.rand() * flowering.length)];
      this.bedAt(col, row).pollinated = true;
      this.pollinatorVisits.push({ col, row });
    }
  }

  /** End the day: weather moves moisture, crops drink and grow, companions sparkle, bees work. */
  endDay() {
    if (this.seasonOver) return;
    this.lastNight = [];
    const shift = weatherMoistureShift(this.weather);
    this.sendPollinators();
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const bed = this.bedAt(col, row);
        const glass = this.isGlasshouse(row);
        if (!glass) bed.moisture = Math.max(0, Math.min(MAX_MOISTURE, bed.moisture + shift));
        if (!bed.crop) continue;
        const crop = CROP_BY_ID[bed.crop];
        if (this.weather === "frost" && !glass && bed.grown > 0 && bed.grown < crop.days) {
          this.lastNight.push(`Frost nipped the ${crop.name}.`);
          continue;
        }
        // glasshouse beds grow faster but drink deeper: the glass traps the day's warmth
        bed.moisture = Math.max(0, bed.moisture - crop.thirst - (glass ? 1 : 0));
        let step = 0;
        if (bed.moisture >= 1) step = 1;
        if (step && bed.richness >= 4) step += 1;
        if (step && this.season === crop.favoured) step += 1;
        if (step && glass) step += 1;
        const hasCompanion = this.neighbours(col, row).some((n) => n.crop === crop.companion);
        bed.sparkle = hasCompanion && step ? 1 : 0;
        if (hasCompanion && step && this.rand() < 0.4) step += 1;
        bed.grown = Math.min(crop.days, bed.grown + step);
        bed.wateredToday = false;
      }
    }
    this.day += 1;
    this.weather = this.forecast.shift() || rollWeather(this.rand, this.season);
    this.forecast.push(rollWeather(this.rand, this.season));
    this.market.rollPrices();
    if (this.day > SEASON_DAYS) {
      this.seasonOver = true;
      if (this.deliveredTotal >= this.festival.goal && !this.festivalWon) {
        this.festivalWon = true;
        this.coins += this.festival.prize;
        this.earned += this.festival.prize;
      }
    }
    this.log.unshift(`Day ${Math.min(this.day, SEASON_DAYS)} of ${this.season}: ${this.weather}.`);
    this.log = this.log.slice(0, 6);
  }

  /** Begin the next season: beds and soil carry over, the festival slate wipes clean. */
  nextSeason() {
    this.seasonIndex += 1;
    this.day = 1;
    this.deliveredTotal = 0;
    this.festivalWon = false;
    this.seasonOver = false;
    this.weather = rollWeather(this.rand, this.season);
    this.forecast = [rollWeather(this.rand, this.season), rollWeather(this.rand, this.season), rollWeather(this.rand, this.season)];
    this.log.unshift(`${this.season} begins. The ${this.festival.name} closes on day ${SEASON_DAYS}.`);
  }
}
