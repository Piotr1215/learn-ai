// Lesson 19. What the box says about the draws has to be in the recording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = Object.fromEntries(['draws', 'gifts', 'second'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const { tickets, draws } = data.draws;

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
