// world.js — the garden's rules: beds, soil that remembers, weather, village orders, the day cycle.
// Water and soil richness carry between days, so yesterday's choices shape today's growth.
import { CROPS, CROP_BY_ID, SEASON_DAYS, SEASONS, stageOf, sellPrice } from "./crops.js";

export const COLS = 8;
export const ROWS = 5;
export const MAX_MOISTURE = 5;
export const MAX_RICHNESS = 5;
// The Village Fair closes every season on day 28: deliver FAIR_GOAL crops to
// village orders before then and the fair pays a champion's bonus. Every
// planting choice is therefore also a fair choice — sell now, or save the
// harvest for the village and the prize.
export const FAIR_GOAL = 20;
export const FAIR_BONUS = 60;

const VILLAGERS = [
  { who: "Mrs Hartley, the bakehouse", asks: ["wheat", "strawberry", "radish"] },
  { who: "Tom the shepherd", asks: ["carrot", "pumpkin", "wheat"] },
  { who: "The Crown Inn kitchen", asks: ["tomato", "carrot", "pumpkin"] },
  { who: "Miss Bell, the apothecary", asks: ["lavender", "strawberry", "tomato"] },
  { who: "The village school fair", asks: ["pumpkin", "strawberry", "radish"] },
];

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
    this.coins = 24;
    this.earned = 0;
    this.harvestedTotal = 0;
    this.ordersFilled = 0;
    this.deliveredTotal = 0;
    this.fairWon = false;
    this.seeds = { radish: 4, carrot: 3, wheat: 2, tomato: 2, lavender: 1, strawberry: 1, pumpkin: 1 };
    this.basket = {};
    for (const c of CROPS) this.basket[c.id] = 0;
    this.beds = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      this.beds.push({ crop: null, grown: 0, moisture: 2, richness: 3, wateredToday: false, sparkle: 0 });
    }
    this.weather = this.rollWeather();
    this.forecast = [this.rollWeather(), this.rollWeather(), this.rollWeather()];
    this.orders = [this.makeOrder()];
    let second = this.makeOrder();
    while (second.who === this.orders[0].who) second = this.makeOrder();
    this.orders.push(second);
    this.log = ["Spring dawns over Willowmere. The beds are raked and ready."];
    this.seasonOver = false;
    this.lastNight = [];
  }

  get season() { return SEASONS[this.seasonIndex % SEASONS.length]; }

  rollWeather() {
    const r = this.rand();
    if (this.season === "Winter") return r < 0.4 ? "frost" : r < 0.75 ? "rain" : "sun";
    return r < 0.3 ? "rain" : r < 0.42 ? "cloud" : "sun";
  }

  makeOrder() {
    const v = VILLAGERS[Math.floor(this.rand() * VILLAGERS.length)];
    const cropId = v.asks[Math.floor(this.rand() * v.asks.length)];
    const qty = 2 + Math.floor(this.rand() * 3);
    const crop = CROP_BY_ID[cropId];
    const pay = Math.round(qty * crop.sell * 1.6);
    return { who: v.who, cropId, qty, pay, dueIn: 3 + Math.floor(this.rand() * 4) };
  }

  bedAt(col, row) { return this.beds[row * COLS + col]; }

  neighbours(col, row) {
    const out = [];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = col + dc, r = row + dr;
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) out.push(this.bedAt(c, r));
    }
    return out;
  }

  /** Plant a seed in an empty bed. Returns a message for the hint line, or null. */
  plant(col, row, cropId) {
    const bed = this.bedAt(col, row);
    if (bed.crop) return "That bed is already growing something.";
    if ((this.seeds[cropId] || 0) <= 0) return `No ${CROP_BY_ID[cropId].name} seeds left — buy more from the seed tin.`;
    this.seeds[cropId] -= 1;
    bed.crop = cropId;
    bed.grown = 0;
    bed.sparkle = 1;
    return `${CROP_BY_ID[cropId].name} sown. Water it, and it will sprout by morning.`;
  }

  /** Water one bed with the can: +2 moisture, capped. */
  water(col, row) {
    const bed = this.bedAt(col, row);
    if (bed.moisture >= MAX_MOISTURE) return "That soil is already soaking.";
    bed.moisture = Math.min(MAX_MOISTURE, bed.moisture + 2);
    bed.wateredToday = true;
    return bed.crop ? "Watered. The leaves perk up at once." : "Watered. Damp soil is ready for seeds.";
  }

  /** Feed one bed with compost: +2 richness. */
  feed(col, row) {
    const bed = this.bedAt(col, row);
    if (bed.richness >= MAX_RICHNESS) return "That soil is already rich and dark.";
    bed.richness = Math.min(MAX_RICHNESS, bed.richness + 2);
    bed.sparkle = 1;
    return "Compost forked in. The soil smells sweet and earthy.";
  }

  /** Harvest a ready crop into the basket. */
  harvest(col, row) {
    const bed = this.bedAt(col, row);
    if (!bed.crop) return "Nothing planted there yet.";
    const crop = CROP_BY_ID[bed.crop];
    if (stageOf(crop, bed.grown) < 5) return `${crop.name} is not ready yet — give it more days.`;
    this.basket[crop.id] += crop.yieldN;
    this.harvestedTotal += crop.yieldN;
    bed.crop = null;
    bed.grown = 0;
    bed.sparkle = 1;
    return `Harvested ${crop.yieldN} × ${crop.name} into the basket.`;
  }

  buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (this.coins < crop.seedCost) return `Not enough coins for ${crop.name} seeds (£${crop.seedCost}).`;
    this.coins -= crop.seedCost;
    this.seeds[cropId] += 1;
    return `Bought ${crop.name} seeds for £${crop.seedCost}.`;
  }

  /**
   * Today's market factor for a crop: village prices drift day to day, so
   * when to sell is a choice alongside what to plant. Deterministic from
   * the calendar, so yesterday's price is knowable and the trend is honest.
   */
  priceFactor(cropId, dayOffset = 0) {
    const idx = CROPS.findIndex((c) => c.id === cropId);
    const h = Math.sin((this.day + dayOffset) * 12.9898 + idx * 78.233 + this.seasonIndex * 37.719) * 43758.5453;
    const frac = h - Math.floor(h);
    return 0.7 + frac * 0.7;
  }

  /** What one unit of this crop sells for today (or `dayOffset` days from today). */
  priceOf(crop, dayOffset = 0) {
    return Math.max(1, Math.round(sellPrice(crop, this.season) * this.priceFactor(crop.id, dayOffset)));
  }

  sellBasket(cropId) {
    const n = this.basket[cropId] || 0;
    if (n <= 0) return null;
    const crop = CROP_BY_ID[cropId];
    const gain = n * this.priceOf(crop);
    this.basket[cropId] = 0;
    this.coins += gain;
    this.earned += gain;
    return `Sold ${n} × ${crop.name} for £${gain}.`;
  }

  fillOrder(index) {
    const order = this.orders[index];
    if (!order) return null;
    if ((this.basket[order.cropId] || 0) < order.qty) {
      return `${order.who} needs ${order.qty} × ${CROP_BY_ID[order.cropId].name} — your basket holds ${this.basket[order.cropId] || 0}.`;
    }
    this.basket[order.cropId] -= order.qty;
    this.coins += order.pay;
    this.earned += order.pay;
    this.ordersFilled += 1;
    this.deliveredTotal += order.qty;
    const msg = `Delivered to ${order.who}: +£${order.pay}. The village smiles.`;
    this.orders[index] = this.makeOrder();
    return msg;
  }

  /**
   * End the day: weather lands, crops drink and grow, companions help, orders age.
   * Growth needs moisture > 0; rich soil and favoured seasons add a bonus step.
   */
  endDay() {
    const notes = [];
    const w = this.weather;
    if (w === "rain") {
      for (const b of this.beds) b.moisture = Math.min(MAX_MOISTURE, b.moisture + 2);
      notes.push("Rain drummed on the cottage roof all night — every bed is damp.");
    } else if (w === "frost") {
      notes.push("A frost silvered the hedgerows. Tender crops shivered.");
    } else if (w === "cloud") {
      notes.push("A grey, still night. The garden held its breath.");
    } else {
      notes.push("A clear night under a fat moon.");
    }
    let grew = 0, thirsty = 0, readyNow = 0;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const bed = this.bedAt(col, row);
        bed.wateredToday = false;
        if (!bed.crop) {
          if (w === "sun") bed.moisture = Math.max(0, bed.moisture - 1);
          continue;
        }
        const crop = CROP_BY_ID[bed.crop];
        const wasReady = stageOf(crop, bed.grown) >= 5;
        if (bed.moisture <= 0) {
          thirsty += 1;
          continue;
        }
        bed.moisture = Math.max(0, bed.moisture - crop.thirst);
        let steps = 1;
        // Rich soil under a favoured season speeds growth by one step;
        // a companion next door adds one more — planning beds is the game's real choice.
        if (bed.richness >= 4 && this.season === crop.favoured) steps += 1;
        else if (bed.richness >= 5) steps += 1;
        if (this.neighbours(col, row).some((n) => n.crop === crop.companion)) { steps += 1; bed.sparkle = 1; }
        if (w === "frost" && crop.favoured !== "Winter") steps = Math.max(0, steps - 1);
        if (crop.feed > 0 && bed.richness <= 0) steps = Math.max(0, steps - 1);
        bed.grown += steps;
        bed.richness = Math.max(0, Math.min(MAX_RICHNESS, bed.richness - crop.feed));
        grew += 1;
        if (!wasReady && stageOf(crop, bed.grown) >= 5) readyNow += 1;
      }
    }
    if (grew) notes.push(`${grew} bed${grew > 1 ? "s" : ""} grew overnight.`);
    if (readyNow) notes.push(`${readyNow} crop${readyNow > 1 ? "s are" : " is"} ready to harvest!`);
    if (thirsty) notes.push(`${thirsty} bed${thirsty > 1 ? "s" : ""} stood still — the soil was bone dry.`);
    for (let i = 0; i < this.orders.length; i++) {
      this.orders[i].dueIn -= 1;
      if (this.orders[i].dueIn < 0) {
        notes.push(`${this.orders[i].who} gave up waiting. A new order arrived.`);
        this.orders[i] = this.makeOrder();
      }
    }
    this.day += 1;
    this.weather = this.forecast.shift();
    this.forecast.push(this.rollWeather());
    if (this.day > SEASON_DAYS) {
      this.seasonOver = true;
      notes.push(`${this.season} has ended. Time to count the harvest.`);
      if (this.deliveredTotal >= FAIR_GOAL && !this.fairWon) {
        this.fairWon = true;
        this.coins += FAIR_BONUS;
        this.earned += FAIR_BONUS;
        notes.push(`Village Fair Champion! ${this.deliveredTotal} crops delivered — the fair pays its £${FAIR_BONUS} prize.`);
      } else if (!this.fairWon) {
        notes.push(`The Village Fair came and went: ${this.deliveredTotal} of ${FAIR_GOAL} crops delivered.`);
      }
    }
    this.lastNight = notes;
    this.log = notes;
    return notes;
  }

  nextSeason() {
    this.seasonIndex += 1;
    this.day = 1;
    this.seasonOver = false;
    this.deliveredTotal = 0;
    this.fairWon = false;
    this.weather = this.rollWeather();
    this.forecast = [this.rollWeather(), this.rollWeather(), this.rollWeather()];
    this.orders = [this.makeOrder(), this.makeOrder()];
    this.log = [`${this.season} arrives in Willowmere. New light, new appetites.`];
  }

  /** Season score: earnings + orders + harvest + fair progress, the number the end card celebrates. */
  score() {
    return this.earned + this.ordersFilled * 15 + this.harvestedTotal * 2 + this.deliveredTotal * 2 + (this.fairWon ? 40 : 0);
  }
}
