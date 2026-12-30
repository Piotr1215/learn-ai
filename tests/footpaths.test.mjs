// The footpaths of the lesson about counting. The walks are calculated, so the lesson can only claim what the paths do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { count, counting, notes, times, walk } from '../js/play/footpaths.js';
import { counting as lesson } from '../js/lessons/part2.js';
import { along } from '../tools/teaching.mjs';
import { ways } from '../tools/ways.mjs';

const press = (state, ...moves) => moves.reduce((s, [act, value]) => counting.act(s, act, value), state);
const at = (step) => along(counting, {}, ways.counting).find(({ state }) => state.at === step).state;

test('no number of walks gets both strangers home with one post in view, and with two they always get there', () => {
  for (let cat = 0; cat <= 2; cat += 1) for (let bus = 0; bus <= 2; bus += 1) {
    const t = times({ sent: { cat, bus } });
    assert.notEqual(t.cat, t.bus, 'a fork is never even');
    const [a, b] = ['cat', 'bus'].map((id) => walk(count(t), [id]).at(-1));
    assert.equal(a, b, `${cat} ${bus}`);
    for (const id of Object.keys(notes)) assert.deepEqual(walk(count(t, 2), ['the', id], 2), notes[id]);
  }
});

test('a word without a path stops the walk, however deep the path beside it is', () => {
  const t = times({ sent: { cat: 2, bus: 0 } });
  assert.deepEqual(walk(count(t), ['kitten']), ['kitten']);
  assert.deepEqual(walk(count(t, 2), ['kitten', 'drinks'], 2), ['kitten', 'drinks']);
});

test('the page says where the strangers went, and a wrong step is named', () => {
  const s = press(at(1), ['bet', 'milk']);
  assert.match(counting.draw(s).head, /cat drinks diesel/);
  assert.match(counting.draw(press(s, ['send', 'cat'])).head, /bus drinks milk/);
  assert.match(counting.draw(press(s, ['send', 'cat'], ['send', 'bus'])).head, /cat drinks diesel/);
  assert.equal(press(s, ['step', '2']).at, 1, 'first try to repair the fork with more walks');
  assert.match(counting.draw(press(counting.start(), ['post', 'milk'])).head, /“milk” isn’t the next word/);
});

test('the check asks about a new pair of words', () => {
  assert.equal(lesson.check.options.filter((x) => x.right).length, 1);
  assert.doesNotMatch(JSON.stringify(lesson.check), /kitten|\bcat\b/);
});
