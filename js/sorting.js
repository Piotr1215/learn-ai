// Moving an object and pressing a tray do the same thing. No native file
// drops or external data, just a pointer within the active exercise.
export function enableSorting(root) {
  let drag = null;
  const clear = () => {
    if (!drag) return;
    drag.node.classList.remove('carried');
    drag.copy.remove();
    drag.over?.classList.remove('landing');
    drag = null;
  };
  root.addEventListener('pointerdown', e => {
    const node = e.target.closest('[data-carry]');
    if (!node || !e.isPrimary || e.button !== 0 || drag) return;
    const rect = node.getBoundingClientRect();
    const copy = node.cloneNode(true);
    copy.classList.add('carrying');
    copy.setAttribute('aria-hidden', 'true');
    copy.style.width = rect.width + 'px';
    drag = { node, copy, id: e.pointerId, x: e.clientX - rect.x, y: e.clientY - rect.y, over: null };
    node.setPointerCapture(e.pointerId);
  });
  const locate = e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.node.isConnected) { clear(); return; }
    const { copy, node, x, y } = drag;
    if (!copy.isConnected) { node.classList.add('carried'); document.body.append(copy); }
    copy.style.transform = `translate(${e.clientX - x}px,${e.clientY - y}px) rotate(-2deg)`;
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]');
    drag.over?.classList.remove('landing');
    drag.over = target && root.contains(target) ? target : null;
    drag.over?.classList.add('landing');
  };
  root.addEventListener('pointermove', locate);
  root.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    locate(e);
    const tray = drag?.over;
    clear();
    tray?.click();
  });
  root.addEventListener('lostpointercapture', clear);
  root.addEventListener('pointercancel', clear);
  window.addEventListener('blur', clear);
  window.addEventListener('hashchange', clear);
}
