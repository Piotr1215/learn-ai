// LoRA: what two strips of numbers can and can't change, and what is left when the add-on comes off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { change, extra, lora, missing, priority, SIZE, want } from '../js/play/strips.js';

const inbox = JSON.parse(readFileSync(new URL('../data/inbox.json', import.meta.url))), data = { inbox };
const press = (state, ...moves) => moves.reduce((s, [act, value, which]) => Object.freeze(lora.act(s, act, value, which)), state);
const lines = Array.from({ length: SIZE }, (_, i) => i), sets = Array.from({ length: 2 ** SIZE }, (_, bits) => lines.filter((i) => bits & (1 << i)));
const build = [...want.rows.map((i) => ['set', String(i), 'rows']), ...want.cols.map((i) => ['set', String(i), 'cols'])];
const labels = (s) => [...lora.draw(s, data).board.matchAll(/<b>(First|Later)<\/b>/g)].map(([, label]) => label);
const start = Object.freeze(lora.start());

test('only one setting of the strips changes the marked weights and no others', () => {
  const ways = sets.flatMap((rows) => sets.filter((cols) => { const s = { rows, cols }; return !missing(s).length && !extra(s).length; }).map((cols) => ({ rows, cols })));
  assert.deepEqual(ways, [want]);
  assert.equal(2 * SIZE, 12); assert.equal(SIZE * SIZE, 36);
});

test('as the reading says, one pair of strips can’t change just two opposite corners', () => {
  const corners = (r, c) => (r < 2 && c < 2) || (r > 3 && c > 3);
  const fits = (pairs) => lines.every((r) => lines.every((c) => pairs.some((p) => change(p, r, c)) === corners(r, c)));
  assert.ok(!sets.some((rows) => sets.some((cols) => fits([{ rows, cols }]))));
  assert.ok(fits([{ rows: [0, 1], cols: [0, 1] }, { rows: [4, 5], cols: [4, 5] }]));
});

test('the reader reaches the end only by choosing, building, guessing and swapping', () => {
  assert.equal(press(start, ['step', '1']).at, 0);
  let s = press(start, ['plan', 'copies'], ['step', '1'], ['step', '2']);
  assert.equal(s.at, 1, 'the change is not built yet');
  s = press(s, ...build);
  assert.match(lora.draw(s, data).head, /12 numbers/);
  assert.equal(press(s, ['set', '0', 'rows']), s, 'the finished table stays');
  s = press(s, ['step', '2'], ['view', 'other']);
  assert.equal(s.view, 'mine', 'the guess comes first');
  s = press(s, ['bet', 'stays']);
  assert.equal(lora.draw(s, data).done, false);
  assert.equal(lora.draw(press(s, ['view', 'other']), data).done, true);
});

test('each add-on gives its own order, and without one the original order is back', () => {
  const s = press(start, ['plan', 'shared'], ['step', '1'], ...build, ['step', '2']);
  assert.deepEqual(labels(s), ['First', 'Later']);
  const off = press(s, ['bet', 'back']);
  assert.deepEqual(labels(off), ['First', 'First']);
  const other = press(off, ['view', 'other']);
  assert.deepEqual(labels(other), ['Later', 'First']);
  assert.deepEqual(labels(press(other, ['view', 'none'])), ['First', 'First']);
  assert.match(priority(inbox, 'none')[0].text, /driver/);
});
