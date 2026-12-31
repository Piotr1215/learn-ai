// The tiny language model: its arithmetic, its training, and the original trial in issue 2.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test as check } from 'node:test';
import { create, ending, exp, lean, learn, lessons, moods, numbers, places, ranked, read, score, sentence, sites, step, STEPS, test, town, vocab, water } from '../js/tiny.js';
import * as drinks from '../tools/drinks-trial.mjs';

const trained = (seed) => { const model = create(seed); for (let k = 0; k < STEPS; k++) step(model); return model; };
const model = trained(1);
check('its own exp agrees with the usual one', () => { for (let x = -60; x <= 1; x += 0.37) assert.ok(Math.abs(exp(x) / Math.exp(x) - 1) < 1e-11, String(x)); assert.equal(exp(-Infinity), 0); });
check('every weight moves the way that measuring says', () => {
  const m = create(3); for (let k = 0; k < 20; k++) step(m);
  const ids = numbers([...sentence('lake', 'dark'), 'fish']);
  const loss = () => read(m, ids.slice(0, -1)).guesses.reduce((s, g, i) => s - Math.log(g[ids[i + 1]]) / 10, 0);
  learn(m, ids);
  for (const [name, w] of Object.entries(m.weights)) for (let i = 0; i < w.length; i += 11) {
    const was = w[i]; w[i] = was + 1e-5; const up = loss(); w[i] = was - 1e-5; const down = loss(); w[i] = was;
    assert.ok(Math.abs((up - down) / 2e-5 - m.slope[name][i]) < 1e-6, `${name} ${i}`);
  }
});
check('it is tested on sentences that it never reads', () => {
  const key = (s) => `${s.place} ${s.mood}`, seen = new Set(lessons.map(key));
  assert.equal(lessons.length, 24); assert.equal(test.length, 12); assert.equal(vocab.length, 20);
  assert.ok(test.every((s) => !seen.has(key(s))));
});
check('checking an unseen sentence does not change subsequent training or prediction', () => {
  const observed = create(7), uninterrupted = create(7);
  for (let k = 0; k < 10; k++) { step(observed); step(uninterrupted); }
  const ids = numbers(sentence(test[0].place, test[0].mood));
  const before = Object.values(observed.weights).map(w => [...w]);
  read(observed, ids);
  assert.deepEqual(Object.values(observed.weights).map(w => [...w]), before);
  step(observed); step(uninterrupted);
  assert.deepEqual(Object.values(observed.weights).map(w => [...w]), Object.values(uninterrupted.weights).map(w => [...w]));
  assert.deepEqual(read(observed, ids).guesses, read(uninterrupted, ids).guesses);
});
check('a reader who starts again never gets a broken model', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const m = seed === 1 ? model : trained(seed); assert.equal(score(m), test.length, `start ${seed}`);
    for (const p of places) for (const o of moods) assert.equal(ranked(read(m, numbers(sentence(p, o))).guesses[9])[0].word, ending(p), `start ${seed}: ${p} ${o}`);
  }
});
check('it looks mostly at the place, and without that link every place is the same to it', () => {
  const guesses = new Set();
  for (const p of places) {
    const looks = read(model, numbers(sentence(p, 'quiet'))).looks[9];
    assert.equal(looks.indexOf(Math.max(...looks)), 1, p); assert.ok(looks[1] > 0.5, `${p}: ${looks[1]}`);
    guesses.add(JSON.stringify(read(model, numbers(sentence(p, 'quiet')), (i, j) => i === 9 && j === 1).guesses[9]));
  }
  assert.equal(guesses.size, 1);
});
check('it only uses sums that every browser rounds alike', () => {
  const code = readFileSync(new URL('../js/tiny.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual([...new Set(code.match(/Math\.\w+|\*\*/g))].sort(), ['Math.floor', 'Math.imul', 'Math.sqrt']);
});
check('lesson 15: from the last word alone, every place is the same', () => {
  const blind = create(1, true); for (let k = 0; k < STEPS; k++) step(blind);
  assert.equal(new Set(places.map((p) => JSON.stringify(read(blind, numbers(sentence(p, 'quiet'))).guesses[9]))).size, 1);
  assert.equal(lessons.filter((s) => ending(s.place) === 'fish').length, lessons.length / 2, 'fish and money come equally often');
});
check('the reference model separates the places into fish and money', () => {
  for (const p of places) { assert.ok(ending(p) === 'fish' ? lean(model, p) > 0.95 : lean(model, p) < 0.05, p); assert.ok(Math.abs(lean(create(1), p) - 0.5) < 0.1, `${p} before`); }
});
check('original data trial: the pile decides what the model says', () => {
  const learnt = (pile) => { const m = create(1, false, pile.flatMap((x) => sites[x])); for (let k = 0; k < STEPS; k++) step(m); return m; };
  for (const list of Object.values(sites)) assert.equal(list.length, 12);
  const everything = learnt(['water', 'town', 'adverts']), sorted = learnt(['water', 'town']), noWater = learnt(['town']);
  assert.deepEqual([everything, sorted, noWater].map((m) => [score(m, water), score(m, town)]), [[0, 6], [6, 6], [0, 6]]);
  for (const s of test) assert.ok(!Object.values(sites).flat().some((c) => c[1] === s.place && c[3] === s.mood), 'the test stays unread');
});

const yours = (trained, names = ['iced coffee', 'mint tea']) => ({ drinks: names, trained });
const practised = (input, seed) => { const m = drinks.fresh(input, seed); for (let k = 0; k < drinks.STEPS; k++) step(m); return m; };
check('original drinks trial: the picked start follows either choice, on every line that the page shows', () => {
  for (const trained of [0, 1]) {
    const input = yours(trained), m = practised(input);
    for (const [line, drink] of [...drinks.lines(input), [undefined, trained], [drinks.alone[1 - trained], 1 - trained]]) assert.equal(drinks.guess(m, input, line).drink, drink, `${trained}: ${line}`);
    assert.equal(drinks.guess(drinks.fresh(input), input).drink, -1, 'it starts with neither drink');
  }
});
check('original drinks trial: the second drink can win without an extra line and a drink called “morning” stays apart from the word', () => {
  const two = drinks.fresh(yours(0)); two.cards = two.cards.slice(0, 2); for (let k = 0; k < drinks.STEPS; k++) step(two);
  assert.equal(drinks.guess(two, yours(0)).drink, 1, 'without an extra line it already suggests the second drink');
  const named = yours(0, ['Morning', 'tea']);
  assert.equal(drinks.guess(drinks.fresh(named), named).word, 'morning (the word, not your drink)');
  assert.equal(drinks.guess(practised(named), named).word, 'Morning');
});
check('original drinks trial: the names of the drinks change nothing, and other starts can suggest the other drink', () => {
  const weights = (input) => Object.values(practised(input).weights).map((w) => [...w]);
  assert.deepEqual(weights(yours(0)), weights(yours(0, ['days', 'gin & <b>tonic</b>'])));
  const tipped = [1, 2, 3, 4, 5, 6].flatMap((seed) => [0, 1].map((i) => drinks.guess(practised(yours(i), seed), yours(i)).drink === i));
  assert.ok(tipped.includes(false), 'the page says that other starts can suggest the other drink');
});
