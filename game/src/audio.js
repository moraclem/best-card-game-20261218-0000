// Tiny WebAudio synth: card snap, shield clang, combo chime, win flourish.
let ctx = null, muted = false;
export const setMuted = (v) => { muted = v; };
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, when = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  deal: () => tone(320, 0.08, "triangle", 0.05),
  play: () => { tone(520, 0.1, "triangle", 0.09); tone(780, 0.12, "sine", 0.06, 0.05); },
  shield: () => tone(190, 0.18, "square", 0.05),
  combo: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.16, "sine", 0.08, i * 0.07)),
  hurt: () => tone(110, 0.25, "sawtooth", 0.07),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, "triangle", 0.1, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.09, i * 0.16)),
};
