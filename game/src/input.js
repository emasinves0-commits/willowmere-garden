// input.js — mouse and keyboard: pick a tool, move the gardener, work a bed.
import { VIEW, bedAtPoint, bedRect } from "./render.js";

export const TOOLS = [
  { id: "plant", label: "Plant", key: "1", hint: "Click an empty bed to sow the selected seed." },
  { id: "water", label: "Water", key: "2", hint: "Click a bed to water it with the can. Dry soil grows nothing." },
  { id: "feed", label: "Compost", key: "3", hint: "Click a bed to fork in compost. Rich soil grows crops faster." },
  { id: "harvest", label: "Harvest", key: "4", hint: "Click a READY crop to gather it into the basket." },
];

export class Input {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction;
    this.hover = null;
    this.keys = new Set();
    canvas.addEventListener("mousemove", (e) => { this.hover = this.toBed(e); });
    canvas.addEventListener("mouseleave", () => { this.hover = null; });
    canvas.addEventListener("click", (e) => {
      const bed = this.toBed(e);
      if (bed) this.onAction({ type: "use", bed });
    });
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.key.toLowerCase());
      const tool = TOOLS.find((t) => t.key === e.key);
      if (tool) this.onAction({ type: "tool", tool: tool.id });
      if (e.key === " ") { e.preventDefault(); this.onAction({ type: "useKeyboard" }); }
      if (e.key.toLowerCase() === "e") this.onAction({ type: "endDay" });
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
  }

  toBed(event) {
    const rect = this.canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * VIEW.w;
    const py = ((event.clientY - rect.top) / rect.height) * VIEW.h;
    return bedAtPoint(px, py);
  }

  /** Keyboard movement for the gardener: returns a velocity in px/s. */
  velocity() {
    const speed = 230;
    let vx = 0, vy = 0;
    if (this.keys.has("arrowleft") || this.keys.has("a")) vx -= speed;
    if (this.keys.has("arrowright") || this.keys.has("d")) vx += speed;
    if (this.keys.has("arrowup") || this.keys.has("w")) vy -= speed;
    if (this.keys.has("arrowdown") || this.keys.has("s")) vy += speed;
    return { vx, vy };
  }

  /** The bed the gardener is standing at, for Space-to-use. */
  gardenerBed(gardener) {
    return bedAtPoint(gardener.x, gardener.y + 18) || this.hover;
  }

  standPoint(bed) {
    const r = bedRect(bed.col, bed.row);
    return { x: r.x + r.w / 2, y: r.y + r.h + 16 };
  }
}
