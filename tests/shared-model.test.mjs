// One model learns lesson after lesson. These tests hold what the texts may promise about it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../js/shared-model.js';
import { dice, ending, lean, places, sentence, test as kept } from '../js/tiny.js';
import { sheetRecipe } from '../js/model-path.js';

// Keep the measured legacy starts, old shop files and 64-bit gradient checks. The wide model has its own engine and sequence tests.
const legacy=seed=>S.start(seed,{width:16});

// Keep the exact older inputs used to select start 108, independent of changes to lesson 1.
// Current training files are exercised end to end in collection.test.mjs.
const shop = (out = ['advert', 'bank'], {trim = true, unique = true} = {}) => [
  "Warm the teapot with hot water. It keeps the tea warm for longer.",
  ...trim ? [] : ["Home | Shop | Basket | Log in | Help | Home | Shop | Basket"],
  "Notre boutique est ouverte du mercredi au samedi.",
  "Rinse the mug with hot water to keep tea warm for longer.",
  trim ? 'Last pickup is at 4 pm.' : "Home | Basket | Shop | Help | Log in\nLast pickup is at 4 pm.",
  ...Array(unique ? 1 : 40).fill("The winter market opens on Saturday. Find our shop next to the clock."),
  "Notre boutique est ouverte le samedi. L’atelier commence à 10 h.",
  ...out.includes('advert') ? [] : ["BUY NOW! Best gift, best price, today only! BUY NOW!"],
  ...out.includes('bank') ? [] : ["Customer account 4829 0000. Balance €936. Last payment at the gift shop."],
  ...out.includes('advert') ? [] : ["Best gift today! Best price! BUY NOW!"],
  ...out.includes('bank') ? [] : ["Customer account 2358 1111. Last payment €92. Balance €133."],
];
const names = ['coffee', 'tea'], says = (m, text, how) => S.ask(m, text, how).word, plain = (m) => JSON.stringify(S.pack(m));
// Start 108 was picked for the two drink lines and the shop file. These tests keep it, because they hold what the engine can do.
const first = S.teach(legacy(108), S.recipes.drinks(names));
const extra = [0, 1].map((i) => S.teach(first.model, S.recipes.extra(names, i, first.model)));
// The main path goes from the drinks to the places. The shop file is extra practice in between.
const last = extra.map((x) => S.teach(x.model, S.recipes.banks())), filed = extra.map((x) => S.teach(S.teach(x.model, S.recipes.file(shop())).model, S.recipes.banks()));
const line = (place) => sentence(place, 'calm');
const drinks = (m) => S.recipes.drinks(names).probes.slice(0, 2).every((p) => says(m, p.text) === p.target);

// Lesson 1 can save four files: with or without the extra copy, and with or without the advert.
const files = [[false, false], [true, false], [false, true], [true, true]].map(([repeat, advert]) => ({ names, repeat, advert }));
const taught = (seed, sheet) => { const start = legacy(seed), one = S.teach(start, sheetRecipe(sheet, start)).model; return [0, 1].map((i) => S.teach(one, S.recipes.extra(names, i, one))); };
const course = files.map((sheet) => taught(S.START, sheet));

test('with every file, the extra line makes its drink the answer in lesson 2, and lesson 3 fits', () => {
  assert.equal(S.START, 222);
  for (const pair of course) for (const [i, { model: m, probes: [cold] }] of pair.entries()) {
    assert.ok(cold.after.target > cold.before.target + 0.05, 'the chance of its drink goes up');
    assert.equal(cold.after.word, S.DRINKS[i]);
    assert.ok(drinks(m));
    S.lines.one.forEach((text, j) => assert.equal(says(m, text), S.DRINKS[j]));
  }
});

test('the start matters: the older one failed as soon as the advert stayed in the file', () => {
  const [plainFile, , advert, all] = files, chance = (sheet) => { const [cold] = taught(108, sheet)[0].probes; return [cold.before.target, cold.after.target]; };
  const [low, high] = chance(plainFile);
  assert.ok(high > low);
  for (const sheet of [advert, all]) { const [was, is] = chance(sheet); assert.ok(is < was, 'one more coffee line made coffee less likely'); }
});

// Two limits: a cut link gives one answer for every place, but which one differs, and lines without practice may change in later lessons.
test('from the start of the course it learns the places, and practised lines stay', () => {
  for (const { model } of course.flat()) {
    const m = S.teach(model, S.recipes.banks()).model;
    assert.ok(drinks(m));
    for (const x of kept) assert.equal(says(m, sentence(x.place, x.mood)), ending(x.place));
    assert.equal(new Set(places.map((p) => says(m, line(p), { cut: (from, to) => from === 9 && to === 1 }))).size, 1);
  }
});

// After the places, the main path may miss lines that it never practised. The page reads those answers live and promises nothing.
test('start 108 works for both drinks and the shop file, and practised lines stay', () => {
  for (const i of [0, 1]) {
    const [cold] = extra[i].probes;
    assert.ok(cold.after.target > cold.before.target + 0.05, 'the third line moves the guess towards its drink');
    assert.ok(drinks(last[i].model));
    assert.equal(says(filed[i].model, 'Last pickup is at'), '4');
    for (const m of [extra[i].model, filed[i].model]) {
      assert.ok(drinks(m));
      assert.equal(says(m, S.lines.cold), S.DRINKS[i]);
      S.lines.one.forEach((text, j) => assert.equal(says(m, text), S.DRINKS[j]));
    }
  }
});

test('it learns the river and the town on top, and the answer comes through one link', () => {
  for (const { model: m } of [...last, ...filed]) {
    for (const x of kept) assert.equal(says(m, sentence(x.place, x.mood)), ending(x.place));
    const { looks } = S.ask(m, line('river'));
    assert.equal(looks[9].indexOf(Math.max(...looks[9])), 1);
    assert.equal(new Set(places.map((p) => says(m, line(p), { cut: (from, to) => from === 9 && to === 1 }))).size, 1);
    const [river, sea, city] = ['river', 'sea', 'city'].map((p) => lean(m, p));
    assert.ok(Math.abs(sea - river) < Math.abs(sea - city));
  }
});

test('the blind view hides the earlier words of the same weights', () => {
  const m = last[0].model, was = plain(m), seen = places.map((p) => S.ask(m, line(p), { blind: true }));
  assert.equal(new Set(seen.map((x) => x.word)).size, 1);
  for (const x of seen) assert.deepEqual(x.shares, seen[0].shares);
  assert.notEqual(says(m, line('river')), says(m, line('city')));
  assert.equal(plain(m), was, 'looking changes nothing');
});

test('legacy files keep the drinks and the pickup time through further training', () => {
  for (const file of [shop([]), shop(['advert']), shop(undefined, { trim: false }), shop([], { trim: false, unique: false })]) {
    const m = [S.recipes.file(file), S.recipes.banks()].reduce((m, recipe) => S.teach(m, recipe).model, extra[1].model);
    assert.ok(drinks(m));
    assert.equal(says(m, 'Last pickup is at'), '4');
    for (const x of kept) assert.equal(says(m, sentence(x.place, x.mood)), ending(x.place));
  }
});

test('a lesson that is opened on its own learns its own lines and nothing else', () => {
  const m = S.teach(legacy(), S.recipes.drinks(names)).model, b = S.teach(legacy(), S.recipes.banks()).model;
  assert.ok(drinks(m));
  assert.deepEqual(m.learned.map((x) => x.id), ['drinks']);
  assert.deepEqual(S.unknown(m, 'last pickup'), ['last', 'pickup']);
  for (const x of kept) assert.equal(says(b, sentence(x.place, x.mood)), ending(x.place));
});

test('an old round can be set up again from its snapshot, and the list of lessons too', () => {
  const recipe = S.recipes.banks(), view = S.unpack(S.pack(extra[0].model, { learning: false }));
  view.roll = dice(extra[0].model.roll.at());
  assert.deepEqual(S.prepare(view, recipe).weights, last[0].before.weights);
  assert.deepEqual(S.remember(extra[0].model.learned, recipe), last[0].model.learned);
  assert.deepEqual(S.remember(last[0].model.learned, S.recipes.drinks(names)).map((x) => x.id), ['banks', 'drinks']);
});

test('a plain correction is weight minus rate times slope, and nothing else', () => {
  const words = [...S.encode(S.lines.cold), S.DRINKS[0]], m = extra[1].model, was = plain(m);
  const recipe = { id: 'one', method: 'gradient', cards: [{ words, from: 6 }], steps: 1, rate: 0.01, probes: [{ text: S.lines.cold, target: S.DRINKS[0] }] };
  const loss = (model) => -Math.log(S.ask(model, S.lines.cold).shares[model.words.indexOf(S.DRINKS[0])]), done = S.teach(m, recipe), { model, before, slope } = done;
  assert.equal(plain(m), was);
  assert.ok(loss(model) < loss(before));
  for (const name of Object.keys(slope)) {
    slope[name].forEach((g, i) => assert.equal(model.weights[name][i], before.weights[name][i] - 0.01 * g));
    // The slope is the real one: nudge the steepest weight of each table and measure the loss.
    const i = slope[name].reduce((best, g, j) => (Math.abs(g) > Math.abs(slope[name][best]) ? j : best), 0), at = (d) => { const weights = { ...before.weights, [name]: before.weights[name].slice() }; weights[name][i] += d; return loss({ ...before, weights }); };
    assert.ok(Math.abs(slope[name][i]) > 1e-4, name);
    assert.ok(Math.abs((at(1e-5) - at(-1e-5)) / 2e-5 - slope[name][i]) < 1e-6, name);
    assert.ok(model.slope[name].every((x) => x === 0));
  }
  assert.deepEqual([model.read - before.read, model.steps - before.steps, model.round - before.round], [1, 1, 1]);
  assert.deepEqual([model.speed, model.size, model.fade, model.roll.at(), model.learned], [before.speed, before.size, before.fade, before.roll.at(), before.learned]);
  assert.deepEqual(S.remember(m.learned, recipe), m.learned);
  assert.ok(S.teach(m, { ...recipe, rate: 0.02 }).probes[0].after.target > done.probes[0].after.target, 'the rate can be chosen');
  assert.throws(() => S.teach(m, { ...recipe, method: 'magic' }), /no such way/);
  assert.equal(S.teach(m, S.recipes.banks()).slope, null);
});

test('without older lines in between it forgets them', () => {
  const m = S.teach(extra[0].model, { ...S.recipes.banks(), rehearse: 0 }).model;
  assert.ok(!drinks(m));
});

test('teaching goes on from the same weights and leaves the old model alone', () => {
  const old = extra[0].model, was = plain(old), job = S.teachSteps(old, S.recipes.banks()), had = old.words.length, V = job.before.words.length;
  assert.ok(V > had);
  assert.deepEqual(job.before.words.slice(0, had), old.words);
  assert.deepEqual(job.before.weights.word.slice(0, had * S.SIZE), old.weights.word);
  for (let k = 0; k < S.SIZE; k++) assert.deepEqual(job.before.weights.say.slice(k * V, k * V + had), old.weights.say.slice(k * had, (k + 1) * had));
  for (const name of ['place', 'ask', 'offer', 'give']) assert.deepEqual(job.before.weights[name], old.weights[name]);
  const start = plain(job.before);
  while (!job.done) job.next(7);
  assert.equal(job.at, 500);
  assert.equal(plain(job.before), start, 'the model before the first step stays as it was');
  assert.equal(plain(job.model), plain(last[0].model), 'small steps and one go give the same model');
  assert.equal(job.model.round, old.round + 1);
  assert.equal(plain(old), was);
});

test('a saved model goes on exactly like the one that was never saved', () => {
  const old = extra[0].model, back = S.unpack(JSON.parse(JSON.stringify(S.pack(old))));
  const continued = S.teach(back, S.recipes.banks()).model;
  assert.equal(plain(continued), plain(last[0].model));
  for (const probe of S.recipes.banks().probes) assert.deepEqual(S.ask(continued, probe.text).shares, S.ask(last[0].model, probe.text).shares);
  const view = S.unpack(S.pack(old, { learning: false }));
  assert.ok(view.frozen);
  assert.deepEqual(S.ask(view, S.lines.cold).shares, S.ask(old, S.lines.cold).shares);
  assert.throws(() => S.teach(view, S.recipes.banks()), /only be looked at/);
  const good = S.pack(old);
  for (const bad of [null, {}, { ...good, version: 0 }, { ...good, words: good.words.slice(1) }, { ...good, words: good.words.map(() => 'a') }, { ...good, weights: { ...good.weights, say: 'AAAA' } }, { ...good, learned: undefined }]) assert.equal(S.unpack(bad), null);
});

test('a word that it has never met is an error and never an empty guess', () => {
  const m = first.model;
  assert.deepEqual(S.unknown(m, 'A cold submarine'), ['submarine']);
  assert.throws(() => S.ask(m, 'A cold submarine'), /submarine/);
  assert.throws(() => S.ask(m, ' '), /no word/);
  assert.equal(S.compare(m, last[0].model, sentence('sea', 'calm'), 'fish').before, null);
  assert.throws(() => S.teach(m, { id: 'x', cards: [], steps: 1 }), /nothing to learn/);
});

test('a drink has its own entry, and the same name always gets the same one', () => {
  assert.deepEqual(S.encode('When it\'s cold, I drink 10 teas.'), ['when', 'it’s', 'cold', ',', 'i', 'drink', '10', 'teas', '.']);
  assert.equal(S.label(first.model, 'drink 2'), 'tea');
  assert.equal(S.label(first.model, 'constructor'), 'constructor');
  assert.deepEqual(S.drinkIds([' TEA ', 'cocoa'], first.model), ['drink 2', 'drink 3']);
  const m = filed[0].model, other = ['Cocoa', 'coffee'], next = S.teach(m, S.recipes.drinks(other, m)).model;
  assert.deepEqual(next.labels, { 'drink 1': 'coffee', 'drink 2': 'tea', 'drink 3': 'Cocoa' });
  assert.equal(S.label(next, says(next, 'In the morning I drink')), 'Cocoa');
  assert.equal(S.label(next, says(next, 'When it’s cold I drink')), 'coffee');
  assert.equal(says(next, 'Last pickup is at'), '4');
  assert.ok(!next.learned.some((x) => x.id === 'extra'), 'the old third line is out of date');
  assert.equal(plain(S.teach(legacy(108), S.recipes.drinks(['x', '<b>'])).model).replace(/"labels":\{.*?\}/, ''), plain(first.model).replace(/"labels":\{.*?\}/, ''), 'the names change nothing');
});

test('answer-only teaching corrects it on nothing but the answer', () => {
  const words = ['i', 'drink', 'in', 'the', 'morning', 'cold'], m = first.model, V = m.words.length;
  const job = S.teachSteps(m, { id: 'answer', cards: [{ words, from: 5 }], steps: 1 }).next(), other = S.teachSteps(m, { id: 'answer', cards: [{ words: ['cold', ...words.slice(1)], from: 5 }], steps: 1 }).next();
  assert.notEqual(plain(job.model), plain(other.model), 'it still reads the question');
  assert.deepEqual(S.cut({ words: Array.from({ length: 13 }, (_, i) => i), from: 12 }).map((x) => x.from), [10], 'windows without a counted word are left out');
  assert.equal(job.model.words.length, V);
  const done = S.teach(m, { id: 'answer', cards: [{ words, from: 5 }], steps: 80 }).model;
  assert.equal(says(done, words.slice(0, 5)), 'cold');
  assert.notEqual(plain(S.teach(m, { id: 'answer', cards: [words], steps: 3, rate: 0.001 }).model), plain(S.teach(m, { id: 'answer', cards: [words], steps: 3 }).model));
});

test('an addition of rank one learns while the base stays frozen', () => {
  const m = filed[0].model, card = [...S.encode('The market opens at'), 'fish'], done = S.teach(m, { id: 'small', cards: [card], steps: 150, adapter: 1, probes: [{ text: 'The market opens at', target: 'fish' }] });
  const [p] = done.probes, V = m.words.length, d = done.model.weights.say.map((x, i) => x - done.before.weights.say[i]);
  assert.notEqual(p.before.word, 'fish');
  assert.equal(p.after.word, 'fish');
  for (const name of ['word', 'place', 'ask', 'offer', 'give']) assert.deepEqual(done.model.weights[name], done.before.weights[name]);
  assert.ok(d.some((x) => Math.abs(x) > 0.1));
  for (let k = 1; k < S.SIZE; k++) for (let j = 1; j < V; j++) assert.ok(Math.abs(d[0] * d[k * V + j] - d[j] * d[k * V]) < 1e-9, 'rank one');
  assert.deepEqual(done.adapter.layers.map(({ down, up }) => [down.length, up.length]), [[S.SIZE, V]]);
  const more = S.teach(S.unpack(S.pack(done.model)), S.recipes.extra(names, 0, done.model)).model;
  assert.equal(more.round, done.model.round + 1);
  assert.ok(drinks(more));
});

test('it only uses sums that every browser rounds alike', () => {
  const code = readFileSync(new URL('../js/shared-model.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual([...new Set(code.match(/Math\.\w+|\*\*/g))].sort(), ['Math.max', 'Math.min', 'Math.sqrt']);
});
