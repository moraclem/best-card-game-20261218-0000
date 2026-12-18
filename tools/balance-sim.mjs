// Balance sim: random bot vs greedy counter-play bot in the player seat,
// 200+ seeded duels each against the rival AI. Greedy must win clearly
// more; no duel may hang past the engine round cap.
import { createDuel, playCard, harvest, harvestAllBlooms, endRound, stageOf, mulberry32 } from '../game/src/duel-engine.js';
import { chooseGreedyPlays } from '../game/src/rival-ai.js';
import { cardById } from '../game/src/cards-data.js';

function randomTurn(state, rng) {
  // Harvest sometimes, play random affordable cards into random beds.
  for (let i = 0; i < 4; i++) {
    if (state.you.beds[i].plant && stageOf(state.you.beds[i].plant) >= 2 && rng() < 0.6) harvest(state, 'you', i);
  }
  for (let tries = 0; tries < 8 && !state.winner; tries++) {
    const hand = state.you.hand;
    if (!hand.length) break;
    const idx = Math.floor(rng() * hand.length);
    const card = cardById(hand[idx]);
    const empty = state.you.beds.map((b, i) => (b.plant ? -1 : i)).filter((i) => i >= 0);
    const bed = empty.length ? empty[Math.floor(rng() * empty.length)] : -1;
    if (!playCard(state, 'you', idx, bed)) break;
  }
}
function greedyTurn(state) {
  harvestAllBlooms(state, 'you');
  // Greedy plays reference hand indices; apply highest index first so
  // earlier indices stay valid as cards leave the hand.
  const actions = chooseGreedyPlays(state, 'you').sort((a, b) => b.handIndex - a.handIndex);
  for (const action of actions) {
    if (state.winner) break;
    playCard(state, 'you', action.handIndex, action.bedIndex ?? -1);
  }
  harvestAllBlooms(state, 'you');
}
function runBot(bot, duels) {
  let wins = 0, rounds = 0, longest = 0;
  for (let seed = 1; seed <= duels; seed++) {
    const houseIndex = seed % 6;
    const state = createDuel({ seed: seed * 7919, houseIndex });
    const rng = mulberry32(seed * 104729);
    while (!state.winner && state.turn <= 45) {
      if (bot === 'greedy') greedyTurn(state); else randomTurn(state, rng);
      if (!state.winner) endRound(state);
    }
    if (state.winner === 'you') wins++;
    rounds += state.turn;
    longest = Math.max(longest, state.turn);
  }
  return { wins, duels, rate: (wins / duels).toFixed(3), avgRounds: (rounds / duels).toFixed(1), longest };
}
const duels = Number(process.argv[2] || 240);
console.log('random bot:', runBot('random', duels));
console.log('greedy bot:', runBot('greedy', duels));
