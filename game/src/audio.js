// audio.js — tiny WebAudio garden sounds: water patter, planting thock, harvest chime, dawn birdsong.
// No files, no network: every sound is synthesised in the browser.

let ctx = null;
function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function blip(freq, dur, type = "sine", gain = 0.12, slide = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, gain = 0.08) {
  const ac = ensureCtx();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(g).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() { blip(220, 0.12, "triangle", 0.14, -90); },
  water() { noiseBurst(0.35, 0.07); blip(520, 0.2, "sine", 0.05, -160); },
  feed() { noiseBurst(0.18, 0.1); blip(160, 0.14, "triangle", 0.1, -40); },
  harvest() { blip(660, 0.12, "sine", 0.12); setTimeout(() => blip(880, 0.16, "sine", 0.1), 70); },
  sell() { blip(990, 0.1, "triangle", 0.12); setTimeout(() => blip(1320, 0.14, "triangle", 0.09), 60); },
  dawn() { blip(740, 0.1, "sine", 0.07, 120); setTimeout(() => blip(880, 0.12, "sine", 0.06, 90), 120); },
  denied() { blip(180, 0.16, "square", 0.06, -50); },
};
