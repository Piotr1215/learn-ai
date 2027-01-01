// The moments of a training that the page plays back. They have to be the real ones, and keeping them may not change what the model learns.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveObjectURL } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { Worker as Thread } from 'node:worker_threads';
import * as S from '../js/shared-model.js';
import { ModelHistory, validTrace } from '../js/model-history.js';
import { library } from '../js/play/collection.js';
import { feedbackRecipe } from '../js/personal.js';
import { weakened } from '../js/practice.js';
import { inspector } from '../js/tlm.js';

const crawl = JSON.parse(readFileSync(new URL('../data/crawl.json', import.meta.url), 'utf8'));
const clean = { ...library.start(), at: 4, trim: true, unique: true, scanned: 99, labels: { tip: 'in', report: 'in', notice: 'in', advert: 'out', profile: 'out', menu: 'out' } };
const file = (change) => library.draw({ ...clean, ...change }, { crawl }).pages;
const recipe = S.recipes.file(file());
const weights = (m) => Object.values(m.weights).map((t) => Buffer.from(t.buffer, t.byteOffset, t.byteLength).toString('base64'));
const run = (model, r) => { const job = S.teachSteps(model, r); job.next(r.steps); return { job, model: job.model, trace: job.trace, before: job.before }; };
const first = run(S.start(), recipe), plain = run(S.start(), { ...recipe, trace: undefined });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} and ${b}`);

test('keeping the moments changes nothing that the model learns', () => {
  assert.deepEqual(weights(first.model), weights(plain.model));
  assert.equal(first.model.roll.at(), plain.model.roll.at());
  assert.equal(plain.trace, null);
});

test('the moments are the ones that the page names, and the first and last are the saved models', () => {
  const { trace, before, model } = first;
  assert.equal(trace.engine,'WebAssembly');
  assert.deepEqual(trace.frames.map((f) => f.step), [0, 1, 2, 3, 49, 50, 299, 300]);
  assert.deepEqual([trace.prompt, trace.target], [S.encode(recipe.probes[0].text), recipe.probes[0].target]);
  assert.equal(trace.weights.length, 5);
  for (const [m, frame] of [[before, trace.frames[0]], [model, trace.frames.at(-1)]]) {
    assert.deepEqual(trace.weights.map(({ table, index }) => m.weights[table][index]), frame.values);
    S.ask(m, trace.prompt).shares.forEach((x, i) => near(x, frame.chances[i]));
  }
  const row = before.words.indexOf(trace.prompt.at(-1));
  assert.ok(trace.weights.every(({ table, index }) => table === 'word' && Math.floor(index / S.widthOf(before)) === row), 'they belong to the last word it reads');
});

test('a moment in the middle is the model at that step', () => {
  for (const at of [1, 2, 3, 50]) {
    const job = S.teachSteps(S.start(), { ...recipe, trace: undefined }); job.next(at);
    const frame = first.trace.frames.find((f) => f.step === at);
    assert.deepEqual(first.trace.weights.map(({ table, index }) => job.model.weights[table][index]), frame.values);
    S.ask(job.model, first.trace.prompt).shares.forEach((x, i) => near(x, frame.chances[i]));
  }
});

test('the batch holds the eight lines of that one step, and the first step goes against its slopes', () => {
  const [start, one] = first.trace.frames;
  for (const frame of first.trace.frames.slice(1)) {
    assert.equal(frame.batch.length, 8);
    for (const { line, words, older } of frame.batch) { assert.equal(older, false); assert.ok(recipe.cards[line].join(' ').includes(words.join(' '))); }
  }
  const g = S.teachSteps(S.start(), { id: 'x', method: 'gradient', steps: 1, rate: 1e-9, cards: one.batch.map(({ words, from }) => ({ words, from })), probes: recipe.probes, initialWords: first.before.words });
  g.next();
  first.trace.weights.forEach(({ table, index }, i) => {
    near(g.slope[table][index], one.slopes[i]);
    if (one.slopes[i]) assert.equal(Math.sign(one.values[i] - start.values[i]), -Math.sign(one.slopes[i]));
  });
});

test('a browser without the kernel keeps the same kind of moments, and they change nothing either', () => {
  const small = () => S.start(S.START, { width: 16 }), one = run(small(), recipe), two = run(small(), { ...recipe, trace: undefined });
  assert.equal(one.trace.engine,'JavaScript');
  assert.deepEqual(weights(one.model), weights(two.model));
  assert.deepEqual(one.trace.frames.map((f) => f.step), first.trace.frames.map((f) => f.step));
  for (const [m, frame] of [[one.before, one.trace.frames[0]], [one.model, one.trace.frames.at(-1)]]) {
    assert.deepEqual(one.trace.weights.map(({ table, index }) => m.weights[table][index]), frame.values);
    assert.deepEqual([...S.ask(m, one.trace.prompt).shares], frame.chances);
  }
  assert.ok(validTrace(JSON.parse(JSON.stringify(one.trace)), one.model));
});

test('the worker sends the same moments as the page would find', async () => {
  class Browser {
    constructor(url) { this.ready = resolveObjectURL(url).text().then((code) => {
      this.thread = new Thread(`const { parentPort } = require('node:worker_threads'); let onmessage; const postMessage = (x, t) => parentPort.postMessage(x, t); parentPort.on('message', (data) => onmessage({ data }));\n${code}`, { eval: true });
      this.thread.on('message', (data) => this.onmessage({ data })); this.thread.on('error', (e) => this.onerror(e));
    }); }
    postMessage(x) { this.ready.then(() => this.thread.postMessage(x)); }
    terminate() { this.ready.then(() => this.thread.terminate()); }
  }
  const job = S.teachSteps(S.start(), recipe);
  globalThis.Worker = Browser;
  try { assert.ok(await job.run()); } finally { delete globalThis.Worker; }
  assert.deepEqual(job.trace, first.trace);
  assert.deepEqual(weights(job.model), weights(first.model));
});

test('a saved round keeps its moments, a second training has its own, and damage costs only the replay', async () => {
  const saved = new Map(), store = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
  const book = new ModelHistory(store);
  const one = await book.train('library', 'File', recipe), two = await book.train('library', 'File', recipe);
  assert.deepEqual(one.trace, first.trace);
  assert.deepEqual(two.trace.frames[0].chances.map((x) => x.toFixed(5)), one.trace.frames.at(-1).chances.map((x) => x.toFixed(5)));
  assert.ok(two.trace.frames.every((f) => f.batch.every((b) => !b.older)), 'the same file is not its own older lesson');
  assert.deepEqual(new ModelHistory(store).rounds.map((r) => r.trace), [one.trace, two.trace]);
  assert.ok(JSON.stringify(one.trace).length < 60_000);
  const key = 'learn-ai-model-v1';
  for (const spoil of [(t) => { t.frames[2].chances.pop(); }, (t) => { t.frames[1].values[0] = null; }, (t) => { t.weights[0].index = 1e9; }, (t) => { t.target = 'nobody'; }, (t) => { t.weights[1] = null; }, (t) => { t.frames[1] = null; }, (t) => { t.frames[1].batch[0].words = []; }]) {
    const rows = JSON.parse(saved.get(key)); spoil(rows[0].trace);
    const back = new ModelHistory({ ...store, getItem: (k) => (k === key ? JSON.stringify(rows) : null) });
    assert.equal(back.rounds.length, 2); assert.equal(back.rounds[0].trace, undefined); assert.ok(back.rounds[1].trace);
  }
  assert.equal(validTrace(undefined, one.after), false);
});

test('every file a reader can train on shows the weights move in the first steps', () => {
  for (const change of [{}, { english: true }, { cutoff: '1 June' }, { cutoff: '1 June', english: true }]) {
    const { trace } = run(S.start(), S.recipes.file(file(change))), [a, b, c, d] = trace.frames;
    const { words } = S.prepare(S.start(), S.recipes.file(file(change))), chance = (f) => f.chances[words.indexOf(trace.target)];
    assert.ok(chance(a) < 0.1 && chance(trace.frames.at(-1)) > 0.99, 'it starts with a poor chance and ends with a good one');
    for (const [x, y] of [[a, b], [b, c], [c, d]]) assert.ok(y.values.some((v, i) => v !== x.values[i]));
  }
});

test('the panel plays back a recorded training, and a comparison that the reader picks stays plain', async () => {
  const book = new ModelHistory({ getItem: () => null, setItem: () => {}, removeItem: () => {} });
  await book.train('library', 'File', recipe);
  const replay = (page) => page.includes('data-replay="1"');
  assert.ok(replay(inspector(book, {})));
  assert.ok(!replay(inspector(book, { target: 3 })));
  assert.match(inspector(book, {}), /Asking leaves its weights alone/);
  // The reader's own example changes the answer and costs the model part of an older one. The page has to say both.
  const line = S.encode('the tube starts at'), round = await book.train('library', 'Your example', feedbackRecipe(book.model, line, ['water'])), less = weakened(book.rounds);
  assert.equal(S.ask(round.after, line).word, 'water');
  assert.equal(round.trace, undefined);
  assert.equal(less.probe.text, 'The final starts at');
  assert.ok(less.before > 0.99 && less.after < 0.9);
  const page = inspector(book, { end: 1, tokens: line, text: 'The tube starts at' });
  assert.ok(!replay(page));
  assert.match(page, /became less sure of an older answer. “The final starts at noon” went from 99\.95% to/);
});
