import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { model, learned, predictions } from '../js/play/word-weights.js';
import { percent } from '../js/html.js';

const data = { wordweights: JSON.parse(readFileSync(new URL('../data/wordweights.json', import.meta.url))) };
const act = (s, name, value, which) => model.act(s, name, value, which, data);
const sum = list => list.reduce((a, b) => a + b, 0);

test('typing changes the live distribution and each distribution sums to one', () => {
  const start = model.start();
  const typed = act(start, 'type', 'I can offer you a');
  const before = predictions(start.text, start.weight);
  const after = predictions(typed.text, typed.weight);
  assert.notDeepEqual(before.now, after.now);
  assert.ok(Math.abs(sum(after.now) - 1) < 1e-12);
  assert.deepEqual(after.before, after.now);
  assert.ok(after.now[0] > after.now[1]);
  assert.equal(start.text, 'I can offer ');
  assert.equal(model.draw(typed, data).actions, '');
  assert.match(model.draw(typed, data).board, /Qwen3 0.6B, recorded/);
});

test('one edited weight changes the active clue, the other chances and a fresh case differently', () => {
  const untouched = act(act(model.start(), 'set', '4', 'weight'), 'stage', '1');
  assert.equal(model.draw(untouched, data).done, false);
  const typed = act(model.start(), 'type', 'I can offer you a');
  const higher = act(typed, 'set', '4', 'weight');
  const original = predictions(typed.text, typed.weight);
  const snapshot = structuredClone(learned);
  const changed = predictions(higher.text, higher.weight);
  assert.deepEqual(learned, snapshot);
  assert.equal(higher.text, typed.text);
  assert.ok(changed.now[1] > changed.now[0]);
  assert.ok(changed.now[1] > original.now[1]);
  assert.ok(changed.now[0] < original.now[0]);
  assert.ok(changed.now[2] < original.now[2]);
  const fresh = act(higher, 'stage', '1');
  const noClue = predictions(fresh.fresh, fresh.weight);
  assert.deepEqual(noClue.before, noClue.now);
  assert.match(model.draw(fresh, data).board, /No “you”/);
  assert.ok(model.draw(fresh, data).done);
  const withClue = act(fresh, 'fresh', 'We can offer you a');
  assert.ok(predictions(withClue.fresh, withClue.weight).now[1] > noClue.now[1]);
  assert.match(model.draw(withClue, data).board, /“You” is present/);
  const restored = act(withClue, 'set', String(learned[1][2]), 'weight');
  assert.deepEqual(predictions(restored.fresh, restored.weight).before, predictions(restored.fresh, restored.weight).now);
  const back = act(withClue, 'stage', '0');
  assert.equal(back.text, typed.text);
  assert.equal(back.fresh, withClue.fresh);
  assert.equal(back.weight, 4);
});

test('recorded comparison stays separate and inputs are escaped', () => {
  const state = act(model.start(), 'type', '<script>alert(1)</script>');
  const view = model.draw(state, data);
  assert.doesNotMatch(view.board, /<script>/);
  assert.match(view.board, /The Eiffel Tower is in/);
  assert.match(view.board, /The capital of France is/);
  assert.match(view.board, /one weight.*set to zero/);
  for (let i = 0; i < 2; i++) {
    const before = data.wordweights.baseline[i], after = data.wordweights.edits[0].changed[i];
    assert.ok(view.board.includes(`${percent(before.chance)} → ${percent(after.chance)}`));
    assert.equal(data.wordweights.restored[i].chance, before.chance);
  }
  assert.deepEqual(view.path, ['Change the offer', 'Try another reply']);
});
