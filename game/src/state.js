// Game state and rules for Kite & Cannon. Pure logic, no DOM: the same code
// runs the browser game and the headless balance simulation.
//
// The one rule on the table: each round, compare lane power in Rigging, Deck
// and Hold. The higher side deals the difference to the enemy ship; Shield in
// that lane soaks it up first. First ship to 0 life sinks.

import { LANES, buildDeck, cardDef, shuffleInPlace } from "./cards.js";

export const START_LIFE = 30;
export const HAND_CAP = 8;

export function seededRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function freshSide(rng, owner) {
  return {
    owner, life: START_LIFE, gust: 3,
    deck: buildDeck(rng, owner), hand: [], discard: [], exhausted: [],
    chainSuit: null, chainCount: 0, suitsPlayed: [],
  };
}

export function createGame(seed = 7) {
  const rng = seededRng(seed);
  const state = {
    seed, rng, round: 1, phase: "player", winner: null,
    player: freshSide(rng, "player"),
    vex: freshSide(rng, "vex"),
    lanes: { rigging: { player: [], vex: [] }, deck: { player: [], vex: [] }, hold: { player: [], vex: [] } },
    deckDrawUsed: { player: false, vex: false },
    intent: null, log: [], events: [],
    stats: { biggestChain: 0, damageDealt: 0, damageTaken: 0, cardsPlayed: 0 },
    damageToVexThisRound: 0,
  };
  drawCards(state, "player", 5);
  drawCards(state, "vex", 5);
  state.intent = rollIntent(state);
  pushLog(state, `Round 1 — Vex shows her hand. ${state.intent.short}`);
  return state;
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.shift();
}

export function drawCards(state, sideName, count) {
  const side = state[sideName];
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) return;
      side.deck = shuffleInPlace(side.discard.splice(0), state.rng);
      pushLog(state, `${sideName === "player" ? "You reshuffle" : "Vex reshuffles"} the discard pile.`);
    }
    const card = side.deck.pop();
    if (side.hand.length >= HAND_CAP) {
      side.discard.push(card);
      pushLog(state, "Hand full — a drawn card is discarded.");
    } else {
      side.hand.push(card);
      state.events.push({ kind: "draw", side: sideName, uid: card.uid });
    }
  }
}

// Power a card contributes in a lane, lane bonus included.
export function cardPowerInLane(card, laneId) {
  const def = cardDef(card.defId);
  let power = def.power + card.bonus;
  if (laneId === "rigging" && def.suit === "wind") power += 1;
  return power;
}

export function cardShield(card) {
  return (cardDef(card.defId).shield || 0) + card.shieldBonus;
}

export function laneTotals(state, laneId) {
  const lane = state.lanes[laneId];
  const total = (sideName) => ({
    power: lane[sideName].reduce((s, c) => s + cardPowerInLane(c, laneId), 0),
    shield: lane[sideName].reduce((s, c) => s + cardShield(c), 0),
  });
  const totals = { player: total("player"), vex: total("vex") };
  if (state.intent && state.intent.kind === "cannonade" && state.intent.lane === laneId) {
    totals.vex.power += state.intent.amount;
    totals.vex.intentBonus = state.intent.amount;
  }
  return totals;
}

export function canPlay(state, sideName, card) {
  return state.phase !== "over" && state[sideName].gust >= cardDef(card.defId).cost;
}

// Play one card from a side's hand into a lane. Returns true if it happened.
export function playCard(state, sideName, uid, laneId) {
  const side = state[sideName];
  const foeName = sideName === "player" ? "vex" : "player";
  const foe = state[foeName];
  const index = side.hand.findIndex((c) => c.uid === uid);
  if (index < 0 || !state.lanes[laneId]) return false;
  const card = side.hand[index];
  const def = cardDef(card.defId);
  if (side.gust < def.cost) return false;

  side.gust -= def.cost;
  side.hand.splice(index, 1);
  card.bonus = 0; card.shieldBonus = 0;

  // Same-suit chain: the 2nd card of a suit in a row gains +1, 3rd +2, cap +3.
  if (side.chainSuit === def.suit) side.chainCount += 1;
  else { side.chainSuit = def.suit; side.chainCount = 1; }
  const chainBonus = Math.min(3, side.chainCount - 1);
  card.bonus += chainBonus;
  if (sideName === "player") {
    state.stats.biggestChain = Math.max(state.stats.biggestChain, side.chainCount);
    state.stats.cardsPlayed += 1;
  }
  if (def.comboSuit && side.suitsPlayed.includes(def.comboSuit)) card.bonus += def.comboPower;
  if (laneId === "hold" && def.suit === "gear") card.shieldBonus += 2;

  state.lanes[laneId][sideName].push(card);
  const who = sideName === "player" ? "You play" : "Vex plays";
  pushLog(state, `${who} ${def.name} → ${laneId.toUpperCase()}${chainBonus ? ` (CHAIN x${side.chainCount} +${chainBonus})` : ""}.`);
  state.events.push({ kind: "play", side: sideName, uid, lane: laneId, chain: side.chainCount });

  if (def.move) {
    let best = null;
    for (const other of LANES) {
      if (other.id === laneId) continue;
      for (const c of state.lanes[other.id][sideName]) {
        if (!best || cardPowerInLane(c, other.id) > cardPowerInLane(best.card, best.lane)) {
          best = { card: c, lane: other.id };
        }
      }
    }
    if (best) {
      const from = state.lanes[best.lane][sideName];
      from.splice(from.indexOf(best.card), 1);
      best.card.bonus += 2;
      state.lanes[laneId][sideName].push(best.card);
      pushLog(state, `Crosswind drags ${cardDef(best.card.defId).name} into ${laneId.toUpperCase()} (+2).`);
      state.events.push({ kind: "move", uid: best.card.uid, lane: laneId });
    }
  }
  if (def.burn) hurt(state, foeName, def.burn, def.name);
  if (def.heal) side.life = Math.min(START_LIFE, side.life + def.heal);
  if (def.gust) side.gust += def.gust;
  let draws = def.draw || 0;
  if (def.lookout) draws = side.suitsPlayed.includes("wind") ? 2 : 1;
  if (laneId === "deck" && !state.deckDrawUsed[sideName]) {
    state.deckDrawUsed[sideName] = true;
    draws += 1;
    pushLog(state, `Deck lane bonus: ${sideName === "player" ? "you draw" : "Vex draws"} 1.`);
  }
  side.suitsPlayed.push(def.suit);
  if (draws) drawCards(state, sideName, draws);
  checkSunk(state);
  return true;
}

function hurt(state, sideName, amount, source) {
  state[sideName].life -= amount;
  if (sideName === "vex") {
    state.damageToVexThisRound += amount;
    state.stats.damageDealt += amount;
  } else {
    state.stats.damageTaken += amount;
  }
  state.events.push({ kind: "damage", side: sideName, amount, source });
}

function checkSunk(state) {
  if (state.phase === "over") return;
  if (state.vex.life <= 0 && state.player.life <= 0) finish(state, state.player.life >= state.vex.life ? "player" : "vex");
  else if (state.vex.life <= 0) finish(state, "player");
  else if (state.player.life <= 0) finish(state, "vex");
}

function finish(state, winner) {
  state.phase = "over";
  state.winner = winner;
  pushLog(state, winner === "player" ? "Vex's sky-ship breaks apart. You win!" : "Your ship goes down. Vex wins.");
}

// Vex telegraphs one big move every round; the banner names the counter.
export function rollIntent(state) {
  const kinds = ["cannonade", "boarding", "repair", "cannonade"];
  const kind = kinds[Math.floor(state.rng() * kinds.length)];
  if (kind === "cannonade") {
    const lane = LANES[Math.floor(state.rng() * LANES.length)].id;
    const amount = 3 + Math.min(3, Math.floor(state.round / 3));
    return {
      kind, lane, amount,
      title: `VEX INTENT: CANNONADE ${lane.toUpperCase()} +${amount}`,
      counter: `Counter: stack power or Shield in ${lane.toUpperCase()}, or concede it and win the other lanes.`,
      short: `Cannonade brewing in ${lane.toUpperCase()}.`,
    };
  }
  if (kind === "boarding") {
    return {
      kind, lane: "rigging", amount: 2, need: 5,
      title: "VEX INTENT: BOARDING — steals 2 life",
      counter: "Counter: reach 5+ power in RIGGING to throw her crew back.",
      short: "Boarding party climbing the rigging.",
    };
  }
  return {
    kind, amount: 3, need: 7,
    title: "VEX INTENT: REPAIR — regains 3 life",
    counter: "Counter: deal 7+ damage to Vex this round to smash the repair crew.",
    short: "Vex's crew is patching the hull.",
  };
}

// Resolve all three lanes, then the telegraphed intent, then set up the
// next round (or end the game).
export function resolveRound(state) {
  const summary = [];
  for (const lane of LANES) {
    const totals = laneTotals(state, lane.id);
    const diff = totals.player.power - totals.vex.power;
    if (diff > 0) {
      const dealt = Math.max(0, diff - totals.vex.shield);
      if (dealt) hurt(state, "vex", dealt, lane.name);
      summary.push(`${lane.name} ${totals.player.power}–${totals.vex.power}: Vex takes ${dealt}.`);
      state.events.push({ kind: "lane", lane: lane.id, winner: "player", amount: dealt });
    } else if (diff < 0) {
      const dealt = Math.max(0, -diff - totals.player.shield);
      if (dealt) hurt(state, "player", dealt, lane.name);
      summary.push(`${lane.name} ${totals.player.power}–${totals.vex.power}: you take ${dealt}.`);
      state.events.push({ kind: "lane", lane: lane.id, winner: "vex", amount: dealt });
    } else {
      summary.push(`${lane.name} tied ${totals.player.power}–${totals.vex.power}.`);
      state.events.push({ kind: "lane", lane: lane.id, winner: "tie", amount: 0 });
    }
  }
  const intent = state.intent;
  if (intent && intent.kind === "boarding" && state.phase !== "over") {
    const rigging = laneTotals(state, "rigging").player.power;
    if (rigging >= intent.need) {
      summary.push(`Boarding repelled (Rigging ${rigging} ≥ ${intent.need}).`);
    } else {
      hurt(state, "player", intent.amount, "Boarding");
      state.vex.life = Math.min(START_LIFE, state.vex.life + intent.amount);
      summary.push(`Boarding succeeds: Vex steals ${intent.amount} life (Rigging ${rigging} < ${intent.need}).`);
    }
  }
  if (intent && intent.kind === "repair" && state.phase !== "over") {
    if (state.damageToVexThisRound >= intent.need) {
      summary.push(`Repair smashed (${state.damageToVexThisRound} damage dealt).`);
    } else {
      state.vex.life = Math.min(START_LIFE, state.vex.life + intent.amount);
      summary.push(`Vex repairs ${intent.amount} life (only ${state.damageToVexThisRound} damage dealt).`);
    }
  }
  for (const line of summary) pushLog(state, line);
  checkSunk(state);
  if (state.phase === "over") return summary;

  for (const lane of LANES) {
    for (const sideName of ["player", "vex"]) {
      for (const card of state.lanes[lane.id][sideName]) {
        card.bonus = 0; card.shieldBonus = 0;
        if (cardDef(card.defId).exhaust) state[sideName].exhausted.push(card);
        else state[sideName].discard.push(card);
      }
      state.lanes[lane.id][sideName] = [];
    }
  }
  state.round += 1;
  const gustCap = Math.min(6, 2 + state.round); // 3,4,5,6,6…
  for (const sideName of ["player", "vex"]) {
    const side = state[sideName];
    side.gust = gustCap;
    side.chainSuit = null; side.chainCount = 0; side.suitsPlayed = [];
  }
  state.deckDrawUsed = { player: false, vex: false };
  state.damageToVexThisRound = 0;
  drawCards(state, "player", 2);
  drawCards(state, "vex", 2);
  state.intent = rollIntent(state);
  state.phase = "player";
  pushLog(state, `Round ${state.round} — Gust ${gustCap}. ${state.intent.short}`);
  return summary;
}
