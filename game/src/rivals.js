// The 8-rival campaign ladder of the orbital dockyard, easiest berth first.
export const RIVALS = [
  { name: "Pippa Scrap", title: "Berth 1 · Scrap Broker", hull: 34, bite: 5, shield: 4, heal: 4, suit: "cargo", hue: "#c792ff", quirk: "Guards often. Punch through the shield." },
  { name: "Old Man Vex", title: "Berth 2 · Keelwright", hull: 38, bite: 6, shield: 6, heal: 0, suit: "hull", hue: "#ff9a3d", quirk: "Slow, heavy strikes you can brace for." },
  { name: "Sister Volt", title: "Berth 3 · Reactor Nun", hull: 40, bite: 7, shield: 3, heal: 5, suit: "reactor", hue: "#37e0d4", quirk: "Surges, then hits twice as hard." },
  { name: "Captain Brine", title: "Berth 4 · Manifest Pirate", hull: 44, bite: 8, shield: 5, heal: 4, suit: "cargo", hue: "#ff6b9d", quirk: "Steals tempo: repairs when hurt." },
  { name: "The Foreman", title: "Berth 5 · Union Enforcer", hull: 48, bite: 11, shield: 7, heal: 0, suit: "crew", hue: "#ffd94d", quirk: "Crew combos make his shield huge." },
  { name: "Madame Orbit", title: "Berth 6 · Dock Aristocrat", hull: 52, bite: 15, shield: 6, heal: 6, suit: "reactor", hue: "#7dd0ff", quirk: "Alternates flourish and repair." },
  { name: "Karg the Welder", title: "Berth 7 · Hull Butcher", hull: 56, bite: 12, shield: 5, heal: 5, suit: "hull", hue: "#ff7a59", quirk: "Pierces half your shield." },
  { name: "Admiral Null", title: "Berth 8 · Harbourmaster", hull: 64, bite: 16, shield: 8, heal: 7, suit: "crew", hue: "#e8f4ff", quirk: "Reads your combos. Draft heavy, finish fast." },
];
export const rivalAt = (i) => RIVALS[Math.min(i, RIVALS.length - 1)];
