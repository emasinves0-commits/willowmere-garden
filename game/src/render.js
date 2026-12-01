// render.js — draws the garden: honey-stone beds, crops at every growth stage,
// the gardener with watering can in hand, weather light and particle feedback.
import { COLS, ROWS, MAX_MOISTURE, MAX_RICHNESS } from "./world.js";
import { CROP_BY_ID, stageOf } from "./crops.js";

export const VIEW = { w: 920, h: 600, ox: 92, oy: 118, cell: 86, gap: 10 };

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

const SEASON_SKY = {
  Spring: ["#bfe3f2", "#eaf7e0"],
  Summer: ["#9fd8f0", "#fdf3c4"],
  Autumn: ["#f2c98a", "#f7e3bd"],
  Winter: ["#cfdce8", "#eef3f7"],
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fill();
  ctx.restore();
}

/** One plant, drawn for its exact growth stage — recognisable at every stage. */
function drawPlant(ctx, crop, stage, cx, cy, s, t, phase) {
  const sway = Math.sin(t * 1.6 + phase) * 1.6;
  // soft ground shadow so the plant sits in the soil with volume
  ctx.fillStyle = "rgba(40,26,12,.28)";
  ctx.beginPath(); ctx.ellipse(cx + 2 * s, cy + 2.5 * s, 9 * s, 3 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (stage === 0) {
    ctx.fillStyle = "#6d4c2a";
    ctx.beginPath(); ctx.ellipse(cx, cy, 5 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8a6a42";
    ctx.beginPath(); ctx.ellipse(cx - 1.4 * s, cy - 1 * s, 2 * s, 1.4 * s, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const stemH = [0, 10, 18, 26, 32, 34][stage] * s;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = Math.max(1.6, 2.4 * s);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.quadraticCurveTo(cx + sway * 0.4, cy - stemH * 0.6, cx + sway, cy - stemH);
  ctx.stroke();
  const topX = cx + sway, topY = cy - stemH;
  const leaves = stage === 1 ? 2 : stage === 2 ? 3 : 4;
  for (let i = 0; i < leaves; i++) {
    const ly = cy - stemH * (0.35 + 0.2 * i);
    const dir = i % 2 === 0 ? -1 : 1;
    drawLeaf(ctx, cx + sway * (0.3 + 0.15 * i), ly, (9 + stage * 2.2) * s, dir > 0 ? -0.5 : Math.PI + 0.5, crop.leaf);
  }
  if (stage === 1) {
    drawLeaf(ctx, topX, topY, 7 * s, -1.2, crop.leaf);
    drawLeaf(ctx, topX, topY, 7 * s, -1.9, crop.leaf);
    return;
  }
  if (crop.id === "wheat" && stage >= 3) {
    ctx.strokeStyle = "#c79a2e";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(topX + i * 6 * s, topY - 14 * s); ctx.stroke();
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.ellipse(topX + i * 6 * s, topY - 16 * s, 3 * s, 6 * s, i * 0.25, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (crop.id === "lavender" && stage >= 3) {
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.ellipse(topX + i * 7 * s, topY - 5 * s, 3.2 * s, 7 * s, i * 0.2, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (crop.id === "carrot" && stage >= 4) {
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.ellipse(cx, cy + 2 * s, 6 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (crop.id === "radish" && stage >= 4) {
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.ellipse(cx, cy + 1 * s, 5.5 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.ellipse(cx, cy + 3.5 * s, 3 * s, 2 * s, 0, 0, Math.PI); ctx.fill();
  }
  if (crop.id === "pumpkin" && stage >= 3) {
    const r = stage === 3 ? 6 : stage === 4 ? 10 : 14;
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.ellipse(cx + 9 * s, cy - 2 * s, r * s, r * 0.78 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#b96a12"; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.ellipse(cx + 9 * s, cy - 2 * s, r * 0.55 * s, r * 0.74 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#4c8a3f";
    ctx.fillRect(cx + 7.5 * s, cy - (2 + r * 0.8) * s, 3 * s, 4 * s);
    return;
  }
  if (stage >= 3) {
    const fruits = crop.id === "tomato" ? [[-7, -4], [6, -8], [0, -13]] : crop.id === "strawberry" ? [[-7, -2], [7, -3], [0, -9]] : [[0, -6]];
    for (const [fx, fy] of fruits) {
      const r = (stage === 3 ? 3 : stage === 4 ? 4.6 : 6) * s;
      ctx.fillStyle = stage === 3 ? "#b9cc8d" : crop.colour;
      ctx.beginPath(); ctx.arc(topX + fx * s, topY + fy * s + 6 * s, r, 0, Math.PI * 2); ctx.fill();
      if (stage >= 4) {
        ctx.fillStyle = "rgba(255,255,255,.55)";
        ctx.beginPath(); ctx.arc(topX + fx * s - r * 0.35, topY + fy * s + 6 * s - r * 0.35, r * 0.32, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (stage === 5) {
    ctx.fillStyle = "#ffd94d";
    for (const [sx, sy] of [[-14, -30], [13, -24], [2, -38]]) {
      const px = cx + sx * s, py = cy + sy * s + Math.sin(t * 3 + phase + sx) * 2;
      ctx.beginPath();
      ctx.moveTo(px, py - 4 * s); ctx.lineTo(px + 1.6 * s, py - 1.2 * s); ctx.lineTo(px + 4 * s, py);
      ctx.lineTo(px + 1.6 * s, py + 1.2 * s); ctx.lineTo(px, py + 4 * s); ctx.lineTo(px - 1.6 * s, py + 1.2 * s);
      ctx.lineTo(px - 4 * s, py); ctx.lineTo(px - 1.6 * s, py - 1.2 * s);
      ctx.closePath(); ctx.fill();
    }
  }
}

/** The gardener, watering can in hand, standing by the chosen bed. */
function drawGardener(ctx, x, y, tool, t, watering) {
  const bob = Math.sin(t * 2.2) * 1.2;
  ctx.fillStyle = "rgba(0,0,0,.18)";
  ctx.beginPath(); ctx.ellipse(x, y + 34, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  // legs + boots
  ctx.fillStyle = "#5b4a35";
  ctx.fillRect(x - 9, y + 14 + bob * 0.3, 7, 18);
  ctx.fillRect(x + 3, y + 14 + bob * 0.3, 7, 18);
  ctx.fillStyle = "#3a2f22";
  ctx.fillRect(x - 11, y + 30, 10, 5);
  ctx.fillRect(x + 2, y + 30, 10, 5);
  // coat
  ctx.fillStyle = "#7d8f57";
  roundRect(ctx, x - 13, y - 12 + bob, 26, 30, 7); ctx.fill();
  ctx.fillStyle = "#5f7040";
  ctx.fillRect(x - 13, y + 4 + bob, 26, 4);
  // head + hat
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(x, y - 20 + bob, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8b93e";
  ctx.beginPath(); ctx.ellipse(x, y - 27 + bob, 16, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, x - 9, y - 34 + bob, 18, 9, 4); ctx.fill();
  ctx.fillStyle = "#3a2f22";
  ctx.beginPath(); ctx.arc(x - 3.5, y - 20 + bob, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 3.5, y - 20 + bob, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3a2f22"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x, y - 16 + bob, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // arm + watering can in hand (always carried; tilts while watering)
  const tilt = watering ? -0.55 : -0.12;
  ctx.save();
  ctx.translate(x + 14, y - 4 + bob);
  ctx.rotate(tilt);
  ctx.strokeStyle = "#f2c79b"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(2, 2); ctx.stroke();
  ctx.fillStyle = "#4f83a8";
  roundRect(ctx, 0, 0, 20, 15, 4); ctx.fill();
  ctx.fillStyle = "#3c6584";
  ctx.fillRect(18, 3, 12, 4);
  ctx.beginPath(); ctx.arc(31, 5, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3c6584"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(6, -2, 6, Math.PI, 0); ctx.stroke();
  ctx.restore();
  if (tool === "harvest") {
    ctx.fillStyle = "#a9743a";
    roundRect(ctx, x - 26, y + 8 + bob, 15, 11, 3); ctx.fill();
    ctx.strokeStyle = "#7d5427"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - 18, y + 8 + bob, 7, Math.PI, 0); ctx.stroke();
  }
  if (tool === "plant") {
    ctx.fillStyle = "#d9c48f";
    roundRect(ctx, x - 27, y + 6 + bob, 14, 12, 3); ctx.fill();
    ctx.fillStyle = "#6d4c2a";
    ctx.beginPath(); ctx.arc(x - 20, y + 10 + bob, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

/** Draw the whole scene for one frame. `fx` holds particles and the night fade. */
export function drawGarden(ctx, world, view) {
  const { t, hover, gardener, tool, watering, particles, night } = view;
  const sky = SEASON_SKY[world.season] || SEASON_SKY.Spring;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(0.32, sky[1]);
  grad.addColorStop(0.34, "#a8c686");
  grad.addColorStop(1, "#8fb86b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // sun / weather light
  if (world.weather === "sun") {
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(836, 52, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,217,77,.7)"; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.15;
      ctx.beginPath();
      ctx.moveTo(836 + Math.cos(a) * 34, 52 + Math.sin(a) * 34);
      ctx.lineTo(836 + Math.cos(a) * 44, 52 + Math.sin(a) * 44);
      ctx.stroke();
    }
  } else if (world.weather === "rain" || world.weather === "cloud" || world.weather === "frost") {
    ctx.fillStyle = world.weather === "frost" ? "#e8eef4" : "#9db3c4";
    for (const [cx, cy, r] of [[790, 48, 26], [822, 40, 32], [856, 50, 24]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    if (world.weather === "rain") {
      ctx.strokeStyle = "rgba(90,140,190,.75)"; ctx.lineWidth = 2;
      for (let i = 0; i < 46; i++) {
        const rx = ((i * 97 + t * 260) % VIEW.w);
        const ry = ((i * 61 + t * 420) % 260);
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 13); ctx.stroke();
      }
    }
  }
  // hills, cottage, hedge
  ctx.fillStyle = "#b5d194";
  ctx.beginPath(); ctx.ellipse(180, 128, 300, 62, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#a3c47f";
  ctx.beginPath(); ctx.ellipse(700, 132, 320, 58, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#e8d9b8";
  ctx.fillRect(36, 58, 74, 52);
  ctx.fillStyle = "#a8542f";
  ctx.beginPath(); ctx.moveTo(28, 60); ctx.lineTo(73, 32); ctx.lineTo(118, 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6d4c2a"; ctx.fillRect(64, 82, 17, 28);
  ctx.fillStyle = "#ffe9a8"; ctx.fillRect(44, 70, 13, 13); ctx.fillRect(90, 70, 13, 13);
  ctx.fillStyle = "#5f8f4e";
  for (let x = 8; x < VIEW.w; x += 26) {
    ctx.beginPath(); ctx.arc(x, 116 + Math.sin(x * 0.4) * 2, 13, 0, Math.PI * 2); ctx.fill();
  }
  // stone path
  ctx.fillStyle = "#d8c9a3";
  for (let y = 500; y < 600; y += 22) {
    ctx.beginPath(); ctx.ellipse(460 + Math.sin(y) * 8, y, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  // beds
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const bed = world.bedAt(col, row);
      const r = bedRect(col, row);
      const isHover = hover && hover.col === col && hover.row === row;
      ctx.fillStyle = "#c9a86a";
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10); ctx.fill();
      const dry = bed.moisture / MAX_MOISTURE;
      const soil = bed.richness >= 4 ? [86, 60, 36] : bed.richness >= 2 ? [112, 80, 48] : [138, 106, 66];
      const wet = [soil[0] - 26, soil[1] - 18, soil[2] - 10];
      const mix = (a, b) => Math.round(a + (b - a) * dry);
      ctx.fillStyle = `rgb(${mix(soil[0], wet[0])},${mix(soil[1], wet[1])},${mix(soil[2], wet[2])})`;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(r.x + 6, r.y + i * (r.h / 4)); ctx.lineTo(r.x + r.w - 6, r.y + i * (r.h / 4)); ctx.stroke();
      }
      if (bed.crop) {
        const crop = CROP_BY_ID[bed.crop];
        const stage = stageOf(crop, bed.grown);
        const spots = [[0.3, 0.68], [0.55, 0.5], [0.74, 0.7], [0.42, 0.32]];
        const n = stage <= 1 ? 3 : 4;
        for (let i = 0; i < n; i++) {
          drawPlant(ctx, crop, stage, r.x + spots[i][0] * r.w, r.y + spots[i][1] * r.h, stage <= 1 ? 0.8 : 1, t, col * 3 + row * 7 + i * 1.7);
        }
        // growth pips + thirst cue
        ctx.fillStyle = "rgba(255,250,240,.92)";
        roundRect(ctx, r.x + 5, r.y + 5, 46, 13, 6); ctx.fill();
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i < stage ? (stage >= 5 ? "#e0a83c" : "#7d9b4e") : "#d8c9a3";
          ctx.beginPath(); ctx.arc(r.x + 13 + i * 8, r.y + 11.5, 3, 0, Math.PI * 2); ctx.fill();
        }
        if (bed.moisture <= 0 && stage < 5) {
          ctx.fillStyle = "#4f83a8";
          ctx.font = "bold 13px Georgia";
          ctx.fillText("thirsty!", r.x + r.w - 52, r.y + 16);
        }
        if (stage >= 5) {
          ctx.fillStyle = "#e0a83c";
          roundRect(ctx, r.x + r.w - 52, r.y + r.h - 20, 47, 15, 7); ctx.fill();
          ctx.fillStyle = "#4a3200";
          ctx.font = "bold 10.5px Georgia";
          ctx.fillText("READY", r.x + r.w - 46, r.y + r.h - 9);
        }
      } else {
        ctx.fillStyle = "rgba(255,250,240,.82)";
        ctx.font = "italic bold 12px Georgia";
        ctx.fillText("empty bed", r.x + 10, r.y + r.h - 9);
      }
      // moisture droplets along the bed foot
      for (let i = 0; i < MAX_MOISTURE; i++) {
        ctx.fillStyle = i < bed.moisture ? "#5b9bd5" : "rgba(255,255,255,.35)";
        ctx.beginPath(); ctx.arc(r.x + 10 + i * 9, r.y + r.h - 7, 3, 0, Math.PI * 2); ctx.fill();
      }
      if (bed.sparkle > 0) {
        ctx.fillStyle = `rgba(255,217,77,${0.5 * bed.sparkle})`;
        roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      }
      if (isHover) {
        ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = 3;
        roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10); ctx.stroke();
        ctx.strokeStyle = "#e0a83c"; ctx.lineWidth = 1.6;
        roundRect(ctx, r.x - 7, r.y - 7, r.w + 14, r.h + 14, 12); ctx.stroke();
      }
    }
  }
  drawGardener(ctx, gardener.x, gardener.y, tool, t, watering);
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (night > 0) {
    ctx.fillStyle = `rgba(24,28,64,${night * 0.72})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = "#f7ead0";
    ctx.beginPath(); ctx.arc(836, 52, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(24,28,64,${night * 0.72})`;
    ctx.beginPath(); ctx.arc(846, 46, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff8e6";
    ctx.font = "bold 26px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("Night falls over Willowmere…", VIEW.w / 2, 292);
    ctx.textAlign = "left";
  }
}
