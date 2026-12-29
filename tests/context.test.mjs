import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inWindow, memory } from '../js/play/part7.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const context = load('context');
const data = { context };
const go = (...steps) => steps.reduce((s, [name, value]) => memory.act(Object.freeze(s), name, value), memory.start());
const shown = (s) => memory.tell(s, data);
const done = (s) => Boolean(memory.draw(s, data).done);

test('the window takes the newest messages first and never holds more than it can', () => {
  const all = ['hours', 'maya', 'story', 'cat', 'candles'];
  for (let i = 1; i < 32; i += 2) for (const short of [false, true]) {
    const keys = all.filter((_, k) => i & (1 << k)).map((k) => (k === 'story' && short ? 'short' : k));
    const { kept, free } = inWindow(keys, context);
    assert.ok(free >= 0);
    assert.deepEqual(kept, keys.slice(keys.length - kept.length), 'only the oldest drop out');
    if (kept.length < keys.length) assert.ok(context.size[keys[keys.length - kept.length - 1]] > free, 'the next one really has no room');
    assert.ok(context.answers[kept.join('+')], kept.join('+'));
  }
});

test('the opening day crosses the edge in both directions, and the answer goes with them', () => {
  for (const n of [2, 3]) assert.match(shown(go(['set', n])), /blue teapot.*Saturday/);
  for (const n of [4, 5]) assert.doesNotMatch(shown(go(['set', n])), /Saturday/);
  assert.equal(shown(go(['set', 5], ['set', 2])), shown(go(['set', 2])));
  assert.match(memory.draw(go(['set', 4]), data).board, /No room/);
});

test('only a choice that keeps both facts ends lesson 29', () => {
  const end = ['set', 5];
  assert.ok(!done(go()) && !done(go(['set', 3])) && !done(go(end)));
  assert.ok(done(go(end, ['leave', 'story'])));
  assert.ok(done(go(end, ['short', ''])));
  assert.ok(!done(go(end, ['leave', 'cat'])) && !done(go(end, ['leave', 'candles'])));
  assert.ok(done(go(end, ['leave', 'cat'], ['leave', 'candles'])));
  const without = go(end, ['leave', 'maya']);
  assert.ok(!done(without));
  assert.match(shown(without), /Saturday/);
  assert.doesNotMatch(shown(without), /teapot/);
  assert.ok(!done(go(['set', 4], ['leave', 'story'])), 'the chat has to reach its end');
  assert.ok(done(go(end, ['leave', 'maya'], ['leave', 'maya'], ['leave', 'story'])));
});

test('every answer has what the marks below it say, and it was not luck', () => {
  assert.equal(context.revision, load('answers').models[context.model]);
  for (const [key, text] of Object.entries(context.answers)) {
    assert.equal(/Saturday/.test(text), key.includes('hours'), `${key}: ${text}`);
    assert.equal(/teapot/.test(text), key.includes('maya'), `${key}: ${text}`);
  }
  for (const [key, { saturday, of }] of Object.entries(context.sampled)) assert.ok(key.includes('hours') ? saturday >= 57 && of === 60 : saturday === 0, key);
});
