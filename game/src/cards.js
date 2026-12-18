// Card catalogue for Kite & Cannon: four suits told apart by colour AND shape,
// fifteen distinct cards, twenty-four cards per deck. Data only, no rules here.

export const SUITS = {
  wind:   { name: "Wind",   glyph: "▲", colour: "#12b5a5", ink: "#04332e" },
  flame:  { name: "Flame",  glyph: "◆", colour: "#f06423", ink: "#471a05" },
  gear:   { name: "Gear",   glyph: "■", colour: "#e8a812", ink: "#42300a" },
  anchor: { name: "Anchor", glyph: "●", colour: "#8b5cf6", ink: "#2a1454" },
};

export const LANES = [
  { id: "rigging", name: "RIGGING", bonus: "Wind ▲ cards +1 power here" },
  { id: "deck",    name: "DECK",    bonus: "First card played here each round draws 1" },
  { id: "hold",    name: "HOLD",    bonus: "Gear ■ cards gain Shield 2 here" },
];

// Fields: cost = gust, power = lane strength, shield = absorbs lane damage,
// burn = direct life damage, draw/gust/heal = on-play gains,
// combo = extra power when that suit was already played this round,
// move = pull your strongest card from another lane into this one (+2),
// exhaust = leaves the game instead of going to the discard pile.
export const CARD_DEFS = [
  { id: "kite-runner",   name: "Kite Runner",   suit: "wind",   cost: 1, power: 2, draw: 1, copies: 2,
    text: "Draw 1 card." },
  { id: "lookout",       name: "Crow's Lookout", suit: "wind",  cost: 1, power: 1, copies: 2,
    text: "Draw 2 after a Wind ▲ card, else draw 1.", lookout: true },
  { id: "crosswind",     name: "Crosswind",     suit: "wind",   cost: 2, power: 3, move: true, copies: 2,
    text: "Pull your strongest other card here. It gains +2." },
  { id: "storm-sail",    name: "Storm Sail",    suit: "wind",   cost: 3, power: 5, copies: 1,
    text: "A whole gale in one sail." },
  { id: "fuse-runner",   name: "Fuse Runner",   suit: "flame",  cost: 1, power: 2, burn: 1, copies: 1,
    text: "Burn 1: Vex loses 1 life at once." },
  { id: "chain-shot",    name: "Chain Shot",    suit: "flame",  cost: 2, power: 3, comboSuit: "flame", comboPower: 2, copies: 2,
    text: "+2 power if you already played Flame ◆ this round." },
  { id: "powder-keg",    name: "Powder Keg",    suit: "flame",  cost: 3, power: 2, burn: 4, exhaust: true, copies: 2,
    text: "Burn 4 to Vex, then exhausts." },
  { id: "broadside",     name: "Full Broadside", suit: "flame", cost: 4, power: 7, copies: 1,
    text: "Every cannon on the rail, once." },
  { id: "clockwork-gust", name: "Clockwork Gust", suit: "gear", cost: 1, power: 1, gust: 2, copies: 2,
    text: "Gain +2 Gust to spend this round." },
  { id: "plated-winch",  name: "Plated Winch",  suit: "gear",   cost: 2, power: 2, shield: 3, copies: 2,
    text: "Shield 3 soaks up lane damage." },
  { id: "brass-crane",   name: "Brass Crane",   suit: "gear",   cost: 3, power: 4, shield: 2, copies: 1,
    text: "Shield 2. Lifts a cannon like a teacup." },
  { id: "quartermaster", name: "Quartermaster", suit: "anchor", cost: 1, power: 1, shield: 1, draw: 1, copies: 1,
    text: "Shield 1. Draw 1 card." },
  { id: "harbor-wall",   name: "Harbor Wall",   suit: "anchor", cost: 2, power: 1, shield: 5, copies: 2,
    text: "Shield 5. A wall that floats." },
  { id: "boarding-hook", name: "Boarding Hook", suit: "anchor", cost: 2, power: 3, burn: 2, heal: 2, copies: 1,
    text: "Steal 2 life from the enemy ship." },
  { id: "iron-anchor",   name: "Iron Anchor",   suit: "anchor", cost: 3, power: 5, shield: 2, copies: 2,
    text: "Shield 2. Dropped, not thrown." },
];

export const DECK_SIZE = CARD_DEFS.reduce((sum, d) => sum + d.copies, 0); // 24

const BY_ID = new Map(CARD_DEFS.map((d) => [d.id, d]));
export function cardDef(id) { return BY_ID.get(id); }

let uidCounter = 0;
// Build one shuffled 24-card deck of fresh instances for a side.
export function buildDeck(rng, owner) {
  const deck = [];
  for (const def of CARD_DEFS) {
    for (let i = 0; i < def.copies; i++) {
      deck.push({ uid: `${owner}-${uidCounter++}`, defId: def.id, owner, bonus: 0, shieldBonus: 0 });
    }
  }
  shuffleInPlace(deck, rng);
  return deck;
}

export function shuffleInPlace(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// A fresh instance of one named card (used by the screenshot scenes, which
// then play it through the normal rules).
export function makeCard(defId, owner) {
  return { uid: `${owner}-scene-${uidCounter++}`, defId, owner, bonus: 0, shieldBonus: 0 };
}
