// The telegraphed 3-turn weather forecast: the next three rounds of
// glasshouse weather are always face-up, so every hand is a timing
// decision against weather you can already see coming.
export const WEATHERS = {
  sun:   { label: 'SUN',   shape: 'sun',   colour: '#ffb52e', rule: 'Sun plants grow x2' },
  rain:  { label: 'RAIN',  shape: 'rain',  colour: '#3fa9e0', rule: '+1 water, rain races' },
  frost: { label: 'FROST', shape: 'frost', colour: '#a8ecec', rule: 'Stalls unguarded beds' },
  pests: { label: 'PESTS', shape: 'pests', colour: '#b7d94e', rule: 'Eats an unguarded sprout' },
};
export const WEATHER_KEYS = Object.keys(WEATHERS);

// Weighted draw: kind weather is common, pests are the sharp edge.
const BAG = ['sun', 'sun', 'sun', 'rain', 'rain', 'rain', 'frost', 'frost', 'pests', 'pests'];
export function drawWeather(rng) {
  return BAG[Math.floor(rng() * BAG.length)];
}
export function openingForecast(rng) {
  return [drawWeather(rng), drawWeather(rng), drawWeather(rng)];
}
// Advance one round: today's weather resolves, a fresh one is telegraphed.
export function rollForecast(forecast, rng) {
  const today = forecast[0];
  forecast.shift();
  forecast.push(drawWeather(rng));
  return today;
}
// How many growth steps one plant takes under a weather, before soil bonus.
// Guarded plants ignore frost stalls; frost family loves frost.
export function growthSteps(plant, card, weather, guarded, chilled) {
  if (chilled) return 0;
  if (weather === 'frost' && card.family !== 'frost' && !guarded) return 0;
  let steps = 1;
  if (weather === 'sun' && card.family === 'sun') steps += 1;
  if (weather === 'rain' && card.family === 'rain') steps += 1;
  if (weather === 'frost' && card.family === 'frost') steps += 1;
  return steps;
}
