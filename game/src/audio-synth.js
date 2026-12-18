// Synthesized WebAudio sounds: no audio files, every blip is an
// oscillator envelope. M toggles mute; sounds start on first input.
let ctx = null;
let muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
  if (muted) return;
  try {
    const ac = audio();
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const t = ac.currentTime + when;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration, never a crash */ }
}
export const soundPlant = () => { tone(320, 0.16, 'triangle', 0.18, 0, 520); tone(640, 0.12, 'sine', 0.1, 0.07); };
export const soundTrick = () => { tone(880, 0.14, 'square', 0.07, 0, 1320); };
export const soundHarvest = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.07));
export const soundCombo = () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'sine', 0.15, i * 0.06));
export const soundPests = () => tone(180, 0.35, 'sawtooth', 0.1, 0, 90);
export const soundDeal = () => tone(500, 0.07, 'triangle', 0.06, 0, 760);
export const soundSelect = () => tone(700, 0.06, 'sine', 0.08, 0, 940);
export const soundWin = () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.42, 'triangle', 0.18, i * 0.13));
export const soundLose = () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.16, i * 0.17));
