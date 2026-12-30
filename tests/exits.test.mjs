// The lesson on layers: guesses that turn late, three rules for stopping, and what one matching word leaves open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { END, FROM, keeps, layers, rules, stop } from '../js/play/exits.js';
import { course } from '../js/course.js';

const data = Object.fromEntries(['second', 'stop-early', 'inside'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const { first, later } = data.second.exits, notes = [...first, ...later], early = data['stop-early'].notes;
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(layers.act(s, act, value, undefined, data)), Object.freeze(layers.start()));
const view = (...steps) => layers.draw(after(...steps), data);
const now = ['stop', 'now'], wait = ['wait', 'next'], again = ['step', 'again'], ruled = [now, again, now, ['step', '1']];

test('both pages lead with a word that loses at the end', () => {
  const words = (note) => note.layers.slice(FROM).map((g) => g.text.trim());
  assert.deepEqual(words(first[1]), ['already', 'already', 'located', 'ready', 'ready', 'ready', 'ready', 'open', 'open']);
  assert.deepEqual(words(later[2]), ['lot', 'lot', 'lot', 'lot', 'lot', 'number', 'number', 'mug', 'mug']);
  assert.ok(first[1].layers[24].share > 0.8 && later[2].layers[20].share > 0.9);
});

test('a stop shows the rest, and waiting to the end is a stop too', () => {
  assert.doesNotMatch(view(wait, wait, wait).copy + view(wait).board, /overtook|open/);
  assert.match(view(wait, wait, wait, now).head, /stopped at “ready”. It ends with “open”/);
  assert.match(view(...Array(8).fill(wait)).head, /waited to the end for “open”/);
  assert.match(view(...Array(7).fill(wait), now).head, /still says “open”/);
  assert.equal(after(now, ['step', '1']).at, 0, 'the second page comes first');
});

test('no rule keeps the word on all eight pages', () => {
  const result = (rule) => { const early = notes.filter((n) => stop(n, rule) < END); return [notes.filter((n) => keeps(n, stop(n, rule))).length, early.length, early.filter((n) => keeps(n, stop(n, rule))).length]; };
  const all = Object.fromEntries(Object.keys(rules).map((rule) => [rule, result(rule)]));
  assert.deepEqual(all, { sure: [5, 4, 1], thrice: [3, 7, 2], late: [4, 8, 4] });
  for (const rule of Object.keys(rules)) assert.match(view(...ruled, ['rule', rule]).head, new RegExp(`on ${all[rule][1]} pages and kept the word on ${all[rule][2]}`));
  for (const rule of Object.keys(rules)) {
    const result = view(...ruled,['rule',rule]).board;
    assert.match(result,/<details>.*Compare all eight pages.*<table/s);
    assert.ok(!result.split('<details>')[0].includes('<table'));
  }
  for (const [rule, words] of [['sure', [' lot', ' attention']], ['thrice', [' ready', ' meeting']]]) for (const word of words) assert.ok(notes.some((n) => { const k = stop(n, rule); return k < END && n.layers[k].text === word && !keeps(n, k); }), `${rule} ${word}`);
});

test('a matching first word leaves the rest of the reply open', () => {
  assert.deepEqual(early.map((n) => n.text), notes.map((n) => n.text));
  early.forEach((n, i) => Object.entries(n.stops).forEach(([k, r]) => assert.equal(r.first, notes[i].layers[k].text, `${n.text} ${k}`)));
  const stops = early.flatMap((n) => Object.entries(n.stops).filter(([k]) => Number(k) < END).map(([k, r]) => ({ n, k, r })));
  const same = (what) => stops.filter(({ n, r }) => r[what] === n.stops[END][what]);
  assert.deepEqual([stops.length, same('first').length, same('text').map(({ n, k }) => [n.text, k])], [32, 15, [['The parcel will arrive on', '26']]]);
  assert.notEqual(early[3].stops[27].first, early[3].stops[END].first);
  assert.equal(new Set(Object.values(early[0].stops).map((r) => r.text)).size, 5);
  const text = course.find((l) => l.slug === 'layers').happened.join(' ');
  assert.match(text, /32 early stops. ==In 15 of them/);
  const end = [...ruled, ['rule', 'late'], ['step', '2']];
  const fresh = [...end, ['reply','same'], ['step','3']];
  assert.ok(!view(...end).done && !view(...fresh).done);
  assert.doesNotMatch(view(...fresh).board,/the same day as the delivery/);
  for(const choice of ['different','same']) {
    const final = view(...fresh,['between',choice]);
    assert.ok(final.done);
    assert.ok(final.board.includes(early[3].stops['27'].text));
  }
});

test('the older recording of the same pages agrees', () => {
  data.inside.places.forEach((place, i) => assert.deepEqual(place.guesses.map((g) => g.top[0].text), first[i].layers.map((g) => g.text)));
});
