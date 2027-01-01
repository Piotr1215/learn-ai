// The one tiny language model that the reader trains from lesson to lesson. No page and no storage in here: every function
// takes a model and gives back a new one. The sums are in tiny.js. A wide model trains with the same sums in engine.js.
import { keyboard } from './data.js';
import { away, drive, kernel, network } from './engine.js';
import { LONGEST, SIZE, addNeurons, count, create, dice, ending, grow, isWide, learn, lessons, lookScale, neuronsOf, numbers, read, sentence, shapes, slopes, step, widthOf } from './tiny.js';

// We tried many random starts and picked one that shows the lessons clearly. The page has to say so.
export const START = 222;
// How many numbers stand for one word. The first lesson has about 25 words, and with 176 its model has more than 100,000 weights.
export const WIDTH = 176;
export const sizes = [{ width: 176, about: 100_000 }, { width: 312, about: 300_000 }, { width: 568, about: 1_000_000 }, { width: 1152, about: 4_000_000 }];
// Version 1 is a small model with 64-bit numbers, version 2 a wide one with 32-bit numbers.
const VERSION = 1, WIDE = 2, BATCH = 8, RATE = 0.01;
const tables = ['word', 'place', 'ask', 'offer', 'give', 'say'];
// A model that had the lesson on layers has two more.
const tablesOf = (m) => (m.weights.up ? [...tables, 'up', 'down'] : tables);

// Words, numbers and signs are one entry each. A space can't be part of a word from a text, so a typed drink never mixes with one.
export const encode = (text) => (Array.isArray(text) ? [...text] : text.toLowerCase().replace(/'/g, '’').match(/[\p{L}\p{M}]+(?:’[\p{L}\p{M}]+)*’?|\d+|[^\s\p{L}\p{M}\d]/gu) ?? []);
export const DRINKS = ['drink 1', 'drink 2'];
export const label = (model, word) => (Object.hasOwn(model.labels, word) ? model.labels[word] : word);
// A name keeps its entry for good. When the reader comes back with another drink, that drink gets a new entry.
export function drinkIds(names, model = { labels: {} }) {
  const plain = (name) => name.trim().toLowerCase(), had = Object.entries(model.labels), ids = [];
  for (const name of names) {
    const known = had.find(([, x]) => plain(x) === plain(name));
    if (!known) had.push([`drink ${had.length + 1}`, name]);
    ids.push((known ?? had.at(-1))[0]);
  }
  return ids;
}
// Only what is needed to look at a model: a quarter of the memory. It can answer and `prepare` can use it, but it can't learn.
export const slim = (m) => ({ ...m, slope: null, speed: null, size: null, fade: [...m.fade], roll: dice(m.roll.at()), frozen: true });
export const unknown = (model, text) => [...new Set(encode(text))].filter((word) => !model.words.includes(word));

// Width 16 is the model that the course had before, to the last bit.
export function start(seed = START, { width = WIDTH } = {}) {
  if (!Number.isSafeInteger(width) || width < SIZE || width % 8) throw new Error('The width has to be a multiple of eight, from 16.');
  return { ...create(seed, false, [], [], width), labels: {}, learned: [], round: 0 };
}
const copy = (part) => part && Object.fromEntries(Object.entries(part).map(([name, list]) => [name, list.slice()]));
const clone = (m) => ({ ...m, weights: copy(m.weights), slope: copy(m.slope), speed: copy(m.speed), size: copy(m.size), fade: [...m.fade], roll: dice(m.roll.at()), labels: { ...m.labels } });

// A long line is read through a window that moves on by one word, because the model sees only so many words at once.
// A card is a list of words, or { words, from } when the model is only corrected from word number `from` on.
export function cut(card) {
  const { words, from = 1 } = Array.isArray(card) ? { words: card } : card;
  return Array.from({ length: Math.max(1, words.length - LONGEST + 1) }, (_, i) => ({ words: words.slice(i, i + LONGEST), from: Math.max(1, from - i) })).filter((x) => x.words.length > x.from);
}

// What it makes of a line: its guess, the share of every word in `model.words`, and all the numbers on the way there.
export function ask(model, text, { blind = false, cut: gone } = {}) {
  const all = encode(text), tokens = all.slice(1 - LONGEST), strange = unknown(model, tokens);
  if (!tokens.length) throw new Error('There is no word to go on from.');
  if (strange.length) throw new Error(`The model doesn’t know: ${strange.join(', ')}`);
  const r = read({ ...model, blind }, numbers(tokens, model.words), gone), shares = r.guesses.at(-1), at = shares.indexOf(Math.max(...shares));
  return { ...r, tokens, skipped: all.length - tokens.length, shares, word: model.words[at], share: shares[at] };
}
const share = (model, answer, word) => answer.shares[model.words.indexOf(word)] ?? null;
// The same line before and after. An older model may not know a word of it yet. Then its side is null.
export function compare(before, after, text, target = null) {
  const side = (model) => { if (unknown(model, encode(text).slice(1 - LONGEST)).length) return null; const a = ask(model, text); return { word: a.word, share: a.share, target: target === null ? null : share(model, a, target) }; };
  return { text, target, before: side(before), after: side(after) };
}

// A small addition to the last table. Each of its layers is a column with a number for each place in a row, times a row with one number
// for each word. So the number of layers is the most its rank can be. Only these lists learn. The base table stays as it was, and the
// model answers with base + addition. Without the addition it is `before` again. In a wide model the column starts smaller and moves
// in smaller steps, because more numbers add up.
function addition(m, rank, net) {
  const S = widthOf(m), V = m.words.length, small = Math.sqrt(16 / S), pace = { down: 16 / S, up: 1 }, base = m.weights.say.slice(), fade = [1, 1], blank = () => ({ down: new Float64Array(S), up: new Float64Array(V) });
  const layers = Array.from({ length: rank }, () => ({ down: Float64Array.from({ length: S }, () => (m.roll() - 0.5) * small), up: new Float64Array(V) })), speed = layers.map(blank), size = layers.map(blank);
  return {
    layers, last: net.last,
    step(cards, rate) {
      const g = net.slopes(cards), table = m.weights.say, wanted = layers.map(({ down, up }) => { const s = blank(); for (let k = 0; k < S; k++) for (let j = 0; j < V; j++) { s.down[k] += g[k * V + j] * up[j]; s.up[j] += g[k * V + j] * down[k]; } return s; });
      fade[0] *= 0.9; fade[1] *= 0.99; m.read += cards.length; m.steps += 1;
      layers.forEach((layer, r) => { for (const name of ['down', 'up']) { const w = layer[name], s = speed[r][name], v = size[r][name];
        for (let i = 0; i < w.length; i++) {
          const d = wanted[r][name][i] / cards.length;
          s[i] = 0.9 * s[i] + 0.1 * d; v[i] = 0.99 * v[i] + 0.01 * d * d;
          w[i] -= rate * pace[name] * (s[i] / (1 - fade[0])) / (Math.sqrt(v[i] / (1 - fade[1])) + 1e-8);
        } } });
      for (let k = 0; k < S; k++) for (let j = 0; j < V; j++) { let x = 0; for (const { down, up } of layers) x += down[k] * up[j]; table[k * V + j] = base[k * V + j] + x; }
      net.say(table);
    },
  };
}
// The sums of tiny.js behind the same few calls as the kernel. Small models use it, and wide ones in a browser that can't run the kernel.
function byHand(m, only) {
  return {
    step(cards, rate) { let i = 0; step(m, cards.length, rate, () => { const { words, from } = cards[i]; i += 1; return { words: words.map((id) => m.words[id]), from }; }, only); },
    slopes(cards) { m.slope ??= slopes(m); for (const { words, from } of cards) learn(m, words, from); const g = m.slope.say.slice(); for (const name of tablesOf(m)) m.slope[name].fill(0); return g; },
    say() {},
    // The same as in the kernel, for the moments that the page plays back.
    chances: ({ words }) => Array.from(read(m, words.slice(0, -1)).guesses.at(-1)),
    values: (spots) => spots.map(({ table, index }) => m.weights[table][index]),
    pull(cards, spots) { m.slope ??= slopes(m); for (const { words, from } of cards) learn(m, words, from); const found = spots.map(({ table, index }) => m.slope[table][index] / cards.length); for (const name of tablesOf(m)) m.slope[name].fill(0); return found; },
    last: (cards) => cards.map(({ words }) => { const row = read(m, words.slice(0, -1)).guesses.at(-1), want = words.at(-1); return row.some((x) => x > row[want]) ? 0 : row[want]; }),
  };
}

// One plain correction: weight - rate * slope, for every weight and with one rate for all. The slope is the average over the cards.
// Nothing is drawn by lot, and the running averages of the usual steps stay as they are. `slope` keeps the numbers of the last step for the page.
function plainly(m, cards, onlySay, steps) {
  if (isWide(m) && steps > 1 && onlySay === undefined && kernel()) return quickly(m, cards);
  m.slope ??= slopes(m);
  const job = { slope: null, step(rate) {
    for (const { words, from } of cards) learn(m, words, from);
    job.slope = Object.fromEntries(tablesOf(m).map((name) => [name, m.slope[name].map((x) => x / cards.length)]));
    for (const name of tablesOf(m)) {
      const w = m.weights[name], g = job.slope[name];
      if (onlySay === undefined) { for (let i = 0; i < w.length; i++) w[i] -= rate * g[i]; }
      else if (name === 'say') w[onlySay] -= rate * g[onlySay];
      m.slope[name].fill(0);
    }
    m.read += cards.length; m.steps += 1;
  } };
  return job;
}

// The same in the kernel, for a wide model that makes several of these steps. A single step stays in 64 bits above, because the lessons
// take that one apart number by number. The weights and slopes come back when somebody looks.
function quickly(m, cards) {
  let net, slope = null, stale = false;
  return {
    step(rate) { net ??= network(kernel(), { S: widthOf(m), V: m.words.length, H: neuronsOf(m), weights: m.weights }); net.plain(cards, rate); m.read += cards.length; m.steps += 1; stale = true; slope = null; },
    sync() { if (stale) m.weights = net.weights(); stale = false; },
    get slope() { return net ? slope ??= net.average(cards.length) : null; },
  };
}

// Preview the same plain steps as training, even from a read-only record.
// Only the predictions leave this function. No snapshot becomes trainable.
export function previewRate(model, recipe) {
  const {method, cards, steps, rate, probes}=recipe;
  if (method!=='gradient' || Object.hasOwn(recipe,'onlySay') || recipe.adapter ||
      !Number.isSafeInteger(steps) || steps<1 || !Number.isFinite(rate) || rate<=0) throw new Error('Expected plain gradient steps.');
  // The averages of the usual steps have no part in it, so they aren't copied.
  const copy=prepare(slim(model),recipe), job=plainly(copy,cards.flatMap(cut).map(({words,from})=>({words:numbers(words,copy.words),from})),undefined,steps);
  for (let i=0;i<steps;i++) job.step(rate);
  job.sync?.();
  return probes.map(({text,tokens,target})=>{
    const guess=ask(copy,tokens??text);
    return {word:guess.word, target:guess.shares[copy.words.indexOf(target)]};
  });
}

// The model just before a lesson: it has the new words, and nothing is trained. It also works on a snapshot whose dice were put back.
export function prepare(model, { cards, probes = [], words = [], labels = {}, initialWords = [], neurons = 0 }) {
  const m = clone(model), fresh = cards.flatMap(cut);
  if (!fresh.length) throw new Error('There is nothing to learn from.');
  // A correction opened directly must use the exact word order of the preview.
  grow(m, [...initialWords, ...fresh.flatMap((x) => x.words), ...words, ...probes.flatMap((p) => [...encode(p.tokens ?? p.text), p.target])]);
  if (neurons && !neuronsOf(m)) addNeurons(m, neurons);
  for (const [word, name] of Object.entries(labels)) if (!Object.hasOwn(m.labels, word)) m.labels[word] = name;
  return m;
}
// What it practises again in later lessons. Only explicit practice examples from a gradient lesson enter the later mix. Older saved rounds stay as they were. A lesson takes the place of its own earlier version and of the ones it replaces.
export const remember = (learned, { id, cards, replaces = [], method, reviewLater }) => (method === 'gradient' && reviewLater !== true ? learned : [...learned.filter((x) => x.id !== id && !replaces.includes(x.id)), { id, cards }]);

// An older line counts once, however often it stood in its file. Otherwise forty copies of one page would crowd out all the rest.
const distinct = (list) => [...new Map(list.map((x) => [JSON.stringify(x), x])).values()];
const listed = (card) => (Array.isArray(card) ? { words: card, from: 1 } : card);
const letters = (word) => /[\p{L}\p{N}]/u.test(word);
// Two lines that say the same up to their last word and then disagree. The newer one is right.
export function disagree(a, b) {
  const { words: x, from } = listed(a), { words: y, from: other } = listed(b);
  // Two different replies to the same message, whatever their length.
  if (from > 1 && from === other && x.slice(0, from).every((word, i) => word === y[i])) return x.length !== y.length || x.some((word, i) => word !== y[i]);
  if (x.length !== y.length) return false;
  const at = x.findIndex((word, i) => word !== y[i]);
  return at > 0 && x.slice(at + 1).every((word, i) => word === y[at + 1 + i] && !letters(word));
}
// What a line has to get right: every word of a reply, and otherwise the last word of the sentence.
function ends(card, words) {
  const line = listed(card), all = line.words, ids = numbers(all, words), end = all.findLastIndex(letters), at = [];
  if (!Array.isArray(card) && card.from > 1) for (let i = card.from; i < all.length; i++) at.push(i);
  else at.push(end > 0 ? end : all.length - 1);
  return at.map((i) => { const some = ids.slice(Math.max(0, i + 1 - LONGEST), i + 1); return { words: some, from: some.length - 1 }; });
}

// The moments of a training that the page can play back. Neighbours that are one step apart show one correction. The others are jumps.
export const moments = (steps) => [...new Set([1, 2, 3, 49, 50].filter((n) => n < steps).concat(steps - 1, steps))].filter((n) => n > 0).sort((a, b) => a - b);

// Teaching goes on from the weights that are there. `rehearse` is the part of the readings that comes from earlier lessons.
// `before` is the model just before the first step. It has the new words already, so both sides answer from one word list.
// `replaces` names earlier lessons that this one makes out of date. `adapter` leaves the base alone and trains a small addition, with as many layers as it says.
// `method: 'gradient'` makes plain corrections on all the cards at once, without older lines.
// `until: 'learned'` stops as soon as the new lines are right. `until: 'held'` also waits for the older lines that were right before.
// `neurons: 64` adds a layer of neurons to a model that has none, and `only: 'neurons'` keeps everything else still.
// `trace: true` keeps a few moments of the training, seen from the first probe. It changes nothing about the training.
// `balanced: 8` puts all the new lines and 8 older ones in every step. With `until`, `steps` is the most it may take, `kept` is the number of those older lines and `lost` has the ones that are wrong now.
export function teachSteps(model, input) {
  const { id, cards, steps, rehearse = 0, rate = RATE, probes = [], words = [], labels = {}, initialWords, replaces = [], adapter = 0, method, onlySay, until, neurons = 0, only, balanced } = input;
  if (model.frozen) throw new Error('This snapshot can only be looked at.');
  if (method !== undefined && (method !== 'gradient' || adapter)) throw new Error('There is no such way to train.');
  if (until !== undefined && (!['learned', 'held'].includes(until) || method)) throw new Error('There is no such way to stop.');
  if (neurons && (!isWide(model) || !Number.isSafeInteger(neurons) || neurons < 8 || neurons % 8)) throw new Error('The number of neurons has to be a multiple of eight, in a wide model.');
  if (only !== undefined && (only !== 'neurons' || method || adapter || !neurons && !neuronsOf(model))) throw new Error('There is no such part to train.');
  if (balanced !== undefined && (method || !Number.isSafeInteger(balanced) || balanced < 0 || cards.flatMap(cut).length + balanced > 16)) throw new Error('One step can hold 16 lines.');
  const restricted = Object.hasOwn(input, 'onlySay');
  if (restricted && (method !== 'gradient' || !Number.isSafeInteger(onlySay) || onlySay < 0)) throw new Error('Invalid output weight.');
  const recipe = { id, cards, probes, words, labels, replaces, method, initialWords, reviewLater: input.reviewLater, neurons }, before = prepare(model, recipe), m = clone(before);
  if (restricted && onlySay >= before.weights.say.length) throw new Error('Invalid output weight.');
  const fresh = cards.flatMap(cut), learned = remember(model.learned, recipe);
  // A wide model doesn't practise an older line that a newer lesson has corrected. The small one did, and its saved rounds have to stay as they are.
  // The reader can change one example and ask the model to keep its
  // predictions on other topics. Reuse those here, never as new labels
  // in the permanent practice file.
  const packs = [...learned.slice(0, -1).map((x) => x.cards)];
  if (input.recall?.length) packs.push(input.recall);
  packs.push(cards);
  const older = distinct(packs.slice(0, -1).flatMap((pack, i) => (isWide(m) ? pack.filter((old) => !packs.slice(i + 1).some((later) => later.some((card) => disagree(old, card)))) : pack)));
  const again = distinct(older.flatMap(cut)), number = (list) => list.map(({ words: line, from }) => ({ words: numbers(line, m.words), from }));
  const simple = method ? plainly(m, number(fresh), onlySay, steps) : null, module = isWide(m) && !simple ? kernel() : null;
  const plan = { fresh: number(fresh), again: number(again), rehearse, rate, steps, until, balanced, ends: until ? cards.map((card) => ends(card, m.words)) : [], older: until ? older.map((card) => ends(card, m.words)) : [], roll: null };
  if (input.recall?.length) {
    const seen=new Set(learned.slice(0,-1).flatMap(x=>x.cards).map(c=>JSON.stringify(c)));
    plan.scored=older.map(c=>seen.has(JSON.stringify(c)));
  }
  if (input.trace && !simple && !adapter && !until && probes.length) {
    const prompt = encode(probes[0].tokens ?? probes[0].text).slice(1 - LONGEST), line = numbers([...prompt, probes[0].target], m.words);
    plan.watch = { line: { words: line, from: prompt.length }, width: widthOf(m), rows: [...new Set(line.slice(0, -1).reverse())].map((id) => id * widthOf(m)), weights: 5, steps: moments(steps) };
  }
  const numbersOf = () => ({ S: widthOf(m), V: m.words.length, H: neuronsOf(m), only, weights: m.weights, speed: m.speed, size: m.size, fade: m.fade });
  let net, small, run, plain = 0, synced = 0, elsewhere = null;
  // Nothing is set up before the first step, because the worker does it on its own side.
  const begin = () => {
    if (run || simple) return;
    net = module ? network(module, numbersOf()) : byHand(m, only);
    if (adapter) small = addition(m, Number(adapter), net);
    run = drive(small ?? net, plan, () => m.roll);
  };
  if (adapter) begin();
  const adopt = ({ weights, speed, size, fade }, at) => { Object.assign(m, { weights, speed, size, fade: [...fade] }); m.read += (at - synced) * (balanced === undefined ? BATCH : plan.fresh.length + (plan.again.length ? balanced : 0)); m.steps += at - synced; synced = at; };
  const at = () => (simple ? plain : elsewhere ? elsewhere.at : run ? run.at : 0), done = () => (simple ? plain >= steps : elsewhere ? true : run ? run.done : steps <= 0);
  // The kernel keeps the numbers while it works. They come back when somebody looks.
  const sync = () => { simple?.sync?.(); if (module && run && !small && synced < run.at) adopt(net.take(), run.at); return m; };
  const finish = () => { if (done() && m.round === before.round) { m.round += 1; m.learned = learned; } };
  const job = {
    get model() { return sync(); }, before, steps, get adapter() { return small ?? null; }, get slope() { return simple?.slope ?? null; }, get at() { return at(); }, get done() { return done(); },
    get kept() { return elsewhere ? elsewhere.kept : run ? run.kept : 0; },
    // For each moment: the chance of every word, the five weights with the slopes that moved them, and the lines of that one step.
    get trace() {
      const seen = elsewhere ? elsewhere.trace : run?.trace;
      if (!seen || !done()) return null;
      const from = cards.flatMap((card, line) => cut(card).map((part) => ({ line, ...part })));
      const side = (x) => (Object.hasOwn(x, 'new') ? { ...from[x.new], older: false } : { line: null, ...again[x.old], older: true });
      return { version: 1, engine:module?'WebAssembly':'JavaScript', prompt: encode(probes[0].tokens ?? probes[0].text).slice(1 - LONGEST), target: probes[0].target, weights: seen.weights, frames: seen.frames.map((f) => ({ ...f, batch: f.batch.map(side) })) };
    },
    get lost() { return (elsewhere ? elsewhere.lost : run ? run.lost() : []).map((i) => older[i]); },
    next(n = 1) {
      if (simple) for (; n > 0 && plain < steps; n--) { simple.step(rate); plain += 1; }
      else if (!elsewhere) { begin(); run.next(n); }
      finish();
      return job;
    },
    // Trains without holding up the page: a wide model in a worker, anything else in short turns. Gives false when `current` said stop.
    async run({ current = () => true, onProgress = () => {} } = {}) {
      onProgress(at(), steps);
      if (module && !run && !elsewhere && typeof Worker !== 'undefined') {
        let found;
        try { found = await away(module, { ...numbersOf(), ...plan, roll: m.roll.at() }, { current, onProgress }); } catch { found = undefined; }
        if (found === null) return false;
        if (found) { adopt(found, found.at); m.roll = dice(found.roll); elsewhere = { at: found.at, kept: found.kept, lost: found.lost, trace: found.trace }; finish(); onProgress(found.at, steps); return current(); }
      }
      const pause = () => new Promise((go) => { setTimeout(go, 0); });
      await pause();
      while (current() && !job.done) {
        const end = performance.now() + 14;
        do { job.next(); } while (!job.done && performance.now() < end);
        onProgress(job.at, steps);
        if (!job.done) await pause();
      }
      return current();
    },
    probes: () => { sync(); return probes.map(({ text, tokens, target }) => ({ ...compare(before, m, tokens ?? text, target), text })); },
  };
  return job;
}
export function teach(model, recipe) {
  const job = teachSteps(model, recipe).next(recipe.steps);
  return { model: job.model, before: job.before, probes: job.probes(), adapter: job.adapter, slope: job.slope };
}

// What each lesson teaches. The start above was picked: with it the extra line works for both drinks and for every file that lesson 1 can save.
export const lines = { cold: keyboard.line, one: ['This morning I drink', 'On cold days I drink'] };
const asked = [keyboard.line, ...keyboard.asks, ...lines.one, ...keyboard.extra].flatMap(encode);
const named = (ids, names) => Object.fromEntries(ids.map((word, i) => [word, names[i].trim()]));
export const recipes = {
  drinks: (names, model) => { const ids = drinkIds(names, model); return { id: 'drinks', replaces: ['extra'], cards: keyboard.examples.map((text, i) => [...encode(text), ids[i]]), steps: 150, rehearse: 0.25, words: [...ids, ...asked], labels: named(ids, names),
    probes: [...keyboard.examples.map((text, i) => ({ text, target: ids[i] })), { text: keyboard.line, target: ids[0] }] }; },
  extra: (names, i, model) => { const ids = drinkIds(names, model); return { id: 'extra', cards: [[...encode(keyboard.extra[i]), ids[i]]], steps: 100, rehearse: 0.3, words: [...ids, ...asked], labels: named(ids, names),
    probes: [{ text: keyboard.line, target: ids[i] }, ...lines.one.map((text, j) => ({ text, target: ids[j] }))] }; },
  // Ask about the news that survived the cutoff. The old pickup example still works for saved files.
  file: kept => {
    const cards = kept.flatMap(line => line.split('\n')).map(encode).filter(words => words.length > 1);
    const probes = [];
    for (const text of ['The final was won by', 'The final starts at', 'Last pickup is at']) {
      const prefix = encode(text);
      const card = cards.find(words => words.length > prefix.length && prefix.every((word, i) => words[i] === word));
      if (card) probes.push({ text, target: card[prefix.length] });
    }
    if (!probes.length && cards.length) {
      const words = cards[0], end = Math.min(words.length - (words.length > 2 && /^[.!?]$/.test(words.at(-1)) ? 2 : 1), LONGEST - 1);
      probes.push({ text: words.slice(0, end).join(' '), target: words[end] });
    }
    return { id: 'file', cards, steps: 300, rehearse: 0.25, probes, trace: true };
  },
  // One line that the reader puts right, a sentence or a reply. It has its own place among the lessons, so later ones practise it too.
  // The same question again takes the place of the earlier answer. A reply has to get every word right, a sentence its last one.
  correction: (question, answer, { reply = false } = {}) => { const asks = encode(question), says = encode(answer), words = [...asks, ...says];
    return { id: `correction: ${asks.join(' ')}`, cards: [reply ? { words, from: asks.length } : words], steps: 300, rehearse: 0.75, until: 'held', probes: [{ text: asks.join(' '), tokens: asks, target: says[0] }] }; },
  banks: (model) => ({ id: 'banks', cards: lessons.map((s) => [...sentence(s.place, s.mood), ending(s.place)]), steps: 500, rehearse: model && isWide(model) ? 0.6 : 0.25,
    probes: [['river', 'calm'], ['city', 'calm']].map(([place, mood]) => ({ text: sentence(place, mood).join(' '), target: ending(place) })) }),
};

// The exact numbers as text, for a snapshot or a store. Without `learning` it is smaller, and enough to look at an old round.
const write = (list) => { const bytes = new Uint8Array(list.buffer, list.byteOffset, list.byteLength); let out = ''; for (let i = 0; i < bytes.length; i += 4096) out += String.fromCharCode(...bytes.subarray(i, i + 4096)); return btoa(out); };
const load = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
const each = (part, f) => Object.fromEntries(Object.entries(part).map(([name, list]) => [name, f(list)]));
function describe(m, learning) {
  if (learning && !m.speed) throw new Error('This snapshot can only be looked at.');
  return { version: isWide(m) ? WIDE : VERSION, ...(isWide(m) ? { width: widthOf(m), ...(neuronsOf(m) ? { neurons: neuronsOf(m) } : {}) } : {}), words: [...m.words], labels: { ...m.labels }, round: m.round, read: m.read, steps: m.steps, learned: structuredClone(m.learned),
    // A read-only preview can meet a word for the first time, too.
    dice: m.roll.at(), ...(learning ? { fade: [...m.fade] } : {}) };
}
// The size of every table, in the order in which they are kept.
function layout({ version, width, neurons, words }) {
  const S = version === WIDE ? width : SIZE, all = shapes(words.length, S);
  return neurons ? { ...all, up: [S, neurons], down: [neurons, S] } : all;
}
// `parts(part, name)` gives the bytes of one table. Damaged data gives null, and never a model with holes in it.
function build(saved, learning, parts) {
  const wide = saved.version === WIDE, S = wide ? saved.width : SIZE, Table = wide ? Float32Array : Float64Array;
  if (![VERSION, WIDE].includes(saved.version) || wide && (!Number.isSafeInteger(S) || S <= SIZE || S % 8 || S > 4096)) return null;
  if (!Array.isArray(saved.words) || new Set(saved.words).size !== saved.words.length) return null;
  if (!Array.isArray(saved.learned) || ![saved.round, saved.read, saved.steps].every(Number.isInteger)) return null;
  if (saved.dice !== undefined && !Number.isInteger(saved.dice) || wide && saved.dice === undefined) return null;
  if (learning && (!Number.isInteger(saved.dice) || !Array.isArray(saved.fade) || saved.fade.length !== 2 || !saved.fade.every((x) => Number.isFinite(x) && x >= 0 && x <= 1))) return null;
  const H = saved.neurons ?? 0;
  if (H && !wide || !Number.isSafeInteger(H) || H < 0 || H % 8 || H > 4096) return null;
  const sizesOf = layout(saved), empty = wide ? { weights: {}, slope: null, speed: null, size: null, read: 0, steps: 0, fade: [1, 1], roll: dice(0), blind: false, cards: [], words: [...saved.words] } : create(1, false, [], saved.words);
  const m = { ...empty, labels: { ...saved.labels }, learned: structuredClone(saved.learned), round: saved.round, read: saved.read, steps: saved.steps };
  for (const part of learning ? ['weights', 'speed', 'size'] : ['weights']) {
    m[part] = {};
    for (const name of Object.keys(sizesOf)) {
      const list = new Table(parts(part, name)), [rows, columns] = sizesOf[name];
      if (list.length !== rows * columns || !list.every(Number.isFinite)) return null;
      m[part][name] = list;
    }
  }
  if (learning) m.fade = [...saved.fade];
  if (saved.dice !== undefined) m.roll = dice(saved.dice);
  return { ...m, frozen: !learning };
}
export function pack(m, { learning = true } = {}) {
  return { ...describe(m, learning), weights: each(m.weights, write), ...(learning ? { speed: each(m.speed, write), size: each(m.size, write) } : {}) };
}
export function unpack(saved) {
  try { return build(saved, Boolean(saved.speed), (part, name) => load(saved[part][name])); } catch { return null; }
}
// The same without the detour through text, for a store that takes bytes. `meta` is plain data and `bytes` one buffer.
export function packBytes(m, { learning = true } = {}) {
  const lists = (learning ? ['weights', 'speed', 'size'] : ['weights']).flatMap((part) => tablesOf(m).map((name) => m[part]?.[name])), meta = { ...describe(m, learning), learning };
  const all = new Uint8Array(lists.reduce((n, list) => n + list.byteLength, 0));
  let at = 0;
  for (const list of lists) { all.set(new Uint8Array(list.buffer, list.byteOffset, list.byteLength), at); at += list.byteLength; }
  return { meta, bytes: all.buffer };
}
export function unpackBytes({ meta, bytes }) {
  try {
    const shape = layout(meta), unit = meta.version === WIDE ? 4 : 8;
    let at = 0;
    const m = build(meta, meta.learning === true, (_, name) => { const size = shape[name][0] * shape[name][1] * unit, part = bytes.slice(at, at + size); at += size; return part; });
    return at === bytes.byteLength ? m : null;
  } catch { return null; }
}
export { SIZE, LONGEST, count, isWide, lookScale, neuronsOf, widthOf };
