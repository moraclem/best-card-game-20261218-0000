// The 18 graft combos: named bonuses for how plants sit next to each
// other in the four beds. Checked at harvest; the banner names the graft
// and the bonus petals it paid, so combos are readable, not hidden math.
import { cardById } from './cards-data.js';

// Each combo: id, name, bonus petals, plain rule, and a test that gets
// { beds, bedIndex, card, weather, guarded } at harvest time.
const famAt = (beds, i) => (beds[i] && beds[i].plant ? cardById(beds[i].plant.cardId).family : null);
const stageAt = (beds, i) => (beds[i] && beds[i].plant ? beds[i].plant.stage : -1);
const neighbours = (i) => [i - 1, i + 1].filter((j) => j >= 0 && j < 4);
const neighbourFams = (beds, i) => neighbours(i).map((j) => famAt(beds, j));

export const GRAFT_COMBOS = [
  { id: 'twin-beds', name: 'Twin Beds', bonus: 3, rule: 'Same family in the next bed',
    test: (c) => neighbourFams(c.beds, c.bedIndex).includes(c.card.family) },
  { id: 'bee-neighbour', name: 'Bee Neighbour', bonus: 3, rule: 'Pollinator plant next door',
    test: (c) => c.card.family !== 'polli' && neighbourFams(c.beds, c.bedIndex).includes('polli') },
  { id: 'winter-cloche', name: 'Winter Cloche', bonus: 4, rule: 'Guarded frost bloom in frost',
    test: (c) => c.card.family === 'frost' && c.weather === 'frost' && c.guarded },
  { id: 'sun-trap', name: 'Sun Trap', bonus: 4, rule: 'Sun bloom harvested under sun',
    test: (c) => c.card.family === 'sun' && c.weather === 'sun' },
  { id: 'rain-barrel-row', name: 'Rain Barrel Row', bonus: 4, rule: 'Rain bloom harvested in rain',
    test: (c) => c.card.family === 'rain' && c.weather === 'rain' },
  { id: 'full-house', name: 'Full House', bonus: 6, rule: 'All four beds planted',
    test: (c) => c.beds.every((b) => b.plant) },
  { id: 'rainbow-row', name: 'Rainbow Row', bonus: 8, rule: 'All four families on the table',
    test: (c) => new Set(c.beds.map((b, i) => famAt(c.beds, i))).size === 4 },
  { id: 'matching-soil', name: 'Matching Soil', bonus: 2, rule: 'Plant in its own soil type',
    test: (c) => c.beds[c.bedIndex].soil === c.card.family },
  { id: 'bookends', name: 'Bookends', bonus: 4, rule: 'Same family in bed 1 and bed 4',
    test: (c) => famAt(c.beds, 0) && famAt(c.beds, 0) === famAt(c.beds, 3) && (c.bedIndex === 0 || c.bedIndex === 3) },
  { id: 'bloom-pair', name: 'Bloom Pair', bonus: 4, rule: 'Neighbour also in bloom',
    test: (c) => neighbours(c.bedIndex).some((j) => stageAt(c.beds, j) === 2) },
  { id: 'seed-shadow', name: 'Seed Shadow', bonus: 2, rule: 'A seed sleeps next door',
    test: (c) => neighbours(c.bedIndex).some((j) => stageAt(c.beds, j) === 0) },
  { id: 'sprout-ladder', name: 'Sprout Ladder', bonus: 3, rule: 'Sprout next door, bloom here',
    test: (c) => neighbours(c.bedIndex).some((j) => stageAt(c.beds, j) === 1) },
  { id: 'guarded-garden', name: 'Guarded Garden', bonus: 3, rule: 'Harvest while your beds are guarded',
    test: (c) => c.guarded && c.card.family !== 'frost' },
  { id: 'pest-dodger', name: 'Pest Dodger', bonus: 5, rule: 'Bloom harvested on a pest round',
    test: (c) => c.weather === 'pests' },
  { id: 'grand-bloom', name: 'Grand Bloom', bonus: 4, rule: 'A 9+ petal bloom',
    test: (c) => c.card.petals >= 9 },
  { id: 'quick-cut', name: 'Quick Cut', bonus: 2, rule: 'A 1-turn bloom, cut on time',
    test: (c) => c.card.grow === 1 },
  { id: 'cross-pollination', name: 'Cross-Pollination', bonus: 5, rule: 'Pollinator bloom beside another bloom',
    test: (c) => c.card.family === 'polli' && neighbours(c.bedIndex).some((j) => stageAt(c.beds, j) === 2) },
  { id: 'frost-kiss', name: 'Frost Kiss', bonus: 3, rule: 'Frost plant beside a sun plant',
    test: (c) => (c.card.family === 'frost' && neighbourFams(c.beds, c.bedIndex).includes('sun')) ||
                 (c.card.family === 'sun' && neighbourFams(c.beds, c.bedIndex).includes('frost')) },
];

// All combos a harvest triggers, richest first; the banner shows the best
// name and the total bonus, the log lists every graft that paid.
export function combosForHarvest(context) {
  return GRAFT_COMBOS.filter((combo) => {
    try { return combo.test(context); } catch { return false; }
  }).sort((a, b) => b.bonus - a.bonus).slice(0, 3); // best three grafts pay
}
export function comboBonusTotal(context) {
  return combosForHarvest(context).reduce((sum, combo) => sum + combo.bonus, 0);
}
