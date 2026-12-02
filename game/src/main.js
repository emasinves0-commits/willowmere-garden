// main.js — Willowmere Garden: wires the world, renderer, input and panels into the game loop.
// Plant, water, feed and harvest across a 28-day season; fill village orders; beat the calendar.
import { CROPS, CROP_BY_ID, SEASON_DAYS, sellPrice } from "./crops.js";
import { World, COLS, ROWS, FAIR_GOAL, FAIR_BONUS } from "./world.js";
import { drawGarden, bedRect, VIEW } from "./render.js";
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
let gardener = { x: 460, y: 540 };
let watering = 0;
let night = 0;
let nightPhase = 0; // 0 idle, 1 falling, 2 rising
let particles = [];
let hintText = "Pick a seed, then click an empty bed to sow it. Water every bed you plant.";

const shot = params.get("shot");
if (shot) {
  const staged = stageShot(shot, world);
  if (Object.values(world.seeds).every((n) => n <= 0)) {
    world.seeds = { radish: 3, carrot: 2, wheat: 2, tomato: 2, lavender: 1, strawberry: 1, pumpkin: 1 };
  }
  tool = staged.tool;
  selectedSeed = staged.seed;
  if (staged.night) night = staged.night;
  const r = bedRect(staged.bed.col, staged.bed.row);
  gardener = { x: r.x + r.w / 2 - 10, y: r.y + r.h + 26 };
  if (staged.watering) watering = 1.6;
  hintText = "Willowmere in full growth — 40 beds, 7 crops, and a Village Fair to win by Day 28.";
}

function burst(x, y, colour, n = 14, spread = 60) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * spread,
      vy: -30 - Math.random() * 70,
      r: 2 + Math.random() * 3,
      life: 1,
      colour,
    });
  }
}

function bedCentre(bed) {
  const r = bedRect(bed.col, bed.row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function useTool(bed) {
  if (!bed || nightPhase !== 0 || world.seasonOver) return;
  const stand = input.standPoint(bed);
  gardener.x = stand.x - 6;
  gardener.y = stand.y;
  const c = bedCentre(bed);
  let msg = null;
  if (tool === "plant") {
    msg = world.plant(bed.col, bed.row, selectedSeed);
    if (msg && msg.includes("sown")) { sfx.plant(); burst(c.x, c.y + 10, "#8a6a42", 10, 40); }
  } else if (tool === "water") {
    msg = world.water(bed.col, bed.row);
    watering = 0.9;
    sfx.water();
    for (let i = 0; i < 22; i++) {
      particles.push({ x: gardener.x + 44, y: gardener.y - 2, vx: 20 + Math.random() * 30, vy: 40 + Math.random() * 60, r: 1.8 + Math.random() * 2, life: 1, colour: "#5b9bd5" });
    }
  } else if (tool === "feed") {
    msg = world.feed(bed.col, bed.row);
    sfx.feed();
    burst(c.x, c.y, "#6d4c2a", 12, 46);
  } else if (tool === "harvest") {
    const before = world.harvestedTotal;
    msg = world.harvest(bed.col, bed.row);
    if (world.harvestedTotal > before) {
      sfx.harvest();
      burst(c.x, c.y - 14, "#ffd94d", 18, 80);
    }
  }
  if (msg) {
    hintText = msg;
    if (/not ready|already|No .* seeds|bone|Nothing/.test(msg)) sfx.deny();
  }
  refreshPanels();
}

function endDay() {
  if (nightPhase !== 0 || world.seasonOver) return;
  nightPhase = 1;
}

const input = new Input(canvas, (action) => {
  if (action.type === "tool") { tool = action.tool; hintText = TOOLS.find((t) => t.id === tool).hint; refreshPanels(); }
  if (action.type === "use") useTool(action.bed);
  if (action.type === "useKeyboard") useTool(input.gardenerBed(gardener));
  if (action.type === "endDay") endDay();
});

document.getElementById("end-day").addEventListener("click", endDay);

const WEATHER_LABEL = { sun: "Sunny", rain: "Rain", cloud: "Overcast", frost: "Frost" };

function refreshPanels() {
  // Calendar: season, day pips, forecast.
  const cal = document.getElementById("calendar");
  let days = "";
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cls = d < world.day ? "done" : d === world.day ? "today" : "";
    days += `<span class="cal-day ${cls}">${d}</span>`;
  }
  cal.innerHTML = `
    <div class="cal-head"><span>Season calendar — ${world.season}</span><span>Day ${Math.min(world.day, SEASON_DAYS)} of ${SEASON_DAYS}</span></div>
    <div class="cal-bar"><div class="cal-fill" style="width:${(Math.min(world.day, SEASON_DAYS) / SEASON_DAYS) * 100}%"></div></div>
    <div class="cal-days">${days}</div>
    <div class="forecast">Today: <b>${WEATHER_LABEL[world.weather]}</b> · Next: ${world.forecast.map((w) => WEATHER_LABEL[w]).join(" · ")}</div>
    <div class="fair-line">Village Fair in ${Math.max(0, SEASON_DAYS - Math.min(world.day, SEASON_DAYS))} day${SEASON_DAYS - world.day === 1 ? "" : "s"} — deliver ${FAIR_GOAL} crops: <b>${world.deliveredTotal}/${FAIR_GOAL}</b>${world.fairWon ? " · Champion!" : ` · prize £${FAIR_BONUS}`}</div>
    <div class="fair-bar"><div style="width:${Math.min(100, (world.deliveredTotal / FAIR_GOAL) * 100)}%"></div></div>`;
  document.getElementById("purse").innerHTML = `<div class="coins">£${world.coins}</div><div class="label">garden purse</div><div class="label">earned £${world.earned}</div>`;
  // Seed tin.
  const seedsEl = document.getElementById("seeds");
  seedsEl.innerHTML = CROPS.map((c) => {
    const price = world.priceOf(c);
    const trend = price > world.priceOf(c, -1) ? `<span style="color:#2e7d32">▲</span>` : price < world.priceOf(c, -1) ? `<span style="color:#b03a2e">▼</span>` : "●";
    return `
    <div class="seed-row ${selectedSeed === c.id ? "selected" : ""}" data-seed="${c.id}">
      <span class="dot" style="background:${c.colour}"></span>
      <span>${c.name} ×${world.seeds[c.id] || 0}</span>
      <span class="grow">${c.days}d · today £${price} ${trend}${world.season === c.favoured ? " ★" : ""}<br>likes ${CROP_BY_ID[c.companion].name} next door</span>
      <button data-buy="${c.id}" ${world.coins < c.seedCost ? "disabled" : ""}>Buy £${c.seedCost}</button>
    </div>`;
  }).join("");
  seedsEl.querySelectorAll("[data-seed]").forEach((el) => el.addEventListener("click", (e) => {
    if (e.target.dataset.buy) return;
    selectedSeed = el.dataset.seed;
    tool = "plant";
    hintText = `${CROP_BY_ID[selectedSeed].name}: ${CROP_BY_ID[selectedSeed].days} days to harvest. Click an empty bed to sow.`;
    refreshPanels();
  }));
  seedsEl.querySelectorAll("[data-buy]").forEach((el) => el.addEventListener("click", () => {
    const msg = world.buySeed(el.dataset.buy);
    if (msg) { hintText = msg; sfx.coin(); }
    refreshPanels();
  }));
  // Basket.
  const basketEl = document.getElementById("basket");
  const inBasket = CROPS.filter((c) => (world.basket[c.id] || 0) > 0);
  basketEl.innerHTML = inBasket.length
    ? inBasket.map((c) => `<div class="basket-row"><span class="dot" style="background:${c.colour};width:12px;height:12px;border-radius:50%;display:inline-block"></span><span>${c.name}</span><span class="qty">×${world.basket[c.id]}</span><button data-sell="${c.id}">Sell £${world.basket[c.id] * world.priceOf(c)}</button></div>`).join("")
    : `<div style="font-size:13px;color:#7a6a45">Empty — harvest a READY crop to fill it.</div>`;
  basketEl.querySelectorAll("[data-sell]").forEach((el) => el.addEventListener("click", () => {
    const msg = world.sellBasket(el.dataset.sell);
    if (msg) { hintText = msg; sfx.coin(); }
    refreshPanels();
  }));
  // Orders.
  const ordersEl = document.getElementById("orders");
  ordersEl.innerHTML = world.orders.map((o, i) => {
    const have = world.basket[o.cropId] || 0;
    return `<div class="order-row"><div style="flex:1"><span class="who">${o.who}</span><br>${o.qty} × ${CROP_BY_ID[o.cropId].name} <span class="due">(basket: ${have})</span><br><span class="pay">pays £${o.pay}</span> <span class="due">· ${o.dueIn} day${o.dueIn === 1 ? "" : "s"} left</span></div><button data-order="${i}" ${have < o.qty ? "disabled" : ""}>Deliver</button></div>`;
  }).join("");
  ordersEl.querySelectorAll("[data-order]").forEach((el) => el.addEventListener("click", () => {
    const msg = world.fillOrder(Number(el.dataset.order));
    if (msg) { hintText = msg; sfx.coin(); }
    refreshPanels();
  }));
  // Soil & sky summary.
  let thirsty = 0, ready = 0, growing = 0;
  for (const b of world.beds) {
    if (!b.crop) continue;
    const crop = CROP_BY_ID[b.crop];
    if (b.grown >= crop.days) ready += 1; else growing += 1;
    if (b.moisture <= 0) thirsty += 1;
  }
  const avgMoist = world.beds.reduce((s, b) => s + b.moisture, 0) / world.beds.length;
  const avgRich = world.beds.reduce((s, b) => s + b.richness, 0) / world.beds.length;
  document.getElementById("soil-info").innerHTML = `
    <div>Average moisture ${avgMoist.toFixed(1)}/5</div><div class="meter"><div style="width:${avgMoist * 20}%;background:#5b9bd5"></div></div>
    <div>Average soil richness ${avgRich.toFixed(1)}/5</div><div class="meter"><div style="width:${avgRich * 20}%;background:#7d9b4e"></div></div>
    <div>${growing} growing · <b>${ready} ready</b>${thirsty ? ` · <span style="color:#4f83a8"><b>${thirsty} thirsty</b></span>` : ""}</div>
    <div style="margin-top:4px">★ = in season now (sells +50%, grows faster). Market prices drift daily — sell on a ▲ day. Soil and water carry over every night.</div>`;
  // Toolbar.
  const TOOL_MARK = { plant: "✿", water: "≈", feed: "❀", harvest: "✦" };
  document.getElementById("toolbar").innerHTML = TOOLS.map((t) => `<button class="tool ${tool === t.id ? "active" : ""}" data-tool="${t.id}">${TOOL_MARK[t.id]} ${t.label}<small>key ${t.key}</small></button>`).join("");
  document.querySelectorAll("[data-tool]").forEach((el) => el.addEventListener("click", () => {
    tool = el.dataset.tool;
    hintText = TOOLS.find((t) => t.id === tool).hint;
    refreshPanels();
  }));
  document.getElementById("hint").textContent = hintText;
  document.getElementById("day-log").innerHTML = world.log.map((l) => `• ${l}`).join("<br>");
  document.getElementById("score-line").textContent = `Season score so far: ${world.score()} · orders filled ${world.ordersFilled} · harvested ${world.harvestedTotal}`;
  document.getElementById("end-day").textContent = world.seasonOver ? "Season over" : `End Day ${Math.min(world.day, SEASON_DAYS)} →`;
}

function showSeasonEnd() {
  const overlay = document.getElementById("overlay");
  const stars = world.score() >= 400 ? "★★★" : world.score() >= 220 ? "★★" : world.score() >= 90 ? "★" : "·";
  overlay.innerHTML = `<div class="card">
    <h2>${world.season} at Willowmere — ${stars}</h2>
    <p>The ${world.season.toLowerCase()} ledger closes: <b>£${world.earned} earned</b>, ${world.ordersFilled} village orders filled,
    ${world.harvestedTotal} crops harvested, ${world.deliveredTotal} delivered toward the fair. Season score <b>${world.score()}</b>.</p>
    <p>${world.fairWon ? `Village Fair Champion — ${world.deliveredTotal} crops delivered and the £${FAIR_BONUS} prize is yours. The Crown Inn names a pie after you.` : world.score() >= 220 ? "The Crown Inn names a pie after you. The village eats well because of this garden." : "A modest season — the beds remember rich soil and kind watering. Plant for the season, chase the orders, and the next ledger will sing."}</p>
    <button id="next-season">Begin ${["Spring", "Summer", "Autumn", "Winter"][(world.seasonIndex + 1) % 4]} →</button>
    <button id="play-again">New garden</button>
  </div>`;
  overlay.classList.add("show");
  document.getElementById("next-season").addEventListener("click", () => {
    world.nextSeason();
    overlay.classList.remove("show");
    hintText = `${world.season} begins. Check the calendar — favoured crops have changed.`;
    refreshPanels();
  });
  document.getElementById("play-again").addEventListener("click", () => {
    world.reset();
    overlay.classList.remove("show");
    refreshPanels();
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (nightPhase === 1) {
    night = Math.min(1, night + dt * 1.4);
    if (night >= 1) {
      world.endDay();
      nightPhase = 2;
      refreshPanels();
    }
  } else if (nightPhase === 2) {
    night = Math.max(0, night - dt * 1.1);
    if (night <= 0) {
      nightPhase = 0;
      sfx.dawn();
      hintText = world.seasonOver ? `${world.season} has ended.` : `Day ${world.day} dawns — ${WEATHER_LABEL[world.weather]}. ${world.lastNight[world.lastNight.length - 1] || ""}`;
      refreshPanels();
      if (world.seasonOver) showSeasonEnd();
    }
  }
  const v = input.velocity();
  gardener.x = Math.max(30, Math.min(VIEW.w - 30, gardener.x + v.vx * dt));
  gardener.y = Math.max(140, Math.min(VIEW.h - 40, gardener.y + v.vy * dt));
  // In a staged screenshot scene the pour and the harvest sparkle hold
  // still, so the frame shows the action the scene was built to show.
  if (!shot) {
    watering = Math.max(0, watering - dt);
    for (const b of world.beds) b.sparkle = Math.max(0, b.sparkle - dt * 1.6);
  }
  particles = particles.filter((p) => (p.life -= dt * 1.1) > 0);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; }
  drawGarden(ctx, world, {
    t,
    hover: input.hover,
    gardener,
    tool,
    watering: watering > 0,
    particles,
    night,
  });
  requestAnimationFrame(frame);
}

refreshPanels();
if (shot && world.seasonOver) showSeasonEnd();
requestAnimationFrame(frame);
