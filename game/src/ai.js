// Captain Vex: a readable greedy opponent. Her hand is face-up, her intent is
// telegraphed, and her placement logic follows rules the player can learn:
// flip a lane she is losing narrowly, feed her cannonade lane, keep Shield
// where she is ahead, and never waste a big card on a lane already won big.

import { LANES, cardDef } from "./cards.js";
import { laneTotals, playCard, resolveRound } from "./state.js";

function laneScore(state, card, laneId) {
  const def = cardDef(card.defId);
  const totals = laneTotals(state, laneId);
  const mine = totals.vex.power;
  const theirs = totals.player.power;
  let power = def.power;
  if (laneId === "rigging" && def.suit === "wind") power += 1;
  if (state.vex.chainSuit === def.suit) power += Math.min(3, state.vex.chainCount);
  if (def.comboSuit && state.vex.suitsPlayed.includes(def.comboSuit)) power += def.comboPower;

  let score = power + (def.shield || 0) * 0.8 + (def.burn || 0) * 1.3
    + (def.draw || 0) * 1.1 + (def.gust || 0) * 0.9 + (def.heal || 0);
  const after = mine + power - theirs;
  if (mine <= theirs && after > 0) score += 3.5;          // flips the lane
  else if (mine > theirs && mine - theirs >= 5) score -= 3; // already won big
  else if (theirs - mine >= 8) score -= 2.5;              // hopeless lane
  if (state.intent && state.intent.kind === "cannonade" && state.intent.lane === laneId) score += 2;
  if (state.intent && state.intent.kind === "repair" && (def.shield || 0) > 0) score += 1;
  if (laneId === "hold" && def.suit === "gear") score += 1.2;
  if (laneId === "deck" && !state.deckDrawUsed.vex) score += 1;
  return score / (def.cost + 0.6);
}

// Vex commits her cards FIRST each round, face-up on the lanes, next to her
// telegraphed intent. The player then answers with full information — that is
// the counterplay the whole game is built around. Returns her plays.
export function vexCommits(state) {
  state.phase = "player";
  const plays = [];
  for (let guard = 0; guard < 12; guard++) {
    let best = null;
    for (const card of state.vex.hand) {
      const def = cardDef(card.defId);
      if (def.cost > state.vex.gust) continue;
      for (const lane of LANES) {
        const score = laneScore(state, card, lane.id) + state.rng() * 0.35;
        if (!best || score > best.score) best = { card, lane: lane.id, score };
      }
    }
    if (!best || best.score < 0.55) break;
    if (playCard(state, "vex", best.card.uid, best.lane)) {
      plays.push({ name: cardDef(best.card.defId).name, lane: best.lane });
    } else break;
    if (state.phase === "over") return plays;
  }
  return plays;
}

// The player ends the round: lanes clash, the intent lands, and if both
// ships still float Vex commits first for the next round.
export function playerEndsTurn(state) {
  if (state.phase === "over") return [];
  const summary = resolveRound(state);
  if (state.phase !== "over") vexCommits(state);
  return summary;
}
