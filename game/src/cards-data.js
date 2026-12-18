// The 48 seed-and-trick cards of the glasshouse, in four families.
// A family is told apart by colour AND shape, never by text alone:
// sun = amber triangle, rain = blue circle, frost = pale diamond,
// pollinator = pink flower-star. Cost is paid in water drops.
export const FAMILIES = {
  sun:  { label: 'Sun',        shape: 'triangle', colour: '#f5a623', deep: '#8a5410', soil: 'Baked Loam' },
  rain: { label: 'Rain',       shape: 'circle',   colour: '#2e9be6', deep: '#14507c', soil: 'River Silt' },
  frost:{ label: 'Frost',      shape: 'diamond',  colour: '#9fe8e2', deep: '#1d6b66', soil: 'Cold Chalk' },
  polli:{ label: 'Pollinator', shape: 'flower',   colour: '#f06ba8', deep: '#8c2455', soil: 'Bee Meadow' },
};
export const FAMILY_KEYS = Object.keys(FAMILIES);

// Each row: name, kind, water cost, turns to bloom, petals at harvest, rule text.
// kind: seed (planted in a bed) or a trick played from hand at once:
// guard, water, rush, mirror, shade, prune, feast, chill.
const ROWS = {
  sun: [
    ['Marigold Spark', 'seed', 1, 2, 4, 'Fast amber bloom.'],
    ['Solar Poppy', 'seed', 2, 2, 6, 'Loves a sunny forecast.'],
    ['Brass Sunflower', 'seed', 3, 3, 10, 'Slow, huge, worth it.'],
    ['Cinder Dahlia', 'seed', 2, 3, 8, 'Blooms late, pays well.'],
    ['Amber Zinnia', 'seed', 1, 3, 6, 'Cheap seed, patient petals.'],
    ['Noon Marigold', 'seed', 2, 1, 4, 'Blooms almost at once.'],
    ['Gilded Cosmos', 'seed', 3, 2, 9, 'Pricey and quick.'],
    ['Ember Aster', 'seed', 1, 2, 5, 'A warm little earner.'],
    ['Glass Shade', 'shade', 1, 0, 0, 'Block the rival intent this round.'],
    ['Sun Mirror', 'mirror', 2, 0, 0, 'Copy the rival intent back at them.'],
    ['Heat Lamp', 'rush', 1, 0, 0, 'One of your plants grows a stage now.'],
    ['Solar Feast', 'feast', 2, 0, 3, 'Gain 3 petals if a sun plant blooms.'],
  ],
  rain: [
    ['Pond Iris', 'seed', 1, 2, 4, 'Drinks deep, blooms blue.'],
    ['Monsoon Lily', 'seed', 2, 2, 7, 'Rain makes it race.'],
    ['River Hyacinth', 'seed', 2, 3, 8, 'Steady silt-lover.'],
    ['Cloud Orchid', 'seed', 3, 3, 11, 'The rain crown jewel.'],
    ['Dewdrop Violet', 'seed', 1, 1, 3, 'Tiny, instant, honest.'],
    ['Storm Petunia', 'seed', 2, 2, 6, 'Thrives under grey glass.'],
    ['Mist Fern Bloom', 'seed', 1, 3, 6, 'Slow mist, soft petals.'],
    ['Lagoon Bell', 'seed', 3, 2, 9, 'Big bell, bigger payout.'],
    ['Rain Barrel', 'water', 0, 0, 0, 'Gain 2 water drops now.'],
    ['Mist Guard', 'guard', 1, 0, 0, 'Guard all your beds this round.'],
    ['Cloudburst', 'rush', 2, 0, 0, 'All your plants grow a stage now.'],
    ['Pruning Shears', 'prune', 1, 0, 0, 'Cut a rival sprout back to seed.'],
  ],
  frost: [
    ['Winter Camellia', 'seed', 2, 3, 9, 'Frost only makes it prouder.'],
    ['Glass Snowdrop', 'seed', 1, 2, 5, 'First flower of the cold.'],
    ['Icicle Lupin', 'seed', 2, 2, 7, 'Sharp blue spire.'],
    ['Aurora Hellebore', 'seed', 3, 3, 12, 'The richest bloom in the house.'],
    ['Frostbite Pansy', 'seed', 1, 1, 3, 'Small face, cold heart.'],
    ['Crystal Anemone', 'seed', 2, 3, 8, 'Petals like cut glass.'],
    ['Pale Primrose', 'seed', 1, 2, 4, 'Quiet and dependable.'],
    ['Glacier Rose', 'seed', 3, 2, 9, 'A rose that eats winter.'],
    ['Frost Cloche', 'guard', 1, 0, 0, 'Guard all your beds this round.'],
    ['Cold Snap', 'chill', 2, 0, 0, 'Rival plants do not grow this round.'],
    ['Thaw Water', 'water', 0, 0, 0, 'Gain 2 water drops now.'],
    ['Ice Mirror', 'mirror', 2, 0, 0, 'Copy the rival intent back at them.'],
  ],
  polli: [
    ['Bee Balm Crown', 'seed', 2, 2, 6, 'Bees queue for this one.'],
    ['Butterfly Bush', 'seed', 2, 3, 8, 'Wings love its neighbours.'],
    ['Honeysuckle Arch', 'seed', 3, 3, 10, 'Sweet arch, rich harvest.'],
    ['Clover Carpet', 'seed', 1, 2, 4, 'Humble, humming, happy.'],
    ['Lavender Wand', 'seed', 1, 2, 5, 'Calm purple spikes.'],
    ['Foxglove Tower', 'seed', 2, 2, 7, 'Tall bells, busy bees.'],
    ['Wild Rose Briar', 'seed', 3, 2, 9, 'Thorns outside, gold inside.'],
    ['Aster Starfield', 'seed', 1, 3, 6, 'A bed full of small stars.'],
    ['Bee Guard', 'guard', 1, 0, 0, 'Guard all your beds this round.'],
    ['Pollen Rush', 'rush', 1, 0, 0, 'One of your plants grows a stage now.'],
    ['Honey Feast', 'feast', 2, 0, 3, 'Gain 3 petals if a pollinator blooms.'],
    ['Shade Net', 'shade', 1, 0, 0, 'Block the rival intent this round.'],
  ],
};

export const CARDS = [];
export const CARD_BY_ID = {};
for (const fam of FAMILY_KEYS) {
  ROWS[fam].forEach((row, i) => {
    const card = {
      id: fam + '-' + i, name: row[0], family: fam, kind: row[1],
      cost: row[2], grow: row[3], petals: row[4], text: row[5],
    };
    CARDS.push(card);
    CARD_BY_ID[card.id] = card;
  });
}
export const cardById = (id) => CARD_BY_ID[id];
export const seedsOfFamily = (fam) => CARDS.filter((c) => c.family === fam && c.kind === 'seed');
export const tricksOfFamily = (fam) => CARDS.filter((c) => c.family === fam && c.kind !== 'seed');
export const isSeed = (card) => card.kind === 'seed';

// A starter deck: two copies of every cheap seed, one of the rest,
// trimmed per glasshouse by the campaign table.
export function starterDeckIds() {
  const ids = [];
  for (const card of CARDS) {
    ids.push(card.id);
    if (card.kind === 'seed' && card.cost <= 2) ids.push(card.id);
  }
  return ids;
}
