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
  osc.stop(ac.currentTime + dur + 0.02);
}

function noiseBurst(dur, gain = 0.08, freq = 1800) {
  const ac = ensureCtx();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() { blip(220, 0.12, "triangle", 0.14, -90); noiseBurst(0.08, 0.05, 700); },
  water() { noiseBurst(0.45, 0.1, 2400); blip(520, 0.2, "sine", 0.05, -160); },
  feed() { blip(160, 0.16, "triangle", 0.13, -50); noiseBurst(0.12, 0.06, 500); },
  harvest() { blip(660, 0.12, "sine", 0.12); setTimeout(() => blip(880, 0.16, "sine", 0.12), 70); setTimeout(() => blip(1174, 0.2, "sine", 0.1), 140); },
  coin() { blip(988, 0.09, "square", 0.06); setTimeout(() => blip(1318, 0.14, "square", 0.06), 60); },
  dawn() { blip(523, 0.18, "sine", 0.09); setTimeout(() => blip(659, 0.18, "sine", 0.09), 130); setTimeout(() => blip(784, 0.3, "sine", 0.1), 260); noiseBurst(0.3, 0.03, 3200); },
  deny() { blip(180, 0.14, "sawtooth", 0.05, -40); },
};
