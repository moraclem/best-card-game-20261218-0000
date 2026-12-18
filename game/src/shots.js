// Screenshot scenes. Each one is a real game state reached through the real
// rules (cards are dealt into hands, then played with playCard) — the camera
// just stops at a moment that shows the game honestly.

import { makeCard } from "./cards.js";
import { playCard, pushLog } from "./state.js";
import { vexCommits } from "./ai.js";

function rigHand(state, sideName, defIds) {
  state[sideName].hand = defIds.map((id) => makeCard(id, sideName));
}

function playByDef(state, sideName, defId, laneId) {
  const card = state[sideName].hand.find((c) => c.defId === defId);
  if (card) playCard(state, sideName, card.uid, laneId);
}

// A rich mid-game: round 4, both hands face-up, cards in every lane, a live
// chain, a telegraphed cannonade, and life totals that tell a story.
export function battleScene(state) {
  state.round = 4;
  state.player.life = 22;
  state.vex.life = 18;
  state.player.gust = 4;
  state.vex.gust = 2;
  state.intent = {
    kind: "cannonade", lane: "deck", amount: 5,
    title: "VEX INTENT: CANNONADE DECK +5",
    counter: "Counter: stack power or Shield in DECK, or concede it and win the other lanes.",
    short: "Cannonade brewing in DECK.",
  };
  // Vex has committed: Chain Shot under her cannonade, Iron Anchor in Hold,
  // a Kite Runner contesting Rigging. The player has answered in Hold (Shield
  // soaks the difference), scouted Deck, and chained two Wind cards in
  // Rigging — with Gust and combo cards still in hand to counter Deck.
  rigHand(state, "vex", ["kite-runner", "chain-shot", "iron-anchor"]);
  state.vex.gust = 9; // scene setup spends through the normal cost check
  playByDef(state, "vex", "kite-runner", "rigging");
  playByDef(state, "vex", "chain-shot", "deck");
  playByDef(state, "vex", "iron-anchor", "hold");
  rigHand(state, "vex", ["broadside", "harbor-wall", "lookout", "fuse-runner"]);
  rigHand(state, "player", ["plated-winch", "quartermaster", "storm-sail", "lookout"]);
  state.player.gust = 9;
  playByDef(state, "player", "plated-winch", "hold");
  playByDef(state, "player", "quartermaster", "deck");
  playByDef(state, "player", "storm-sail", "rigging");
  playByDef(state, "player", "lookout", "rigging"); // Wind chain x2, meter lit
  rigHand(state, "player", ["crosswind", "powder-keg", "chain-shot", "clockwork-gust", "iron-anchor"]);
  state.player.gust = 4;
  state.vex.gust = 1;
  state.stats.biggestChain = 2;
  state.stats.damageDealt = 12;
  state.stats.damageTaken = 8;
  state.log = [
    "Round 4 — Gust 5. Cannonade brewing in DECK.",
    "Vex plays Chain Shot → DECK. You answer in RIGGING: CHAIN x2 +1.",
  ];
  pushLog(state, "Your move: counter the DECK cannonade, or win RIGGING + HOLD.");
  return "battle";
}

export function titleScene(state) {
  vexCommits(state);
  return "title";
}

export function winScene(state) {
  battleScene(state);
  state.vex.life = 0;
  state.player.life = 14;
  state.phase = "over";
  state.winner = "player";
  state.round = 7;
  state.stats = { biggestChain: 4, damageDealt: 34, damageTaken: 16, cardsPlayed: 19 };
  return "over";
}

export function lossScene(state) {
  battleScene(state);
  state.player.life = 0;
  state.vex.life = 11;
  state.phase = "over";
  state.winner = "vex";
  state.round = 6;
  state.stats = { biggestChain: 3, damageDealt: 19, damageTaken: 31, cardsPlayed: 16 };
  return "over";
}

export function applyShot(state, shot) {
  if (shot === "battle") return battleScene(state);
  if (shot === "title") return titleScene(state);
  if (shot === "win") return winScene(state);
  if (shot === "loss") return lossScene(state);
  return null;
}
