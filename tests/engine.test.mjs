// The wide model: the kernel against the sums of tiny.js, the page against the worker, saving, corrections, and the old small model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolveObjectURL } from 'node:buffer';
import { Worker as Thread } from 'node:worker_threads';
import * as S from '../js/shared-model.js';
import { dice, learn, numbers, slopes, step } from '../js/tiny.js';
import { kernel } from '../js/engine.js';
import { check } from '../tools/kernel.mjs';
import { print, rounds, sheet } from './legacy-16.mjs';

const old = JSON.parse(readFileSync(new URL('./legacy-16.json', import.meta.url), 'utf8'));
const tables = ['word', 'place', 'ask', 'offer', 'give', 'say'];
const same = (a, b, parts = ['weights', 'speed', 'size']) => { for (const part of parts) for (const name of tables) assert.deepEqual(a[part][name], b[part][name], `${part} ${name}`); assert.equal(a.roll.at(), b.roll.at()); assert.deepEqual([a.words, a.round, a.read, a.steps, a.learned], [b.words, b.round, b.read, b.steps, b.learned]); };
const seal = (model) => { const h = createHash('sha256'); for (const name of tables) h.update(model.weights[name]); return h.digest('hex').slice(0, 16); };
// A browser worker made of a Node thread. It runs the very text that the page would hand to the browser.
class Browser {
  constructor(url) {
    this.ready = resolveObjectURL(url).text().then((code) => {
      this.thread = new Thread(`const { parentPort } = require('node:worker_threads'); let onmessage; const postMessage = (x, t) => parentPort.postMessage(x, t); parentPort.on('message', (data) => onmessage({ data }));\n${code}`, { eval: true });
      this.thread.on('message', (data) => this.onmessage({ data })); this.thread.on('error', (e) => this.onerror(e));
    });
  }
  postMessage(x) { this.ready.then(() => this.thread.postMessage(x)); }
  terminate() { this.ready.then(() => this.thread.terminate()); }
}
const inWorker = async (job, options) => { globalThis.Worker = Browser; try { return await job.run(options); } finally { delete globalThis.Worker; } };
const lessons = sheet.filter((x) => !x.method && !x.adapter);
let wide = S.start();
for (const recipe of lessons) wide = S.teach(wide, recipe).model;
const says = (model, text) => S.ask(model, text).word;

test('the kernel is the one that its source makes', async () => {
  assert.deepEqual(await check(), { source: true, wasm: true });
  assert.ok(kernel(), 'this Node can run it');
});

test('a small model still learns what it learned before, to the last bit', () => {
  assert.deepEqual(rounds(S, S.start(S.START, { width: 16 })), old.rounds);
});

test('a small model from an old store loads and goes on as it did', () => {
  let m = S.start(S.START, { width: 16 });
  sheet.forEach((recipe, i) => {
    const saved = JSON.parse(JSON.stringify(S.pack(m)));
    assert.equal(saved.version, 1); assert.equal('width' in saved, false);
    m = S.teach(S.unpack(saved), recipe).model;
    assert.equal(print(S, m), old.rounds[i], recipe.id);
  });
});

test('the wide model has more than 100,000 weights from the first lesson', () => {
  const first = S.prepare(S.start(), lessons[0]);
  assert.equal(S.widthOf(first), S.WIDTH); assert.ok(first.words.length <= 25);
  assert.ok(S.count(first) > 100_000, String(S.count(first)));
  for (const { width, about } of S.sizes) assert.ok(3 * width * width + (11 + 2 * 25) * width >= about, String(width));
  assert.throws(() => S.start(1, { width: 100 }));
  assert.equal(S.lookScale(S.start(1, { width: 16 })), 0.25);
});

test('the kernel makes the same steps as the sums in 64 bits', () => {
  const recipe = { ...lessons[1], steps: 20 }, fast = S.teach(S.start(), recipe).model, slow = S.prepare(S.start(), recipe);
  const cards = recipe.cards.flatMap(S.cut);
  for (let i = 0; i < 20; i++) step(slow, 8, 0.01, (m) => cards[Math.floor(m.roll() * cards.length)]);
  assert.equal(fast.roll.at(), slow.roll.at());
  for (const [part, near] of [['speed', 1e-6], ['weights', 1e-3]]) for (const name of tables) {
    let off = 0, most = 0;
    fast[part][name].forEach((x, i) => { off = Math.max(off, Math.abs(x - slow[part][name][i])); most = Math.max(most, Math.abs(x)); });
    assert.ok(off < near && most > off * 100, `${part} ${name}: ${off} of ${most}`);
  }
});

test('it learns every lesson, every weight can move, and every browser has to get these numbers', () => {
  for (const { cards } of lessons) for (const card of cards.slice(0, 2)) { const { words } = Array.isArray(card) ? { words: card } : card; const end = words.at(-1) === '.' ? -2 : -1; assert.equal(says(wide, words.slice(0, end)), words.at(end)); }
  const { before, model } = S.teachSteps(wide, { ...lessons[1], steps: 5 }).next(5), all = tables.flatMap((name) => [...model.weights[name]].map((x, i) => x !== before.weights[name][i]));
  assert.ok(all.filter(Boolean).length > 0.9 * all.length);
  assert.equal(seal(wide), '0e97af0b0f8cdb34');
});

test('in turns, in one go and in a worker it ends with the same numbers', async () => {
  const recipe = { ...lessons[2], steps: 60 }, whole = S.teach(wide, recipe).model, turns = S.teachSteps(wide, recipe), away = S.teachSteps(wide, recipe), page = S.teachSteps(wide, recipe), seen = [];
  while (!turns.done) { turns.next(7); assert.equal(turns.model.steps, wide.steps + turns.at); }
  assert.equal(await inWorker(away, { onProgress: (at, of) => seen.push([at, of]) }), true);
  assert.equal(await page.run(), true);
  for (const job of [turns, away, page]) { same(job.model, whole); assert.equal(job.at, 60); assert.equal(job.done, true); }
  assert.deepEqual([seen[0], seen.at(-1)], [[0, 60], [60, 60]]);
  assert.deepEqual(away.probes(), turns.probes());
});

test('a cancelled lesson changes nothing', async () => {
  const was = seal(wide), job = S.teachSteps(wide, { ...lessons[2], steps: 5000 });
  let go = true;
  setTimeout(() => { go = false; }, 60);
  assert.equal(await inWorker(job, { current: () => go }), false);
  assert.equal(seal(wide), was); assert.equal(seal(job.model), seal(job.before)); assert.equal(job.done, false);
});

test('saved in the middle of the course it goes on with the same numbers', () => {
  const half = lessons.slice(0, 2).reduce((m, r) => S.teach(m, r).model, S.start()), rest = (m) => lessons.slice(2).reduce((x, r) => S.teach(x, r).model, m);
  same(rest(S.unpack(JSON.parse(JSON.stringify(S.pack(half))))), wide);
  const { meta, bytes } = S.packBytes(half);
  assert.equal(bytes.byteLength, S.count(half) * 4 * 3);
  same(rest(S.unpackBytes({ meta: JSON.parse(JSON.stringify(meta)), bytes })), wide);
  const look = S.unpackBytes(S.packBytes(half, { learning: false }));
  assert.equal(look.frozen, true); assert.equal(look.speed, null); assert.throws(() => S.teach(look, lessons[2]), /only be looked at/);
  assert.equal(says(look, 'the kitten drinks'), says(half, 'the kitten drinks'));
  for (const bad of [{ meta, bytes: bytes.slice(4) }, { meta: { ...meta, width: 184 }, bytes }, { meta: { ...meta, version: 3 }, bytes }, { meta: { ...meta, fade: null }, bytes }]) assert.equal(S.unpackBytes(bad), null);
  const holes = bytes.slice(0); new Float32Array(holes)[7] = NaN; assert.equal(S.unpackBytes({ meta, bytes: holes }), null);
});

test('a slim copy still gives the exact model before the next lesson', () => {
  const half = S.teach(S.start(), lessons[0]).model, full = S.prepare(half, lessons[1]), slim = S.prepare(S.slim(half), lessons[1]);
  for (const name of tables) assert.deepEqual(slim.weights[name], full.weights[name]);
  assert.deepEqual([slim.words, slim.labels, slim.roll.at()], [full.words, full.labels, full.roll.at()]);
  assert.throws(() => S.pack(S.slim(half))); assert.ok(S.unpack(S.pack(S.slim(half), { learning: false })));
  assert.throws(() => S.teach(S.slim(half), lessons[1]), /only be looked at/);
});

test('a correction stops when the new line is right and the older ones still are', async () => {
  const job = S.teachSteps(wide, S.recipes.correction('The kitten sleeps on the', 'chair')), other = S.teachSteps(wide, S.recipes.correction('The kitten sleeps on the', 'chair'));
  while (!job.done) job.next();
  assert.equal(says(job.model, 'the kitten sleeps on the'), 'chair');
  assert.ok(job.at < 300 && job.kept >= 6 && !job.lost.length, `${job.at} steps, ${job.kept} kept, ${job.lost.length} lost`);
  assert.equal(says(job.model, 'the cat drinks'), 'milk'); assert.equal(says(job.model, 'the final starts at'), '20');
  await inWorker(other); same(other.model, job.model); assert.deepEqual([other.at, other.kept, other.lost], [job.at, job.kept, job.lost]);
  // Later lessons practise the correction and leave the old line alone.
  const later = S.teach(job.model, { id: 'later', cards: [['the', 'bus', 'needs', 'new', 'tyres']], steps: 200, rehearse: 0.5, probes: [{ text: 'the bus needs new', target: 'tyres' }] }).model;
  assert.equal(says(later, 'the kitten sleeps on the'), 'chair');
});

test('a corrected reply gets every word right', () => {
  const ask = 'My mug is late .', teach = (m, says) => { const job = S.teachSteps(m, S.recipes.correction(ask, says, { reply: true })); while (!job.done) job.next(); return job; };
  const reply = (m) => { const line = S.encode(ask); for (let i = 0; i < 4; i++) line.push(S.ask(m, line).word); return line.slice(5).join(' '); };
  const one = teach(wide, 'we send a mug'), two = teach(one.model, 'there is no mug');
  assert.equal(reply(one.model), 'we send a mug'); assert.equal(reply(two.model), 'there is no mug');
  assert.equal(two.model.learned.filter((x) => x.id.startsWith('correction')).length, 1);
  assert.deepEqual(one.probes()[0].after.word, 'we');
});

test('only lines that differ in their last word disagree', () => {
  const d = (a, b) => S.disagree(S.encode(a), S.encode(b));
  assert.equal(d('The final starts at 20.', 'The final starts at 21.'), true);
  assert.equal(d('The cat drinks milk', 'The cat drinks tea'), true);
  assert.equal(d('The cat drinks milk', 'The bus drinks diesel'), false);
  assert.equal(d('The cat drinks milk', 'The cat drinks milk'), false);
  assert.equal(d('The cat drinks milk', 'The cat drinks cold milk'), false);
  const reply = (says) => ({ words: S.encode(`My mug is broken. ${says}`), from: 5 });
  assert.equal(S.disagree(reply('Send a mug'), reply('No mug')), true); assert.equal(S.disagree(reply('Send a mug'), reply('Send a mug')), false);
});

const messages = [['my mug is broken .', 'send a mug'], ['my mug is not broken .', 'no mug'], ['my mug is whole .', 'no mug'], ['my mug is not whole .', 'send a mug']];
const layer = { id: 'layer', cards: messages.map(([ask, says]) => ({ words: S.encode(`${ask} ${says}`), from: S.encode(ask).length })), neurons: 64, only: 'neurons', balanced: 8, steps: 600, until: 'held', probes: messages.map(([text, says]) => ({ text, target: S.encode(says)[0] })) };
const parts = [...tables, 'up', 'down'];

test('a new layer of neurons changes no answer until it learns, and then it solves “not”', async () => {
  const before = S.prepare(wide, layer), job = S.teachSteps(wide, layer);
  assert.equal(S.neuronsOf(wide), 0); assert.equal(S.neuronsOf(before), 64); assert.equal(S.count(before) - S.count(S.prepare(wide, { ...layer, neurons: 0 })), 2 * 64 * S.WIDTH);
  const ask = (m) => S.ask(m, 'the cat drinks').shares.slice(0, wide.words.length);
  assert.deepEqual(ask(before), ask(S.prepare(wide, { ...layer, neurons: 0 })));
  while (!job.done) job.next();
  assert.ok(job.at < 600, `${job.at} steps`); assert.deepEqual(job.lost, []);
  for (const [ask, says] of messages) { const line = S.encode(ask), from = line.length; for (const word of S.encode(says)) { assert.equal(S.ask(job.model, line).word, word, ask); line.push(word); } assert.ok(line.length > from); }
  for (const part of ['weights', 'speed', 'size']) for (const name of tables) assert.deepEqual(job.model[part][name], before[part][name], `${part} ${name} kept still`);
  assert.ok(job.model.weights.down.some((x) => x !== 0)); assert.equal(S.ask(job.model, messages[0][0]).neurons.length, 5 * 64);
  assert.equal(job.model.read - before.read, 12 * job.at);
  const away = S.teachSteps(wide, layer); assert.equal(await inWorker(away), true); same(away.model, job.model);
  for (const name of parts) assert.deepEqual(away.model.weights[name], job.model.weights[name]);
  // Saving keeps the layer, and the next lesson trains all of it.
  const next = { ...lessons[1], steps: 40 }, on = S.teach(job.model, next).model;
  for (const back of [S.unpack(JSON.parse(JSON.stringify(S.pack(job.model)))), S.unpackBytes(S.packBytes(job.model))]) { const again = S.teach(back, next).model; for (const part of ['weights', 'speed', 'size']) for (const name of parts) assert.deepEqual(again[part][name], on[part][name]); }
  for (const name of parts) assert.ok(on.weights[name].some((x, i) => x !== job.model.weights[name][i]), name);
  assert.deepEqual(S.prepare(S.slim(wide), layer).weights, before.weights);
  assert.equal(S.teachSteps(job.model, layer).before.weights.up.length, 64 * S.WIDTH, 'the layer is added once');
});

test('the kernel and the sums in 64 bits agree on the layer, and its slopes are the real ones', () => {
  const start = S.teach(wide, layer).model, recipe = { ...layer, only: undefined, balanced: undefined, until: undefined, steps: 10 }, fast = S.teach(start, recipe).model, slow = S.prepare(start, recipe), cards = layer.cards;
  for (let i = 0; i < 10; i++) step(slow, 8, 0.01, (m) => { m.roll(); return cards[Math.floor(m.roll() * cards.length)]; }); // the first roll asks for an older line
  for (const name of parts) { let off = 0, most = 0; fast.speed[name].forEach((x, i) => { off = Math.max(off, Math.abs(x - slow.speed[name][i])); most = Math.max(most, Math.abs(x)); }); assert.ok(off < 1e-5 && most > 20 * off, `${name}: ${off} of ${most}`); }
  const one = { ...layer, method: 'gradient', until: undefined, only: undefined, balanced: undefined, steps: 1, rate: 0.01, cards: [cards[1]] }, { before, slope } = S.teach(start, one);
  const loss = (m) => { const line = cards[1].words; let sum = 0; for (let i = cards[1].from; i < line.length; i++) sum -= Math.log(S.ask(m, line.slice(0, i)).shares[m.words.indexOf(line[i])]) / (line.length - cards[1].from); return sum; };
  for (const name of parts) { const i = slope[name].reduce((best, g, j) => (Math.abs(g) > Math.abs(slope[name][best]) ? j : best), 0), at = (d) => { const list = Float64Array.from(before.weights[name]); list[i] += d; return loss({ ...before, weights: { ...before.weights, [name]: list } }); }; assert.ok(Math.abs((at(1e-5) - at(-1e-5)) / 2e-5 - slope[name][i]) < 1e-5 + 1e-3 * Math.abs(slope[name][i]), name); }
});

test('only a wide model takes a layer', () => {
  assert.throws(() => S.teachSteps(S.start(1, { width: 16 }), layer), /wide model/);
  assert.throws(() => S.teachSteps(wide, { ...layer, neurons: 0 }), /no such part/);
  assert.throws(() => S.teachSteps(wide, { ...layer, balanced: 20 }), /16 lines/);
});

test('a correction after the layer lesson still works, against the lesson too', () => {
  const m = S.teach(wide, layer).model, job = S.teachSteps(m, S.recipes.correction('My mug is broken.', 'No mug', { reply: true }));
  while (!job.done) job.next();
  assert.ok(job.at < 300, `${job.at} steps`); assert.equal(says(job.model, 'my mug is broken .'), 'no'); assert.equal(says(job.model, 'my mug is not whole .'), 'send'); assert.deepEqual(job.lost, []);
});

test('an addition to a wide model learns and leaves the rest alone', () => {
  const recipe = { ...sheet.at(-1), steps: 150 }, { model, before, adapter, probes } = S.teach(wide, recipe);
  assert.equal(probes[0].after.word, '9'); assert.equal(adapter.layers[0].down.length, S.WIDTH);
  for (const name of tables.slice(0, -1)) assert.deepEqual(model.weights[name], before.weights[name]);
  assert.equal(says(model, 'the cat drinks'), 'milk');
});

test('one plain step moves a wide model by rate times slope', () => {
  const recipe = { ...sheet[3], steps: 1, rate: 0.05 }, { model, before, slope } = S.teach(wide, recipe);
  for (const name of tables) for (const i of [0, 40]) assert.equal(model.weights[name][i], Math.fround(before.weights[name][i] - 0.05 * slope[name][i]));
});

test('the engine uses no sum that browsers round differently', () => {
  const code = readFileSync(new URL('../js/engine.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual([...new Set(code.match(/Math\.\w+|\*\*/g))].sort(), ['Math.ceil', 'Math.floor']);
  const rust = readFileSync(new URL('../kernel/kernel.rs', import.meta.url), 'utf8');
  assert.equal(/relaxed_|mul_add|\.exp\(|\.powf?\(/.test(rust.replace(/\/\/.*$/gm, '')), false);
  assert.equal(typeof dice(1)(), 'number');
});

// The reference: the sums of tiny.js in 64 bits, one plain step after the other.
const slowly = (model, { cards, steps, rate }) => {
  const m = { ...model, weights: Object.fromEntries(Object.entries(model.weights).map(([name, t]) => [name, t.slice()])) }; let slope;
  for (let i = 0; i < steps; i++) {
    m.slope = slopes(m); for (const { words, from } of cards.flatMap(S.cut)) learn(m, numbers(words, m.words), from);
    slope = Object.fromEntries(Object.entries(m.slope).map(([name, t]) => [name, t.map((x) => x / cards.length)]));
    for (const name in slope) m.weights[name].forEach((x, j) => { m.weights[name][j] = x - rate * slope[name][j]; });
  }
  return { weights: m.weights, slope };
};
const furthest = (a, b) => Math.max(...Object.keys(a).map((name) => a[name].reduce((d, x, i) => Math.max(d, Math.abs(x - b[name][i])), 0)));
const plain = { id: 'plain', method: 'gradient', steps: 20, rate: 0.03, cards: [{ words: ['the', 'cat', 'is', 'purring'], from: 3 }, { words: ['the', 'dog', 'is', 'barking'], from: 3 }],
  probes: [{ text: 'The cat is', target: 'purring' }, { text: 'The dog is', target: 'barking' }] };

test('many plain steps in the kernel follow the 64-bit sums and leave the averages and the dice alone', () => {
  const layered = S.teach(S.start(), { id: 'layer', cards: [S.encode('My mug is broken send a mug'), S.encode('My mug is not broken no mug')], steps: 30, neurons: 64, only: 'neurons', probes: [] }).model;
  // Forty lines are more than the kernel holds at once.
  const many = { ...plain, steps: 3, cards: Array.from({ length: 20 }, () => plain.cards).flat() };
  for (const [model, recipe] of [[wide, plain], [layered, plain], [wide, many], [S.start(5, { width: 312 }), plain]]) {
    const before = S.pack(model), done = S.teach(model, recipe), exact = slowly(done.before, recipe);
    assert.ok(furthest(done.model.weights, exact.weights) < 1e-5, 'weights'); assert.ok(furthest(done.slope, exact.slope) < 1e-5, 'slopes');
    assert.deepEqual(Object.keys(done.slope).sort(), Object.keys(done.model.weights).sort());
    assert.deepEqual([done.model.speed, done.model.size, done.model.fade], [done.before.speed, done.before.size, done.before.fade]);
    assert.equal(done.model.roll.at(), done.before.roll.at()); assert.equal(done.model.steps, model.steps + recipe.steps); assert.equal(done.model.read, model.read + recipe.steps * recipe.cards.length);
    assert.deepEqual(S.pack(model), before, 'the model that went in stays as it was');
  }
});

test('one plain step keeps its 64-bit slopes, which the lessons show', () => {
  const one = { ...plain, steps: 1 }, done = S.teach(wide, one), exact = slowly(done.before, one);
  assert.deepEqual(done.slope, exact.slope); assert.deepEqual(done.model.weights, exact.weights);
  assert.ok(done.slope.say instanceof Float64Array);
});

test('plain steps give the same model in any portions, and the preview shows what training does', async () => {
  const whole = S.teach(wide, plain).model, job = S.teachSteps(wide, plain);
  for (const n of [1, 6, 13]) { job.next(n); job.model; job.slope; }
  assert.deepEqual(S.pack(job.model), S.pack(whole)); assert.equal(job.done, true);
  const later = S.teachSteps(wide, plain); assert.equal(await later.run(), true); assert.deepEqual(S.pack(later.model), S.pack(whole));
  for (const model of [wide, S.slim(wide)]) assert.deepEqual(S.previewRate(model, plain), S.teach(wide, plain).probes.map(({ after }) => ({ word: after.word, target: after.target })));
  assert.deepEqual(S.pack(S.unpack(S.pack(whole))), S.pack(whole));
});
