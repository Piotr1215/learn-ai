// Lesson 19. What the box says about the draws has to be in the recording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chances } from '../js/play/part4.js';

const data = { draws: JSON.parse(readFileSync(new URL('../data/draws.json', import.meta.url))) };
const { tickets, draws } = data.draws;
const after = (...steps) => steps.reduce((state, [act, value]) => chances.act(state, act, value, undefined, data), chances.start());
const asked = [['ask', ''], ['ask', ''], ['ask', '']];

test('each ticket falls on the word that was written', () => {
  for (const { strip, asks, temperature } of draws) {
    assert.equal(asks.length, tickets.length);
    asks.forEach(({ word, text }, i) => {
      assert.ok(text.startsWith(word));
      let sum = 0;
      const hit = strip.find((x) => (sum += x.share) >= tickets[i]);
      if (hit) assert.equal(hit.text, word, `ticket ${tickets[i]} at ${temperature}`);
      else assert.ok(!strip.some((x) => x.text === word), 'a word outside the strip is one of the others');
    });
  }
});

test('asking again changes the answer while the temperature stays the same', () => {
  const words = [0, 1, 2].map((n) => { const state = after(...asked.slice(0, n)); assert.equal(state.t, 1); assert.ok(!chances.draw(state, data).done); return chances.tell(state, data); });
  assert.equal(new Set(words).size, 3);
  assert.equal(after(['set', 0]).t, 1, 'the slider comes after the asks');
  assert.doesNotMatch(chances.draw(after(...asked.slice(0, 2)), data).board, /type="range"/);
});

test('only a steady notice lets the learner take the setting to the gift shelf', () => {
  for (const { temperature, asks } of draws) {
    const same = new Set(asks.map((x) => x.text)).size === 1;
    assert.equal(same, temperature === 0);
    const view = chances.draw(after(...asked, ['set', String(temperature)]), data);
    assert.equal(view.actions.includes('data-act="ideas"'), same);
    assert.equal(/Same words/.test(view.head), same);
    assert.deepEqual(view.path, ['Ask again', 'Match the notices', 'Choose gifts']);
    assert.equal(view.at, 1);
  }
  assert.equal(chances.draw(after(...asked, ['set', 0], ['set', 1.25]), data).done, false, 'the current setting must still meet the chosen job');
});
