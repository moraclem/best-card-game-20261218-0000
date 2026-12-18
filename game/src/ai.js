// Bot policies used to balance-check duels in Node and to demo the forecast.
import { createDuel, playCard, endTurn, forecastPlay, makeRng } from "./engine.js";
import { starterDeckIds } from "./cards.js";

// Greedy counter bot: braces telegraphed strikes, else maximises forecast value.
export function greedyTurn(st) {
  let guard = 0;
  while (guard++ < 12) {
    let best = -1, bestScore = 0.5;
    st.you.hand.forEach((_, i) => {
      const f = forecastPlay(st, i);
      if (!f?.affordable) return;
      let s = f.dmg * 1.4 + f.shield + f.fresh.length * 6 - f.card.cost;
      if (st.intent?.kind === "strike" && st.you.shield < st.intent.amount) s += f.shield * 1.6;
      if (f.card.verb === "mend" && st.you.hull < 18) s += 8;
      if (s > bestScore) { bestScore = s; best = i; }
    });
    if (best < 0) break;
    playCard(st, best);
    if (st.phase === "done") break;
  }
}
export function randomTurn(st, rng) {
  let guard = 0;
  while (guard++ < 12) {
    const ok = st.you.hand.map((_, i) => i).filter((i) => forecastPlay(st, i)?.affordable);
    if (!ok.length || rng() < 0.25) break;
    playCard(st, ok[Math.floor(rng() * ok.length)]);
    if (st.phase === "done") break;
  }
}
export function simulateDuel(rivalIndex, seed, policy) {
  const rng = makeRng(seed * 31 + 7);
  const st = createDuel(starterDeckIds(), rivalIndex, seed);
  let turns = 0;
  while (st.phase !== "done" && turns < 60) {
    policy === "greedy" ? greedyTurn(st) : randomTurn(st, rng);
    if (st.phase !== "done") endTurn(st, rng);
    turns++;
  }
  return { winner: st.winner, turns, unfinished: st.phase !== "done" };
}
export function campaignSummary(policy, games = 300) {
  const rows = simulateCampaign(policy, games);
  return { policy, rows, unfinished: rows.reduce((a, r) => a + r.unfinished, 0) };
}
export function simulateCampaign(policy, games = 300) {
  const rows = [];
  for (let r = 0; r < 8; r++) {
    let wins = 0, turns = 0, unfinished = 0;
    for (let g = 0; g < games; g++) {
      const out = simulateDuel(r, 1000 + g * 17 + r * 131, policy);
      if (out.winner === "you") wins++;
      turns += out.turns; unfinished += out.unfinished ? 1 : 0;
    }
    rows.push({ rival: r + 1, winRate: +(wins / games).toFixed(3), avgTurns: +(turns / games).toFixed(1), unfinished });
  }
  return rows;
}
