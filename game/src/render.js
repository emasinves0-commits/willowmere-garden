// render.js — draws the garden: wooden raised beds, crops recognisable at
// every growth stage, a gardener built at full size with the watering can in
// hand and pouring, weather light, butterflies and particle feedback.
import { COLS, ROWS, MAX_MOISTURE } from "./world.js";
import { CROP_BY_ID, stageOf, sellPrice } from "./crops.js";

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
  Spring: ["#a8dcf5", "#eaf7e0"],
  Summer: ["#8fd0f5", "#fdf3c4"],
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

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(20,40,14,.5)";
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(len - 1, 0); ctx.stroke();
  ctx.strokeStyle = "rgba(20,40,14,.35)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  ctx.stroke();
  ctx.restore();
}

function bushBlob(ctx, cx, cy, r, colour, dark) {
  ctx.fillStyle = dark;
  for (const [dx, dy, rr] of [[-0.5, 0.1, 0.62], [0.5, 0.1, 0.62], [0, -0.3, 0.72], [-0.25, -0.55, 0.5], [0.3, -0.5, 0.48]]) {
    ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, rr * r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = colour;
  for (const [dx, dy, rr] of [[-0.35, -0.1, 0.5], [0.35, -0.15, 0.5], [0, -0.45, 0.55]]) {
    ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, rr * r, 0, Math.PI * 2); ctx.fill();
  }
}

function fruitBall(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(40,30,10,.45)"; ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.beginPath(); ctx.arc(x, y, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.65)";
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.3, 0, Math.PI * 2); ctx.fill();
}

function sparkles(ctx, cx, cy, s, t, phase) {
  ctx.fillStyle = "#ffd94d";
  for (const [sx, sy] of [[-16, -36], [14, -30]]) {
    const px = cx + sx * s, py = cy + sy * s + Math.sin(t * 3 + phase + sx) * 2;
    ctx.beginPath();
    ctx.moveTo(px, py - 5 * s); ctx.lineTo(px + 2 * s, py - 1.4 * s); ctx.lineTo(px + 5 * s, py);
    ctx.lineTo(px + 2 * s, py + 1.4 * s); ctx.lineTo(px, py + 5 * s); ctx.lineTo(px - 2 * s, py + 1.4 * s);
    ctx.lineTo(px - 5 * s, py); ctx.lineTo(px - 2 * s, py - 1.4 * s);
    ctx.closePath(); ctx.fill();
  }
}

/** One plant at full size, drawn for its exact stage — species you can name at a glance. */
function drawPlant(ctx, crop, stage, cx, cy, s, t, phase) {
  const sway = Math.sin(t * 1.6 + phase) * 2 * s;
  ctx.fillStyle = "rgba(40,26,12,.3)";
  ctx.beginPath(); ctx.ellipse(cx + 2 * s, cy + 3 * s, 13 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();

  if (stage === 0) {
    // sown mound with seed dots and the first green nub breaking through
    ctx.fillStyle = "#5e4020";
    ctx.beginPath(); ctx.ellipse(cx, cy, 8 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8a6a42";
    ctx.beginPath(); ctx.ellipse(cx - 2 * s, cy - 1.5 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fill();
    leaf(ctx, cx, cy - 2 * s, 5 * s, -1.3, "#7cc24a");
    leaf(ctx, cx, cy - 2 * s, 5 * s, -1.85, "#8fd45e");
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + sway * 0.4, cy - 7 * s, cx + sway, cy - 13 * s); ctx.stroke();
    leaf(ctx, cx + sway, cy - 13 * s, 11 * s, -0.7, crop.leaf);
    leaf(ctx, cx + sway, cy - 13 * s, 11 * s, Math.PI + 0.7, crop.leaf);
    leaf(ctx, cx + sway * 0.6, cy - 8 * s, 8 * s, -1.1, crop.leaf);
    return;
  }
  if (stage === 2) {
    bushBlob(ctx, cx + sway * 0.5, cy - 10 * s, 13 * s, crop.leaf, "#2f5d28");
    leaf(ctx, cx + sway, cy - 16 * s, 10 * s, -1.2, crop.leaf);
    leaf(ctx, cx + sway, cy - 16 * s, 10 * s, -1.95, crop.leaf);
    return;
  }

  // Stages 3–5: the species shows itself.
  if (crop.id === "tomato") {
    ctx.strokeStyle = "#8a6a42"; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx - 11 * s, cy); ctx.lineTo(cx - 9 * s, cy - 40 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 11 * s, cy); ctx.lineTo(cx + 9 * s, cy - 40 * s); ctx.stroke();
    ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(cx - 10 * s, cy - 26 * s); ctx.lineTo(cx + 10 * s, cy - 26 * s); ctx.stroke();
    bushBlob(ctx, cx + sway * 0.4, cy - 18 * s, 16 * s, crop.leaf, "#2c6124");
    const fruits = [[-9, -12], [8, -18], [0, -28], [-4, -34]];
    for (const [fx, fy] of fruits) {
      const r = (stage === 3 ? 3.4 : stage === 4 ? 5.6 : 7.4) * s;
      fruitBall(ctx, cx + fx * s + sway * 0.4, cy + fy * s, r, stage === 3 ? "#b9cc8d" : stage === 4 ? "#e2703a" : crop.colour);
      if (stage >= 4) {
        ctx.fillStyle = "#3e7d32";
        ctx.beginPath(); ctx.arc(cx + fx * s + sway * 0.4, cy + fy * s - r, r * 0.34, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (crop.id === "pumpkin") {
    ctx.strokeStyle = "#4c8a3f"; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx - 14 * s, cy - 2 * s);
    ctx.quadraticCurveTo(cx, cy - 10 * s, cx + 14 * s, cy - 3 * s); ctx.stroke();
    leaf(ctx, cx - 8 * s, cy - 8 * s, 15 * s, -2.4, crop.leaf);
    leaf(ctx, cx + 6 * s, cy - 10 * s, 16 * s, -0.6, crop.leaf);
    leaf(ctx, cx - 1 * s, cy - 13 * s, 13 * s, -1.5, "#5da34e");
    const pumpkins = stage === 3 ? [[7, -4, 6]] : stage === 4 ? [[8, -5, 10], [-9, -3, 7]] : [[9, -6, 14], [-10, -4, 10]];
    for (const [fx, fy, r0] of pumpkins) {
      const r = r0 * s;
      ctx.fillStyle = stage === 3 ? "#9db56a" : crop.colour;
      ctx.beginPath(); ctx.ellipse(cx + fx * s, cy + fy * s, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(140,80,10,.65)"; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.ellipse(cx + fx * s, cy + fy * s, r * 0.55, r * 0.76, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx + fx * s, cy + fy * s, r * 0.85, r * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#4c8a3f";
      ctx.fillRect(cx + fx * s - 1.6 * s, cy + fy * s - r * 0.95, 3.2 * s, 5 * s);
    }
  } else if (crop.id === "wheat") {
    for (let i = -2; i <= 2; i++) {
      const bx = cx + i * 6 * s;
      const topX = bx + sway + i * 2 * s, topY = cy - (34 + (2 - Math.abs(i)) * 3) * s;
      ctx.strokeStyle = stage === 3 ? "#a9a24e" : "#c79a2e"; ctx.lineWidth = 2.2 * s;
      ctx.beginPath(); ctx.moveTo(bx, cy); ctx.quadraticCurveTo(bx + sway * 0.4, cy - 18 * s, topX, topY); ctx.stroke();
      ctx.fillStyle = stage === 3 ? "#cdb96a" : crop.colour;
      ctx.beginPath(); ctx.ellipse(topX, topY - 5 * s, 3.6 * s, 8 * s, i * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(160,120,40,.8)"; ctx.lineWidth = 1 * s;
      for (const a of [-0.5, 0, 0.5]) {
        ctx.beginPath(); ctx.moveTo(topX, topY - 10 * s); ctx.lineTo(topX + a * 8 * s, topY - 18 * s); ctx.stroke();
      }
    }
    leaf(ctx, cx - 4 * s, cy - 6 * s, 12 * s, -2.6, "#b7a13e");
    leaf(ctx, cx + 4 * s, cy - 6 * s, 12 * s, -0.5, "#b7a13e");
  } else if (crop.id === "lavender") {
    bushBlob(ctx, cx, cy - 8 * s, 14 * s, "#7d9b76", "#5d7d58");
    const spikes = stage === 3 ? 4 : stage === 4 ? 6 : 8;
    for (let i = 0; i < spikes; i++) {
      const a = (i / (spikes - 1 || 1) - 0.5) * 1.1;
      const sx = cx + Math.sin(a) * 16 * s + sway * 0.5;
      const sy = cy - (24 + Math.cos(a) * 6) * s;
      ctx.strokeStyle = "#6d8a64"; ctx.lineWidth = 1.8 * s;
      ctx.beginPath(); ctx.moveTo(cx, cy - 8 * s); ctx.lineTo(sx, sy + 6 * s); ctx.stroke();
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.ellipse(sx, sy, 3.4 * s, 7.5 * s, a * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#a98fd9";
      ctx.beginPath(); ctx.ellipse(sx, sy - 3 * s, 2 * s, 3.4 * s, a * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === "strawberry") {
    for (let i = 0; i < 6; i++) {
      const a = -0.3 - i * 0.45;
      leaf(ctx, cx, cy - 4 * s, 15 * s, a, crop.leaf);
    }
    bushBlob(ctx, cx, cy - 7 * s, 11 * s, crop.leaf, "#2f6e2a");
    if (stage === 3) {
      ctx.fillStyle = "#ffffff";
      for (const [fx, fy] of [[-8, -12], [7, -14], [0, -18]]) {
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(cx + fx * s + Math.cos(a) * 3 * s, cy + fy * s + Math.sin(a) * 3 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#ffd94d";
        ctx.beginPath(); ctx.arc(cx + fx * s, cy + fy * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
      }
    } else {
      for (const [fx, fy] of [[-9, -8], [8, -9], [0, -14], [-3, -5]]) {
        const r = (stage === 4 ? 4.4 : 5.8) * s;
        ctx.fillStyle = crop.colour;
        ctx.beginPath();
        ctx.moveTo(cx + fx * s, cy + fy * s + r);
        ctx.quadraticCurveTo(cx + fx * s - r, cy + fy * s - r * 0.4, cx + fx * s, cy + fy * s - r * 0.7);
        ctx.quadraticCurveTo(cx + fx * s + r, cy + fy * s - r * 0.4, cx + fx * s, cy + fy * s + r);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.55)";
        ctx.beginPath(); ctx.arc(cx + fx * s - r * 0.3, cy + fy * s - r * 0.2, r * 0.24, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (crop.id === "carrot") {
    for (let i = -1; i <= 1; i++) {
      const bx = cx + i * 10 * s;
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 1.6 * s;
      for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
        ctx.beginPath(); ctx.moveTo(bx, cy - 3 * s);
        ctx.quadraticCurveTo(bx + a * 8 * s + sway * 0.4, cy - 16 * s, bx + a * 13 * s + sway, cy - 24 * s);
        ctx.stroke();
      }
      if (stage >= 4) {
        ctx.fillStyle = crop.colour;
        ctx.beginPath(); ctx.ellipse(bx, cy + 1 * s, 6 * s, 4.4 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f59a4e";
        ctx.beginPath(); ctx.ellipse(bx - 2 * s, cy - 0.5 * s, 2.6 * s, 1.8 * s, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = "#b9cc8d";
        ctx.beginPath(); ctx.ellipse(bx, cy, 3 * s, 2.2 * s, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (crop.id === "radish") {
    for (let i = -1; i <= 1; i++) {
      const bx = cx + i * 10 * s;
      leaf(ctx, bx, cy - 5 * s, 13 * s, -1.1 + i * 0.2, crop.leaf);
      leaf(ctx, bx, cy - 5 * s, 13 * s, -2.0 + i * 0.2, crop.leaf);
      leaf(ctx, bx, cy - 6 * s, 10 * s, -1.55, "#5da34e");
      if (stage >= 4) {
        const r = (stage === 4 ? 6 : 7.4) * s;
        fruitBall(ctx, bx, cy - 1 * s, r, crop.colour);
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.ellipse(bx, cy + r * 0.55, r * 0.55, r * 0.4, 0, 0, Math.PI); ctx.fill();
      } else if (stage === 3) {
        ctx.fillStyle = "#e58aa0";
        ctx.beginPath(); ctx.arc(bx, cy - 1 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (stage === 5) sparkles(ctx, cx, cy, s, t, phase);
}

/** The gardener at full size: straw hat, green coat, watering can in hand.
 *  Drawn larger toward the front rows, so he stands in the garden, not on it. */
function drawGardener(ctx, x, y, tool, t, watering, basketValue = 0) {
  const bob = Math.sin(t * 2.2) * 1.6;
  const S = 1.6 + Math.max(0, Math.min(1, (y - 140) / 420)) * 0.75;
  ctx.fillStyle = "rgba(0,0,0,.2)";
  ctx.beginPath(); ctx.ellipse(x, y + 36 * S * 0.62, 20 * S * 0.62, 5.5 * S * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(S, S);
  // legs + boots
  ctx.fillStyle = "#5b4a35";
  ctx.fillRect(-9, 13 + bob * 0.2, 7, 17);
  ctx.fillRect(3, 13 + bob * 0.2, 7, 17);
  ctx.fillStyle = "#3a2f22";
  ctx.fillRect(-11.5, 28.5, 11, 5);
  ctx.fillRect(2, 28.5, 11, 5);
  // coat with apron, inked outline so the gardener pops from the beds
  ctx.fillStyle = "#5d7d3a";
  roundRect(ctx, -14, -13 + bob, 28, 30, 8); ctx.fill();
  ctx.strokeStyle = "rgba(30,40,16,.55)"; ctx.lineWidth = 1.6;
  roundRect(ctx, -14, -13 + bob, 28, 30, 8); ctx.stroke();
  ctx.fillStyle = "#e8dcc0";
  roundRect(ctx, -8, -2 + bob, 16, 17, 4); ctx.fill();
  ctx.fillStyle = "#5f7040";
  ctx.fillRect(-14, 3 + bob, 28, 4);
  // head, rosy cheeks, smile
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(0, -21 + bob, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(224,120,110,.5)";
  ctx.beginPath(); ctx.arc(-6.5, -17.5 + bob, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6.5, -17.5 + bob, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3a2f22";
  ctx.beginPath(); ctx.arc(-3.6, -21 + bob, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.6, -21 + bob, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3a2f22"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, -16.5 + bob, 4.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // straw hat, wide brim
  ctx.fillStyle = "#e8b93e";
  ctx.beginPath(); ctx.ellipse(0, -28 + bob, 17.5, 5, 0, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, -9.5, -36 + bob, 19, 9.5, 4); ctx.fill();
  ctx.fillStyle = "#b45f2d";
  ctx.fillRect(-9.5, -29.5 + bob, 19, 3);
  // arm reaching to the can handle
  ctx.strokeStyle = "#f2c79b"; ctx.lineWidth = 5.5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(11, -6 + bob); ctx.lineTo(19, 1 + bob); ctx.stroke();
  ctx.lineCap = "butt";
  // the watering can, big and unmistakable; tilts hard while pouring
  const tilt = watering ? -0.62 : -0.1;
  ctx.save();
  ctx.translate(20, 2 + bob);
  ctx.rotate(tilt);
  ctx.fillStyle = "#4f83a8";
  roundRect(ctx, -2, -2, 24, 18, 5); ctx.fill();
  ctx.fillStyle = "#6fa3c4";
  roundRect(ctx, -2, -2, 24, 6, 5); ctx.fill();
  ctx.fillStyle = "#3c6584";
  ctx.save();
  ctx.translate(20, 8);
  ctx.rotate(0.5);
  ctx.fillRect(0, -2.5, 17, 5);
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(38, 15, 5.5, 3.4, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3c6584"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(7, -3, 7.5, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = "#d9e9f4";
  ctx.beginPath(); ctx.arc(4, 4, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (tool === "harvest") {
    ctx.fillStyle = "#a9743a";
    roundRect(ctx, -30, 6 + bob, 18, 13, 3); ctx.fill();
    ctx.strokeStyle = "#7d5427"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(-21, 6 + bob, 8.5, Math.PI, 0); ctx.stroke();
    fruitBall(ctx, -25, 5 + bob, 3.4, "#c93a2e");
    fruitBall(ctx, -19, 4 + bob, 3.2, "#e08a1e");
    fruitBall(ctx, -15, 6 + bob, 2.8, "#d94f6a");
  }
  if (tool === "plant") {
    ctx.fillStyle = "#d9c48f";
    roundRect(ctx, -31, 4 + bob, 16, 14, 3); ctx.fill();
    ctx.fillStyle = "#6d4c2a";
    ctx.beginPath(); ctx.arc(-23, 9 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4a5d23";
    ctx.fillRect(-28, 13 + bob, 10, 2);
  }
  if (tool === "feed") {
    ctx.fillStyle = "#7d5427";
    ctx.fillRect(-28, -6 + bob, 3.4, 20);
    ctx.fillRect(-32, -10 + bob, 12, 4);
  }
  ctx.restore();
  // a harvest answers at once: coins arc from the basket with the gain named
  if (tool === "harvest" && basketValue > 0) {
    for (let i = 0; i < 7; i++) {
      const f = ((i / 7) + (t * 0.55) % (1 / 7)) % 1;
      const px = x - 30 * S * 0.6 + f * 46;
      const py = y - 6 - Math.sin(f * Math.PI) * 34;
      ctx.fillStyle = "#e8b93e";
      ctx.beginPath(); ctx.arc(px, py, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#b97e1e";
      ctx.font = "bold 7px Georgia";
      ctx.fillText("£", px - 2.2, py + 2.4);
    }
    ctx.fillStyle = "#8a5a00";
    ctx.font = "bold 17px Georgia";
    ctx.fillText(`+£${basketValue}`, x - 26, y - 52);
  }
  // the pour itself: a bright arc of droplets from the rose to the soil
  if (watering) {
    const sx = x + 20 * S + 34, sy = y + 2 * S + 26;
    const tx = sx + 34, ty = sy + 52;
    ctx.fillStyle = "#7db8e8";
    for (let i = 0; i < 16; i++) {
      const f = ((i / 16) + (t * 0.9) % (1 / 16)) % 1;
      const px = sx + (tx - sx) * f + Math.sin(i * 7.3) * 4;
      const py = sy + (ty - sy) * f * f + f * 6;
      ctx.beginPath(); ctx.arc(px, py, 2.6 - f * 0.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = "rgba(125,184,232,.75)"; ctx.lineWidth = 2;
    for (const rr of [7, 13]) {
      ctx.beginPath(); ctx.ellipse(tx, ty + 3, rr + Math.sin(t * 6) * 1.5, (rr + 2) * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawTree(ctx, x, y, s, season) {
  ctx.fillStyle = "#6d4c2a";
  ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 28 * s);
  const greens = season === "Autumn" ? ["#c97b2e", "#e0a83c", "#a85a2e"] : ["#4e8a3e", "#65a34e", "#7cb85e"];
  greens.forEach((g, i) => {
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x + (i - 1) * 14 * s, y - (34 + (i === 1 ? 8 : 0)) * s, (17 - i * 2) * s, 0, Math.PI * 2); ctx.fill();
  });
  if (season === "Spring") {
    ctx.fillStyle = "#f2a7c3";
    for (const [dx, dy] of [[-14, -40], [6, -48], [16, -34], [-4, -30]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** Draw the whole scene for one frame. `fx` holds particles and the night fade. */
export function drawGarden(ctx, world, view) {
  const { t, hover, gardener, tool, watering, particles, night } = view;
  const sky = SEASON_SKY[world.season] || SEASON_SKY.Spring;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(0.3, sky[1]);
  grad.addColorStop(0.33, "#8fc45e");
  grad.addColorStop(1, "#54963a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // sun with a soft glow, or rain cloud
  if (world.weather === "sun") {
    ctx.fillStyle = "rgba(255,217,77,.3)";
    ctx.beginPath(); ctx.arc(838, 50, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(838, 50, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,217,77,.75)"; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.15;
      ctx.beginPath();
      ctx.moveTo(838 + Math.cos(a) * 34, 50 + Math.sin(a) * 34);
      ctx.lineTo(838 + Math.cos(a) * 45, 50 + Math.sin(a) * 45);
      ctx.stroke();
    }
  } else if (world.weather === "rain" || world.weather === "cloud" || world.weather === "frost") {
    ctx.fillStyle = world.weather === "frost" ? "#e8eef4" : "#9db3c4";
    for (const [cx, cy, r] of [[786, 48, 26], [820, 40, 33], [856, 50, 24]]) {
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
  // soft clouds drifting
  ctx.fillStyle = "rgba(255,255,255,.75)";
  for (const [cx, cy] of [[300 + Math.sin(t * 0.05) * 8, 34], [560 - Math.sin(t * 0.04) * 6, 52]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, 42, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 24, cy - 6, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  // hills, trees, cottage with chimney smoke, picket fence
  ctx.fillStyle = "#b5d194";
  ctx.beginPath(); ctx.ellipse(170, 130, 310, 64, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#a3c47f";
  ctx.beginPath(); ctx.ellipse(720, 134, 330, 58, 0, Math.PI, 0); ctx.fill();
  drawTree(ctx, 168, 118, 0.9, world.season);
  drawTree(ctx, 742, 120, 1.0, world.season);
  drawTree(ctx, 876, 116, 0.75, world.season);
  ctx.fillStyle = "#f0e2c0";
  ctx.fillRect(30, 56, 86, 58);
  ctx.fillStyle = "#a8542f";
  ctx.beginPath(); ctx.moveTo(20, 58); ctx.lineTo(73, 26); ctx.lineTo(126, 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8a6a42"; ctx.fillRect(96, 30, 12, 20);
  ctx.fillStyle = "rgba(255,255,255,.8)";
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.25 + i / 3) % 1;
    ctx.beginPath(); ctx.arc(102 + f * 10, 26 - f * 18, 3.5 + f * 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#6d4c2a"; ctx.fillRect(64, 84, 18, 30);
  ctx.fillStyle = "#ffe9a8"; ctx.fillRect(40, 68, 14, 14); ctx.fillRect(92, 68, 14, 14);
  ctx.strokeStyle = "#6d4c2a"; ctx.lineWidth = 1.6;
  ctx.strokeRect(40, 68, 14, 14); ctx.strokeRect(92, 68, 14, 14);
  ctx.fillStyle = "#e8d9b8";
  for (let x = 6; x < VIEW.w; x += 18) ctx.fillRect(x, 104, 5, 16);
  ctx.fillRect(0, 109, VIEW.w, 4);
  // as the fair nears, the village strings bunting along the fence
  if (world.deliveredTotal >= 10) {
    const buntCols = ["#e0445e", "#ffd94d", "#4f83a8", "#7d9b4e", "#8b6cc9"];
    ctx.strokeStyle = "rgba(90,58,26,.6)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 96);
    for (let x = 0; x <= VIEW.w; x += 46) ctx.lineTo(x, 96 + Math.sin(x * 0.02) * 4);
    ctx.stroke();
    for (let x = 8, i = 0; x < VIEW.w - 8; x += 24, i++) {
      const by = 97 + Math.sin(x * 0.02) * 4;
      ctx.fillStyle = buntCols[i % buntCols.length];
      ctx.beginPath();
      ctx.moveTo(x, by); ctx.lineTo(x + 13, by + 1); ctx.lineTo(x + 6.5, by + 11);
      ctx.closePath(); ctx.fill();
    }
  }
  // flower border along the garden foot
  const borderCols = ["#e0445e", "#ffd94d", "#8b6cc9", "#ffffff", "#e08a1e"];
  for (let x = 14; x < VIEW.w - 8; x += 22) {
    ctx.fillStyle = borderCols[(x / 22 | 0) % borderCols.length];
    ctx.beginPath(); ctx.arc(x, 588 + Math.sin(x * 0.7) * 2, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4e8a3e";
    ctx.fillRect(x - 1, 590, 2, 6);
  }
  // autumn leaves drifting down
  if (world.season === "Autumn") {
    ctx.fillStyle = "#d98a2e";
    for (let i = 0; i < 14; i++) {
      const lx = ((i * 131 + t * 24) % VIEW.w);
      const ly = ((i * 83 + t * 34) % 300) + 90;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(t + i);
      ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  // beds: wooden raised frames, furrowed soil that darkens as it drinks
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const bed = world.bedAt(col, row);
      const r = bedRect(col, row);
      const isHover = hover && hover.col === col && hover.row === row;
      // frame shadow + planks + corner posts
      ctx.fillStyle = "rgba(60,40,14,.3)";
      roundRect(ctx, r.x - 3, r.y - 1, r.w + 9, r.h + 9, 11); ctx.fill();
      ctx.fillStyle = "#8a6238";
      roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 10); ctx.fill();
      ctx.strokeStyle = "rgba(90,58,26,.55)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(r.x - 5, r.y + r.h / 2); ctx.lineTo(r.x - 1, r.y + r.h / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r.x + r.w + 1, r.y + r.h / 2); ctx.lineTo(r.x + r.w + 5, r.y + r.h / 2); ctx.stroke();
      ctx.fillStyle = "#7d5427";
      for (const [px, py] of [[r.x - 5, r.y - 5], [r.x + r.w + 1, r.y - 5], [r.x - 5, r.y + r.h + 1], [r.x + r.w + 1, r.y + r.h + 1]]) {
        ctx.beginPath(); ctx.arc(px + 2, py + 2, 3, 0, Math.PI * 2); ctx.fill();
      }
      const dry = bed.moisture / MAX_MOISTURE;
      const soil = bed.richness >= 4 ? [66, 44, 24] : bed.richness >= 2 ? [88, 60, 34] : [112, 82, 50];
      const wet = [soil[0] - 24, soil[1] - 16, soil[2] - 9];
      const mix = (a, b) => Math.round(a + (b - a) * dry);
      ctx.fillStyle = `rgb(${mix(soil[0], wet[0])},${mix(soil[1], wet[1])},${mix(soil[2], wet[2])})`;
      roundRect(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
      // furrow ridges with a lit edge; damp soil shines
      for (let i = 0; i < 3; i++) {
        const fy = r.y + 16 + i * 26;
        ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(r.x + 6, fy); ctx.lineTo(r.x + r.w - 6, fy); ctx.stroke();
        ctx.strokeStyle = `rgba(255,240,210,${0.1 + dry * 0.22})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(r.x + 6, fy - 3); ctx.lineTo(r.x + r.w - 6, fy - 3); ctx.stroke();
      }
      if (bed.crop) {
        const crop = CROP_BY_ID[bed.crop];
        const stage = stageOf(crop, bed.grown);
        const spots = [[0.26, 0.72], [0.55, 0.56], [0.8, 0.74]];
        for (let i = 0; i < 3; i++) {
          drawPlant(ctx, crop, stage, r.x + spots[i][0] * r.w, r.y + spots[i][1] * r.h, stage <= 1 ? 1.2 : stage === 2 ? 1.45 : 1.68, t, col * 3 + row * 7 + i * 1.7);
        }
        // growth pips, big enough to read at thumbnail size
        ctx.fillStyle = "rgba(255,250,240,.94)";
        roundRect(ctx, r.x + 5, r.y + 5, 56, 16, 8); ctx.fill();
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i < stage ? (stage >= 5 ? "#e0a83c" : "#7d9b4e") : "#d8c9a3";
          ctx.beginPath(); ctx.arc(r.x + 15 + i * 10, r.y + 13, 4, 0, Math.PI * 2); ctx.fill();
        }
        if (bed.moisture <= 0 && stage < 5) {
          ctx.fillStyle = "#4f83a8";
          ctx.font = "bold 13px Georgia";
          ctx.fillText("thirsty!", r.x + r.w - 56, r.y + 17);
          ctx.beginPath();
          ctx.moveTo(r.x + r.w - 66, r.y + 6);
          ctx.quadraticCurveTo(r.x + r.w - 60, r.y + 13, r.x + r.w - 66, r.y + 17);
          ctx.quadraticCurveTo(r.x + r.w - 72, r.y + 13, r.x + r.w - 66, r.y + 6);
          ctx.fill();
        }
        if (stage >= 5) {
          ctx.fillStyle = "#e0a83c";
          roundRect(ctx, r.x + r.w - 60, r.y + r.h - 22, 55, 17, 8); ctx.fill();
          ctx.fillStyle = "#4a3200";
          ctx.font = "bold 12px Georgia";
          ctx.fillText("READY", r.x + r.w - 52, r.y + r.h - 10);
        }
      } else {
        // a raked, waiting bed: neat furrows and dotted planting spots
        ctx.strokeStyle = "rgba(255,250,240,.5)"; ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 4]);
        for (const [fx, fy] of [[0.28, 0.4], [0.55, 0.55], [0.78, 0.4]]) {
          ctx.beginPath(); ctx.arc(r.x + fx * r.w, r.y + fy * r.h, 8, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      // moisture droplets along the bed foot
      for (let i = 0; i < MAX_MOISTURE; i++) {
        ctx.fillStyle = i < bed.moisture ? "#5b9bd5" : "rgba(255,255,255,.35)";
        ctx.beginPath(); ctx.arc(r.x + 11 + i * 10, r.y + r.h - 8, 3.6, 0, Math.PI * 2); ctx.fill();
      }
      if (bed.sparkle > 0) {
        ctx.fillStyle = `rgba(255,217,77,${0.42 * bed.sparkle})`;
        roundRect(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
      }
      if (isHover) {
        ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = 3;
        roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 10); ctx.stroke();
        ctx.strokeStyle = "#e0a83c"; ctx.lineWidth = 1.8;
        roundRect(ctx, r.x - 8, r.y - 8, r.w + 16, r.h + 16, 12); ctx.stroke();
      }
    }
  }
  // butterflies over the beds
  for (const [bx0, by0, ph, col] of [[300, 220, 0, "#e08ac2"], [640, 300, 2.1, "#f2a03c"]]) {
    const bx = bx0 + Math.sin(t * 0.5 + ph) * 46;
    const by = by0 + Math.sin(t * 1.3 + ph) * 14;
    const flap = Math.abs(Math.sin(t * 9 + ph)) * 0.7 + 0.3;
    ctx.fillStyle = col;
    ctx.save(); ctx.translate(bx, by);
    ctx.beginPath(); ctx.ellipse(-5 * flap, -2, 6 * flap, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5 * flap, -2, 6 * flap, 4, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3a2f22";
    ctx.fillRect(-1, -4, 2, 7);
    ctx.restore();
  }
  const basketValue = Object.entries(world.basket).reduce(
    (sum, [id, n]) => sum + n * world.priceOf(CROP_BY_ID[id]), 0);
  drawGardener(ctx, gardener.x, gardener.y, tool, t, watering, basketValue);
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
    // ready beds glow through the dusk, tomorrow's harvest already promised
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const bed = world.bedAt(col, row);
        if (!bed.crop) continue;
        if (stageOf(CROP_BY_ID[bed.crop], bed.grown) < 5) continue;
        const r = bedRect(col, row);
        ctx.fillStyle = "rgba(255,217,77,.28)";
        ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd94d";
        ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2 - 6, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = "#fff8e6";
    for (const [sx, sy] of [[140, 40], [300, 24], [480, 44], [640, 28], [760, 70], [220, 72], [540, 78]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = "bold 26px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("Night falls over Willowmere…", VIEW.w / 2, 292);
    ctx.textAlign = "left";
  }
}
