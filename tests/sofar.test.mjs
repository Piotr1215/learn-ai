// The machine at the end of lessons 15 to 19: each sentence it says about a recording has to be true of that recording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { begin, change, draw, grows, settled, STATIONS, STOPS, tell, twins } from '../js/sofar.js';
import { course } from '../js/course.js';

const d = JSON.parse(readFileSync(new URL('../data/bank.json', import.meta.url)));
const { river, city } = d.lines;
const after = (slug, ...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(change(slug, s, act, value)), Object.freeze(begin()));
const plain = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

test('the twins differ in one piece, and only the look back tells them apart', () => {
  assert.deepEqual(twins, ['river', 'city']);
  assert.deepEqual(river.words.filter((w, i) => w !== city.words[i]), ['river']);
  assert.equal(river.words.length - 2, 8, 'the last eight pieces are the same');
  assert.deepEqual(river.covered, city.covered);
  assert.deepEqual([river.covered[0].text, river.next[0].text, city.next[0].text], ['money', 'fish', 'people']);
});

test('the tally is counted in the shop library', () => {
  const text = readFileSync(new URL('../tools/library.txt', import.meta.url), 'utf8').toLowerCase().split('\n'), n = {};
  for (const line of text) { const w = line.match(/[a-z’']+/g) ?? []; w.forEach((x, i) => { if (x === 'of' && w[i + 1]) n[w[i + 1]] = (n[w[i + 1]] ?? 0) + 1; }); }
  assert.equal(Object.values(n).reduce((a, b) => a + b), d.tally.all);
  for (const { text: w, n: times } of d.tally.words) assert.equal(n[w], times, w);
});

test('the star of bank lies about as close to the river as to money, and beside its own forms', () => {
  assert.ok(Math.abs(d.star.to.river - d.star.to.money) < 0.03);
  const near = d.star.nearest.map((x) => x.text.trim());
  for (const w of ['banks', 'banking']) assert.ok(near.includes(w), w);
});

test('only the cut between river and bank brings the money back', () => {
  assert.deepEqual(['of', 'bank', 'full'].map((c) => river.cut[c][0].text), ['birds', 'money', 'a']);
  assert.ok(river.cut.of.slice(0, 3).some((x) => x.text === 'water'));
  assert.ok(river.cut.bank.slice(0, 3).some((x) => x.text === 'water'), 'a little water still gets through');
  assert.equal(city.cut.bank[0].text, 'people', 'the same cut changes little in the other sentence');
  assert.equal(river.heads.length, 16);
  assert.deepEqual([river.heads[12].word, river.heads[6].word], ['full', 'bank']);
  for (const h of [12, 6]) assert.ok(river.heads[h].share > 0.5);
});

test('the guesses part for good between layers 18 and 21', () => {
  const apart = river.layers.map((w, i) => w !== city.layers[i]);
  assert.equal(river.layers.length, 28);
  assert.equal(river.layers[17], 'people'); assert.equal(city.layers[17], 'people');
  assert.ok(apart.slice(18).every(Boolean), 'from layer 19 on they always differ');
  assert.ok(apart.slice(0, 17).some(Boolean), 'and the text says that they had differed before');
  assert.deepEqual(STOPS.map((n) => river.layers[n - 1]), ['dust', 'dust', 'people', 'water', 'fish', 'fish', 'fish']);
});

test('the lessons say that the pair was picked, and only after the bet', () => {
  for (const [slug, bet, words] of [['attention', 'yes', /We picked this pair/], ['heads', 'bank', /same cut leaves “people”/], ['layers', 'mid', /clear case that we picked/]]) {
    assert.doesNotMatch(tell(slug, after(slug, ['fit']), d), words);
    assert.match(tell(slug, after(slug, ['fit'], ['pick', bet]), d), words);
  }
});

test('the reader places a bet before the machine shows the answer', () => {
  for (const slug of STATIONS) {
    assert.ok(grows(slug) && course.some((l) => l.slug === slug), slug);
    const start = begin(), fitted = after(slug, ['fit']);
    assert.equal(change(slug, start, 'pick', 'yes'), start, 'no bet before the part is in');
    const values = [...draw(slug, fitted, d).matchAll(/data-grow="pick" data-value="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(values.length >= 2);
    assert.doesNotMatch(draw(slug, fitted, d), /Still missing/);
    for (const v of values) {
      let s = after(slug, ['fit'], ['pick', v]);
      if (!settled(slug, s)) { assert.match(draw(slug, s, d), /data-grow="pick"/); s = change(slug, s, 'pick', 'bank'); }
      assert.ok(settled(slug, s));
      assert.match(draw(slug, s, d), /Still missing[\s\S]*href="#/);
      assert.equal(change(slug, s, 'pick', values[0]), s);
      assert.deepEqual(change(slug, s, 'again', ''), begin());
      assert.doesNotMatch(tell(slug, s, d), /undefined|[<>]/);
    }
  }
  assert.ok(!grows('next'));
  for (const slug of STATIONS) assert.equal(draw(slug, after(slug, ['fit']), d).split('<li').length - 1, draw(slug, after(slug, ['fit']), d).split('<small>').length - 1, 'every box says what it does');
  assert.doesNotMatch(plain(draw('attention', begin(), d)), /fish/, 'the fish comes with the mirror');
});
