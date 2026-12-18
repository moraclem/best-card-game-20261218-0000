// Mouse and keyboard input. Click a hand card to lift it, click a lane to
// play it there; keys 1-5 select, Q/W/E play to Rigging/Deck/Hold, Space or
// Enter ends the turn, R restarts from an end screen.

const LANE_KEYS = { q: "rigging", w: "deck", e: "hold" };

export function bindInput(root, actions) {
  root.addEventListener("click", (event) => {
    const el = event.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    if (action === "select") actions.select(el.dataset.uid);
    else if (action === "lane") actions.playToLane(el.dataset.lane);
    else if (action === "end-turn") actions.endTurn();
    else if (action === "start") actions.start();
    else if (action === "restart") actions.restart();
    else if (action === "mute") actions.mute();
  });

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "8") actions.selectIndex(Number(key) - 1);
    else if (LANE_KEYS[key]) actions.playToLane(LANE_KEYS[key]);
    else if (key === " " || key === "enter") { event.preventDefault(); actions.endTurnOrStart(); }
    else if (key === "r") actions.restartIfOver();
    else if (key === "escape") actions.deselect();
  });
}
