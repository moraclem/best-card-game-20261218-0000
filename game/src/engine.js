// Duel engine: turns, energy, shields, telegraphed intent, combo detection.
import { CARD_POOL, COMBOS, cardById } from "./cards.js";
import { rivalAt } from "./rivals.js";

export function makeRng(seed) {
  let s = seed >>> 0 || 123456789;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
export function shuffled(ids, rng) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function createDuel(deckIds, rivalIndex, seed) {
  const rng = makeRng(seed);
  const rival = rivalAt(rivalIndex);
  const rivalDeck = shuffled(CARD_POOL.filter((c) => c.tier <= 2 + Math.min(4, rivalIndex)).map((c) => c.id), rng);
  const st = {
    rivalIndex, rival, turn: 1, phase: "play", log: [],
    you: { hull: 40, maxHull: 40, shield: 0, energy: 3, maxEnergy: 3, hand: [], deck: shuffled(deckIds, rng), discard: [] },
    foe: { hull: rival.hull, maxHull: rival.hull, shield: 0, hand: rivalDeck.slice(0, 5), deck: rivalDeck.slice(5) },
    played: [], combosFired: [], intent: null, score: 0, winner: null,
  };
  drawCards(st, 5);
  st.intent = chooseIntent(st, rng);
  st.rngState = seed;
  return st;
}
export function drawCards(st, n) {
  for (let i = 0; i < n; i++) {
    if (!st.you.deck.length) { st.you.deck = shuffled(st.you.discard, makeRng(st.turn * 7919 + i)); st.you.discard = []; }
    if (st.you.deck.length && st.you.hand.length < 8) st.you.hand.push(st.you.deck.pop());
  }
}
function hurt(side, dmg, pierce = 0) {
  const through = Math.min(side.shield, Math.max(0, dmg - pierce));
  side.shield -= through;
  const rest = dmg - through;
  side.hull = Math.max(0, side.hull - rest);
  return rest;
}

// Which of the 28 combos the cards played this turn have switched on.
export function activeCombos(playedIds) {
  const cards = playedIds.map(cardById);
  const count = (fn) => cards.filter(fn).length;
  const has = (fn) => cards.some(fn);
  const checks = [
    () => has(c=>c.suit==="hull") && has(c=>c.suit==="reactor"),
    () => has(c=>c.suit==="hull") && has(c=>c.suit==="cargo"),
    () => has(c=>c.suit==="hull") && has(c=>c.suit==="crew"),
    () => has(c=>c.suit==="reactor") && has(c=>c.suit==="cargo"),
    () => has(c=>c.suit==="reactor") && has(c=>c.suit==="crew"),
    () => has(c=>c.suit==="cargo") && has(c=>c.suit==="crew"),
    () => count(c=>c.suit==="hull")>=3, () => count(c=>c.suit==="reactor")>=3,
    () => count(c=>c.suit==="cargo")>=3, () => count(c=>c.suit==="crew")>=3,
    () => count(c=>c.arch==="ram")>=2, () => count(c=>c.arch==="plate")>=2,
    () => count(c=>c.arch==="coil")>=2, () => count(c=>c.arch==="drone")>=2,
    () => has(c=>c.arch==="ram") && has(c=>c.arch==="plate"),
    () => has(c=>c.arch==="ram") && has(c=>c.arch==="coil"),
    () => has(c=>c.arch==="ram") && has(c=>c.arch==="drone"),
    () => has(c=>c.arch==="plate") && has(c=>c.arch==="coil"),
    () => has(c=>c.arch==="plate") && has(c=>c.arch==="drone"),
    () => has(c=>c.arch==="coil") && has(c=>c.arch==="drone"),
    () => count(c=>c.verb==="strike")>=3, () => count(c=>c.verb==="guard")>=3,
    () => count(c=>c.verb==="surge")>=3, () => count(c=>c.verb==="mend")>=3,
    () => ["hull","reactor","cargo","crew"].every(s=>has(c=>c.suit===s)),
    () => ["ram","plate","coil","drone"].every(a=>has(c=>c.arch===a)),
    () => has(c=>c.tier===6), () => count(c=>c.tier===0)>=3,
  ];
  return COMBOS.filter((_, i) => checks[i]());
}

// Forecast shown before you commit: damage, shield, and the counter to intent.
export function forecastPlay(st, handIndex) {
  const card = cardById(st.you.hand[handIndex]);
  if (!card) return null;
  const before = new Set(activeCombos(st.played).map((c) => c.id));
  const fresh = activeCombos([...st.played, card.id]).filter((c) => !before.has(c.id));
  let dmg = card.verb === "strike" ? card.power : Math.ceil(card.power / 2);
  let shield = card.verb === "guard" ? card.guard : 0;
  for (const c of fresh) { dmg += c.dmg; shield += c.shield; }
  const intent = st.intent;
  const counter = intent?.kind === "strike"
    ? (st.you.shield + shield >= intent.amount ? "COUNTERS the strike" : `still takes ${intent.amount - st.you.shield - shield}`)
    : intent?.kind === "guard" ? "hit now, before the shield" : "race the repair";
  return { card, dmg, shield, fresh, counter, affordable: card.cost <= st.you.energy };
}

export function playCard(st, handIndex) {
  const f = forecastPlay(st, handIndex);
  if (!f || !f.affordable || st.phase !== "play") return null;
  const card = f.card;
  st.you.energy -= card.cost;
  st.you.hand.splice(handIndex, 1);
  st.you.discard.push(card.id);
  st.played.push(card.id);
  if (card.verb === "surge") { st.you.energy += 1; drawCards(st, card.tier >= 4 ? 2 : 1); }
  if (card.verb === "mend") st.you.hull = Math.min(st.you.maxHull, st.you.hull + card.guard);
  st.you.shield += f.shield;
  const dealt = hurt(st.foe, f.dmg);
  st.score += dealt + f.fresh.length * 5;
  for (const c of f.fresh) if (!st.combosFired.includes(c.name)) st.combosFired.push(c.name);
  st.log.unshift(`${card.name}: ${dealt} hull damage${f.fresh.length ? " + " + f.fresh.map(c=>c.name).join(", ") : ""}`);
  if (st.foe.hull <= 0) { st.winner = "you"; st.phase = "done"; }
  return f;
}

// Rival intent is telegraphed a full turn ahead so it can be countered.
export function chooseIntent(st, rng) {
  const r = st.rival, roll = rng();
  const hurtFrac = st.foe.hull / st.foe.maxHull;
  if (r.heal && hurtFrac < 0.45 && roll < 0.4)
    return { kind: "mend", amount: r.heal, label: `REPAIR +${r.heal}`, hint: "Race it: strike now or the hull comes back." };
  if (roll < 0.3)
    return { kind: "guard", amount: r.shield, label: `BRACE +${r.shield} shield`, hint: "Hit this turn, before the plate lands." };
  const surge = roll > 0.85;
  const amount = r.bite + Math.floor(st.turn / 3) + (surge ? 4 : 0);
  return { kind: "strike", amount, label: `${surge ? "OVERCHARGED STRIKE" : "STRIKE"} ${amount}`, hint: `Brace ${amount} shield or take it on the hull.` };
}

export function endTurn(st, rng) {
  if (st.phase !== "play") return st;
  const it = st.intent;
  if (it.kind === "strike") hurt(st.you, it.amount, st.rivalIndex === 6 ? Math.ceil(it.amount / 2) : 0);
  if (it.kind === "guard") st.foe.shield += it.amount;
  if (it.kind === "mend") st.foe.hull = Math.min(st.foe.maxHull, st.foe.hull + it.amount);
  st.log.unshift(`${st.rival.name}: ${it.label}`);
  if (st.you.hull <= 0) { st.winner = "foe"; st.phase = "done"; return st; }
  st.turn += 1;
  st.you.shield = Math.floor(st.you.shield / 2);
  st.you.maxEnergy = Math.min(5, 3 + Math.floor(st.turn / 3));
  st.you.energy = st.you.maxEnergy;
  st.played = [];
  st.foe.hand = st.foe.deck.splice(0, 5);
  drawCards(st, Math.max(0, 5 - st.you.hand.length) + 1);
  st.intent = chooseIntent(st, rng);
  return st;
}
export function draftChoices(rivalIndex, seed) {
  const rng = makeRng(seed);
  const tierCap = Math.min(6, 2 + rivalIndex);
  const pool = shuffled(CARD_POOL.filter((c) => c.tier >= 1 && c.tier <= tierCap).map((c) => c.id), rng);
  return pool.slice(0, 3);
}
