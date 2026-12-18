// Tiny WebAudio sound effects, synthesized live — no audio files to load.

let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  select: () => tone(660, 0.07, "triangle", 0.06),
  play: () => { tone(320, 0.12, "triangle", 0.12, 520); tone(880, 0.08, "sine", 0.05, null, 0.05); },
  draw: () => tone(520, 0.09, "sine", 0.05, 760),
  chain: (n) => tone(520 + n * 140, 0.14, "square", 0.05),
  cannon: () => { tone(90, 0.35, "sawtooth", 0.18, 45); tone(1400, 0.06, "square", 0.04); },
  hurt: () => tone(220, 0.2, "sawtooth", 0.1, 110),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, "triangle", 0.12, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, "triangle", 0.12, null, i * 0.16)),
};
