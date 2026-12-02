// main.js — Willowmere Garden: wires the world, renderer, input and panels into the game loop.
// Twelve crops in 72 growth stages across a 56-day year; heirloom seeds, 20 village orders,
// 12 market regulars, 6 quests, 5 tool upgrades, 4 festival contests and counted garden events.
import { CROPS, CROP_BY_ID } from "./crops.js";
import { SEASON_DAYS, SEASONS, weatherLabel, weatherIcon } from "./seasons.js";
import { MARKET_REGULARS } from "./market.js";
import { World } from "./world.js";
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

/** End the day cleanly: night falls, the world grows, dawn brings prices, weather and events. */
function endDay() {
  if (world.seasonOver) return;
  nightPhase = 1;
  world.endDay();
  sfx.dawn();
  if (world.seasonOver) {
    hintText = world.festivalWon
      ? `${world.festival.name}: Champion! Prize £${world.festival.prize} banked.`
      : `${world.festival.name} closes — ${world.deliveredTotal}/${world.festival.goal} delivered.`;
  } else if (world.lastNight.length) {
    hintText = world.lastNight[0];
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
  const board = world.scoreboard().map((row) =>
    `<div class="board-row ${row.state}"><span>${row.season}: ${row.name}</span><b>${row.delivered}/${row.goal} · £${row.prize} · ${row.state === "won" ? "★★★ WON" : row.state}</b></div>`).join("");
  overlay.className = "show";
  overlay.innerHTML = `<div class="card"><h2>${fest.name} — Season Ledger</h2>
    <p>${world.festivalWon ? `★★★ CHAMPION — delivered ${world.deliveredTotal}/${fest.goal}, prize £${fest.prize} ★★★` : `Delivered ${world.deliveredTotal}/${fest.goal} — the prize slips away this season.`}</p>
    <div class="board">${board}</div>
    <p>Harvested ${world.harvestedTotal} crops · Earned £${world.earned} · Purse £${world.coins}<br>
    Heirloom seeds saved: ${world.heirloomSaved} · Quests finished: ${world.questIndex}/6 · Orders filled: ${world.orders.filledThisYear}/20</p>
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

/** The counted-density chips under the title: every system, numbered, readable at a glance. */
function refreshStatChips() {
  const chips = [
    "12 crops", "72 growth stages", "24 beds", "20 village orders", "12 regulars",
    "6 quests", "5 tool upgrades", "4 festival contests", "56-day year",
    "heirloom seeds", "glasshouse row", "pollinator bees", "Moon Market +25%",
    "aphids & crows",
  ];
  document.getElementById("stat-chips").innerHTML = chips.map((c) => `<span class="chip">${c}</span>`).join("");
  document.getElementById("festival-strip").innerHTML = world.scoreboard().map((row) => {
    const mark = row.state === "won" ? "★★★" : row.state === "lost" ? "✗" : row.state === "now" ? "●" : "○";
    return `<span class="fest-chip ${row.state}">${mark} ${row.name}: ${row.delivered}/${row.goal} · £${row.prize}</span>`;
  }).join("");
}

/** Rebuild every panel: calendar, orders, seed tin, basket, market regulars, quests, tools, purse. */
function refreshPanels() {
  const fest = world.festival;
  refreshStatChips();
  const seasonStrip = SEASONS.map((s, i) => {
    const state = i < world.seasonIndex % 4 ? "done" : i === world.seasonIndex % 4 ? "now" : "";
    return `<span class="season-chip ${state}">${s}</span>`;
  }).join("");
  const days = Array.from({ length: SEASON_DAYS }, (_, i) => {
    const d = i + 1;
    const cls = d < world.day ? "done" : d === world.day ? "today" : "";
    return `<span class="cal-day ${cls}">${d}</span>`;
  }).join("");
  const aphids = world.events.aphidCount(world.beds);
  const eventLine = world.events.lastNight
    ? `<div class="event-line">⚠ ${world.events.lastNight}</div>`
    : aphids
      ? `<div class="event-line">⚠ Aphids on ${aphids} bed${aphids === 1 ? "" : "s"} — fork in compost to clear them.</div>`
      : `<div class="event-line calm">No pests tonight. ${world.shed.has("scarecrow") ? "The scarecrow stands guard." : "Crows watch the seed beds."}</div>`;
  document.getElementById("calendar").innerHTML = `
    <div class="cal-head"><span>Season calendar — ${world.season}</span><span>Day ${Math.min(world.day, SEASON_DAYS)} of ${SEASON_DAYS}</span></div>
    <div class="season-strip">${seasonStrip}</div>
    <div class="cal-days">${days}</div>
    <div class="forecast">Today: <b>${weatherIcon(world.weather)} ${weatherLabel(world.weather)}</b> · Next: ${world.forecast.map((w) => weatherLabel(w)).join(" · ")}</div>
    ${eventLine}
    <div class="fair-line">${fest.name} in ${Math.max(0, SEASON_DAYS - world.day + 1)}d — ${world.deliveredTotal}/${fest.goal} · £${fest.prize}</div>
    <div class="fair-bar"><div style="width:${Math.min(100, (world.deliveredTotal / fest.goal) * 100)}%"></div></div>`;

  document.getElementById("purse").innerHTML = `<div class="coins">£${world.coins}</div><div class="label">garden purse<br>earned £${world.earned}</div>`;

  // village orders: five cards pinned under the garden, each fillable from the basket
  document.getElementById("orders-head").textContent =
    `Village orders — ${world.orders.filledThisYear}/20 filled this year · 5 pinned this season`;
  document.getElementById("orders").innerHTML = world.orders.rows(world.day, world.basket).map((o) => {
    if (o.status === "filled") return `<div class="order-card filled"><b>✓ ${o.customer}</b><span>${o.qty} × ${o.cropName} · £${o.payTotal} paid</span></div>`;
    if (o.status === "missed") return `<div class="order-card missed"><b>✗ ${o.customer}</b><span>${o.qty} × ${o.cropName} · deadline missed</span></div>`;
    return `<div class="order-card ${o.fillable ? "ready" : ""}"><b>${o.customer}</b>
      <span><i class="dot" style="background:${o.colour}"></i> ${o.qty} × ${o.cropName} (have ${o.have}) · £${o.payTotal} · ${o.daysLeft}d left</span>
      <button type="button" data-order="${o.id}" ${o.fillable ? "" : "disabled"}>Deliver £${o.payTotal}</button></div>`;
  }).join("");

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

  const basketCrops = CROPS.filter((c) => (world.basket[c.id] || 0) > 0);
  const basketRows = basketCrops.slice(0, 3).map((c) => {
    const regular = world.market.bestRegularFor(c.id);
    const each = regular ? world.market.regularPrice(regular, c, world.season, world.generations[c.id] || 0) : world.market.priceToday(c, world.season, world.generations[c.id] || 0);
    return `<div class="basket-row"><span class="dot" style="background:${c.colour}"></span><span>${c.name}</span>
      <span class="qty">×${world.basket[c.id]}</span>
      <button type="button" data-save="${c.id}" title="Save one as heirloom seed">★ seed</button>
      <button type="button" data-sell="${c.id}">Sell £${each * world.basket[c.id]}${regular ? " ★" : ""}</button></div>`;
  }).join("");
  const basketMore = basketCrops.length > 3
    ? `<div class="empty-note">+ ${basketCrops.length - 3} more crops in the basket — sell a line to see the rest.</div>` : "";
  document.getElementById("basket").innerHTML = (basketRows + basketMore) || `<div class="empty-note">The basket is empty — harvest a READY crop.</div>`;

  document.getElementById("regulars").innerHTML = MARKET_REGULARS.map((r) => {
    const crop = CROP_BY_ID[r.favourite];
    const price = world.market.regularPrice(r, crop, world.season, world.generations[crop.id] || 0);
    return `<div class="regular-row"><span class="who">${r.name}</span>
      <span class="fav">£${price} ${crop.name}</span></div>`;
  }).join("") + `<div class="moon-note">Moon Market: regulars pay +25% in the festival's last 3 days.</div>`;

  document.getElementById("quests").innerHTML =
    `<div class="quest-now"><b>${world.quests.statusText()}</b></div>` +
    `<div class="quest-board">` + world.quests.scoreboard().map((q) =>
      `<span class="quest-chip ${q.state}">${q.state === "done" ? "✓" : q.state === "now" ? "●" : "○"} ${q.name} <small>${q.detail}</small></span>`).join("") + `</div>`;

  document.getElementById("tools").innerHTML = world.shed.shopRows(world.coins).map((t) =>
    `<div class="tool-row"><span>${t.owned ? "✓" : "·"} ${t.name} <small>${t.blurb}</small></span>
      ${t.owned ? `<span class="owned">in shed</span>` : `<button type="button" data-tool="${t.id}" ${t.affordable ? "" : "disabled"}>£${t.cost}</button>`}</div>`).join("");

  document.getElementById("toolbar").innerHTML = TOOLS.map((t) =>
    `<button type="button" class="tool ${tool === t.id ? "active" : ""}" data-toolbtn="${t.id}">${t.label}<small>key ${t.key}</small></button>`).join("");
  document.getElementById("hint").textContent = hintText;
  const logLines = [...world.lastNight, ...world.log].slice(0, 2);
  document.getElementById("day-log").innerHTML = logLines.map((l) => `<div>${l}</div>`).join("");
  document.getElementById("score-line").textContent =
    `Harvested ${world.harvestedTotal} · Heirloom seeds ${world.heirloomSaved} · Orders ${world.orders.filledThisYear}/20 · Festival ${world.deliveredTotal}/${fest.goal}`;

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
  for (const el of document.querySelectorAll("[data-order]")) el.addEventListener("click", () => { hintText = world.deliverOrder(el.dataset.order); sfx.sell(); refreshPanels(); });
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
