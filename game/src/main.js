// Campaign flow: title -> duel -> draft -> next rival -> win/loss -> restart.
import { starterDeckIds } from "./cards.js";
import { createDuel, playCard, endTurn, draftChoices, makeRng } from "./engine.js";
import { renderTitle, renderBattle, renderDraft, renderEnd } from "./render.js";
import { bindKeys, bindClicks } from "./input.js";
import { sfx } from "./audio.js";

const root = document.getElementById("app");
let deck = starterDeckIds();
let rivalIndex = 0, duel = null, selected = 0, screen = "title", choices = [], bonusHull = 0;
const rng = makeRng(Date.now() % 100000);

function show(html) { root.innerHTML = html; }
function toTitle() { screen = "title"; deck = starterDeckIds(); rivalIndex = 0; bonusHull = 0; show(renderTitle(deck.length)); }
function startDuel() {
  screen = "battle";
  duel = createDuel(deck, rivalIndex, 9000 + rivalIndex * 733 + Math.floor(rng() * 500));
  duel.you.hull = Math.min(duel.you.maxHull, duel.you.hull + bonusHull);
  selected = 0; sfx.deal();
  show(renderBattle(duel, selected));
}
function afterDuel() {
  if (duel.winner === "foe") { screen = "end"; sfx.lose(); show(renderEnd(false, duel, deck.length)); return; }
  if (rivalIndex >= 7) { screen = "end"; sfx.win(); show(renderEnd(true, duel, deck.length)); return; }
  screen = "draft"; sfx.win();
  choices = draftChoices(rivalIndex, 4000 + rivalIndex * 97 + deck.length);
  show(renderDraft(duel, choices, deck.length));
}
function doPlay(i) {
  if (screen !== "battle") return;
  selected = i;
  const f = playCard(duel, i);
  if (f) { f.fresh.length ? sfx.combo() : f.shield ? sfx.shield() : sfx.play(); }
  if (duel.phase === "done") return afterDuel();
  show(renderBattle(duel, Math.min(selected, duel.you.hand.length - 1)));
}
function doEnd() {
  if (screen !== "battle") return;
  const before = duel.you.hull;
  endTurn(duel, rng);
  if (duel.you.hull < before) sfx.hurt(); else sfx.deal();
  if (duel.phase === "done") return afterDuel();
  selected = 0; show(renderBattle(duel, selected));
}
function handle(action, arg) {
  if (action === "start") { deck = starterDeckIds(); rivalIndex = 0; bonusHull = 0; startDuel(); }
  else if (action === "play") doPlay(arg);
  else if (action === "hover" && screen === "battle" && arg !== selected) {
    selected = arg; show(renderBattle(duel, selected));
  } else if (action === "move" && screen === "battle") {
    selected = (selected + arg + duel.you.hand.length) % duel.you.hand.length;
    show(renderBattle(duel, selected));
  } else if (action === "end") doEnd();
  else if (action === "confirm") {
    if (screen === "battle") doEnd();
    else if (screen === "title" || screen === "end") handle("start");
  } else if (action === "draft" && screen === "draft") {
    deck.push(choices[arg]); rivalIndex += 1; sfx.play(); startDuel();
  } else if (action === "repair" && screen === "draft") {
    bonusHull = 10; rivalIndex += 1; sfx.shield(); startDuel();
  }
}
bindKeys(handle);
bindClicks(root, handle);

// Deterministic demo states so screenshots show real mid-game moments.
function shotState(kind) {
  deck = starterDeckIds();
  if (kind === "title") return toTitle();
  rivalIndex = kind === "loss" ? 6 : 4;
  duel = createDuel(deck, rivalIndex, 4242);
  duel.turn = 4; duel.score = 86;
  duel.you.hull = kind === "loss" ? 0 : 27; duel.you.shield = 4;
  duel.you.energy = 3; duel.you.maxEnergy = 4;
  duel.foe.hull = kind === "win" ? 0 : 31; duel.foe.shield = 3;
  duel.you.hand = ["hull-ram-3", "reactor-coil-2", "cargo-plate-3", "crew-drone-2", "hull-plate-2"];
  duel.foe.hand = ["crew-ram-4", "crew-plate-3", "cargo-coil-4", "hull-drone-3", "reactor-ram-5"];
  duel.played = ["reactor-ram-2", "crew-coil-2"];
  duel.combosFired = ["Hot Hands", "Ram & Coil"];
  duel.intent = { kind: "strike", amount: 11, label: "STRIKE 11", hint: "Brace 11 shield or take it on the hull." };
  duel.log = ["Hot Hands fired: +2 damage, +2 shield"];
  if (kind === "win") { duel.winner = "you"; duel.phase = "done"; rivalIndex = 7; screen = "end"; return show(renderEnd(true, duel, 31)); }
  if (kind === "loss") { duel.winner = "foe"; duel.phase = "done"; screen = "end"; return show(renderEnd(false, duel, 27)); }
  if (kind === "draft") { screen = "draft"; choices = draftChoices(4, 777); return show(renderDraft(duel, choices, 28)); }
  screen = "battle"; selected = 0;
  show(renderBattle(duel, selected));
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) { document.body.classList.add("still"); shotState(shot); } else toTitle();
