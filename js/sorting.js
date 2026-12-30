// Moving an object and pressing a tray do the same thing. No native file
// drops or external data, just a pointer within the active exercise.
export function enableSorting(root, place) {
  let drag = null, released;
  // A named piece is also a button. A drag to its matching frame selects
  // that piece once. Never turn a cancelled drag into a vote on release.
  root.addEventListener('click', e => {
    if (released && e.detail && e.target.closest('[data-carry]') === released) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  const clear = () => {
    if (!drag) return;
    drag.node.classList.remove('carried');
    drag.copy.remove();
    drag.over?.classList.remove('landing');
    drag = null;
  };
  root.addEventListener('pointerdown', e => {
    released = null;
    const node = e.target.closest('[data-carry]');
    if (!node || !e.isPrimary || e.button !== 0 || drag) return;
    const rect = node.getBoundingClientRect();
    const copy = node.cloneNode(true);
    copy.classList.add('carrying');
    copy.setAttribute('aria-hidden', 'true');
    copy.style.width = rect.width + 'px';
    drag = { node, copy, startX: e.clientX, startY: e.clientY, id: e.pointerId, x: e.clientX - rect.x, y: e.clientY - rect.y, over: null };
    node.setPointerCapture(e.pointerId);
  });
  const locate = e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.node.isConnected) { clear(); return; }
    const { copy, node, x, y } = drag;
    if (!copy.isConnected && Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY) < 7) return;
    if (!copy.isConnected) { node.classList.add('carried'); document.body.append(copy); }
    copy.style.transform = `translate(${e.clientX - x}px,${e.clientY - y}px) rotate(-2deg)`;
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]');
    drag.over?.classList.remove('landing');
    drag.over = target && root.contains(target) && node.dataset.carry === target.dataset.drop ? target : null;
    drag.over?.classList.add('landing');
  };
  root.addEventListener('pointermove', locate);
  root.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    locate(e);
    if (!drag) return;
    const { node, copy, over } = drag;
    const named = Boolean(node.dataset.carry);
    if (named && copy.isConnected) released = node;
    clear();
    // In a palette the target gives the position and the piece supplies
    // the material. Direct placement is one undoable change.
    if (named && over?.dataset.act && place) place(over.dataset.act, over.dataset.value, node.dataset.value);
    else if (over) (named ? node : over).click();
  });
  root.addEventListener('lostpointercapture', clear);
  root.addEventListener('pointercancel', clear);
  window.addEventListener('blur', clear);
  window.addEventListener('hashchange', clear);
}
