import test from 'node:test';
import assert from 'node:assert/strict';
import { enableSorting } from '../js/sorting.js';

// A loose page gets its action from the tray. A strip carrying its own
// action only works in a matching frame, or through ordinary activation.
test('a drop acts once, and a missed frame never activates a captured button', t => {
  const handlers = {}, changes = [];
  const listen = (event, f) => { handlers[event] = f; };
  const drag = (piece, target) => {
    const node = {
      isConnected:true, dataset: { carry:piece }, setPointerCapture() {}, classList:{ add(){}, remove(){} },
      getBoundingClientRect: () => ({x:0, y:0}),
      cloneNode() { return { classList:this.classList, style:{}, setAttribute(){}, remove(){} }; },
      click: () => changes.push('piece'),
      closest: () => node,
    };
    const tray = {
      dataset:{ drop:target }, classList:node.classList,
      click: () => changes.push('tray'), closest: () => tray,
    };
    globalThis.document.elementFromPoint = () => tray;
    const event = { target:node, pointerId:2, isPrimary:true, button:0, clientX:5, clientY:5 };
    handlers.pointerdown(event);
    handlers.pointerup({ ...event, clientY:50 });
    let cancelled = false;
    handlers.click({ ...event, detail:1, preventDefault(){ cancelled = true; }, stopPropagation(){} });
    assert.equal(cancelled, Boolean(piece));
    handlers.click({ ...event, detail:0, preventDefault(){ assert.fail('keyboard blocked'); } });
  };
  globalThis.window = { addEventListener:listen };
  globalThis.document = { body:{ append(copy){ copy.isConnected = true; } } };
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  enableSorting({ addEventListener:listen, contains:() => true });
  drag('film','wrong');
  assert.deepEqual(changes, []);
  drag('film','film');
  drag('','');
  assert.deepEqual(changes,['piece','tray']);
});
