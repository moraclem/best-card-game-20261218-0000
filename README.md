# GLASSHOUSE GAMBIT — 48 seed cards, 6 glasshouses, 18 graft combos, 3-turn weather forecast

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/moraclem/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/moraclem/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Entry for the make.fun bounty: https://make.fun/bounty/best-card-game-20261218-0000

A glasshouse card duel against a rival gardener whose intent is always
face-up. Plant seed cards (cost in water drops) into four soil beds,
grow them seed → sprout → bloom against a telegraphed 3-turn weather
forecast (sun / rain / frost / pests), counter the rival's intent with
guard, shade and mirror tricks, trigger 18 named graft combos by how
plants sit next to each other, and harvest blooms for petals before
they go overripe and wilt. First to the petal target — or the last
vigor standing — wins the glasshouse.

- **48 cards** in 4 families told apart by colour AND shape
  (sun triangle, rain circle, frost diamond, pollinator flower)
- **6 campaign glasshouses** with escalating rival gardeners and house rules
- **18 graft combos**, named on a banner with their bonus when they pay
- **12 tool relics** and a 1-of-3 card draft between glasshouses
- Cards slide, flip and snap; harvests burst into petals; synthesized
  WebAudio sounds (M mutes). Keyboard (1–5, arrows, Enter, Space) and
  mouse click/drag. No network, no build step: serve `game/` statically.

Balance: `node tools/balance-sim.mjs` runs seeded bot duels — the greedy
counter-play bot wins far more than the random bot, and no duel hangs.
