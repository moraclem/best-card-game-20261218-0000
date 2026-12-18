# Kite & Cannon — 3 lanes, 24 cards, telegraphed broadsides

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/moraclem/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/moraclem/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Bounty: https://make.fun/bounty/best-card-game-20261218-0000

A sky-pirate card duel against Captain Vex, played on a three-lane table
(Rigging, Deck, Hold). Vex commits her cards first every round with her hand
face-up and a telegraphed intent — a cannonade on a named lane, a boarding
party you can throw back with Rigging power, or a repair crew you smash by
dealing enough damage. You read her, then counter.

## Rules in short

- Both ships start at 30 life. Higher lane power deals the difference to the
  enemy ship; Shield in that lane soaks it up first. First ship to 0 sinks.
- 24-card decks, 15 distinct cards, 4 suits told apart by colour and shape:
  Wind ▲ teal, Flame ◆ orange, Gear ■ amber, Anchor ● violet.
- Gust (energy) refills each round and grows 3 → 6. Hand of 5, draw 2 a round,
  discard reshuffles.
- Same-suit chains: the 2nd card of a suit in a row gains +1 power, the 3rd
  +2, up to +3 — the chain meter shows what the next one earns.
- Lane bonuses: Wind +1 in Rigging, first card in Deck draws 1, Gear gains
  Shield 2 in Hold. Combo cards (Chain Shot, Crosswind, Powder Keg, Lookout)
  reward planning the order you play in.
- Mouse: click a card, then a lane. Keyboard: 1–5 select, Q/W/E play to a
  lane, Space ends the turn, R restarts from an end screen. `?seed=N` makes a
  duel reproducible.

## How it was verified

- Headless simulation importing the real rules (`game/src/state.js`,
  `game/src/ai.js`): 200 games random bot vs Vex — 0 wins, 4.5 rounds average;
  200 games greedy counter-play bot — 93 wins (46.5%), 5.9 rounds average, no
  unfinished games. Vex is beatable with counter-play and punishes random play.
- `MAKEFUN_OUTPUT_DIR=/tmp/cardout node main.ts` run twice: byte-identical
  `dossier.json`, containing `game/`, `screenshots/` and the dossier.
- Screenshots are real 1280×720 headless-Chromium renders of the game at
  `?shot=battle|title|win|loss&seed=42`, each staged through the real rules
  (`game/src/shots.js`), saved as JPEG under 256 KiB each.

## Layout

- `game/src/cards.js` — card catalogue, suits, lanes, deck building
- `game/src/state.js` — pure rules: chains, intents, lane resolution
- `game/src/ai.js` — Captain Vex's readable greedy placement
- `game/src/render.js` — DOM table, cards, overlays
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesized WebAudio effects, no audio files
- `game/src/shots.js` — screenshot scenes from real game states
- `game/src/main.js` — boot and turn flow
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes `dossier.json`

MIT licensed. Original game, names, art and sounds; no external assets, no
network requests — open `game/index.html` from any static server and play.
