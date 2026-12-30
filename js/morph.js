// Change a page part into new HTML while keeping the elements that stay the same,
// so focus, a slider under the finger and a moving needle survive a redraw.

const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.id || '') === (b.id || '') && a.dataset?.key === b.dataset?.key;

function attributes(from, to) {
  for (const { name } of [...from.attributes]) {
    if (name === 'open' && to.hasAttribute('data-keep-open')) continue;
    if (!to.hasAttribute(name)) from.removeAttribute(name);
  }
  for (const { name, value } of [...to.attributes]) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
  // A textarea's text child only sets its default after a user has typed.
  // Leave identical values alone so a live edit keeps its insertion point.
  if ((from.nodeName === 'INPUT' || from.nodeName === 'TEXTAREA') && from.value !== to.value) from.value = to.value;
  if (from.nodeName === 'INPUT' && from.checked !== to.checked) from.checked = to.checked;
}

function children(from, to) {
  const next = [...to.childNodes];
  next.forEach((node, i) => {
    let old = from.childNodes[i];
    if (old && !same(old, node)) {
      // The matching element may only have moved down because something before it is gone.
      const later = [...from.childNodes].slice(i + 1).find((x) => (node.id || node.dataset?.key) && same(x, node));
      if (later) { from.insertBefore(later, old); old = later; }
    }
    if (!old) from.append(node);
    else if (!same(old, node)) old.replaceWith(node);
    else if (node.nodeType === Node.ELEMENT_NODE) { attributes(old, node); children(old, node); }
    else if (old.nodeValue !== node.nodeValue) old.nodeValue = node.nodeValue;
  });
  while (from.childNodes.length > next.length) from.lastChild.remove();
}

export function morph(element, html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  children(element, template.content);
}
