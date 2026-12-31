// Reward functions: what each check pays for on four recorded answers, and what practice makes of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attempts, practice, practised, rewarded, trip } from '../js/play/check.js';
import { practice as lesson } from '../js/lessons/part6.js';

const tram = JSON.parse(readFileSync(new URL('../data/tram.json', import.meta.url))), { stations } = tram, list = attempts(tram);
const play = (...moves) => moves.reduce((s, [act, value]) => Object.freeze(practice.act(s, act, value, undefined, { tram })), Object.freeze(practice.start()));
const view = (...moves) => practice.draw(play(...moves), { tram });
const passes = (rule) => list.filter((a) => a.passes(rule)).map((a) => a.text);

test('the four answers are the beginnings of recorded replies', () => {
  assert.deepEqual(list.map((a) => a.text), ['Museum, Park', 'Zoo → Lake', 'Zoo to Castle, Castle to Lake', 'Museum, Zoo']);
  assert.deepEqual(trip(stations, 'Zoo'), ['Castle', 'Lake']);
  assert.deepEqual(trip(stations, 'Lake'), ['Park', 'Museum']);
});

test('only the check on every stop tells the shortcut from the right directions', () => {
  assert.equal(passes('names').length, 4);
  for (const loose of ['end', 'start']) assert.deepEqual(passes(loose), ['Zoo → Lake', 'Zoo to Castle, Castle to Lake']);
  assert.deepEqual(passes('route'), ['Zoo to Castle, Castle to Lake']);
});

test('practice raises what is rewarded, the shortcut exactly as much as the right answer', () => {
  const [, short, right] = practised(list, 'end');
  assert.equal(short, right);
  assert.ok(short > 0.4);
  const strict = practised(list, 'route');
  assert.ok(strict[2] > 0.6 && strict.every((p, i) => i === 2 || p < 0.25));
});

test('the reader has to choose, guess and repair the check', () => {
  assert.equal(play(['rule', 'names'], ['step', '1']).at, 0);
  assert.match(view(['rule', 'names']).head, /Everything passes/);
  const at1 = [['rule', 'end'], ['step', '1']];
  assert.doesNotMatch(view(...at1).copy, /reinforcement/);
  assert.equal(play(...at1, ['step', '2']).at, 1);
  const at2 = [...at1, ['bet', 'both'], ['step', '2']];
  assert.equal(view(...at2, ['check', 'start']).done, false);
  assert.equal(view(...at2, ['check', 'start'], ['check', 'route']).done, true);
});

test('the counts in the reading are the measured ones', () => {
  assert.deepEqual(['direct', 'trace'].flatMap((style) => [false, true].map((all) => rewarded(tram, style, all))), [8, 8, 2, 9]);
  assert.equal(tram.runs.length * tram.runs[0].direct.length, 48);
  const text = lesson.happened.join(' ');
  for (const part of ['8 of 48 rewarded', '2 of 48 rewarded', '9 of 48 rewarded', '==With the stricter reading, the short answers would win.']) assert.ok(text.includes(part), part);
});
