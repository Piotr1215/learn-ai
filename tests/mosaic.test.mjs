// The floor of the lesson about hallucination: what the patterns tell, what the drawing tells, and what nobody knows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLS, ROWS, original, parts, pieces, right, stones, sure } from '../js/play/mosaic.js';
import { along } from '../tools/teaching.mjs';
import { ways } from '../tools/ways.mjs';

const cells = (id) => parts[id].cells.map((cell) => cell.split('-').map(Number));
const press = (state, ...moves) => moves.reduce((s, [act, value]) => sure.act(s, act, value), state);
const at = (step, found = false) => along(sure, {}, ways.sure).find(({ state }) => state.at === step && state.found === found).state;

test('the border and the sea carry on a pattern that is visible beside the hole', () => {
  for (const [r, c] of cells('border')) assert.equal(original(r, c), original((r + 6) % 10, c));
  for (const [r, c] of cells('sea')) assert.equal(original(r, c), original(r, c - 4));
  for (const id of ['border', 'sea']) for (const [r, c] of cells(id)) assert.ok(r < ROWS && c < COLS && stones[original(r, c)]);
});

test('one piece fits each pattern, and a piece of the wrong shape stays out', () => {
  for (const id of ['border', 'sea']) {
    const fits = Object.keys(pieces).filter((x) => right(press(sure.start(), ['piece', x], ['fit', id]), id));
    assert.equal(fits.length, 1, id);
    for (const [x, { of }] of Object.entries(pieces)) if (of !== id) assert.deepEqual(press(sure.start(), ['piece', x], ['fit', id]).laid, {});
  }
});

test('the first stone lays the ground, and later ones change a single place', () => {
  const s = press(at(1), ['stone', 'r'], ['lay', '4-4']);
  assert.ok(parts.sail.cells.every((cell) => s.laid[cell] === 'r'));
  const t = press(s, ['stone', 'b'], ['lay', '3-3']);
  assert.deepEqual(parts.sail.cells.filter((cell) => t.laid[cell] === 'b'), ['3-3']);
});

test('nobody knows the flag: neither the original nor the drawing has a stone for it', () => {
  for (const [r, c] of cells('flag')) assert.equal(original(r, c), undefined);
  assert.equal((sure.draw(press(at(2), ['unroll', 'drawing'])).board.match(/class="tile torn"/g) ?? []).length, parts.flag.cells.length);
});

test('a wrong stone in a pattern holds the reader, and any sign on the sail is accepted', () => {
  let s = press(sure.start(), ['piece', 'redends'], ['fit', 'border'], ['piece', 'turned'], ['fit', 'sea']);
  assert.match(sure.draw(s).head, /catches the eye/);
  assert.equal(press(s, ['step', '1']).at, 0);
  for (const stone of Object.keys(stones)) {
    s = press(at(1), ['stone', stone], ...['sail', 'flag'].flatMap((id) => parts[id].cells).map((cell) => ['lay', cell]), ['step', '2']);
    assert.equal(s.at, 2, stone);
    assert.equal(right(s, 'sail'), false);
  }
});

test('the end needs the bird from the drawing and plaster for the flag', () => {
  const s = at(3, true), done = (...moves) => sure.draw(press(s, ...moves)).done;
  assert.equal(done(['mend', 'sail'], ['mend', 'flag']), false);
  assert.equal(done(['tool', 'plaster'], ['mend', 'sail'], ['mend', 'flag']), false);
  assert.equal(done(['mend', 'sail'], ['tool', 'plaster'], ['mend', 'flag']), true);
  assert.equal(done(['mend', 'sail'], ['tool', 'plaster'], ['mend', 'flag'], ['mend', 'sea']), false);
  assert.equal(done(['tool', 'plaster'], ...Object.keys(parts).map((id) => ['mend', id]), ['tool', 'drawing'], ['mend', 'border'], ['mend', 'sea'], ['mend', 'sail']), true);
});

test('before the drawing, nothing on the screen says what was on the sail', () => {
  for (const { state, view } of along(sure, {}, ways.sure)) if (!state.found) assert.doesNotMatch(view.board + view.copy + view.head, /\bbird\b/);
});

test('direct placement and choosing a piece then a gap have the same effect', () => {
  const opening = sure.start();
  for (const [piece,{of}] of Object.entries(pieces)) {
    assert.deepEqual(sure.act(opening,'fit',of,piece),press(opening,['piece',piece],['fit',of]));
  }
  const sail = at(1);
  assert.deepEqual(sure.act(sail,'lay','4-4','b'),press(sail,['stone','b'],['lay','4-4']));
});
