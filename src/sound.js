// Kleine Klänge per WebAudio – keine Audiodateien nötig.
let ctx = null;
let enabled = true;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, { type = 'sine', vol = 0.15, slide = 0 } = {}) {
  const a = ac();
  const t0 = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const Sound = {
  setEnabled(on) { enabled = on; },
  pick()  { if (enabled) tone(420, 0, 0.18, { type: 'triangle', slide: 1.6, vol: 0.12 }); },
  place() { if (enabled) tone(220, 0, 0.16, { type: 'triangle', slide: 0.6, vol: 0.18 }); },
  turn()  { if (enabled) tone(660, 0, 0.07, { type: 'square', vol: 0.04 }); },
  success() {
    if (!enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, { type: 'triangle', vol: 0.16 }));
    tone(1319, 0.5, 0.6, { type: 'sine', vol: 0.1 });
  },
};
