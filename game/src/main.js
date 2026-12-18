// Boot and turn flow for Kite & Cannon. Vex commits first every round with
// her hand and intent face-up; the player counters, ends the turn, and the
// lanes clash. ?seed=N makes a duel reproducible; ?shot=battle|title|win|loss
// stages the screenshot scenes through the real rules.

import { createGame, playCard } from "./state.js";
import { vexCommits, playerEndsTurn } from "./ai.js";
import { render } from "./render.js";
import { bindInput } from "./input.js";
import { applyShot } from "./shots.js";
import { sfx, toggleMute } from "./audio.js";

const root = document.getElementById("app");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 20261218;

let state;
let ui;

function newDuel() {
  state = createGame(seed);
  if (!params.get("shot") || params.get("shot") === "title") vexCommits(state);
  ui = { screen: "title", selectedUid: null, floaters: [], shake: false };
  const shotScreen = applyShot(state, params.get("shot"));
  if (shotScreen) ui.screen = shotScreen;
  draw();
}

function draw() {
  render(root, state, ui);
}

function floatersFromEvents() {
  const out = [];
  for (const e of state.events) {
    if (e.kind === "damage" && e.amount > 0) {
      out.push(e.side === "vex"
        ? { text: `-${e.amount} ♥`, cls: "good", x: 30, y: 6 }
        : { text: `-${e.amount} ♥`, cls: "", x: 16, y: 76 });
    }
  }
  state.events = [];
  return out.slice(-3);
}

function afterAction(sound) {
  ui.floaters = floatersFromEvents();
  if (state.phase === "over") {
    ui.screen = "over";
    if (sound) (state.winner === "player" ? sfx.win : sfx.lose)();
  }
  draw();
  if (ui.floaters.length) setTimeout(() => { ui.floaters = []; draw(); }, 1200);
}

const actions = {
  select(uid) {
    if (ui.screen !== "battle" || state.phase !== "player") return;
    ui.selectedUid = ui.selectedUid === uid ? null : uid;
    sfx.select();
    draw();
  },
  selectIndex(index) {
    const card = state.player.hand[index];
    if (card) actions.select(card.uid);
  },
  deselect() { ui.selectedUid = null; draw(); },
  playToLane(laneId) {
    if (ui.screen !== "battle" || state.phase !== "player" || !ui.selectedUid) return;
    const before = state.player.chainCount;
    if (playCard(state, "player", ui.selectedUid, laneId)) {
      ui.selectedUid = null;
      if (state.player.chainCount > before && state.player.chainCount >= 2) sfx.chain(state.player.chainCount);
      else sfx.play();
      afterAction(true);
    } else {
      sfx.hurt();
    }
  },
  endTurn() {
    if (ui.screen !== "battle" || state.phase !== "player") return;
    ui.selectedUid = null;
    const intentKind = state.intent && state.intent.kind;
    playerEndsTurn(state);
    if (intentKind === "cannonade") { sfx.cannon(); ui.shake = true; }
    else sfx.hurt();
    afterAction(true);
    if (ui.shake) setTimeout(() => { ui.shake = false; draw(); }, 500);
  },
  endTurnOrStart() {
    if (ui.screen === "title") actions.start();
    else if (ui.screen === "over") actions.restart();
    else actions.endTurn();
  },
  start() {
    ui.screen = "battle";
    sfx.draw();
    draw();
  },
  restart() {
    const fresh = createGame((Math.random() * 1e9) | 0);
    state = fresh;
    vexCommits(state);
    ui = { screen: "battle", selectedUid: null, floaters: [], shake: false };
    sfx.draw();
    draw();
  },
  restartIfOver() {
    if (ui.screen === "over" || state.phase === "over") actions.restart();
  },
  mute() { toggleMute(); draw(); },
};

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  root.style.transform = `scale(${scale})`;
  root.style.marginLeft = `${Math.max(0, (window.innerWidth - 1280 * scale) / 2)}px`;
  root.style.marginTop = `${Math.max(0, (window.innerHeight - 720 * scale) / 2)}px`;
}
window.addEventListener("resize", fitStage);

bindInput(root, actions);
fitStage();
newDuel();
window.__kiteCannon = { get state() { return state; }, actions };
