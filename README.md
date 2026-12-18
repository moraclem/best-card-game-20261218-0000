# Orbital Dockyard — 112 Cards, 8 Rivals, 28 Combos, Draft Between Duels

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/moraclem/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/moraclem/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Entered in the make.fun bounty: [Best Card Game bounty on make.fun](https://make.fun/bounty/best-card-game-20261218-0000) — https://make.fun/bounty/best-card-game-20261218-0000

A complete card game set in an orbital dockyard. You duel 8 rival dockmasters
in a campaign ladder, reading each rival's telegraphed intent a turn ahead and
countering it — brace the strike with shield, race the repair, or hit before
the brace lands. After every duel you draft 1 of 3 new cards into your deck.

- **112 distinct named cards** (4 suits ▲ Hull, ● Reactor, ◆ Cargo, ■ Crew ×
  4 jobs × 7 tiers), each with cost, power, guard and an effect.
- **8 rivals**, hull 34–64, each with a quirk: pierce, surge, repair, brace.
- **28 named combos**: suit pairs, job pairs, verb chains, four-suit dockings.
- **Forecast panel**: hovering a card shows its damage, the combo it fires,
  and whether it counters the rival's intent.
- **Long duels**: hull 40 vs 34–64, typically 5–9 turns (balance-simulated:
  a greedy counter-bot beats a random bot by a wide margin, 0 unfinished).
- Keyboard + mouse: click or press 1–5 to play, Space/Enter/E ends the turn,
  arrows move the selection. Card slide/flip/snap animation and WebAudio
  synth effects; no network, no build step.

Run it: serve `game/` with any static server and open `index.html`.
Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/` with the game,
screenshots and `dossier.json`.

Source layout: `game/src/cards.js` (112-card pool + 28 combos),
`rivals.js` (8-rival ladder), `engine.js` (duel rules, intent, forecast),
`ai.js` (balance bots), `render.js` (table + cards), `input.js` (keys/mouse),
`audio.js` (synth sfx), `main.js` (campaign flow), `style.css` (table look).
