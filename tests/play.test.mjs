// Plays every activity to its end by pressing its buttons, and looks at every screen on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const files = ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'].filter((f) => existsSync(new URL(`../js/play/${f}.js`, import.meta.url)));
const data = Object.fromEntries(['writing', 'damage', 'joins', 'inside', 'growing', 'answers', 'labels', 'file', 'words', 'looks', 'heat', 'letters', 'sheets'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const presses = (html) => [...html.matchAll(/<button[^>]*data-act="([^"]*)"(?: data-name="([^"]*)")? data-value="([^"]*)"/g)].map(([, act, name, value]) => [act, value.replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)), name]);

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
        assert.doesNotMatch(view[part], /aria-[a-z]+="[^"]*</, `tags that a screen reader would read out, ${part} at ${key}`);
      }
      assert.equal(typeof play.tell(state, data), 'string');
      if (view.done) { ends += 1; continue; }
      const next = [...presses(view.actions), ...presses(view.board)]; // the step buttons of a slider stand on the board
      assert.ok(next.length, `nothing to press and not done at ${key}`);
      queue = [...next.map(([act, value, which]) => play.act(state, act, value, which, data)), ...queue];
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

test('only the cause and a lean to the left make the apprentice decide like the team', async () => {
  const { neuron } = await import('../js/play/part3.js');
  const asked = ['same', 'different'].reduce((state, value) => neuron.act(state, 'say', value), neuron.start());
  const solved = (clue) => Array.from({ length: 33 }, (_, i) => (i - 16) / 2).filter((lean) => neuron.draw(neuron.act(neuron.act(asked, 'clue', clue), 'set', lean), data).done);
  assert.deepEqual([solved('0'), solved('1')], [[], []]);
  assert.deepEqual(solved('2'), [-4.5, -4, -3.5, -3]);
});

test('the sheet learns the words of the visitor, and any text can be typed', async () => {
  const { counting, pieces } = await import('../js/play/part2.js');
  for (const text of ['', ' ', 'The cat is hungry', '<b>&"', 'Żółw is  slow!!', '…', '12 mugs?', 'a'.repeat(70)]) {
    const typed = counting.act(counting.start(), 'type', text);
    for (const name of ['write', 'more']) { const view = counting.draw(counting.act(typed, name, ''), data); assert.doesNotMatch(view.board + view.copy, /undefined|NaN|<b>&"/); }
    for (const at of [0, 5, 26]) assert.doesNotMatch(JSON.stringify(pieces.draw({ text, at }, data)), /undefined|NaN|<b>&/);
  }
  const words = Array.from({ length: 49 }).reduce((list) => [...list, counting.act(list.at(-1), 'more', '')], [counting.act(counting.start(), 'type', 'The shop is haunted.')]).slice(1).map((s) => s.note.slice(1).join(' '));
  assert.ok(words.some((n) => n.includes('haunted') && n !== 'the shop is haunted .'), 'the new word never gets into another sentence');
});

test('the number of cards on the slider is the one in the text', async () => {
  const { scale } = await import('../js/play/part5.js');
  assert.match(scale.draw(scale.act(scale.start(), 'set', 10, 'cards'), data).board, /<output for="s-cards">1,024</);
});

test('a wrong station gets an answer that fits the stations already there', async () => {
  const { route } = await import('../js/play/part1.js');
  const say = (...values) => route.tell(values.reduce((state, value) => route.act(state, 'put', value), route.start()));
  assert.match(say('read', 'practise'), /learn how to answer/);
  assert.doesNotMatch(say('read', 'replies', 'practise'), /learn how to answer/);
});

test('what the boxes of part 4 say about the recordings is in the recordings', async () => {
  const { chances, bert, heads } = await import('../js/play/part4.js');
  const after = (play, ...steps) => steps.reduce((state, [act, value]) => play.act(state, act, value, undefined, data), play.start());
  const wins = data.heat.heat.map((h) => h.winner === ' open');
  assert.deepEqual(wins, [true, true, true, false, false, false, false, false, false]);
  for (const { strip, winner, temperature } of data.heat.heat) { // the ticket falls on the piece that was recorded as the winner
    let sum = 0;
    const hit = strip.find((x) => (sum += x.share) >= data.heat.ticket);
    if (hit) assert.equal(hit.text, winner, `temperature ${temperature}`);
  }
  assert.ok(!chances.draw(after(chances, ['set', 0]), data).done && chances.draw(after(chances, ['set', 0], ['set', 2]), data).done);
  assert.match(bert.draw(bert.start(), data).board, /closed <small>73%/);
  assert.match(bert.draw(after(bert, ['end', 1]), data).board, /open <small>84%/);
  assert.match(heads.draw(after(heads, ['tap', 2]), data).copy, /Head 3 takes 78% from the first “is”, while head 13 stays with “shop”/);
  assert.equal(data.looks.shares[7][6].toFixed(3), data.inside.trace.tokens[6].share.toFixed(3));
});
