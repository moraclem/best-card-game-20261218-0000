// Feel: cards slide in from the deck and flip face-up with weight,
// snap into beds, harvests burst into petals with floating numbers,
// and a win rains petal confetti. Pure DOM + CSS transitions.
const EASE_SNAP = 'cubic-bezier(.2,1.5,.35,1)';

export function dealHandIn(stageEl) {
  stageEl.querySelectorAll('.card').forEach((el, i) => {
    el.animate([
      { transform: 'translate(340px,-120px) rotateY(88deg) rotate(9deg) scale(.7)', opacity: 0 },
      { transform: 'translate(0,6px) rotateY(0deg) rotate(-1deg) scale(1.03)', opacity: 1, offset: 0.72 },
      { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
    ], { duration: 520, delay: i * 85, easing: EASE_SNAP, fill: 'backwards' });
  });
}
export function snapIntoBed(bedEl) {
  if (!bedEl) return;
  bedEl.animate([
    { transform: 'scale(1.14) rotate(-1.2deg)' },
    { transform: 'scale(.96) rotate(.6deg)', offset: 0.55 },
    { transform: 'scale(1) rotate(0deg)' },
  ], { duration: 380, easing: EASE_SNAP });
}
export function flipIntentIn(stageEl) {
  const el = stageEl.querySelector('.intent');
  if (!el) return;
  el.animate([
    { transform: 'rotateX(88deg) scale(.92)', opacity: 0 },
    { transform: 'rotateX(0deg) scale(1.04)', opacity: 1, offset: 0.7 },
    { transform: 'rotateX(0deg) scale(1)', opacity: 1 },
  ], { duration: 460, easing: EASE_SNAP, fill: 'backwards' });
}
export function shakeTable(stageEl) {
  stageEl.animate([
    { transform: 'translate(0,0)' }, { transform: 'translate(-7px,3px)' },
    { transform: 'translate(6px,-3px)' }, { transform: 'translate(0,0)' },
  ], { duration: 300, easing: 'ease-out' });
}
const PETAL_COLOURS = ['#f06ba8', '#ffc95e', '#9fe8e2', '#f5a623', '#b7d94e'];
export function petalBurst(stageEl, x, y, count = 22) {
  for (let i = 0; i < count; i++) {
    const petal = document.createElement('div');
    petal.className = 'petal-particle';
    const size = 10 + Math.random() * 14;
    petal.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;` +
      `background:${PETAL_COLOURS[i % PETAL_COLOURS.length]}`;
    stageEl.appendChild(petal);
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 130;
    petal.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${Math.cos(angle) * dist}px,${Math.sin(angle) * dist - 70}px) rotate(${Math.random() * 540 - 270}deg)`, opacity: 0 },
    ], { duration: 850 + Math.random() * 450, easing: 'cubic-bezier(.15,.8,.4,1)' })
      .onfinish = () => petal.remove();
  }
}
export function floatingNumber(stageEl, x, y, text) {
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  stageEl.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}
export function winConfettiPetals(stageEl, count = 90) {
  for (let i = 0; i < count; i++) {
    const petal = document.createElement('div');
    petal.className = 'petal-particle';
    const size = 12 + Math.random() * 18;
    petal.style.cssText = `left:${Math.random() * 1240}px;top:-30px;width:${size}px;height:${size}px;` +
      `background:${PETAL_COLOURS[i % PETAL_COLOURS.length]}`;
    stageEl.appendChild(petal);
    petal.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${Math.random() * 160 - 80}px,780px) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0.9 },
    ], { duration: 2600 + Math.random() * 1800, delay: Math.random() * 700, easing: 'linear', fill: 'backwards' })
      .onfinish = () => petal.remove();
  }
}
export function elementCentre(stageEl, el) {
  if (!el) return { x: 640, y: 360 };
  const s = stageEl.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = 1280 / s.width;
  return { x: (r.left + r.width / 2 - s.left) * scale, y: (r.top + r.height / 2 - s.top) * scale };
}
