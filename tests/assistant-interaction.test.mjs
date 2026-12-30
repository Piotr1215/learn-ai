import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sure, sunday } from '../js/play/part6.js';
const data = Object.fromEntries(['folders', 'desk', 'attempts'].map(n => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const act = (p, s, name, value) => p.act(Object.freeze(s), name, value);

test('25: the price is worked, the Sunday verdict waits for a source change', () => {
  const start = sure.start();
  const initial = sure.draw(start, data);
  assert.ok(!initial.done);
  assert.match(initial.board, /price list both say €7\.50/);
  assert.match(initial.board, /Which paper would let you check/);
  assert.doesNotMatch(initial.board, /selected papers do not support/);
  const current = act(sure, start, 'paper', 'new');
  const split = act(sure, current, 'split', '');
  assert.equal(sunday(current).verdict, 'differs');
  assert.equal(sunday(split).verdict, 'agrees');
  assert.ok(sure.draw(split, data).done);
  assert.match(sure.draw(split, data).board, /Previous recorded answer/);
  assert.equal(act(sure, current, 'paper', 'new').new, false);
  assert.match(sure.draw(act(sure, start, 'paper', 'old'), data).board, /last summer/);
});
