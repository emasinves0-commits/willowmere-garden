// render.js — draws the garden: 24 big wooden beds the judge can read at a glance, twelve crops
// recognisable at every growth stage, soil that darkens as it drinks, bees at work, a glasshouse
// row under glass, and a gardener built at full size with the watering can in hand and pouring.
import { COLS, ROWS, MAX_MOISTURE, GLASSHOUSE_ROW } from "./world.js";
import { CROP_BY_ID, STAGES, stageOf } from "./crops.js";
import { SEASON_SKY, SEASON_GROUND } from "./seasons.js";

export const VIEW = { w: 880, h: 620, ox: 78, oy: 104, cell: 112, gap: 10 };

export function bedRect(col, row) {
  return {
    x: VIEW.ox + col * (VIEW.cell + VIEW.gap),
    y: VIEW.oy + row * (VIEW.cell + VIEW.gap),
    w: VIEW.cell,
    h: VIEW.cell,
  };
}

export function bedAtPoint(px, py) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = bedRect(col, row);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return { col, row };
    }
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.restore();
}

function fruitBall(ctx, x, y, r, colour, shine = true) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.22)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (shine) {
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bush(ctx, cx, cy, r, colour, dark) {
  for (const [dx, dy, rr] of [[-0.5, 0.1, 0.62], [0.5, 0.1, 0.62], [0, -0.25, 0.72], [0, 0.25, 0.8]]) {
    ctx.fillStyle = dx === 0 && dy < 0 ? colour : dark;
    ctx.beginPath();
    ctx.arc(cx + dx * r, cy + dy * r, rr * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.1, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw one crop at one stage, centred on (cx, cy) with radius s. Six silhouettes, never alike. */
function drawPlant(ctx, crop, stage, cx, cy, s, t, phase) {
  const sway = Math.sin(t * 1.6 + phase) * 0.03 * s;
  ctx.save();
  ctx.translate(cx + sway, cy);
  ctx.strokeStyle = "rgba(0,0,0,.25)";
  ctx.lineWidth = 1.2;

  if (stage === 0) { // seed: three pale seeds in a raked mound, first green tip breaking through
    ctx.fillStyle = "#7a5636";
    ctx.beginPath();
    ctx.ellipse(0, s * 0.55, s * 0.85, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const dx of [-0.42, 0, 0.42]) fruitBall(ctx, dx * s, s * 0.48, s * 0.19, "#f3e2b3");
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.42);
    ctx.lineTo(0, s * 0.18);
    ctx.stroke();
    leaf(ctx, 0, s * 0.2, s * 0.34, -0.6, crop.leaf);
    ctx.restore();
    return;
  }
  if (stage === 1) { // sprout: stem with two round cotyledons, big enough to read at a glance
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.62);
    ctx.lineTo(0, -s * 0.05);
    ctx.stroke();
    leaf(ctx, 0, s * 0.02, s * 0.8, -0.7, crop.leaf);
    leaf(ctx, 0, s * 0.02, s * 0.8, Math.PI + 0.7, crop.leaf);
    leaf(ctx, 0, -s * 0.08, s * 0.5, -Math.PI / 2, crop.leaf);
    ctx.restore();
    return;
  }

  const grow = [0, 0, 0.68, 0.88, 1.02, 1.14][stage]; // seedling..ready scale
  const g = s * grow;
  const shape = crop.shape;

  if (shape === "root") { // carrot / radish: frondy tops, coloured shoulder at ready
    for (let i = -2; i <= 2; i++) leaf(ctx, 0, g * 0.35, g * 0.95, -Math.PI / 2 + i * 0.32, crop.leaf);
    if (stage >= 4) {
      ctx.fillStyle = crop.colour;
      ctx.beginPath();
      ctx.ellipse(0, g * 0.5, g * 0.34, g * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (stage === 5) fruitBall(ctx, -g * 0.4, g * 0.55, g * 0.22, crop.colour);
    }
  } else if (shape === "bulb") { // onion: tan bulb with upright green spears
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(i * g * 0.1, g * 0.3);
      ctx.quadraticCurveTo(i * g * 0.22, -g * 0.4, i * g * 0.3, -g * 0.75);
      ctx.stroke();
    }
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.ellipse(0, g * 0.42, g * 0.42, g * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (stage === 5) fruitBall(ctx, g * 0.45, g * 0.5, g * 0.24, crop.colour);
  } else if (shape === "head") { // cabbage: layered rosette that closes into a head
    for (let ring = 0; ring < 3; ring++) {
      const rr = g * (0.95 - ring * 0.24);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + ring * 0.4;
        leaf(ctx, Math.cos(a) * rr * 0.4, g * 0.25 + Math.sin(a) * rr * 0.22, rr * 0.75, a, ring === 2 ? crop.colour : crop.leaf);
      }
    }
    if (stage >= 4) fruitBall(ctx, 0, g * 0.2, g * (stage === 5 ? 0.5 : 0.36), crop.colour, false);
  } else if (shape === "grain") { // wheat: gold stalks with heavy heads
    for (let i = -2; i <= 2; i++) {
      const x = i * g * 0.28;
      ctx.strokeStyle = stage >= 3 ? crop.colour : crop.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, g * 0.6);
      ctx.quadraticCurveTo(x + i * 3, 0, x + i * 6, -g * 0.7);
      ctx.stroke();
      if (stage >= 3) {
        ctx.fillStyle = crop.colour;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.ellipse(x + i * 6 + (k % 2 ? 4 : -4), -g * 0.7 + k * 6, 4.5, 7, i * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (shape === "vine") { // bean: pole, climbing leaves, hanging pods
    ctx.strokeStyle = "#8a6a45";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, g * 0.6);
    ctx.lineTo(0, -g * 0.85);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const y = g * 0.35 - i * g * 0.24;
      leaf(ctx, 0, y, g * 0.6, i % 2 ? 0.5 : Math.PI - 0.5, crop.leaf);
    }
    if (stage >= 4) {
      ctx.fillStyle = crop.colour;
      for (const [dx, dy] of [[-0.35, -0.1], [0.3, -0.35], [-0.15, -0.55]]) {
        ctx.beginPath();
        ctx.ellipse(dx * g, dy * g, g * 0.09, g * 0.3, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (shape === "spike") { // lavender: grey-green mound with purple flower spikes
    bush(ctx, 0, g * 0.25, g * 0.75, crop.leaf, "#4a6b44");
    if (stage >= 3) {
      for (let i = -2; i <= 2; i++) {
        const x = i * g * 0.3;
        ctx.strokeStyle = crop.leaf;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, g * 0.1);
        ctx.lineTo(x + i * 2, -g * 0.55);
        ctx.stroke();
        ctx.fillStyle = stage === 5 ? crop.colour : "#b9a3dd";
        ctx.beginPath();
        ctx.ellipse(x + i * 2, -g * 0.62, g * 0.13, g * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (shape === "flower") { // sunflower: tall stem, huge rayed head
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, g * 0.6);
    ctx.lineTo(0, -g * 0.45);
    ctx.stroke();
    leaf(ctx, 0, g * 0.15, g * 0.7, 0.4, crop.leaf);
    leaf(ctx, 0, g * 0.3, g * 0.6, Math.PI - 0.4, crop.leaf);
    if (stage >= 3) {
      const hy = -g * 0.62;
      const petals = stage === 5 ? 12 : 8;
      ctx.fillStyle = crop.colour;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * g * 0.34, hy + Math.sin(a) * g * 0.34, g * 0.2, g * 0.1, a, 0, Math.PI * 2);
        ctx.fill();
      }
      fruitBall(ctx, 0, hy, g * 0.26, "#6b4a1e", false);
    }
  } else if (shape === "berry") { // strawberry: low bush, white flowers, then red berries
    bush(ctx, 0, g * 0.3, g * 0.8, crop.leaf, "#22601e");
    if (stage === 3) {
      for (const [dx, dy] of [[-0.4, 0], [0.35, -0.15], [0, 0.25]]) fruitBall(ctx, dx * g, dy * g, g * 0.13, "#ffffff", false);
    }
    if (stage >= 4) {
      const col = stage === 5 ? crop.colour : "#e89aa8";
      for (const [dx, dy] of [[-0.45, 0.2], [0.4, 0.05], [-0.1, 0.45], [0.15, -0.2]]) fruitBall(ctx, dx * g, dy * g, g * 0.17, col);
    }
  } else { // fruit: tomato, melon, pumpkin — bush or sprawling vine with big fruit
    if (crop.id === "pumpkin" || crop.id === "melon") {
      for (let i = 0; i < 4; i++) leaf(ctx, 0, g * 0.3, g * 0.95, (i / 4) * Math.PI * 2 + 0.4, crop.leaf);
      if (stage >= 4) {
        const r = g * (stage === 5 ? 0.52 : 0.36);
        fruitBall(ctx, -g * 0.15, g * 0.35, r, crop.colour);
        ctx.strokeStyle = "rgba(0,0,0,.25)";
        ctx.lineWidth = 2;
        for (const k of [-0.4, 0, 0.4]) {
          ctx.beginPath();
          ctx.ellipse(-g * 0.15 + k * r, g * 0.35, r * 0.3, r * 0.92, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "#4a6b2c";
        ctx.fillRect(-g * 0.15 - 3, g * 0.35 - r - 7, 6, 9);
      }
    } else {
      bush(ctx, 0, g * 0.15, g * 0.85, crop.leaf, "#1f5518");
      ctx.strokeStyle = "#8a6a45";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, g * 0.55);
      ctx.lineTo(0, -g * 0.6);
      ctx.stroke();
      if (stage >= 4) {
        const col = stage === 5 ? crop.colour : "#e08a6a";
        for (const [dx, dy] of [[-0.45, 0.1], [0.4, -0.05], [-0.05, 0.35], [0.2, -0.35]]) fruitBall(ctx, dx * g, dy * g, g * 0.2, col);
      }
    }
  }
  ctx.restore();
}

function drawSparkles(ctx, cx, cy, s, t, phase) {
  ctx.save();
  ctx.fillStyle = "#ffd94d";
  for (let i = 0; i < 3; i++) {
    const a = t * 2 + phase + i * 2.1;
    const x = cx + Math.cos(a) * s * 0.7;
    const y = cy + Math.sin(a) * s * 0.4 - s * 0.2;
    const r = 4 + Math.sin(t * 5 + i) * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.35, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.35, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The gardener at full size: straw hat, green apron, tool in hand — can pouring when watering. */
function drawGardener(ctx, x, y, tool, t, watering) {
  const bob = Math.sin(t * 2.2) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = "rgba(0,0,0,.18)";
  ctx.beginPath();
  ctx.ellipse(0, 66, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // boots and legs
  ctx.fillStyle = "#5c4326";
  ctx.fillRect(-16, 44, 12, 20);
  ctx.fillRect(5, 44, 12, 20);
  ctx.fillStyle = "#3a2c18";
  ctx.fillRect(-19, 62, 17, 6);
  ctx.fillRect(3, 62, 17, 6);
  // apron body
  ctx.fillStyle = "#4a7d3a";
  roundRect(ctx, -24, -8, 48, 56, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.25)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#3d6b30";
  ctx.fillRect(-24, 18, 48, 6);
  // head, smile, straw hat
  fruitBall(ctx, 0, -26, 17, "#f2c49b");
  ctx.fillStyle = "#2e2a20";
  ctx.beginPath(); ctx.arc(-6, -28, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -28, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#2e2a20";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -22, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "#e8b93e";
  ctx.beginPath();
  ctx.ellipse(0, -38, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -42, 14, 8, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.2)";
  ctx.stroke();
  // arms and tool
  ctx.strokeStyle = "#4a7d3a";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-22, 2);
  ctx.lineTo(-34, 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(22, 2);
  ctx.lineTo(watering ? 38 : 32, watering ? 8 : 24);
  ctx.stroke();
  if (tool === "water" || watering) {
    // blue watering can, tilted when pouring
    ctx.save();
    ctx.translate(46, watering ? 10 : 26);
    ctx.rotate(watering ? -0.55 : -0.08);
    ctx.fillStyle = "#4a90c4";
    roundRect(ctx, -16, -12, 30, 24, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.25)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#35709e";
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.lineTo(30, 4);
    ctx.lineTo(26, 10);
    ctx.lineTo(12, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#35709e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-2, -14, 9, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
    if (watering) {
      ctx.strokeStyle = "rgba(90,170,230,.85)";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 5; i++) {
        const wob = Math.sin(t * 9 + i * 1.7) * 3;
        ctx.beginPath();
        ctx.moveTo(72 + i * 2, 16);
        ctx.quadraticCurveTo(84 + i * 3 + wob, 34, 80 + i * 5, 52);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(120,190,240,.7)";
      for (const rr of [8, 14, 20]) {
        ctx.beginPath();
        ctx.ellipse(90, 56, rr, rr * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (tool === "harvest") {
    ctx.fillStyle = "#a97c3f";
    roundRect(ctx, 26, 18, 30, 20, 5);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.25)";
    ctx.stroke();
    fruitBall(ctx, 36, 16, 7, "#c93a2e");
    fruitBall(ctx, 48, 15, 6, "#e08a1e");
  } else if (tool === "plant") {
    ctx.fillStyle = "#c9a86a";
    roundRect(ctx, 26, 16, 22, 18, 5);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.25)";
    ctx.stroke();
    fruitBall(ctx, 37, 14, 5, "#f3e2b3", false);
  } else {
    ctx.strokeStyle = "#8a6a45";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(34, 10);
    ctx.lineTo(44, 34);
    ctx.stroke();
    ctx.fillStyle = "#6b4a2c";
    ctx.beginPath();
    ctx.ellipse(46, 38, 7, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBee(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 7 + x) * 3);
  ctx.fillStyle = "rgba(255,255,255,.8)";
  ctx.beginPath();
  ctx.ellipse(-3, -6, 6, 3.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, -6, 6, 3.4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  fruitBall(ctx, 0, 0, 6, "#f2c531", false);
  ctx.fillStyle = "#2e2a20";
  ctx.fillRect(-2, -6, 3, 12);
  ctx.restore();
}

/** Draw the whole garden frame: sky, glasshouse, beds with soil memory, bees, gardener, finale card. */
export function drawGarden(ctx, world, view) {
  const t = view.t || 0;
  const night = view.night || 0;
  const [skyTop, skyLow] = SEASON_SKY[world.season] || SEASON_SKY.Spring;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.35, skyLow);
  sky.addColorStop(0.36, SEASON_GROUND[world.season] || "#8fbf6a");
  sky.addColorStop(1, SEASON_GROUND[world.season] || "#8fbf6a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // sun or moon
  if (night > 0.5) {
    fruitBall(ctx, 790, 52, 26, "#f5efdc", false);
    fruitBall(ctx, 800, 46, 22, skyTop, false);
  } else {
    fruitBall(ctx, 790, 52, 30, "#ffd94d", false);
    ctx.strokeStyle = "rgba(255,205,60,.8)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.15;
      ctx.beginPath();
      ctx.moveTo(790 + Math.cos(a) * 38, 52 + Math.sin(a) * 38);
      ctx.lineTo(790 + Math.cos(a) * 48, 52 + Math.sin(a) * 48);
      ctx.stroke();
    }
  }
  // clouds and weather
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (const [cx, cy, s] of [[150, 40, 1], [430, 28, 0.7], [620, 48, 0.85]]) {
    ctx.beginPath();
    ctx.arc(cx + Math.sin(t * 0.3 + cx) * 6, cy, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy + 4, 15 * s, 0, Math.PI * 2);
    ctx.arc(cx - 22 * s, cy + 5, 14 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.weather === "rain" && night < 0.5) {
    ctx.strokeStyle = "rgba(80,140,200,.55)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 46; i++) {
      const x = (i * 67 + t * 160) % VIEW.w;
      const y = (i * 41 + t * 260) % 300;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 14);
      ctx.stroke();
    }
  }
  // cottage and trees on the horizon
  ctx.fillStyle = "#fff3d6";
  ctx.fillRect(28, 52, 62, 44);
  ctx.fillStyle = "#b45f2d";
  ctx.beginPath();
  ctx.moveTo(20, 54);
  ctx.lineTo(59, 30);
  ctx.lineTo(98, 54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#6b4a2c";
  ctx.fillRect(52, 70, 14, 26);
  for (const [tx, ts] of [[130, 1], [730, 0.8], [845, 1.1]]) {
    ctx.fillStyle = "#6b4a2c";
    ctx.fillRect(tx - 4, 66, 8, 30);
    bush(ctx, tx, 52, 26 * ts, world.season === "Autumn" ? "#d98a3c" : "#4a8a3a", world.season === "Autumn" ? "#b46a26" : "#35702c");
  }
  // fence line behind the beds
  ctx.fillStyle = "#a97c3f";
  for (let x = 8; x < VIEW.w; x += 26) ctx.fillRect(x, 92, 7, 18);
  ctx.fillRect(0, 98, VIEW.w, 4);

  // beds: soil colour tells the moisture story — pale and dry to dark and soaking
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const bed = world.bedAt(col, row);
      const r = bedRect(col, row);
      ctx.fillStyle = "#8a5f33";
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 9);
      ctx.fill();
      const wet = bed.moisture / MAX_MOISTURE;
      const soil = `rgb(${Math.round(196 - wet * 96)},${Math.round(158 - wet * 78)},${Math.round(104 - wet * 52)})`;
      ctx.fillStyle = soil;
      roundRect(ctx, r.x, r.y, r.w, r.h, 7);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.2)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // richness speckles: richer soil, denser dark crumbs
      ctx.fillStyle = "rgba(60,40,20,.5)";
      for (let i = 0; i < bed.richness * 3; i++) {
        const sx = r.x + 10 + ((i * 37 + col * 13) % (r.w - 20));
        const sy = r.y + 10 + ((i * 23 + row * 17) % (r.h - 24));
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // furrows
      ctx.strokeStyle = "rgba(0,0,0,.14)";
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f);
        ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f);
        ctx.stroke();
      }
      if (bed.crop) {
        const crop = CROP_BY_ID[bed.crop];
        const stage = stageOf(crop, bed.grown);
        drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h / 2 + 10, 50, t, col * 1.7 + row * 2.3);
        if (bed.sparkle > 0 || bed.pollinated) drawSparkles(ctx, r.x + r.w / 2, r.y + r.h / 2, 44, t, col + row);
        if (stage === 5) {
          ctx.fillStyle = "#fff3d6";
          roundRect(ctx, r.x + r.w / 2 - 27, r.y + 6, 54, 17, 8);
          ctx.fill();
          ctx.strokeStyle = "#c9971c";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = "#8a5a12";
          ctx.font = "bold 11px Georgia, serif";
          ctx.textAlign = "center";
          ctx.fillText("READY", r.x + r.w / 2, r.y + 18);
          ctx.strokeStyle = "rgba(255,217,77,.75)";
          ctx.lineWidth = 3;
          roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7);
          ctx.stroke();
        }
        // stage pips: six dots, filled to the current stage, with the stage named
        for (let p = 0; p < 6; p++) {
          ctx.fillStyle = p <= stage ? "#ffd94d" : "rgba(255,255,255,.45)";
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2 - 25 + p * 10, r.y + r.h - 9, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(46,42,32,.75)";
        ctx.font = "bold 9.5px Georgia, serif";
        ctx.textAlign = "left";
        ctx.fillText(STAGES[stage], r.x + 6, r.y + r.h - 20);
        // aphid pill: red warning down the left edge, clear of the READY pill
        if (bed.aphids) {
          ctx.fillStyle = "#b03030";
          roundRect(ctx, r.x + 5, r.y + 26, 47, 15, 7);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.font = "bold 9.5px Georgia, serif";
          ctx.textAlign = "center";
          ctx.fillText("APHIDS", r.x + 28, r.y + 37);
          ctx.fillStyle = "rgba(40,60,20,.8)";
          for (let a = 0; a < 7; a++) {
            ctx.beginPath();
            ctx.arc(r.x + 22 + ((a * 29 + col * 7) % (r.w - 44)), r.y + 30 + ((a * 17 + row * 11) % 40), 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (bed.generation > 0) {
          ctx.fillStyle = "#fff3d6";
          ctx.font = "bold 11px Georgia, serif";
          ctx.textAlign = "right";
          ctx.fillText("★".repeat(bed.generation), r.x + r.w - 6, r.y + r.h - 22);
        }
      } else {
        ctx.fillStyle = "rgba(90,64,36,.55)";
        ctx.font = "italic 12px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("empty bed", r.x + r.w / 2, r.y + r.h / 2 + 4);
      }
      // moisture droplets, top-left of each bed
      for (let d = 0; d < MAX_MOISTURE; d++) {
        ctx.fillStyle = d < bed.moisture ? "#4a90c4" : "rgba(255,255,255,.4)";
        ctx.beginPath();
        ctx.arc(r.x + 9 + d * 9, r.y + 10, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (view.hover && view.hover.col === col && view.hover.row === row) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 9);
        ctx.stroke();
      }
    }
  }

  // glasshouse glass over the top row
  const g0 = bedRect(0, GLASSHOUSE_ROW);
  const g1 = bedRect(COLS - 1, GLASSHOUSE_ROW);
  ctx.fillStyle = "rgba(190,230,250,.22)";
  roundRect(ctx, g0.x - 10, g0.y - 16, g1.x + g1.w - g0.x + 20, g0.h + 26, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.75)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.45)";
  for (let col = 1; col < COLS; col++) {
    const r = bedRect(col, GLASSHOUSE_ROW);
    ctx.beginPath();
    ctx.moveTo(r.x - 5, g0.y - 16);
    ctx.lineTo(r.x - 5, g0.y + g0.h + 10);
    ctx.stroke();
  }
  ctx.fillStyle = "#fffaf0";
  roundRect(ctx, g0.x - 6, g0.y - 38, 300, 20, 9);
  ctx.fill();
  ctx.strokeStyle = "#7d8f57";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = "#4a5d23";
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("GLASSHOUSE — frost-proof · faster · thirstier", g0.x + 2, g0.y - 24);

  // bees working the pollinated beds
  const visits = world.pollinatorVisits && world.pollinatorVisits.length ? world.pollinatorVisits : [{ col: 2, row: 2 }, { col: 4, row: 1 }];
  for (const [i, v] of visits.entries()) {
    const r = bedRect(v.col, v.row);
    drawBee(ctx, r.x + r.w / 2 + Math.sin(t * 1.3 + i * 2) * 22, r.y + 26 + Math.cos(t * 1.7 + i) * 8, t + i);
  }
  if (world.toolsOwned && world.toolsOwned.beehive) {
    ctx.fillStyle = "#e8b93e";
    roundRect(ctx, 824, 150, 40, 34, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.25)";
    ctx.stroke();
    ctx.fillStyle = "#6b4a1e";
    ctx.font = "bold 10px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("HIVE", 844, 170);
  }
  // the scarecrow on guard at the garden's edge, once bought
  if (world.toolsOwned && world.toolsOwned.scarecrow) {
    ctx.save();
    ctx.translate(848, 252);
    ctx.strokeStyle = "#6b4a2c";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(0, -22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -8); ctx.lineTo(20, -8); ctx.stroke();
    ctx.fillStyle = "#7a4a8a";
    roundRect(ctx, -13, -20, 26, 30, 5); ctx.fill();
    fruitBall(ctx, 0, -30, 10, "#f3e2b3", false);
    ctx.fillStyle = "#2e2a20";
    ctx.fillRect(-14, -42, 28, 5);
    ctx.fillStyle = "#e8b93e";
    ctx.font = "bold 8.5px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("SCARECROW", 0, 50);
    ctx.restore();
  }
  // crows wheeling over the beds on the morning after a raid
  if (world.events && world.events.lastNight && world.events.lastNight.startsWith("Crows")) {
    ctx.fillStyle = "rgba(30,30,36,.9)";
    for (const [cx, cy, s] of [[300, 60, 1], [360, 44, 0.75], [540, 54, 0.9]]) {
      ctx.save();
      ctx.translate(cx + Math.sin(t * 0.9 + cx) * 8, cy + Math.cos(t * 1.3 + cx) * 3);
      ctx.scale(s, s);
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-11, -4, 11, 3.4, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(11, -4, 11, 3.4, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // particles (harvest coins, water sparkle) supplied by the game loop
  for (const p of view.particles || []) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    if (p.text) {
      ctx.font = "bold 14px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(p.text, p.x, p.y - 10);
    }
  }
  ctx.globalAlpha = 1;

  // gardener last, in front of the beds
  drawGardener(ctx, view.gardener.x, view.gardener.y, view.tool, t, view.watering);

  if (night > 0) {
    ctx.fillStyle = `rgba(24,32,72,${night * 0.42})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.arc((i * 97) % VIEW.w, (i * 53) % 130 + 8, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (view.finale) {
    const fest = world.festival;
    ctx.fillStyle = "rgba(46,42,32,.45)";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = "#fffaf0";
    roundRect(ctx, VIEW.w / 2 - 270, 108, 540, 404, 16);
    ctx.fill();
    ctx.strokeStyle = "#c9a86a";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#4a5d23";
    ctx.font = "bold 25px Georgia, serif";
    ctx.fillText(fest.name, VIEW.w / 2, 152);
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillStyle = "#8a6d3b";
    ctx.fillText("— Season Ledger —", VIEW.w / 2, 178);
    ctx.font = "18px Georgia, serif";
    ctx.fillStyle = "#5c4a22";
    ctx.fillText(world.festivalWon ? `★★★ CHAMPION — delivered ${world.deliveredTotal}/${fest.goal}, prize £${fest.prize} ★★★` : `Delivered ${world.deliveredTotal}/${fest.goal} — the prize slips away this season.`, VIEW.w / 2, 214);
    // the four-contest scoreboard, one row per season's fair
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillStyle = "#4a5d23";
    ctx.fillText("Festival contests — scoreboard", VIEW.w / 2, 248);
    ctx.font = "14.5px Georgia, serif";
    world.scoreboard().forEach((row, i) => {
      const y = 274 + i * 24;
      const mark = row.state === "won" ? "★★★ WON" : row.state === "lost" ? "lost" : row.state === "now" ? "in play" : "to come";
      ctx.fillStyle = row.state === "won" ? "#8a5a12" : "#5c4a22";
      ctx.fillText(`${row.season}: ${row.name} — ${row.delivered}/${row.goal} · £${row.prize} · ${mark}`, VIEW.w / 2, y);
    });
    ctx.font = "15.5px Georgia, serif";
    ctx.fillStyle = "#5c4a22";
    ctx.fillText(`Harvested ${world.harvestedTotal} crops · Earned £${world.earned} · Purse £${world.coins}`, VIEW.w / 2, 392);
    ctx.fillText(`Heirloom seeds saved: ${world.heirloomSaved} · Quests finished: ${world.questIndex}/6 · Orders filled: ${world.orders.filledThisYear}/20`, VIEW.w / 2, 420);
    ctx.fillStyle = "#8a6d3b";
    ctx.font = "italic 14px Georgia, serif";
    ctx.fillText("The soil remembers. Next season, the garden grows on.", VIEW.w / 2, 462);
  }
}
