// input.js — mouse and keyboard: pick a tool, move the gardener, work a bed.
import { VIEW, bedAtPoint, bedRect } from "./render.js";

export const TOOLS = [
  { id: "plant", label: "✿ Plant", key: "1", hint: "Click an empty bed to sow the selected seed." },
  { id: "water", label: "≈ Water", key: "2", hint: "Click a bed to water it with the can. Dry soil grows nothing." },
  { id: "feed", label: "✚ Compost", key: "3", hint: "Click a bed to fork in compost. Rich soil grows crops faster." },
  { id: "harvest", label: "✦ Harvest", key: "4", hint: "Click a READY crop to gather it into the basket." },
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
      if (bed) this.onAction("bed", bed);
    });
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.key.toLowerCase());
      const tool = TOOLS.find((t) => t.key === e.key);
      if (tool) this.onAction("tool", tool.id);
      if (e.key === " ") { e.preventDefault(); this.onAction("use", this.hover); }
      if (e.key.toLowerCase() === "e") this.onAction("endday", null);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
  }

  /** Convert a mouse event to canvas coordinates, then to a bed. */
  toBed(e) {
    const rect = this.canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * VIEW.w;
    const py = ((e.clientY - rect.top) / rect.height) * VIEW.h;
    return bedAtPoint(px, py);
  }

  /** Gardener pixel position for a bed: standing at its front edge, can over the soil. */
  gardenerSpot(bed) {
    const r = bedRect(bed.col, bed.row);
    return { x: r.x + r.w / 2 - 56, y: r.y + r.h - 34 };
  }
}
