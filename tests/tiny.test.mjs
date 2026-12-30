// The tiny language model: its arithmetic, its training, and every sentence that the page says about it.
import assert from 'node:assert/strict';
import { test as check } from 'node:test';
import { create, ending, exp, lean, learn, lessons, moods, numbers, places, ranked, read, score, sentence, sites, step, STEPS, test, town, vocab, water } from '../js/tiny.js';
import { begin, change, draw, page, parts, section } from '../js/tlm.js';

const trained = (seed) => { const model = create(seed); for (let k = 0; k < STEPS; k++) step(model); return model; };
const model = trained(1);
const plain = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const go = (...moves) => moves.reduce((s, m) => change(s, ...[m].flat()), begin());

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
check('the page hides where it looks until the reader has bet', () => {
  assert.match(plain(draw(begin(), create(1))), /knows nothing yet/);
  const before = draw(go('train', 'trained'), model);
  assert.doesNotMatch(before, /it looks here|--look:0\.[1-9]|class="who"/);
  assert.match(plain(draw(go('train', 'trained', ['word', 6]), model)), /It looks mostly at “river”\. You picked “bank”/);
  assert.match(plain(draw(go('train', 'trained', ['word', 1]), model)), /You saw that coming/);
});
check('the cut is only explained after the reader has tried both kinds of place', () => {
  const cut = ['train', 'trained', ['word', 1], 'cutPlace'];
  assert.doesNotMatch(plain(draw(go(...cut, ['place', 'lake']), model)), /really is how it knows/);
  assert.match(plain(draw(go(...cut), model)), /It still says “fish”.*just lucky/);
  assert.match(plain(draw(go(...cut, ['place', 'city']), model)), /Now every place gets “(fish|money)”/);
});
check('every word can be opened and every link can be cut', () => {
  const free = go('train', 'trained', ['word', 1], 'cutPlace', ['place', 'city'], 'explore');
  assert.deepEqual(free.cuts, []);
  for (let who = 0; who < 10; who++) {
    let s = change(free, 'word', who);
    for (let j = 0; j < who; j++) s = change(s, 'link', j);
    assert.doesNotMatch(draw(s, model), /NaN|undefined/, `word ${who}`);
  }
  assert.equal(change(free, 'again').seed, 2);
  assert.doesNotMatch(page(), /NaN|undefined/);
});

check('it only uses sums that every browser rounds alike', async () => {
  const { readFileSync } = await import('node:fs');
  const code = readFileSync(new URL('../js/tiny.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual([...new Set(code.match(/Math\.\w+|\*\*/g))].sort(), ['Math.floor', 'Math.imul', 'Math.sqrt']);
});
check('lesson 15: from the last word alone, every place is the same', () => {
  const blind = create(1, true); for (let k = 0; k < STEPS; k++) step(blind);
  assert.equal(new Set(places.map((p) => JSON.stringify(read(blind, numbers(sentence(p, 'quiet'))).guesses[9]))).size, 1);
  assert.equal(lessons.filter((s) => ending(s.place) === 'fish').length, lessons.length / 2, 'fish and money come equally often');
  const s = change(change(change(begin(1, 'counting'), 'train'), 'trained'), 'swap', 'no');
  assert.match(plain(draw(s, blind)), /Every place gets “(fish|money)”\. You saw that coming/);
  assert.equal(change({ ...s, step: 'trained' }, 'word', 1).step, 'trained', 'no word can be opened here');
});
check('lesson 16: the places sort themselves into fish and money, and the text says that the start was picked', () => {
  for (const p of places) { assert.ok(ending(p) === 'fish' ? lean(model, p) > 0.95 : lean(model, p) < 0.05, p); assert.ok(Math.abs(lean(create(1), p) - 0.5) < 0.1, `${p} before`); }
  const bet = change(begin(1, 'rows'), 'side', 'city');
  assert.equal(bet.step, 'training');
  assert.match(plain(draw(change(bet, 'trained'), model)), /“Sea” is beside “river”\. You said “beside city”\..*picked a start/);
});
check('lesson 17 ends at the whole model, and only five lessons have a part', () => {
  const s = [['train'], ['trained'], ['word', 1], ['cutPlace'], ['place', 'city']].reduce((x, m) => change(x, ...m), begin(1, 'attention'));
  assert.match(draw(s, model), /href="#tlm"/);
  assert.deepEqual(Object.keys(parts), ['model', 'library', 'counting', 'rows', 'attention']);
  for (const slug of Object.keys(parts)) assert.doesNotMatch(section(slug) + draw(begin(1, slug), create(1)), /NaN|undefined/);
});

check('lesson 5: the pile decides what the model says', () => {
  const learnt = (pile) => { const m = create(1, false, pile.flatMap((x) => sites[x])); for (let k = 0; k < STEPS; k++) step(m); return m; };
  const show = (s, m) => plain(draw(s, m)), play = (...moves) => moves.reduce((s, m) => change(s, ...[m].flat()), begin(1, 'library'));
  for (const list of Object.values(sites)) assert.equal(list.length, 12);
  const everything = learnt(['water', 'town', 'adverts']), sorted = learnt(['water', 'town']), noWater = learnt(['town']);
  assert.deepEqual([everything, sorted, noWater].map((m) => [score(m, water), score(m, town)]), [[0, 6], [6, 6], [0, 6]]);
  for (const s of test) assert.ok(!Object.values(sites).flat().some((c) => c[1] === s.place && c[3] === s.mood), 'the test stays unread');
  assert.doesNotMatch(show(play(), create(1)), /taught it something wrong|says “money”/);
  const first = play(['more', 'yes'], 'trained');
  assert.match(show(first, everything), /It says “money” for the river\..*One website taught it something wrong/);
  const second = play(['more', 'yes'], 'trained', ['site', 'adverts'], 'train', 'trained');
  assert.match(show(second, sorted), /Every test sentence is right\. It read 24 sentences instead of 36/);
  assert.match(show(change(change(second, 'leave', 'yes'), 'trained'), noWater), /It says “money” for the river\. You said “It will”\. It has never read a word about rivers/);
  // A reader may try any other pile, too.
  for (const pile of [['water'], ['adverts'], ['water', 'adverts'], ['town', 'adverts'], ['town']]) assert.doesNotMatch(draw({ ...second, pile }, learnt(pile)), /Every test sentence|NaN|undefined/, pile.join());
  assert.match(show({ ...second, step: 'sorting', pile: [] }, sorted), /The pile is empty/);
});

check('lesson 3: what it learned is in the weights, not in the sentences', () => {
  const m = trained(1), s = ['train', 'trained'].reduce((x, n) => change(x, n), begin(1, 'model'));
  assert.equal(Object.values(m.weights).reduce((n, w) => n + w.length, 0), 48 * 33, 'the squares fill whole rows');
  assert.doesNotMatch(plain(draw(begin(1, 'model'), create(1))), /still says|forgotten/);
  const zero = Object.values(create(1).weights).flatMap((w) => [...w]).filter((x) => x === 0).length;
  assert.equal(zero, 256, 'the pale band');
  m.cards = [];
  assert.match(plain(draw(change(s, 'erase', 'yes'), m)), /It still says “fish”\. You saw that coming/);
  assert.notEqual(ranked(read(create(1), numbers(sentence('river', 'quiet'))).guesses[9])[0].word, 'fish');
  assert.match(plain(draw(change(change(s, 'erase', 'no'), 'wipe'), create(1))), /It has forgotten everything/);
});
