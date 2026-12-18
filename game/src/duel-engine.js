// The duel engine: pure rules, no DOM. Plant seeds into four soil beds,
// grow them seed -> sprout -> bloom against a telegraphed 3-turn weather
// forecast, harvest blooms for petals before they go overripe and wilt.
// First to the petal target, or the rival whose vigor wilts to zero, wins.
import { cardById, starterDeckIds, FAMILY_KEYS } from './cards-data.js';
import { openingForecast, rollForecast, growthSteps } from './forecast-weather.js';
import { combosForHarvest } from './graft-combos.js';
import { chooseIntent, chooseGreedyPlays, INTENTS } from './rival-ai.js';
import { GLASSHOUSES, hasRelic } from './campaign-glasshouses.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled(ids, rng) {
  const deck = ids.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
const emptyBeds = () => FAMILY_KEYS.map((soil) => ({ soil, plant: null }));
function makeSide(deckIds, house, rng) {
  const deck = shuffled(deckIds, rng);
  return {
    petals: 0, vigor: house.vigor, water: house.water,
    hand: deck.splice(0, 5), deck, discard: [], beds: emptyBeds(),
    guarded: false, shaded: false, mirrored: false, chilled: false, waterPenalty: 0,
  };
}
export function stageOf(plant) {
  if (!plant) return -1;
  const need = cardById(plant.cardId).grow;
  if (plant.progress > need) return 3; // overripe
  if (plant.progress >= need) return 2; // bloom
  if (plant.progress > 0) return 1; // sprout
  return 0; // seed
}
export const STAGE_NAMES = ['SEED', 'SPROUT', 'BLOOM', 'OVERRIPE'];

export function createDuel({ seed = 1, houseIndex = 0, relics = [], drafted = [] } = {}) {
  const rng = mulberry32(seed);
  const house = GLASSHOUSES[houseIndex];
  const rivalDeck = starterDeckIds();
  for (let i = 0; i < house.deckBoost; i++) rivalDeck.push('frost-3', 'rain-3', 'sun-2', 'polli-2');
  const state = {
    rng, house, houseIndex, relics, turn: 1, target: house.target,
    forecast: openingForecast(rng),
    you: makeSide(starterDeckIds().concat(drafted), house, rng),
    rival: makeSide(rivalDeck, house, rng),
    intent: null, winner: null, log: [], banner: null, lastEvents: [],
  };
  if (hasRelic(relics, 'golden-trowel')) state.you.petals = 4;
  if (houseIndex === 4) { // Sun Rotunda: rival starts with a bloom planted
    state.rival.beds[0].plant = { cardId: 'sun-1', progress: 2 };
  }
  state.intent = chooseIntent(state, rng, house.intentRate);
  say(state, 'Round 1. ' + house.rival + ' shows intent: ' + intentName(state) + '.');
  return state;
}
export const intentName = (state) => (state.intent ? INTENTS[state.intent].name : 'No intent');
function say(state, text) { state.log.unshift(text); state.log = state.log.slice(0, 6); }
function emit(state, event) { state.lastEvents.push(event); if (event.text) say(state, event.text); }

function drawUpTo(state, side, count) {
  while (side.hand.length < count) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) return;
      side.deck = shuffled(side.discard, state.rng);
      side.discard = [];
    }
    side.hand.push(side.deck.pop());
  }
}
export function canPlay(state, sideKey, handIndex, bedIndex) {
  const side = state[sideKey];
  const card = cardById(side.hand[handIndex]);
  if (!card || state.winner) return false;
  if (card.cost > side.water) return false;
  if (card.kind === 'seed') return bedIndex >= 0 && bedIndex < 4 && !side.beds[bedIndex].plant;
  return true;
}

// Play one card from hand. Seeds need a bed; tricks resolve at once.
export function playCard(state, sideKey, handIndex, bedIndex = -1) {
  if (!canPlay(state, sideKey, handIndex, bedIndex)) return false;
  const side = state[sideKey];
  const foe = state[sideKey === 'you' ? 'rival' : 'you'];
  const card = cardById(side.hand[handIndex]);
  side.water -= card.cost;
  side.hand.splice(handIndex, 1);
  side.discard.push(card.id);
  const who = sideKey === 'you' ? 'You' : state.house.rival;
  if (card.kind === 'seed') {
    side.beds[bedIndex].plant = { cardId: card.id, progress: 0 };
    emit(state, { kind: 'plant', side: sideKey, bed: bedIndex, text: who + ' planted ' + card.name + '.' });
  } else if (card.kind === 'guard') {
    side.guarded = true;
    emit(state, { kind: 'guard', side: sideKey, text: who + ' guarded every bed with ' + card.name + '.' });
  } else if (card.kind === 'shade') {
    side.shaded = true;
    emit(state, { kind: 'shade', side: sideKey, text: who + ' shaded against the intent.' });
  } else if (card.kind === 'mirror') {
    side.mirrored = true;
    emit(state, { kind: 'mirror', side: sideKey, text: who + ' mirrored the intent back.' });
  } else if (card.kind === 'water') {
    side.water += 2;
    emit(state, { kind: 'water', side: sideKey, text: who + ' gained 2 water.' });
  } else if (card.kind === 'rush') {
    const targets = card.id === 'rain-10'
      ? side.beds.filter((b) => b.plant && stageOf(b.plant) < 2)
      : [side.beds.filter((b) => b.plant && stageOf(b.plant) < 2)
          .sort((a, b) => cardById(b.plant.cardId).petals - cardById(a.plant.cardId).petals)[0]].filter(Boolean);
    for (const bed of targets) bed.plant.progress = Math.min(bed.plant.progress + 1, cardById(bed.plant.cardId).grow);
    emit(state, { kind: 'rush', side: sideKey, text: who + ' rushed growth with ' + card.name + '.' });
  } else if (card.kind === 'feast') {
    const blooming = side.beds.some((b) => b.plant && stageOf(b.plant) === 2 && cardById(b.plant.cardId).family === card.family);
    const gain = blooming ? 3 : 0;
    side.petals += gain;
    emit(state, { kind: 'feast', side: sideKey, amount: gain, text: who + ' feasted for ' + gain + ' petals.' });
  } else if (card.kind === 'prune') {
    const sprout = foe.beds.filter((b) => b.plant && stageOf(b.plant) === 1)
      .sort((a, b) => cardById(b.plant.cardId).petals - cardById(a.plant.cardId).petals)[0];
    if (sprout) sprout.plant.progress = 0;
    emit(state, { kind: 'prune', side: sideKey, text: who + ' pruned a sprout back to seed.' });
  } else if (card.kind === 'chill') {
    foe.chilled = true;
    emit(state, { kind: 'chill', side: sideKey, text: who + ' chilled the rival beds.' });
  }
  checkWinner(state);
  return true;
}

// Harvest a bloom (full petals + graft combos) or an overripe plant (half).
export function harvest(state, sideKey, bedIndex) {
  const side = state[sideKey];
  const bed = side.beds[bedIndex];
  if (!bed.plant || state.winner) return false;
  const stage = stageOf(bed.plant);
  if (stage < 2) return false;
  const card = cardById(bed.plant.cardId);
  const guarded = side.guarded || (sideKey === 'you' && hasRelic(state.relics, 'cloche-set'));
  const combos = stage === 2
    ? combosForHarvest({ beds: side.beds, bedIndex, card, weather: state.forecast[0], guarded })
    : [];
  let bonus = combos.reduce((sum, c) => sum + c.bonus, 0);
  if (sideKey === 'you' && combos.length) {
    if (hasRelic(state.relics, 'grafting-knife')) bonus += combos.length;
    if (hasRelic(state.relics, 'bee-hive') && combos.some((c) => c.id === 'bee-neighbour')) bonus += 2;
    if (hasRelic(state.relics, 'sun-dial') && card.family === 'sun') bonus += 2;
    if (hasRelic(state.relics, 'frost-lantern') && card.family === 'frost') bonus += 2;
  }
  if (sideKey === 'rival' && state.intent === 'race' && !state.you.shaded && !state.you.mirrored) bonus += 4;
  if (sideKey === 'rival' && state.houseIndex === 2 && card.family === 'polli') bonus += 2;
  const gain = (stage === 3 ? Math.floor(card.petals / 2) : card.petals) + bonus;
  side.petals += gain;
  bed.plant = null;
  const who = sideKey === 'you' ? 'You' : state.house.rival;
  emit(state, { kind: 'harvest', side: sideKey, bed: bedIndex, amount: gain, combos: combos.map((c) => c.name),
    text: who + ' harvested ' + card.name + ' for ' + gain + ' petals' +
      (combos.length ? ' (' + combos.map((c) => c.name).join(' + ') + ')' : '') + '.' });
  if (combos.length) {
    state.banner = { title: 'GRAFT COMBO: ' + combos[0].name.toUpperCase(),
      sub: combos.map((c) => c.name + ' +' + c.bonus).join('  ·  ') + '  =  +' + bonus + ' bonus petals' };
  }
  checkWinner(state);
  return true;
}
export function harvestAllBlooms(state, sideKey) {
  for (let i = 0; i < 4; i++) {
    if (state[sideKey].beds[i].plant && stageOf(state[sideKey].beds[i].plant) >= 2) harvest(state, sideKey, i);
  }
}
function checkWinner(state) {
  if (state.winner) return;
  if (state.you.petals >= state.target || state.rival.vigor <= 0) state.winner = 'you';
  else if (state.rival.petals >= state.target || state.you.vigor <= 0) state.winner = 'rival';
  if (state.winner) say(state, state.winner === 'you' ? 'You win the glasshouse!' : state.house.rival + ' wins the glasshouse.');
}

function pestsEat(state, sideKey, why) {
  const side = state[sideKey];
  if (side.guarded) { say(state, why + ' — but the beds were guarded.'); return; }
  if (sideKey === 'you' && hasRelic(state.relics, 'glass-bell')) { say(state, why + ' — the Glass Bell rings them off.'); return; }
  const sprout = side.beds.filter((b) => b.plant && stageOf(b.plant) === 1)
    .sort((a, b) => cardById(b.plant.cardId).petals - cardById(a.plant.cardId).petals)[0];
  if (sprout) {
    const name = cardById(sprout.plant.cardId).name;
    sprout.plant = null;
    emit(state, { kind: 'pests', side: sideKey, text: why + ': pests ate ' + name + '.' });
  }
}
function growSide(state, sideKey, weather, intentBlocksGrowth) {
  const side = state[sideKey];
  const guarded = side.guarded || (sideKey === 'you' && hasRelic(state.relics, 'cloche-set'));
  for (const bed of side.beds) {
    if (!bed.plant) continue;
    const card = cardById(bed.plant.cardId);
    let steps = growthSteps(bed.plant, card, weather, guarded || bed.soil === card.family, side.chilled);
    if (intentBlocksGrowth && !guarded) steps = 0;
    bed.plant.progress += steps;
    if (bed.plant.progress > card.grow + 1) { // left overripe too long: it wilts
      bed.plant = null;
      const hurt = sideKey === 'you' && hasRelic(state.relics, 'pruning-gloves') ? 0 : 2;
      side.vigor -= hurt;
      if (sideKey === 'you' && hasRelic(state.relics, 'compost-bin')) side.water += 1;
      emit(state, { kind: 'wilt', side: sideKey, text: card.name + ' wilted unharvested. Vigor -' + hurt + '.' });
    }
  }
}

// End the round: rival harvests and plays, weather resolves, intent lands,
// hands refill, water resets, a fresh intent is telegraphed.
export function endRound(state) {
  if (state.winner) return;
  state.lastEvents = [];
  harvestAllBlooms(state, 'rival');
  if (!state.winner) {
    // Highest hand index first, so splicing played cards keeps indices valid.
    for (const action of chooseGreedyPlays(state, 'rival').sort((a, b) => b.handIndex - a.handIndex)) {
      playCard(state, 'rival', action.handIndex, action.bedIndex ?? -1);
      if (state.winner) return;
    }
  }
  const weather = rollForecast(state.forecast, state.rng);
  const intent = state.intent;
  const blockedAll = state.you.shaded || state.you.mirrored;
  const blockedBeds = blockedAll || state.you.guarded;
  if (intent && blockedAll) say(state, 'Intent blocked: ' + INTENTS[intent].name + '.');
  if (intent === 'pests' && !blockedBeds) pestsEat(state, 'you', 'Released pests');
  if (intent === 'pests' && state.you.mirrored) pestsEat(state, 'rival', 'Mirrored pests');
  if (weather === 'pests') { pestsEat(state, 'you', 'Pest weather'); pestsEat(state, 'rival', 'Pest weather'); }
  const youStalled = (intent === 'shade' || intent === 'frostbite') && !blockedBeds;
  growSide(state, 'you', weather, youStalled);
  growSide(state, 'rival', weather, state.you.mirrored && (intent === 'shade' || intent === 'frostbite'));
  if (intent === 'drought' && !blockedAll) state.you.waterPenalty = 2;
  if (intent === 'drought' && state.you.mirrored) state.rival.waterPenalty = 2;
  checkWinner(state);
  if (state.winner) return;
  state.turn += 1;
  if (state.turn > 40) { // a long duel is settled on petals, never hangs
    state.winner = state.you.petals >= state.rival.petals ? 'you' : 'rival';
    say(state, 'Round limit: settled on petals.');
    return;
  }
  for (const sideKey of ['you', 'rival']) {
    const side = state[sideKey];
    side.guarded = side.shaded = side.mirrored = side.chilled = false;
    side.water = state.house.water - side.waterPenalty;
    if (weather === 'rain') side.water += 1 + (sideKey === 'you' && hasRelic(state.relics, 'rain-chain') ? 1 : 0);
    if (sideKey === 'you' && hasRelic(state.relics, 'brass-can')) side.water += 1;
    side.water = Math.max(1, side.water);
    side.waterPenalty = 0;
    drawUpTo(state, side, sideKey === 'you' && hasRelic(state.relics, 'seed-satchel') ? 6 : 5);
  }
  state.intent = chooseIntent(state, state.rng, state.house.intentRate);
  say(state, 'Round ' + state.turn + ' — weather was ' + weather.toUpperCase() +
    '. Intent: ' + intentName(state) + '.');
}
