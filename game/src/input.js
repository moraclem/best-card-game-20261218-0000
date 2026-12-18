// Keyboard + mouse actions, named once so bindings never scatter.
export const ACTIONS = { play0: "1", play1: "2", play2: "3", play3: "4", play4: "5", end: " ", confirm: "Enter" };
export function bindKeys(handler) {
  window.addEventListener("keydown", (e) => {
    if (e.key >= "1" && e.key <= "5") handler("play", Number(e.key) - 1);
    else if (e.key === "e" || e.key === "E") handler("end");
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); handler("confirm"); }
    else if (e.key === "ArrowRight") handler("move", 1);
    else if (e.key === "ArrowLeft") handler("move", -1);
  });
}
export function bindClicks(root, handler) {
  root.addEventListener("click", (e) => {
    const play = e.target.closest("[data-play]");
    const draft = e.target.closest("[data-draft]");
    if (play) handler("play", Number(play.dataset.play));
    else if (draft) handler("draft", Number(draft.dataset.draft));
    else if (e.target.closest("#endturn")) handler("end");
    else if (e.target.closest("#start,#again")) handler("start");
    else if (e.target.closest("#repair")) handler("repair");
  });
  root.addEventListener("pointerover", (e) => {
    const play = e.target.closest("[data-play]");
    if (play) handler("hover", Number(play.dataset.play));
  });
}
