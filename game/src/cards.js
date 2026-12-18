// Card pool for Orbital Dockyard: 112 distinct named cards, 4 suits, 28 combos.
export const SUITS = [
  { id: "hull", mark: "▲", label: "HULL", color: "#ff9a3d", soft: "#4a2a12" },
  { id: "reactor", mark: "●", label: "REACTOR", color: "#37e0d4", soft: "#0d3538" },
  { id: "cargo", mark: "◆", label: "CARGO", color: "#c792ff", soft: "#2c1a47" },
  { id: "crew", mark: "■", label: "CREW", color: "#ffd94d", soft: "#453a0d" },
];
export const suitById = (id) => SUITS.find((s) => s.id === id);

const TIERS = ["Scrap", "Patchwork", "Dockside", "Reinforced", "Polished", "Prototype", "Flagship"];
const ARCHETYPES = [
  { key: "ram", noun: "Ram Tug", verb: "strike", glyph: "➤" },
  { key: "plate", noun: "Bulkhead", verb: "guard", glyph: "⬢" },
  { key: "coil", noun: "Winch Coil", verb: "surge", glyph: "↯" },
  { key: "drone", noun: "Welder Drone", verb: "mend", glyph: "✚" },
];
const SUIT_FLAVOUR = {
  hull: ["Battered", "Riveted", "Armoured", "Keel"],
  reactor: ["Ion", "Plasma", "Fusion", "Arc"],
  cargo: ["Sealed", "Manifest", "Bonded", "Vault"],
  crew: ["Veteran", "Union", "Night-Shift", "Captain's"],
};

// 4 suits x 4 archetypes x 7 tiers = 112 distinct cards, each a real pool entry.
export function buildCardPool() {
  const pool = [];
  for (const suit of SUITS) {
    for (const arch of ARCHETYPES) {
      for (let tier = 0; tier < TIERS.length; tier++) {
        const cost = Math.min(4, 1 + Math.floor(tier / 2) + (arch.key === "coil" ? 1 : 0));
        const power = 1 + tier + (arch.key === "ram" ? 2 : 0);
        const guard = arch.key === "plate" ? 3 + tier : arch.key === "drone" ? 2 + Math.floor(tier / 2) : Math.floor(tier / 2);
        pool.push({
          id: `${suit.id}-${arch.key}-${tier}`,
          name: `${TIERS[tier]} ${SUIT_FLAVOUR[suit.id][tier % 4]} ${arch.noun}`,
          suit: suit.id, arch: arch.key, verb: arch.verb, glyph: arch.glyph,
          tier, cost, power, guard,
          text: cardText(arch.verb, power, guard, tier),
        });
      }
    }
  }
  return pool;
}
function cardText(verb, power, guard, tier) {
  if (verb === "strike") return `Hit rival hull for ${power}.`;
  if (verb === "guard") return `Raise ${guard} shield. Brace ${Math.ceil(power / 2)}.`;
  if (verb === "surge") return `Gain 1 energy. Draw ${tier >= 4 ? 2 : 1}. Hit ${Math.ceil(power / 2)}.`;
  return `Repair ${guard} hull. Hit ${Math.ceil(power / 2)}.`;
}
export const CARD_POOL = buildCardPool();
export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// 28 named combos: suit pairs, suit runs, archetype pairs, verb chains.
export const COMBOS = [
  ["Keel & Current", "hull+reactor", 4, 0], ["Armoured Manifest", "hull+cargo", 0, 6],
  ["Crew Behind Plate", "hull+crew", 0, 7], ["Charged Freight", "reactor+cargo", 5, 0],
  ["Hot Hands", "reactor+crew", 4, 3], ["Payday Shift", "cargo+crew", 3, 5],
  ["Full Hull Line", "hull x3", 8, 4], ["Reactor Choir", "reactor x3", 9, 0],
  ["Cargo Wall", "cargo x3", 2, 10], ["Crew Muster", "crew x3", 5, 6],
  ["Twin Rams", "ram x2", 6, 0], ["Double Bulkhead", "plate x2", 0, 9],
  ["Coil Cascade", "coil x2", 5, 2], ["Drone Swarm", "drone x2", 3, 6],
  ["Ram & Plate", "ram+plate", 4, 5], ["Ram & Coil", "ram+coil", 7, 0],
  ["Ram & Drone", "ram+drone", 5, 4], ["Plate & Coil", "plate+coil", 2, 7],
  ["Plate & Drone", "plate+drone", 0, 10], ["Coil & Drone", "coil+drone", 4, 5],
  ["Strike Chain", "strike x3", 8, 0], ["Brace Chain", "guard x3", 0, 11],
  ["Surge Chain", "surge x3", 7, 3], ["Mend Chain", "mend x3", 3, 8],
  ["Four Suits Docked", "all suits", 10, 8], ["All Four Jobs", "all arch", 9, 7],
  ["Flagship Salute", "tier6 played", 6, 6], ["Scrapyard Miracle", "tier0 x3", 7, 7],
].map(([name, needs, dmg, shield], i) => ({ id: "combo" + i, name, needs, dmg: Math.ceil(dmg / 2), shield: Math.ceil(shield / 2) }));

export function starterDeckIds() {
  const ids = [];
  for (const suit of SUITS) for (const arch of ARCHETYPES)
    ids.push(`${suit.id}-${arch.key}-${arch.key === "ram" ? 2 : 1}`);
  ids.push("hull-ram-3", "reactor-coil-3", "cargo-plate-2", "crew-drone-2",
    "hull-plate-3", "reactor-ram-2", "cargo-coil-2", "crew-ram-3");
  return ids; // 24-card starter deck drawn from the 112-card pool
}
