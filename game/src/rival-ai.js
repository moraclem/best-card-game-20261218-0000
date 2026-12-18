// The rival gardener: a readable utility AI. Each round it commits an
// intent card face-up FIRST, so you can counter it with guard, shade or
// mirror cards. Its plays are greedy and legible: harvest blooms, plant
// into matching soil, guard when pests or frost are telegraphed.
import { cardById } from './cards-data.js';

export const INTENTS = {
  shade:  { name: 'Shade Your Beds', rule: 'Your plants grow 0 this round unless guarded', shape: 'triangle', colour: '#f5a623' },
  pests:  { name: 'Release the Pests', rule: 'Pests eat your best sprout unless guarded', shape: 'flower', colour: '#b7d94e' },
  race:   { name: 'Out-Bloom Race', rule: 'Rival blooms pay +4 petals this round', shape: 'circle', colour: '#f06ba8' },
  drought:{ name: 'Drink the Barrel', rule: 'You lose 2 water next round unless shaded', shape: 'diamond', colour: '#2e9be6' },
  frostbite: { name: 'Open the Vents', rule: 'Frost stalls your beds unless guarded', shape: 'diamond', colour: '#9fe8e2' },
};
export const INTENT_KEYS = Object.keys(INTENTS);
// Which trick kinds answer each intent, for the on-table counter hint.
export const INTENT_COUNTERS = {
  shade: ['guard', 'shade', 'mirror'], pests: ['guard', 'shade', 'mirror'],
  race: ['shade', 'mirror'], drought: ['shade', 'mirror'],
  frostbite: ['guard', 'shade', 'mirror'],
};

const blooms = (side) => side.beds.filter((b) => b.plant && b.plant.stage === 2).length;
const sprouts = (side) => side.beds.filter((b) => b.plant && b.plant.stage === 1).length;
const growing = (side) => side.beds.filter((b) => b.plant && b.plant.stage < 2).length;

// Utility score per intent, read straight off the visible table.
export function intentUtilities(state) {
  const you = state.you, rival = state.rival;
  return {
    shade: 2 + growing(you) * 2,
    pests: sprouts(you) * 4 + (state.forecast[0] === 'pests' ? 2 : 0),
    race: blooms(rival) * 4 + (rival.petals > you.petals ? 2 : 0),
    drought: you.hand.length >= 4 ? 5 : 2,
    frostbite: state.forecast[0] === 'frost' ? 3 : growing(you),
  };
}
export function chooseIntent(state, rng, intentRate) {
  if (rng() > intentRate) return null;
  const utils = intentUtilities(state);
  let best = null, bestScore = -1;
  for (const key of INTENT_KEYS) {
    const score = utils[key] + rng() * 1.5;
    if (score > bestScore) { bestScore = score; best = key; }
  }
  return best;
}

// Greedy readable plays for a side: returns action list the engine applies.
// Used by the rival, and by the balance-sim greedy bot for the player seat.
export function chooseGreedyPlays(state, sideKey) {
  const side = state[sideKey];
  const foe = state[sideKey === 'you' ? 'rival' : 'you'];
  const actions = [];
  let water = side.water;
  const weather = state.forecast[0];
  const intent = sideKey === 'you' ? state.intent : null;

  // 1. Counter a telegraphed threat: guard vs pests/frost/intent, shade vs drought.
  const threatened = weather === 'pests' || weather === 'frost' ||
    (intent && intent !== 'race');
  const guardIdx = side.hand.findIndex((id) => cardById(id).kind === 'guard' && cardById(id).cost <= water);
  if (threatened && guardIdx >= 0 && (sprouts(side) > 0 || growing(side) > 0)) {
    actions.push({ type: 'play', handIndex: guardIdx });
    water -= cardById(side.hand[guardIdx]).cost;
  } else if (intent === 'drought' || intent === 'shade') {
    const shadeIdx = side.hand.findIndex((id) => cardById(id).kind === 'shade' && cardById(id).cost <= water);
    if (shadeIdx >= 0) { actions.push({ type: 'play', handIndex: shadeIdx }); water -= cardById(side.hand[shadeIdx]).cost; }
  }
  // 2. Free water first, then plant the best seed into matching soil.
  side.hand.forEach((id, i) => {
    if (cardById(id).kind === 'water' && !actions.some((a) => a.handIndex === i)) {
      actions.push({ type: 'play', handIndex: i }); water += 2;
    }
  });
  const used = new Set(actions.map((a) => a.handIndex));
  const emptyBeds = side.beds.map((b, i) => (b.plant ? -1 : i)).filter((i) => i >= 0);
  const seeds = side.hand.map((id, i) => ({ card: cardById(id), i }))
    .filter((s) => s.card.kind === 'seed' && !used.has(s.i))
    .sort((a, b) => (b.card.petals / (b.card.grow + b.card.cost)) - (a.card.petals / (a.card.grow + a.card.cost)));
  for (const seed of seeds) {
    if (seed.card.cost > water || emptyBeds.length === 0) continue;
    let bed = emptyBeds.find((i) => side.beds[i].soil === seed.card.family);
    if (bed === undefined) bed = emptyBeds[0];
    // Hold frost seeds for frost, sun seeds for sun, when the forecast is close.
    const favoured = state.forecast.slice(0, 2).includes(seed.card.family === 'polli' ? 'sun' : seed.card.family);
    if (!favoured && seed.card.cost >= 3 && emptyBeds.length > 1) continue;
    actions.push({ type: 'play', handIndex: seed.i, bedIndex: bed });
    water -= seed.card.cost;
    emptyBeds.splice(emptyBeds.indexOf(bed), 1);
    used.add(seed.i);
  }
  // 3. Rush a near-bloom, feast on a bloom, prune a rival sprout.
  side.hand.forEach((id, i) => {
    if (used.has(i)) return;
    const card = cardById(id);
    if (card.cost > water) return;
    if (card.kind === 'rush' && side.beds.some((b) => b.plant && b.plant.stage < 2)) {
      actions.push({ type: 'play', handIndex: i }); water -= card.cost; used.add(i);
    } else if (card.kind === 'feast' && blooms(side) > 0) {
      actions.push({ type: 'play', handIndex: i }); water -= card.cost; used.add(i);
    } else if (card.kind === 'prune' && sprouts(foe) > 0) {
      actions.push({ type: 'play', handIndex: i }); water -= card.cost; used.add(i);
    } else if (card.kind === 'chill' && growing(foe) >= 2) {
      actions.push({ type: 'play', handIndex: i }); water -= card.cost; used.add(i);
    }
  });
  return actions;
}
