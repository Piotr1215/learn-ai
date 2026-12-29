// Plays every activity to its end by pressing its buttons, and looks at every screen on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const files = ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'].filter((f) => existsSync(new URL(`../js/play/${f}.js`, import.meta.url)));
const data = Object.fromEntries(['writing', 'inside', 'growing', 'answers', 'file'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const presses = (html) => [...html.matchAll(/<button[^>]*data-act="([^"]*)" data-value="([^"]*)"/g)].map(([, act, value]) => [act, value.replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c))]);

for (const file of files) {
  const plays = await import(`../js/play/${file}.js`);
  for (const [name, play] of Object.entries(plays).filter(([, p]) => p.start)) test(`${file} ${name} can be played to its end`, () => {
    const seen = new Set();
    let queue = [play.start({})];
    let ends = 0;
    let screens = 0;
    while (queue.length && screens < 1500) {
      const state = queue.shift();
      const key = JSON.stringify(state);
      if (seen.has(key)) continue;
      seen.add(key);
      screens += 1;
      const view = play.draw(state, data);
      for (const part of ['board', 'hint', 'head', 'copy', 'actions']) {
        assert.equal(typeof view[part], 'string', `${part} is missing at ${key}`);
        assert.doesNotMatch(view[part], /undefined|NaN|\[object|Infinity/, `${part} at ${key}`);
      }
      assert.equal(typeof play.tell(state, data), 'string');
      if (view.done) { ends += 1; continue; }
      const next = presses(view.actions);
      assert.ok(next.length, `nothing to press and not done at ${key}`);
      queue = [...next.map(([act, value]) => play.act(state, act, value, undefined, data)), ...queue];
    }
    assert.ok(ends > 0, `no end within ${screens} screens`);
  });
}

test('every taste leaves a way to fool the judge', async () => {
  const { preference } = await import('../js/play/part6.js');
  for (let taste = 0; taste < 64; taste += 1) {
    let state = preference.start();
    for (let i = 0; i < 6; i += 1) state = preference.act(state, 'tap', (taste >> i) & 1);
    const tries = [[], [0], [1], [2]].map((only) => (only.length ? Array(8).fill(['add', only[0]]) : [['empty', '']]));
    assert.ok(tries.some((list) => preference.draw(list.reduce((s, [a, v]) => preference.act(s, a, v), state)).done), `taste ${taste}`);
  }
});
