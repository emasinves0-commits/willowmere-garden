// events.js — garden events with numbers: aphid outbreaks, crow raids, frost and
// heatwaves. Every event lands with a count the player can act on — aphids on 3 beds
// (feed to clear them), crows took 2 sowings (a scarecrow ends the raids), frost
// nipped 4 beds (the glasshouse row never feels it). The tally remembers them all.

import { CROP_BY_ID, stageOf } from "./crops.js";

export const EVENTS_AT_A_GLANCE = "aphid outbreaks · crow raids · frost & heatwave — every event counted, every event answerable";

// How often each pest stirs, by season. Winter rests; summer hums with aphids.
const APHID_CHANCE = { Spring: 0.22, Summer: 0.3, Autumn: 0.14, Winter: 0 };
const CROW_CHANCE = { Spring: 0.12, Summer: 0.08, Autumn: 0.26, Winter: 0.05 };

/**
 * The garden's event deck. Each night it may deal one pest event; the world
 * asks it to roll, then applies what it dealt. Frost and heatwave arrive with
 * the weather (seasons.js) and are tallied here so the ledger counts them too.
 */
export class EventDeck {
  constructor(rand) {
    this.rand = rand;
    this.tally = { aphidBeds: 0, crowSowings: 0, frostBeds: 0, heatwaveDays: 0, cleared: 0 };
    this.lastNight = ""; // the headline the calendar panel shows at dawn
  }

  /**
   * Roll tonight's pest event for a season. Returns "aphids", "crows" or null.
   * Crows never roll when a scarecrow stands guard (the shed decides).
   */
  rollPests(season, crowsDare) {
    if (this.rand() < (APHID_CHANCE[season] ?? 0)) return "aphids";
    if (crowsDare && this.rand() < (CROW_CHANCE[season] ?? 0)) return "crows";
    return null;
  }

  /**
   * Aphids settle on up to 3 budding-or-older beds that are not already infested.
   * An aphid bed grows one step slower until compost is forked in to clear it.
   * Returns the beds hit, as [col, row] pairs.
   */
  settleAphids(beds, cols, rows) {
    const candidates = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const bed = beds[row * cols + col];
        if (bed.crop && !bed.aphids && stageOf(CROP_BY_ID[bed.crop], bed.grown) >= 3) candidates.push([col, row]);
      }
    }
    const hit = [];
    while (candidates.length && hit.length < 3) {
      const at = Math.floor(this.rand() * candidates.length);
      const [col, row] = candidates.splice(at, 1)[0];
      beds[row * cols + col].aphids = true;
      hit.push([col, row]);
    }
    this.tally.aphidBeds += hit.length;
    if (hit.length) {
      const total = beds.filter((b) => b.aphids).length;
      this.lastNight = `Aphids on ${total} bed${total === 1 ? "" : "s"} — fork in compost to clear them.`;
    }
    return hit;
  }

  /**
   * Crows raid the seed and sprout beds, taking up to 2 sowings clean out of
   * the soil. Returns the beds emptied, as [col, row] pairs.
   */
  raidCrows(beds, cols, rows) {
    const candidates = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const bed = beds[row * cols + col];
        if (bed.crop && stageOf(CROP_BY_ID[bed.crop], bed.grown) <= 1) candidates.push([col, row]);
      }
    }
    const taken = [];
    while (candidates.length && taken.length < 2) {
      const at = Math.floor(this.rand() * candidates.length);
      const [col, row] = candidates.splice(at, 1)[0];
      const bed = beds[row * cols + col];
      bed.crop = null; bed.grown = 0; bed.aphids = false; bed.pollinated = false; bed.sparkle = 0;
      taken.push([col, row]);
    }
    this.tally.crowSowings += taken.length;
    if (taken.length) this.lastNight = `Crows took ${taken.length} sowing${taken.length === 1 ? "" : "s"} — a scarecrow would end the raids.`;
    return taken;
  }

  /** Compost forked into an aphid bed clears it. Returns true when a clearing happened. */
  clearAphids(bed) {
    if (!bed.aphids) return false;
    bed.aphids = false;
    this.tally.cleared += 1;
    return true;
  }

  /** Tally a frost night: how many outdoor growing beds it nipped. */
  noteFrost(nipped) {
    this.tally.frostBeds += nipped;
    if (nipped) this.lastNight = `Frost nipped ${nipped} bed${nipped === 1 ? "" : "s"} — the glasshouse row slept warm.`;
  }

  /** Tally a heatwave day. */
  noteHeatwave() {
    this.tally.heatwaveDays += 1;
    this.lastNight = "Heatwave: every outdoor bed drank double. Water deep today.";
  }

  /** Beds currently carrying aphids, counted for the dawn headline. */
  aphidCount(beds) {
    return beds.filter((b) => b.aphids).length;
  }

  /** The event ledger as one line for the season card: every pest, counted. */
  ledgerText() {
    const t = this.tally;
    return `Events: aphids on ${t.aphidBeds} beds (${t.cleared} cleared) · crows took ${t.crowSowings} sowings · frost nipped ${t.frostBeds} · ${t.heatwaveDays} heatwave days`;
  }
}
