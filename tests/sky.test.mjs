// The night sky of the lesson about embeddings: what pulls the stars, and what a real model says about the same words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { distance, gaps, neighbour, rows, sky } from '../js/play/sky.js';
import { rows as lesson } from '../js/lessons/part4.js';
import { along } from '../tools/teaching.mjs';
import { ways } from '../tools/ways.mjs';

const recorded = JSON.parse(readFileSync(new URL('../data/sky.json', import.meta.url)));
const steps = along(rows, {}, ways.rows).map(({ state }) => state), at = (step) => steps.find((s) => s.at === step);
const press = (state, ...moves) => moves.reduce((s, [act, value]) => rows.act(s, act, value), state);

test('before any reading no pair hangs together, and afterwards each word is closest to the one that shares its gap', () => {
  const before = sky(rows.start()), after = sky(at(3));
  for (const { fits: [a, b] } of gaps) {
    assert.notEqual(neighbour(before, a) === b && neighbour(before, b) === a, true, `${a} ${b}`);
    assert.equal(neighbour(after, a), b); assert.equal(neighbour(after, b), a);
  }
  assert.ok(distance(after, 'cat', 'milk') > 3 * distance(after, 'cat', 'kitten'), 'sharing a sentence doesn’t pull');
});

test('coffee comes closer to cup than mug does in the recorded input table', () => {
  const { words, alike } = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
  const cup = alike[words.indexOf('cup')];
  assert.ok(cup[words.indexOf('coffee')] > cup[words.indexOf('mug')]);
});

test('a word that doesn’t fit moves nothing, and the order of the two words doesn’t matter', () => {
  const s = press(rows.start(), ['star', 'milk']);
  assert.match(rows.draw(s).head, /The milk sleeps on the sofa/);
  assert.deepEqual(sky(s), sky(rows.start()));
  assert.deepEqual(sky(press(s, ['star', 'cat'], ['star', 'kitten'])), sky(press(s, ['star', 'kitten'], ['star', 'cat'])));
});

test('the one star for the bat follows each note, and with both it hangs in between', () => {
  const place = (...list) => sky(press(at(3), ...list.map((x) => ['read', x])));
  const [cave, ball, both] = [place('cave'), place('ball'), place('cave', 'ball')];
  assert.ok(['cat', 'kitten'].includes(neighbour(cave, 'bat')));
  assert.equal(neighbour(ball, 'bat'), 'racket');
  assert.deepEqual(both.bat, place('ball', 'cave').bat);
  assert.ok(distance(cave, 'bat', 'kitten') < distance(both, 'bat', 'kitten') && distance(ball, 'bat', 'racket') < distance(both, 'bat', 'racket'));
});

test('what the lesson says about the real model is in the recording', () => {
  const text = lesson.happened.join(' '), score = (a, b) => recorded.pairs.find((p) => p.words[0] === a && p.words[1] === b).score;
  for (const [a, b] of [['hot', 'cold'], ['cat', 'kitten'], ['cat', 'milk']]) assert.ok(text.includes(`${a} and ${b}</td><td>${score(a, b)}</td>`) || new RegExp(`${a} and ${b}<[^0-9]*${score(a, b)}<`).test(text), `${a} ${b}`);
  assert.ok(score('hot', 'cold') > score('cat', 'kitten') && score('cat', 'kitten') > 5 * score('cat', 'milk'));
  assert.equal(recorded.nearest.sofa.map((x) => x.text.trim()).find((w) => !/^sofas?$/i.test(w)), 'couch');
});

test('the instructions follow the current gap and every pair moves after more examples', () => {
  let s = rows.start();
  for (const { fits, text } of gaps.slice(0,3)) {
    assert.ok(rows.draw(s).goal.includes(text));
    s=press(s,['star',fits[0]],['star',fits[1]]);
  }
  assert.match(rows.draw(s).board,/Show the map after more examples/);
  const after = press(s,['library','all']);
  for (const { fits } of gaps.slice(0,3)) assert.ok(distance(sky(after),...fits) < distance(sky(s),...fits));
  assert.doesNotMatch(rows.draw(after).goal,/sofa/);
});
