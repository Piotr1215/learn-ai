import test from 'node:test';
import assert from 'node:assert/strict';
import { history } from '../js/play/history.js';
import { history as lesson } from '../js/lessons/history.js';

test('word rule misses a rephrasing until an added phrase covers it and a fresh complaint', () => {
  const start = history.start();
  let view = history.draw(start);
  assert.match(view.board, /My mug is broken/);
  assert.match(view.board, /The handle snapped off/);
  assert.match(view.board, /word “broken” does not appear/);
  assert.equal(view.actions, '');
  assert.equal(view.done, false);
  const taught = history.act(start, 'phrase', 'handle snapped');
  view = history.draw(taught);
  assert.equal((view.board.match(/Pip offers a replacement/g) || []).length, 3);
  assert.equal(view.done, true);
  assert.equal(start.phrase, '');
  const different = history.act(taught, 'complaint', 'The cup arrived cracked.');
  assert.match(history.draw(different).board, /Neither “broken” nor your phrase appears/);
  assert.equal(history.draw(different).done, false);
  assert.equal(history.draw(history.act(taught, 'phrase', '')).done, false);
  const unbroken = history.act(start, 'complaint', 'The mug is unbroken.');
  assert.match(history.draw(unbroken).board, /Pip does not offer a replacement/);
  const escaped = history.act(start, 'phrase', '<script>');
  assert.doesNotMatch(history.draw(escaped).board, /<script>/);
});

test('timeline opens any recorded stop and returns without losing the complaint', () => {
  const taught = history.act(history.start(), 'phrase', 'handle snapped');
  let state = history.act(taught, 'reference', 'open');
  assert.equal(history.draw(state).actions, '');
  const view = history.draw(state);
  for (const stop of lesson.stops) assert.match(view.board, new RegExp(stop.year));
  state = history.act(state, 'date', String(lesson.stops.length - 1));
  assert.match(history.draw(state).board, /Since 2025/);
  state = history.act(state, 'reference', 'close');
  assert.equal(state.phrase, 'handle snapped');
  assert.ok(history.draw(state).done);
});

test('a broad rule also catches a customer whose mug is fine', () => {
  for (const phrase of ['handle', 'the', '.']) {
    const view = history.draw(history.act(history.start(), 'phrase', phrase));
    assert.equal(view.done, false);
    if (phrase !== '.') assert.match(view.head, /enquiry/);
  }
  assert.equal(history.draw(history.act(history.start(), 'phrase', 'snapped')).done, true);
});
