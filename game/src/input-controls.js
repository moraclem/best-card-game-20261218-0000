// Input: mouse click and drag, plus keyboard (1-5 select a card,
// arrows move bed focus, Enter plants/harvests, Space ends the round,
// C shows the 18 graft combos, M mutes). Named actions, one handler.
export function attachInput(stageEl, actions) {
  let dragCard = null;
  stageEl.addEventListener('contextmenu', (event) => event.preventDefault());
  stageEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-action]');
    if (btn) { actions.onAction(btn.dataset.action, btn.dataset); return; }
    const pick = event.target.closest('[data-pick]');
    if (pick) { actions.onPick(pick.dataset.pick); return; }
    const card = event.target.closest('.card.mine');
    if (card) {
      const cards = [...stageEl.querySelectorAll('.card.mine')];
      actions.onSelectCard(cards.indexOf(card));
      return;
    }
    const bed = event.target.closest('[data-bed]');
    if (bed) {
      const [side, index] = bed.dataset.bed.split(':');
      actions.onBed(side, Number(index));
    }
  });
  // Drag a hand card onto a bed; a plain click still selects it.
  stageEl.addEventListener('pointerdown', (event) => {
    const card = event.target.closest('.card.mine');
    if (!card) return;
    const cards = [...stageEl.querySelectorAll('.card.mine')];
    dragCard = { index: cards.indexOf(card), x: event.clientX, y: event.clientY, moved: false };
  });
  stageEl.addEventListener('pointermove', (event) => {
    if (dragCard && Math.hypot(event.clientX - dragCard.x, event.clientY - dragCard.y) > 14) dragCard.moved = true;
  });
  stageEl.addEventListener('pointerup', (event) => {
    if (!dragCard || !dragCard.moved) { dragCard = null; return; }
    const bed = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-bed]');
    if (bed) {
      const [side, index] = bed.dataset.bed.split(':');
      actions.onDragToBed(dragCard.index, side, Number(index));
    }
    dragCard = null;
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') actions.onSelectCard(Number(key) - 1);
    else if (key === 'arrowleft') actions.onMoveBedFocus(-1);
    else if (key === 'arrowright') actions.onMoveBedFocus(1);
    else if (key === 'enter') actions.onConfirmBed();
    else if (key === ' ') { event.preventDefault(); actions.onAction('end-round', {}); }
    else if (key === 'c') actions.onAction('combos', {});
    else if (key === 'm') actions.onAction('mute', {});
    else if (key === 'escape') actions.onAction('close-overlay', {});
  });
}
export function fitStageToWindow(stageEl) {
  const fit = () => {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stageEl.style.transform = `scale(${scale})`;
  };
  window.addEventListener('resize', fit);
  fit();
}
