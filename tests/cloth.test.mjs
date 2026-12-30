// The cloth of the LoRA lesson: what a layer of threads can and can't make.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const inbox = JSON.parse(readFileSync(new URL('../data/inbox.json',import.meta.url)));
import { SIZE, corners, dots, extra, lora, missing } from '../js/play/cloth.js';

const sets = Array.from({ length: 2 ** SIZE }, (_, bits) => Array.from({ length: SIZE }, (_, i) => i).filter((i) => bits & (1 << i)));
const fits = (layers, want) => !missing(layers, want).length && !extra(layers, want).length;
const press = (state, ...moves) => moves.reduce((s, [act, value, which]) => lora.act(s, act, value, which), state);
const lay = (rows, cols) => [...rows.map((i) => ['lay', String(i), 'rows']), ...cols.map((i) => ['lay', String(i), 'cols'])];

test('one layer makes the dots and no single layer makes the two corners', () => {
  const ways = (want) => sets.flatMap((rows) => sets.filter((cols) => fits([{ rows, cols }], want)).map((cols) => ({ rows, cols })));
  assert.deepEqual(ways(dots), [{ rows: [1, 3, 5], cols: [1, 3, 5] }]);
  assert.equal(ways(corners).length, 0);
  assert.ok(fits([{ rows: [0, 1], cols: [0, 1] }, { rows: [4, 5], cols: [4, 5] }], corners));
});

test('with one layer, taking a cross away always costs a ringed square', () => {
  const all = { rows: [0, 1, 4, 5], cols: [0, 1, 4, 5] };
  assert.equal(missing([all], corners).length, 0);
  for (const kind of ['rows', 'cols']) for (const i of all[kind]) assert.ok(missing([{ ...all, [kind]: all[kind].filter((x) => x !== i) }], corners).length > 0);
});

test('the reader can reach the end, and only by solving each pattern', () => {
  let s = press(lora.start(), ['step', '1']);
  assert.equal(s.at, 0, 'needs a crossing first');
  s = press(s, ...lay([2], [3]), ['step', '1'], ['step', '2']);
  assert.equal(s.at, 1, 'the dots are not made yet');
  s = press(s, ...lay([1, 3, 5], [1, 3, 5]), ['step', '2'], ['step', '3']);
  assert.equal(s.at, 2, 'the layer has not been lifted yet');
  s = press(s, ['view', 'none'], ['view', 'other'], ['step', '3'], ['add', 'layer']);
  assert.equal(s.layers.length, 1, 'a second layer comes after trying with one');
  s = press(s, ...lay([0, 1], [0, 1]), ['add', 'layer'], ...lay([4, 5], [4, 5]));
  assert.equal(lora.draw(s).done, true);
});

test('a lifted layer leaves the woven bird as it was', () => {
  const woven = (s) => lora.draw(s,{inbox}).board.match(/<svg class="woven"[\s\S]*?<\/svg>/)[0];
  const s = { ...lora.start(), at: 2 };
  assert.equal(woven(press(s, ['view', 'none'])), woven(press(s, ['view', 'other'])));
  assert.equal(woven(s), woven(lora.start()));
});

test('lifting a sheet recovers the original output after either add-on', () => {
  const s = { ...lora.start(), at:2 };
  const labels = (v) => [...lora.draw(v,{inbox}).board.matchAll(/<b>(First|Later)<\/b>/g)].map(([,label]) => label);
  assert.deepEqual(labels(s),['First','Later']);
  const accounts = press(s,['view','other']);
  assert.deepEqual(labels(accounts),['Later','First']);
  for (const previous of [s,accounts]) assert.deepEqual(labels(press(previous,['view','none'])),['First','First']);
});
