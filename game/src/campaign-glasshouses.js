// The campaign: 6 glasshouses, each a rival gardener with a stronger
// deck, a higher petal target and one house rule. Between houses you
// draft 1 of 3 cards and 1 of 3 tool relics (12 relics in the pool).
export const GLASSHOUSES = [
  { name: 'The Seedling Porch', rival: 'Pippa Sprout', target: 34, vigor: 16, water: 3,
    rule: 'A gentle first house. Learn the forecast.', deckBoost: 0, intentRate: 0.5 },
  { name: 'The Rain Arcade', rival: 'Moss Underhill', target: 38, vigor: 18, water: 3,
    rule: 'Rain rounds grant the rival extra water too.', deckBoost: 1, intentRate: 0.65 },
  { name: 'The Bee Nave', rival: 'Sister Honeydew', target: 40, vigor: 18, water: 4,
    rule: 'Pollinator blooms pay the rival +2 petals.', deckBoost: 1, intentRate: 0.75 },
  { name: 'The Frost Chapel', rival: 'Canon Coldframe', target: 44, vigor: 20, water: 4,
    rule: 'Frost comes twice as often in this house.', deckBoost: 2, intentRate: 0.85 },
  { name: 'The Sun Rotunda', rival: 'Madame Solstice', target: 46, vigor: 20, water: 4,
    rule: 'The rival starts with a bloom already planted.', deckBoost: 2, intentRate: 0.9 },
  { name: 'The Grand Conservatory', rival: 'The Head Gardener', target: 52, vigor: 22, water: 5,
    rule: 'Every intent is live, every round. Good luck.', deckBoost: 3, intentRate: 1 },
];

// 12 tool relics: passive edges drafted between glasshouses.
export const TOOL_RELICS = [
  { id: 'brass-can', name: 'Brass Watering Can', rule: '+1 water every round.' },
  { id: 'cloche-set', name: 'Cloche Set', rule: 'Your beds count as guarded in frost.' },
  { id: 'bee-hive', name: 'Pocket Bee Hive', rule: 'Bee Neighbour pays +2 more.' },
  { id: 'pruning-gloves', name: 'Pruning Gloves', rule: 'Overripe plants never hurt your vigor.' },
  { id: 'seed-satchel', name: 'Seed Satchel', rule: 'Draw an extra card each round.' },
  { id: 'sun-dial', name: 'Brass Sun Dial', rule: 'Sun blooms pay +2 petals.' },
  { id: 'rain-chain', name: 'Rain Chain', rule: 'Rain rounds give you +2 water.' },
  { id: 'frost-lantern', name: 'Frost Lantern', rule: 'Frost blooms pay +2 petals.' },
  { id: 'grafting-knife', name: 'Grafting Knife', rule: 'Every graft combo pays +1.' },
  { id: 'compost-bin', name: 'Compost Bin', rule: 'Wilted plants refund 1 water.' },
  { id: 'glass-bell', name: 'Glass Bell', rule: 'Pests can never eat your sprouts.' },
  { id: 'golden-trowel', name: 'Golden Trowel', rule: 'Start each duel with 4 petals.' },
];
export const relicById = (id) => TOOL_RELICS.find((r) => r.id === id);
export const hasRelic = (relics, id) => (relics || []).includes(id);
