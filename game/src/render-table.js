// Rendering the glasshouse table: forecast strip, rival intent, both
// face-up hands, four soil beds per side, petal scores and vigor.
// Families and weather are drawn as coloured shapes, readable shrunk.
import { FAMILIES, cardById } from './cards-data.js';
import { WEATHERS } from './forecast-weather.js';
import { INTENTS } from './rival-ai.js';
import { stageOf, STAGE_NAMES } from './duel-engine.js';

export function shapeIcon(shape, colour, size = 24) {
  const paths = {
    triangle: `<polygon points="12,3 22,21 2,21" fill="${colour}" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/>`,
    circle: `<circle cx="12" cy="12" r="9" fill="${colour}" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/>`,
    diamond: `<polygon points="12,2 22,12 12,22 2,12" fill="${colour}" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/>`,
    flower: [0, 72, 144, 216, 288].map((a) =>
      `<ellipse cx="12" cy="6" rx="4.4" ry="5.4" fill="${colour}" stroke="rgba(0,0,0,.3)" transform="rotate(${a} 12 12)"/>`).join('') +
      `<circle cx="12" cy="12" r="3.6" fill="#ffe2a8"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24">${paths[shape] || paths.circle}</svg>`;
}
export function weatherIcon(key) {
  const w = WEATHERS[key];
  const art = {
    sun: `<circle cx="26" cy="26" r="12" fill="#ffb52e" stroke="#8a5410" stroke-width="2.5"/>` +
      [0, 45, 90, 135, 180, 225, 270, 315].map((a) =>
        `<line x1="26" y1="4" x2="26" y2="11" stroke="#ffb52e" stroke-width="4" stroke-linecap="round" transform="rotate(${a} 26 26)"/>`).join(''),
    rain: `<ellipse cx="26" cy="19" rx="17" ry="11" fill="#cfe8f7" stroke="#14507c" stroke-width="2.5"/>` +
      [14, 26, 38].map((x) => `<line x1="${x}" y1="33" x2="${x - 4}" y2="46" stroke="#3fa9e0" stroke-width="4.5" stroke-linecap="round"/>`).join(''),
    frost: [0, 60, 120].map((a) =>
      `<line x1="26" y1="5" x2="26" y2="47" stroke="#a8ecec" stroke-width="4.5" stroke-linecap="round" transform="rotate(${a} 26 26)"/>`).join('') +
      `<circle cx="26" cy="26" r="5" fill="#e8ffff"/>`,
    pests: `<ellipse cx="26" cy="30" rx="13" ry="15" fill="#b7d94e" stroke="#4a6414" stroke-width="2.5"/>` +
      `<line x1="26" y1="16" x2="26" y2="45" stroke="#4a6414" stroke-width="3"/>` +
      `<circle cx="19" cy="24" r="3" fill="#33470d"/><circle cx="33" cy="24" r="3" fill="#33470d"/>` +
      `<path d="M14 14 Q8 6 4 8 M38 14 Q44 6 48 8" stroke="#b7d94e" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 52 52">${art[key]}</svg>`;
}
export const dropIcon = (filled = true) =>
  `<svg viewBox="0 0 24 24"><path d="M12 2 C12 2 4 12 4 16 a8 8 0 0 0 16 0 C20 12 12 2 12 2Z" ` +
  `fill="${filled ? '#2e9be6' : 'rgba(46,155,230,.25)'}" stroke="#14507c" stroke-width="1.6"/></svg>`;

export function cardHtml(cardId, { mine = false, selected = false, affordable = true, keyHint = '' } = {}) {
  const card = cardById(cardId);
  const fam = FAMILIES[card.family];
  const cost = card.cost === 0 ? '<span class="free">FREE</span>'
    : Array.from({ length: card.cost }, () => dropIcon()).join('');
  const stats = card.kind === 'seed'
    ? `<span class="petals">${card.petals} PETALS</span><span class="grow">blooms in ${card.grow}</span>`
    : `<span class="petals">${card.kind.toUpperCase()} TRICK</span>`;
  return `<div class="card ${mine ? 'mine' : 'rival-card'} ${selected ? 'selected' : ''} ${affordable ? '' : 'unaffordable'}"
    data-card="${card.id}">
    <div class="band" style="background:${fam.colour}"></div>
    <div class="card-top"><div class="cost">${cost}</div>
      <div class="fam" style="color:${fam.deep}">${shapeIcon(fam.shape, fam.colour)}${fam.label.toUpperCase()}</div></div>
    <div class="card-name">${card.name}</div>
    <div class="card-stats">${stats}</div>
    <div class="card-text">${card.text}</div>
    ${keyHint ? `<div class="key">${keyHint}</div>` : ''}
  </div>`;
}

// Plant art by growth stage: seed mound, sprout, full bloom, overripe droop.
export function plantArt(card, stage) {
  const c = FAMILIES[card.family].colour;
  const stem = `<path d="M43 70 C43 52 43 40 43 30" stroke="#3f9e57" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const leaves = `<ellipse cx="30" cy="56" rx="13" ry="6" fill="#57b96b" transform="rotate(-28 30 56)"/>
    <ellipse cx="56" cy="50" rx="13" ry="6" fill="#57b96b" transform="rotate(28 56 50)"/>`;
  if (stage === 0) return `<svg class="plant-art" viewBox="0 0 86 72">
    <ellipse cx="43" cy="62" rx="26" ry="9" fill="#5a4630"/>
    <ellipse cx="43" cy="52" rx="9" ry="12" fill="${c}" stroke="rgba(0,0,0,.4)" stroke-width="2"/></svg>`;
  if (stage === 1) return `<svg class="plant-art" viewBox="0 0 86 72">${stem}${leaves}
    <circle cx="43" cy="24" r="10" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width="2"/></svg>`;
  const petals = [0, 60, 120, 180, 240, 300].map((a) =>
    `<ellipse cx="43" cy="12" rx="9" ry="13" fill="${stage === 3 ? '#a98a6a' : c}" stroke="rgba(0,0,0,.3)"
      transform="rotate(${a} 43 26)"/>`).join('');
  return `<svg class="plant-art" viewBox="0 0 86 72">${stem}${leaves}${petals}
    <circle cx="43" cy="26" r="8" fill="#ffe2a8" stroke="rgba(0,0,0,.3)" stroke-width="2"/></svg>`;
}

export function bedHtml(state, sideKey, bedIndex, { targetable = false } = {}) {
  const side = state[sideKey];
  const bed = side.beds[bedIndex];
  const soilFam = FAMILIES[bed.soil];
  let inner = `<div class="empty-note">EMPTY BED</div>`;
  let cls = '';
  if (bed.plant) {
    const card = cardById(bed.plant.cardId);
    const stage = stageOf(bed.plant);
    const pips = Array.from({ length: card.grow }, (_, i) =>
      `<i class="${bed.plant.progress > i ? (stage >= 2 ? 'bloom' : 'on') : ''}"></i>`).join('');
    inner = `${plantArt(card, stage)}
      <div class="plant-info"><div class="plant-name">${card.name}</div>
      <div class="stage">${STAGE_NAMES[stage]} · ${card.petals} PETALS</div>
      <div class="pips">${pips}</div></div>`;
    if (sideKey === 'you' && stage >= 2) cls = 'harvestable';
  }
  if (targetable && !bed.plant) cls += ' targetable';
  if (side.guarded) cls += ' guarded';
  return `<div class="bed ${cls}" data-bed="${sideKey}:${bedIndex}">${inner}
    <div class="soil" style="background:${soilFam.colour}">${shapeIcon(soilFam.shape, '#fff7e6', 21)}${soilFam.soil.toUpperCase()}</div>
  </div>`;
}

function scoreBox(state, sideKey, label) {
  const side = state[sideKey];
  const pct = Math.min(100, Math.round((side.petals / state.target) * 100));
  return `<div class="scorebox"><div class="who">${label}</div>
    <div class="nums">${side.petals} <small>/ ${state.target} petals</small> · ${side.vigor} <small>vigor</small></div>
    <div class="petalbar"><i style="width:${pct}%"></i></div></div>`;
}
export function forecastHtml(state) {
  const when = ['TODAY', 'TOMORROW', 'DAY +2'];
  return `<div class="forecast">${state.forecast.map((key, i) => {
    const w = WEATHERS[key];
    return `<div class="wx ${i === 0 ? 'today' : ''}">${weatherIcon(key)}
      <div><div class="wx-when">${when[i]}</div><div class="wx-label" style="color:${w.colour}">${w.label}</div>
      <div class="wx-rule">${w.rule}</div></div></div>`;
  }).join('')}</div>`;
}
export function intentHtml(state) {
  if (!state.intent) return `<div class="intent none">RIVAL INTENT: none this round — plant freely</div>`;
  const intent = INTENTS[state.intent];
  return `<div class="intent">RIVAL INTENT: ${intent.name.toUpperCase()} <small>— ${intent.rule}. Counter with guard / shade / mirror.</small></div>`;
}

// The whole duel table. selected = hand index or -1.
export function duelHtml(state, selected, muted) {
  const rivalHand = state.rival.hand.map((id) => cardHtml(id)).join('');
  const myHand = state.you.hand.map((id, i) => cardHtml(id, {
    mine: true, selected: i === selected,
    affordable: cardById(id).cost <= state.you.water, keyHint: String(i + 1),
  })).join('');
  const selectedCard = selected >= 0 ? cardById(state.you.hand[selected]) : null;
  const targetable = selectedCard && selectedCard.kind === 'seed';
  const banner = state.banner
    ? `<div class="combo-banner"><div class="cb-title">${state.banner.title}</div>
       <div class="cb-sub">${state.banner.sub}</div></div>` : '';
  return `<div class="duel">
    <div class="topbar">
      ${scoreBox(state, 'you', 'YOU · ROUND ' + state.turn)}
      ${forecastHtml(state)}
      ${scoreBox(state, 'rival', state.house.rival.toUpperCase() + ' · ' + state.house.name.toUpperCase())}
    </div>
    <div class="hand-row"><div class="hand-label">RIVAL HAND</div>${rivalHand}</div>
    ${intentHtml(state)}
    <div class="beds">${[0, 1, 2, 3].map((i) => bedHtml(state, 'rival', i)).join('')}</div>
    <div class="beds">${[0, 1, 2, 3].map((i) => bedHtml(state, 'you', i, { targetable })).join('')}</div>
    <div class="hand-row"><div class="hand-label">YOUR HAND</div>${myHand}</div>
    <div class="actionbar">
      <div class="water-box">${dropIcon()} ${state.you.water} WATER</div>
      <div class="log-line">${state.log[0] || ''}</div>
      <button class="small-btn" data-action="combos">18 GRAFT COMBOS (C)</button>
      <button class="small-btn" data-action="mute">${muted ? 'UNMUTE (M)' : 'MUTE (M)'}</button>
      <button class="big-btn" data-action="end-round" style="font-size:22px;padding:9px 26px">END ROUND ▸</button>
    </div>
    ${banner}
  </div>`;
}
