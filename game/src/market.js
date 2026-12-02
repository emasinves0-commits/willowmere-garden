// market.js — the village market: prices that drift daily and four regulars who pay over the odds.
// Selling today or holding for a regular's favourite is a real choice every single morning.
import { CROP_BY_ID, sellPrice } from "./crops.js";

export const MARKET_AT_A_GLANCE = "daily drifting prices · 12 named regulars · Moon Market festival week +25%";

// Twelve market regulars, each with a favourite crop they always pay a premium for.
export const MARKET_REGULARS = [
  { id: "hartley", name: "Mrs Hartley", trade: "the bakehouse", favourite: "wheat", premium: 1.6 },
  { id: "crown", name: "The Crown Inn", trade: "the kitchen", favourite: "tomato", premium: 1.5 },
  { id: "bell", name: "Miss Bell", trade: "the apothecary", favourite: "lavender", premium: 1.7 },
  { id: "school", name: "The village school", trade: "the fair stall", favourite: "pumpkin", premium: 1.5 },
  { id: "okafor", name: "Mr Okafor", trade: "the seedsman", favourite: "sunflower", premium: 1.5 },
  { id: "pru", name: "Widow Pru", trade: "the jam kitchen", favourite: "strawberry", premium: 1.6 },
  { id: "shepherd", name: "Tom the shepherd", trade: "the farm shop", favourite: "cabbage", premium: 1.4 },
  { id: "miller", name: "The miller", trade: "the watermill", favourite: "bean", premium: 1.4 },
  { id: "greengrocer", name: "Ada the greengrocer", trade: "the high-street stall", favourite: "radish", premium: 1.5 },
  { id: "cook", name: "The vicarage cook", trade: "the vicarage", favourite: "carrot", premium: 1.4 },
  { id: "pickler", name: "Old Ned", trade: "the pickle shed", favourite: "onion", premium: 1.5 },
  { id: "confectioner", name: "Miss Lark", trade: "the sweet shop", favourite: "melon", premium: 1.6 },
];

/** Moon Market: in the festival's last three days every regular pays a quarter more. */
export function moonMarketMultiplier(day, seasonDays) {
  return day > seasonDays - 3 ? 1.25 : 1;
}

export class Market {
  constructor(rand) {
    this.rand = rand;
    this.drift = {}; // cropId -> multiplier 0.7..1.4, redrawn each dawn
    this.yesterday = {};
    this.rollPrices();
  }

  /** Redraw every crop's drift at dawn, remembering yesterday's for the trend arrows. */
  rollPrices() {
    this.yesterday = { ...this.drift };
    for (const id of Object.keys(CROP_BY_ID)) {
      const walk = (this.drift[id] || 1) + (this.rand() - 0.5) * 0.35;
      this.drift[id] = Math.max(0.7, Math.min(1.4, walk));
    }
  }

  /** Today's market price for one unit: base price, season bonus, heirloom, then drift. */
  priceToday(crop, season, generation = 0) {
    return Math.max(1, Math.round(sellPrice(crop, season, generation) * (this.drift[crop.id] || 1)));
  }

  /** Trend arrow for a crop versus yesterday: rising, falling, or flat. */
  trend(cropId) {
    const now = this.drift[cropId] || 1;
    const before = this.yesterday[cropId];
    if (before === undefined) return "•";
    if (now > before + 0.04) return "▲";
    if (now < before - 0.04) return "▼";
    return "•";
  }

  /** The regular who pays most for this crop today, or null when nobody special wants it. */
  bestRegularFor(cropId) {
    let best = null;
    for (const r of MARKET_REGULARS) {
      if (r.favourite === cropId && (!best || r.premium > best.premium)) best = r;
    }
    return best;
  }

  /** Price a named regular pays per unit: market price with their favourite premium. */
  regularPrice(regular, crop, season, generation = 0) {
    const base = this.priceToday(crop, season, generation);
    return regular && regular.favourite === crop.id ? Math.round(base * regular.premium) : base;
  }
}
