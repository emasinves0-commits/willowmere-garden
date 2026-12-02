// main.js — Willowmere Garden: wires the world, renderer, input and panels into the game loop.
// Twelve crops across a four-season year; heirloom seeds, market regulars, quests and festivals.
import { CROPS, CROP_BY_ID } from "./crops.js";
import { SEASON_DAYS, SEASONS, weatherLabel, weatherIcon } from "./seasons.js";
import { MARKET_REGULARS } from "./market.js";
import { World, QUEST_CHAIN, TOOL_UPGRADES } from "./world.js";
import { drawGarden, bedRect } from "./render.js";
import { Input, TOOLS } from "./input.js";
import { sfx } from "./audio.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const world = new World(seed);

let tool = "plant";
let selectedSeed = "radish";
let gardener = { x: 430, y: 540 };
let watering = 0;
let night = 0;
let nightPhase = 0; // 0 idle, 1 falling, 2 rising
let particles = [];
let hintText = "Pick a seed, then click an empty bed to sow it. Water every bed you plant.";
let finale = false;

const shot = params.get("shot");
if (shot) {
  const staged = stageShot(shot, world);
  tool = staged.tool;
  selectedSeed = staged.seed || selectedSeed;
  finale = !!staged.finale;
  const r = bedRect(staged.bed.col, staged.bed.row);
  gardener = { x: r.x + r.w / 2 - 56, y: r.y + r.h - 34 };
  if (staged.watering) watering = 9999; // hold the pour for the still
  if (staged.night) night = staged.night;
}

const input = new Input(canvas, (kind, data) => {
  if (kind === "tool") { tool = data; refreshPanels(); return; }
  if (kind === "endday") { endDay(); return; }
  if (kind === "bed" || kind === "use") {
    const bed = kind === "bed" ? data : data || input.hover;
    if (bed) workBed(bed.col, bed.row);
  }
});

function burst(col, row, text, colour) {
  const r = bedRect(col, row);
  for (let i = 0; i < 10; i++) {
    particles.push({
      x: r.x + r.w / 2 + (Math.random() - 0.5) * 50,
      y: r.y + r.h / 2,
      vx: (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 50,
      r: 3 + Math.random() * 3,
      colour,
      life: 1,
      text: i === 0 ? text : null,
    });
  }
}

/** Apply the current tool to a bed and answer at once: sound, particles, hint, panels. */
function workBed(col, row) {
  if (world.seasonOver) { hintText = "The season has ended — start the next season to keep gardening."; refreshPanels(); return; }
  const spot = input.gardenerSpot({ col, row });
  gardener = spot;
  let msg = "";
  if (tool === "plant") {
    msg = world.plant(col, row, selectedSeed);
    if (msg.includes("sown")) { sfx.plant(); burst(col, row, null, "#9db56a"); } else sfx.denied();
  } else if (tool === "water") {
    msg = world.water(col, row);
    watering = 0.7;
    sfx.water();
    burst(col, row, null, "#7ec8f5");
  } else if (tool === "feed") {
    msg = world.feed(col, row);
    sfx.feed();
    burst(col, row, null, "#8a6a45");
  } else if (tool === "harvest") {
    const before = world.harvestedTotal;
    msg = world.harvest(col, row);
    if (world.harvestedTotal > before) { sfx.harvest(); burst(col, row, "+basket", "#ffd94d"); } else sfx.denied();
  }
  hintText = msg;
  refreshPanels();
}

/** End the day cleanly: night falls, the world grows, dawn brings prices and weather. */
function endDay() {
  if (world.seasonOver) return;
  nightPhase = 1;
  world.endDay();
  sfx.dawn();
  if (world.seasonOver) {
    hintText = world.festivalWon
      ? `${world.festival.name}: Champion! Prize £${world.festival.prize} banked.`
      : `${world.festival.name} closes — ${world.deliveredTotal}/${world.festival.goal} delivered.`;
  } else {
    hintText = `Day ${world.day} of ${world.season}: ${weatherLabel(world.weather)}. Prices have drifted — check the market.`;
  }
  refreshPanels();
  showSeasonCardIfNeeded();
}

function showSeasonCardIfNeeded() {
  const overlay = document.getElementById("overlay");
  if (!world.seasonOver || shot) { overlay.className = ""; overlay.innerHTML = ""; return; }
  const fest = world.festival;
  overlay.className = "show";
  overlay.innerHTML = `<div class="card"><h2>${fest.name} — Season Ledger</h2>
    <p>${world.festivalWon ? `★★★ CHAMPION — delivered ${world.deliveredTotal}/${fest.goal}, prize £${fest.prize} ★★★` : `Delivered ${world.deliveredTotal}/${fest.goal} — the prize slips away this season.`}</p>
    <p>Harvested ${world.harvestedTotal} crops · Earned £${world.earned} · Purse £${world.coins}<br>
    Heirloom seeds saved: ${world.heirloomSaved} · Quests finished: ${world.questIndex}/3</p>
    <p><i>The soil remembers. Next season, the garden grows on.</i></p>
    <button id="next-season" type="button">Begin ${SEASONS[(world.seasonIndex + 1) % SEASONS.length]} →</button></div>`;
  document.getElementById("next-season").addEventListener("click", () => {
    world.nextSeason();
    hintText = `${world.season} begins. The ${world.festival.name} closes on day ${SEASON_DAYS}.`;
    overlay.className = "";
    overlay.innerHTML = "";
    refreshPanels();
  });
}

/** Rebuild every panel: calendar, seed tin, basket, market regulars, quests, tools, purse. */
function refreshPanels() {
  const fest = world.festival;
  const seasonStrip = SEASONS.map((s, i) => {
    const state = i < world.seasonIndex % 4 ? "done" : i === world.seasonIndex % 4 ? "now" : "";
    return `<span class="season-chip ${state}">${s}</span>`;
  }).join("");
  const days = Array.from({ length: SEASON_DAYS }, (_, i) => {
    const d = i + 1;
    const cls = d < world.day ? "done" : d === world.day ? "today" : "";
    return `<span class="cal-day ${cls}">${d}</span>`;
  }).join("");
  document.getElementById("calendar").innerHTML = `
    <div class="cal-head"><span>Season calendar — ${world.season}</span><span>Day ${Math.min(world.day, SEASON_DAYS)} of ${SEASON_DAYS}</span></div>
    <div class="season-strip">${seasonStrip}</div>
    <div class="cal-days">${days}</div>
    <div class="forecast">Today: <b>${weatherIcon(world.weather)} ${weatherLabel(world.weather)}</b> · Next: ${world.forecast.map((w) => weatherLabel(w)).join(" · ")}</div>
    <div class="fair-line">${fest.name} in ${Math.max(0, SEASON_DAYS - world.day + 1)} days — deliver ${fest.goal} crops: ${world.deliveredTotal}/${fest.goal} · prize £${fest.prize}</div>
    <div class="fair-bar"><div style="width:${Math.min(100, (world.deliveredTotal / fest.goal) * 100)}%"></div></div>`;

  document.getElementById("purse").innerHTML = `<div class="coins">£${world.coins}</div><div class="label">garden purse<br>earned £${world.earned}</div>`;

  document.getElementById("seeds").innerHTML = CROPS.map((c) => {
    const gen = world.generations[c.id] || 0;
    const price = world.market.priceToday(c, world.season, gen);
    const stars = gen ? `<span class="stars">${"★".repeat(gen)}</span>` : "";
    return `<div class="seed-row ${selectedSeed === c.id ? "selected" : ""}" data-seed="${c.id}" title="likes ${CROP_BY_ID[c.companion].name} next door">
      <span class="dot" style="background:${c.colour}"></span>
      <span class="seed-name">${c.name} ×${world.seeds[c.id] || 0} ${stars}</span>
      <span class="grow">${c.days}d · £${price} ${world.market.trend(c.id)}</span>
      <button type="button" data-buy="${c.id}" ${world.coins < c.seedCost ? "disabled" : ""}>£${c.seedCost}</button></div>`;
  }).join("");

  const basketRows = CROPS.filter((c) => (world.basket[c.id] || 0) > 0).map((c) => {
    const regular = world.market.bestRegularFor(c.id);
    const each = regular ? world.market.regularPrice(regular, c, world.season, world.generations[c.id] || 0) : world.market.priceToday(c, world.season, world.generations[c.id] || 0);
    return `<div class="basket-row"><span class="dot" style="background:${c.colour}"></span><span>${c.name}</span>
      <span class="qty">×${world.basket[c.id]}</span>
      <button type="button" data-save="${c.id}" title="Save one as heirloom seed">★ seed</button>
      <button type="button" data-sell="${c.id}">Sell £${each * world.basket[c.id]}${regular ? " ★" : ""}</button></div>`;
  }).join("");
  document.getElementById("basket").innerHTML = basketRows || `<div class="empty-note">The basket is empty — harvest a READY crop.</div>`;

  document.getElementById("regulars").innerHTML = MARKET_REGULARS.map((r) => {
    const crop = CROP_BY_ID[r.favourite];
    const price = world.market.regularPrice(r, crop, world.season, world.generations[crop.id] || 0);
    return `<div class="regular-row"><span class="who">${r.name}</span>
      <span class="fav">£${price} ${crop.name}</span></div>`;
  }).join("") + `<div class="moon-note">Moon Market: regulars pay +25% in the festival's last 3 days.</div>`;

  const q = world.quest;
  const questHtml = q
    ? `<div class="quest-now"><b>Quest ${world.questIndex + 1}/3 — ${q.name}:</b> ${q.goal} (${Math.min(world.questProgress, q.need)}/${q.need}) · reward £${q.reward}</div>`
    : `<div class="quest-now"><b>All 3 quests complete.</b> The village sings your praises.</div>`;
  const doneHtml = QUEST_CHAIN.slice(0, world.questIndex).map((d) => `<span class="quest-done">✓ ${d.name}</span>`).join(" ");
  document.getElementById("quests").innerHTML = questHtml + (doneHtml ? `<div class="quest-dones">${doneHtml}</div>` : "");

  document.getElementById("tools").innerHTML = TOOL_UPGRADES.map((t) => {
    const owned = world.toolsOwned[t.id];
    return `<div class="tool-row"><span>${owned ? "✓" : "·"} ${t.name} <small>${t.blurb}</small></span>
      ${owned ? `<span class="owned">in shed</span>` : `<button type="button" data-tool="${t.id}" ${world.coins < t.cost ? "disabled" : ""}>£${t.cost}</button>`}</div>`;
  }).join("");

  document.getElementById("toolbar").innerHTML = TOOLS.map((t) =>
    `<button type="button" class="tool ${tool === t.id ? "active" : ""}" data-toolbtn="${t.id}">${t.label}<small>key ${t.key}</small></button>`).join("");
  document.getElementById("hint").textContent = hintText;
  document.getElementById("day-log").innerHTML = world.log.slice(0, 2).map((l) => `<div>${l}</div>`).join("");
  document.getElementById("score-line").textContent =
    `Harvested ${world.harvestedTotal} · Heirloom seeds ${world.heirloomSaved} · Festival ${world.deliveredTotal}/${fest.goal}`;

  for (const el of document.querySelectorAll("[data-seed]")) {
    el.addEventListener("click", (e) => {
      if (e.target.dataset.buy) return;
      selectedSeed = el.dataset.seed;
      tool = "plant";
      refreshPanels();
    });
  }
  for (const el of document.querySelectorAll("[data-buy]")) el.addEventListener("click", () => { hintText = world.buySeed(el.dataset.buy); refreshPanels(); });
  for (const el of document.querySelectorAll("[data-sell]")) el.addEventListener("click", () => { hintText = world.sellBasket(el.dataset.sell, true); sfx.sell(); refreshPanels(); });
  for (const el of document.querySelectorAll("[data-save]")) el.addEventListener("click", () => { hintText = world.saveHeirloomSeed(el.dataset.save); refreshPanels(); });
  for (const el of document.querySelectorAll("[data-tool]")) el.addEventListener("click", () => { hintText = world.buyTool(el.dataset.tool); refreshPanels(); });
  for (const el of document.querySelectorAll("[data-toolbtn]")) el.addEventListener("click", () => { tool = el.dataset.toolbtn; refreshPanels(); });
}

document.getElementById("end-day").addEventListener("click", endDay);

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  const t = ts / 1000;
  if (watering > 0 && watering < 9000) watering = Math.max(0, watering - dt);
  if (nightPhase === 1) { night = Math.min(1, night + dt * 1.6); if (night >= 1) nightPhase = 2; }
  else if (nightPhase === 2) { night = Math.max(0, night - dt * 1.2); if (night <= 0) nightPhase = 0; }
  particles = particles.filter((p) => (p.life -= dt * 0.8) > 0);
  for (const p of particles) { p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; }
  // keyboard gardener movement
  const speed = 260 * dt;
  if (input.keys.has("arrowleft") || input.keys.has("a")) gardener.x -= speed;
  if (input.keys.has("arrowright") || input.keys.has("d")) gardener.x += speed;
  if (input.keys.has("arrowup") || input.keys.has("w")) gardener.y -= speed;
  if (input.keys.has("arrowdown") || input.keys.has("s")) gardener.y += speed;
  drawGarden(ctx, world, {
    t,
    tool,
    gardener,
    watering: watering > 0,
    hover: input.hover,
    night,
    particles,
    finale,
  });
  requestAnimationFrame(frame);
}

refreshPanels();
requestAnimationFrame(frame);
