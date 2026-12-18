// Glasshouse Gambit boot: title, campaign map, duels, drafts, win/loss.
// Screenshot states render real game states via URL hash:
// #shot=cover | title | win | loss (deterministic seeds, no compositing).
import { CARDS, cardById } from './cards-data.js';
import { GLASSHOUSES, TOOL_RELICS, relicById } from './campaign-glasshouses.js';
import { GRAFT_COMBOS } from './graft-combos.js';
import { createDuel, playCard, harvest, endRound, stageOf, mulberry32, shuffled } from './duel-engine.js';
import { duelHtml, cardHtml } from './render-table.js';
import { dealHandIn, snapIntoBed, shakeTable, flipIntentIn, petalBurst, floatingNumber, winConfettiPetals, elementCentre } from './card-animations.js';
import * as sfx from './audio-synth.js';
import { attachInput, fitStageToWindow } from './input-controls.js';

const stage = document.getElementById('stage');
const campaign = { houseIndex: 0, relics: [], drafted: [], cleared: 0, seed: 20261218 };
let screen = 'title';
let duel = null;
let selected = -1;
let bedFocus = 0;
let showCombos = false;
let draftChoices = null;

function render(html) { stage.innerHTML = html + (showCombos ? combosOverlayHtml() : ''); }
function combosOverlayHtml() {
  const rows = GRAFT_COMBOS.map((c) =>
    `<div><b>${c.name}</b> <span class="cb-bonus">+${c.bonus}</span> — ${c.rule}</div>`).join('');
  return `<div class="combo-overlay"><h2>THE 18 GRAFT COMBOS</h2><div class="combo-grid">${rows}</div>
    <p style="text-align:center;margin-top:16px;font-size:19px">Best three grafts pay at harvest. Press C or Esc to close.</p></div>`;
}
function campaignMapHtml() {
  return `<div class="campaign-map">${GLASSHOUSES.map((house, i) => `
    <div class="house-node ${i < campaign.cleared ? 'done' : ''} ${i === campaign.houseIndex ? 'current' : ''}">
      <div class="hn-name">${i + 1}. ${house.name}</div>
      <div class="hn-rival">vs ${house.rival}</div>
      <div class="hn-target">first to ${house.target} petals</div>
    </div>`).join('')}</div>`;
}
function titleHtml() {
  return `<div class="screen">
    <div class="game-title">GLASSHOUSE<br>GAMBIT</div>
    <div class="game-sub">Out-bloom the rival gardener — the weather is telegraphed, the intent is face-up, the beds are yours to graft.</div>
    <div class="number-chips">
      <div class="chip"><b>48</b><span>SEED CARDS</span></div>
      <div class="chip"><b>6</b><span>GLASSHOUSES</span></div>
      <div class="chip"><b>18</b><span>GRAFT COMBOS</span></div>
      <div class="chip"><b>3</b><span>TURN FORECAST</span></div>
      <div class="chip"><b>12</b><span>TOOL RELICS</span></div>
    </div>
    ${campaignMapHtml()}
    <div class="howto">Plant seeds in <b>4 soil beds</b>, grow them <b>seed → sprout → bloom</b> against the
      <b>3-turn weather forecast</b>, counter the rival's <b>face-up intent</b> with guard / shade / mirror,
      and harvest before blooms go <b>overripe and wilt</b>. Keys 1–5 select, Enter plants, Space ends the round.</div>
    <div style="margin-top:20px;display:flex;gap:16px">
      <button class="big-btn" data-action="start-campaign">ENTER THE GLASSHOUSES ▸</button>
      <button class="small-btn" data-action="combos" style="font-size:20px">18 GRAFT COMBOS</button>
    </div>
  </div>`;
}
function startDuel(houseIndex) {
  duel = createDuel({ seed: campaign.seed + houseIndex * 131, houseIndex,
    relics: campaign.relics, drafted: campaign.drafted });
  screen = 'duel';
  selected = -1;
  render(duelHtml(duel, selected, sfx.isMuted()));
  dealHandIn(stage);
  sfx.soundDeal();
}
function refreshDuel(animateDeal = false) {
  render(duelHtml(duel, selected, sfx.isMuted()));
  if (animateDeal) dealHandIn(stage);
}
function afterPlayerMove(eventsBefore) {
  refreshDuel();
  if (duel.winner) setTimeout(showEnd, 900);
}
function tryPlay(handIndex, bedIndex) {
  const card = cardById(duel.you.hand[handIndex]);
  if (!card) return;
  if (card.kind === 'seed' && bedIndex < 0) { selected = handIndex; refreshDuel(); return; }
  if (playCard(duel, 'you', handIndex, bedIndex)) {
    selected = -1;
    if (card.kind === 'seed') sfx.soundPlant(); else sfx.soundTrick();
    afterPlayerMove();
    if (bedIndex >= 0) snapIntoBed(stage.querySelector(`[data-bed="you:${bedIndex}"]`));
  } else {
    shakeTable(stage);
  }
}
function tryHarvest(bedIndex) {
  const bedEl = stage.querySelector(`[data-bed="you:${bedIndex}"]`);
  const centre = elementCentre(stage, bedEl);
  const before = duel.you.petals;
  if (harvest(duel, 'you', bedIndex)) {
    const gain = duel.you.petals - before;
    if (duel.banner) sfx.soundCombo(); else sfx.soundHarvest();
    afterPlayerMove();
    petalBurst(stage, centre.x, centre.y, duel.banner ? 36 : 20);
    floatingNumber(stage, centre.x - 30, centre.y - 20, '+' + gain + ' PETALS');
  }
}
function finishRound() {
  if (screen !== 'duel' || duel.winner) return;
  duel.banner = null;
  endRound(duel);
  selected = -1;
  const pests = duel.lastEvents.some((e) => e.kind === 'pests' && e.side === 'you');
  if (pests) { sfx.soundPests(); shakeTable(stage); }
  refreshDuel(true);
  flipIntentIn(stage);
  sfx.soundDeal();
  if (duel.winner) setTimeout(showEnd, 1000);
}
function showEnd() {
  const won = duel.winner === 'you';
  screen = won ? 'win' : 'loss';
  if (won) { campaign.cleared = Math.max(campaign.cleared, campaign.houseIndex + 1); sfx.soundWin(); }
  else sfx.soundLose();
  const last = campaign.houseIndex >= GLASSHOUSES.length - 1;
  render(`<div class="screen" style="justify-content:center">
    <div class="end-title" style="color:${won ? '#ffc95e' : '#9fc4e8'}">${won ? 'YOU WIN THE<br>GLASSHOUSE!' : 'YOUR BEDS<br>WITHER…'}</div>
    <div class="end-score">${duel.house.name} — You <b>${duel.you.petals} petals</b> (${duel.you.vigor} vigor)
      vs ${duel.house.rival} <b>${duel.rival.petals} petals</b> (${duel.rival.vigor} vigor) · target ${duel.target}</div>
    <div class="howto">${won
      ? (last ? 'The Grand Conservatory is yours. Campaign complete — every glasshouse bloomed for you.'
              : 'Draft a card and a tool relic, then face the next glasshouse.')
      : 'The forecast was honest; the timing was not. Replant and counter the intent earlier.'}</div>
    <div style="margin-top:26px;display:flex;gap:16px">
      ${won && !last ? '<button class="big-btn" data-action="draft">DRAFT &amp; CONTINUE ▸</button>' : ''}
      <button class="big-btn" data-action="restart">${won && last ? 'PLAY AGAIN' : 'RETRY THIS HOUSE'}</button>
      <button class="small-btn" data-action="title" style="font-size:20px">TITLE</button>
    </div>
    ${campaignMapHtml()}
  </div>`);
  if (won) winConfettiPetals(stage);
}
function showDraft() {
  screen = 'draft';
  const rng = mulberry32(campaign.seed + campaign.houseIndex * 977);
  const cardPool = shuffled(CARDS.map((c) => c.id), rng).slice(0, 3);
  const relicPool = shuffled(TOOL_RELICS.filter((r) => !campaign.relics.includes(r.id)), rng).slice(0, 3);
  draftChoices = { cards: cardPool, relics: relicPool, pickedCard: null };
  render(`<div class="screen">
    <div class="game-title" style="font-size:56px">DRAFT YOUR EDGE</div>
    <div class="game-sub">Pick 1 of 3 cards to add to your deck, then 1 of 3 tool relics.</div>
    <div class="draft-row">${cardPool.map((id) =>
      `<div class="draft-pick" data-pick="card:${id}">${cardHtml(id, { mine: true })}</div>`).join('')}</div>
    <div class="draft-row" style="margin-top:0">${relicPool.map((relic) =>
      `<div class="draft-pick relic-card" data-pick="relic:${relic.id}">
        <div class="rc-name">${relic.name}</div><div class="rc-rule">${relic.rule}</div></div>`).join('')}</div>
  </div>`);
}

// ---- screenshot states: real duels, hand-set to a readable mid-game ----
function coverState() {
  campaign.houseIndex = 2;
  duel = createDuel({ seed: 424242, houseIndex: 2, relics: ['bee-hive'] });
  duel.turn = 6;
  duel.forecast = ['pests', 'sun', 'rain'];
  duel.intent = 'pests';
  duel.you.petals = 27; duel.you.vigor = 14; duel.you.water = 4;
  duel.rival.petals = 22; duel.rival.vigor = 12;
  duel.you.hand = ['sun-2', 'frost-3', 'polli-8', 'rain-1', 'polli-2'];
  duel.rival.hand = ['frost-0', 'sun-5', 'rain-3', 'polli-0', 'sun-8'];
  duel.you.beds[0].plant = { cardId: 'sun-1', progress: 2 };
  duel.you.beds[1].plant = { cardId: 'rain-3', progress: 1 };
  duel.you.beds[2].plant = { cardId: 'frost-3', progress: 3 };
  duel.you.beds[3].plant = { cardId: 'polli-1', progress: 2 };
  duel.rival.beds[0].plant = { cardId: 'sun-2', progress: 1 };
  duel.rival.beds[1].plant = { cardId: 'rain-1', progress: 2 };
  duel.rival.beds[2].plant = { cardId: 'frost-0', progress: 0 };
  duel.rival.beds[3].plant = { cardId: 'polli-2', progress: 2 };
  duel.banner = { title: 'GRAFT COMBO: RAINBOW ROW',
    sub: 'Rainbow Row +8  ·  Bee Neighbour +3  ·  Matching Soil +2  =  +13 bonus petals' };
  duel.log = ['Round 6 — pests telegraphed TODAY. Guard your sprouts or harvest the blooms!'];
  screen = 'duel';
  selected = 0;
  render(duelHtml(duel, selected, false));
}
function endShot(won) {
  campaign.houseIndex = won ? 5 : 3;
  campaign.cleared = won ? 6 : 3;
  duel = createDuel({ seed: 777, houseIndex: campaign.houseIndex });
  duel.you.petals = won ? 52 : 31;
  duel.rival.petals = won ? 41 : 44;
  duel.you.vigor = won ? 15 : 6;
  duel.rival.vigor = won ? 9 : 13;
  duel.winner = won ? 'you' : 'rival';
  showEnd();
  if (won) winConfettiPetals(stage, 46);
}

const actions = {
  onAction(action) {
    if (action === 'start-campaign') { campaign.houseIndex = 0; campaign.cleared = 0; startDuel(0); }
    else if (action === 'end-round') finishRound();
    else if (action === 'combos') { showCombos = !showCombos; screen === 'duel' ? refreshDuel() : render(titleHtml()); }
    else if (action === 'close-overlay') { showCombos = false; screen === 'duel' ? refreshDuel() : render(titleHtml()); }
    else if (action === 'mute') { sfx.toggleMute(); if (screen === 'duel') refreshDuel(); }
    else if (action === 'draft') showDraft();
    else if (action === 'restart') startDuel(campaign.houseIndex);
    else if (action === 'title') { screen = 'title'; render(titleHtml()); }
  },
  onPick(pick) {
    const [kind, id] = pick.split(':');
    if (kind === 'card') {
      campaign.drafted.push(id);
      draftChoices.pickedCard = id;
      document.querySelectorAll('[data-pick^="card:"]').forEach((el) => { el.style.opacity = el.dataset.pick === pick ? '1' : '.35'; });
      sfx.soundPlant();
    } else if (kind === 'relic') {
      campaign.relics.push(id);
      campaign.houseIndex = Math.min(GLASSHOUSES.length - 1, campaign.houseIndex + 1);
      sfx.soundCombo();
      startDuel(campaign.houseIndex);
    }
  },
  onSelectCard(index) {
    if (screen !== 'duel' || index < 0 || index >= duel.you.hand.length) return;
    const card = cardById(duel.you.hand[index]);
    if (card.kind !== 'seed') { tryPlay(index, -1); return; }
    selected = selected === index ? -1 : index;
    sfx.soundSelect();
    refreshDuel();
  },
  onBed(side, index) {
    if (screen !== 'duel' || side !== 'you') return;
    bedFocus = index;
    const bed = duel.you.beds[index];
    if (bed.plant && stageOf(bed.plant) >= 2) { tryHarvest(index); return; }
    if (selected >= 0) tryPlay(selected, index);
  },
  onDragToBed(handIndex, side, index) {
    if (screen !== 'duel' || side !== 'you') return;
    tryPlay(handIndex, index);
  },
  onMoveBedFocus(delta) { bedFocus = (bedFocus + delta + 4) % 4; },
  onConfirmBed() { if (screen === 'duel') actions.onBed('you', bedFocus); },
};
attachInput(stage, actions);
fitStageToWindow(stage);

const shot = new URLSearchParams(location.hash.slice(1)).get('shot');
if (shot) stage.classList.add('still'); // crisp still frame for screenshots
if (shot === 'cover') coverState();
else if (shot === 'win') endShot(true);
else if (shot === 'loss') endShot(false);
else render(titleHtml());
