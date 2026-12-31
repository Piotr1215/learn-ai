// The lesson on layers: one answer that takes shape late, what a layer is made of, and why stopping early is a risk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { climb, EARLY, layers, parcel, PAUSE, sunday, TOP } from '../js/play/stack.js';
import { course } from '../js/course.js';

const data = Object.fromEntries(['second', 'stop-early', 'inside'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const { first, later } = data.second.exits, notes = [...first, ...later], early = data['stop-early'].notes;
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(layers.act(s, act, value, undefined, data)), Object.freeze(layers.start()));
const view = (...steps) => layers.draw(after(...steps), data);
const up = Array(PAUSE).fill(['up']), top = [...up, ['stop', 'on']], opened = [...top, ['step', '1']];
const last = [...opened, ['part', 'attention'], ['step', '2']];

test('the words and chances in the text are the recorded ones', () => {
  const words = climb.map((k) => parcel(data).layers[k].text.trim());
  assert.deepEqual(words, ['unique', 'culus', 'lot', 'number', 'mug']);
  assert.equal(parcel(data).layers.length, TOP + 1);
  assert.equal(parcel(data).layers.findIndex((l) => l.text === ' mug'), 27, 'the mug takes the lead near the top');
  assert.equal(climb[PAUSE - 1], 20);
  assert.equal(sunday(data).layers[EARLY].text, sunday(data).layers[TOP].text);
  assert.ok(parcel(data).layers[20].share > sunday(data).layers[EARLY].share, 'it was surer when it was wrong');
});

test('the reader decides before the top is visible', () => {
  assert.equal(after(['stop', 'on']).stop, '');
  assert.doesNotMatch(view(...up).board, /<mark>|<b>mug<\/b>/);
  for (const choice of ['now', 'on']) {
    const end = view(...up, ['stop', choice]);
    assert.match(end.board, /<b>mug<\/b>/);
    assert.match(end.copy, choice === 'now' ? /You would have printed “lot”/ : /You were right to go on/);
  }
});

test('a layer is attention and a small network, with an answer for either choice', () => {
  assert.equal(after(...opened, ['step', '2']).at, 1);
  assert.match(view(...opened, ['part', 'attention']).copy, /^<p>Yes\./);
  assert.match(view(...opened, ['part', 'network']).copy, /can’t look back/);
});

test('the second sentence keeps its early word, and both choices finish the lesson', () => {
  assert.ok(!view(...last).done);
  for (const choice of ['now', 'on']) {
    const end = view(...last, ['exit', choice]);
    assert.ok(end.done);
    assert.match(end.copy, /early exit/);
  }
});

test('a matching first word leaves the rest of the reply open', () => {
  assert.deepEqual(early.map((n) => n.text), notes.map((n) => n.text));
  early.forEach((n, i) => Object.entries(n.stops).forEach(([k, r]) => assert.equal(r.first, notes[i].layers[k].text, `${n.text} ${k}`)));
  const stops = early.flatMap((n) => Object.entries(n.stops).filter(([k]) => Number(k) < TOP).map(([k, r]) => ({ n, k, r })));
  const same = (what) => stops.filter(({ n, r }) => r[what] === n.stops[TOP][what]);
  assert.deepEqual([stops.length, same('first').length, same('text').map(({ n, k }) => [n.text, k])], [32, 15, [['The parcel will arrive on', '26']]]);
  assert.notEqual(early[3].stops[27].first, early[3].stops[TOP].first);
  const text = course.find((l) => l.slug === 'layers').happened.join(' ');
  assert.match(text, /32 early stops. ==In 15 of them/);
  assert.match(text, /“lot” leads with 96\.1%|“lot” leads with 96%/);
});

test('the older recording of the same pages agrees', () => {
  data.inside.places.forEach((place, i) => assert.deepEqual(place.guesses.map((g) => g.top[0].text), first[i].layers.map((g) => g.text)));
});
