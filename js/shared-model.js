// The one tiny language model that the reader trains from lesson to lesson. No page and no storage in here: every function
// takes a model and gives back a new one. The sums are in tiny.js.
import { keyboard } from './data.js';
import { LONGEST, SIZE, create, dice, ending, grow, learn, lessons, numbers, read, sentence, step } from './tiny.js';

// We tried many random starts and picked one that shows the lessons clearly. The page has to say so.
export const START = 222;
const VERSION = 1, BATCH = 8, RATE = 0.01;
const tables = ['word', 'place', 'ask', 'offer', 'give', 'say'];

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
export const unknown = (model, text) => [...new Set(encode(text))].filter((word) => !model.words.includes(word));

export const start = (seed = START) => ({ ...create(seed, false, [], []), labels: {}, learned: [], round: 0 });
const copy = (part) => Object.fromEntries(tables.map((name) => [name, part[name].slice()]));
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

// A small addition to the last table. Each of its layers is a column of 16 numbers times a row with one number for each word, so
// the number of layers is the most its rank can be. Only these lists learn. The base table stays as it was, and the model answers
// with base + addition. Without the addition it is `before` again.
function addition(m, rank) {
  const V = m.words.length, base = m.weights.say.slice(), fade = [1, 1], blank = () => ({ down: new Float64Array(SIZE), up: new Float64Array(V) });
  const layers = Array.from({ length: rank }, () => ({ down: Float64Array.from({ length: SIZE }, () => m.roll() - 0.5), up: new Float64Array(V) })), speed = layers.map(blank), size = layers.map(blank);
  return {
    layers,
    step(rate, next) {
      for (let b = 0; b < BATCH; b++) { const { words, from } = next(m); learn(m, numbers(words, m.words), from); }
      const g = m.slope.say, slopes = layers.map(({ down, up }) => { const s = blank(); for (let k = 0; k < SIZE; k++) for (let j = 0; j < V; j++) { s.down[k] += g[k * V + j] * up[j]; s.up[j] += g[k * V + j] * down[k]; } return s; });
      for (const name of tables) m.slope[name].fill(0);
      fade[0] *= 0.9; fade[1] *= 0.99; m.read += BATCH; m.steps += 1;
      layers.forEach((layer, r) => { for (const name of ['down', 'up']) { const w = layer[name], s = speed[r][name], v = size[r][name];
        for (let i = 0; i < w.length; i++) {
          const d = slopes[r][name][i] / BATCH;
          s[i] = 0.9 * s[i] + 0.1 * d; v[i] = 0.99 * v[i] + 0.01 * d * d;
          w[i] -= rate * (s[i] / (1 - fade[0])) / (Math.sqrt(v[i] / (1 - fade[1])) + 1e-8);
        } } });
      for (let k = 0; k < SIZE; k++) for (let j = 0; j < V; j++) { let x = 0; for (const { down, up } of layers) x += down[k] * up[j]; m.weights.say[k * V + j] = base[k * V + j] + x; }
    },
  };
}

// One plain correction: weight - rate * slope, for every weight and with one rate for all. The slope is the average over the cards.
// Nothing is drawn by lot, and the running averages of the usual steps stay as they are. `slope` keeps the numbers of the last step for the page.
function plainly(m, cards, onlySay) {
  const job = { slope: null, step(rate) {
    for (const { words, from } of cards) learn(m, numbers(words, m.words), from);
    job.slope = Object.fromEntries(tables.map((name) => [name, m.slope[name].map((x) => x / cards.length)]));
    for (const name of tables) {
      const w = m.weights[name], g = job.slope[name];
      if (onlySay === undefined) { for (let i = 0; i < w.length; i++) w[i] -= rate * g[i]; }
      else if (name === 'say') w[onlySay] -= rate * g[onlySay];
      m.slope[name].fill(0);
    }
    m.read += cards.length; m.steps += 1;
  } };
  return job;
}

// Preview the same plain steps as training, even from a read-only record.
// Only the predictions leave this function. No snapshot becomes trainable.
export function previewRate(model, recipe) {
  const {method, cards, steps, rate, probes}=recipe;
  if (method!=='gradient' || Object.hasOwn(recipe,'onlySay') || recipe.adapter ||
      !Number.isSafeInteger(steps) || steps<1 || !Number.isFinite(rate) || rate<=0) throw new Error('Expected plain gradient steps.');
  const copy=prepare(model,recipe), job=plainly(copy,cards.flatMap(cut));
  for (let i=0;i<steps;i++) job.step(rate);
  return probes.map(({text,target})=>{
    const guess=ask(copy,text);
    return {word:guess.word, target:guess.shares[copy.words.indexOf(target)]};
  });
}

// The model just before a lesson: it has the new words, and nothing is trained. It also works on a snapshot whose dice were put back.
export function prepare(model, { cards, probes = [], words = [], labels = {}, initialWords = [] }) {
  const m = clone(model), fresh = cards.flatMap(cut);
  if (!fresh.length) throw new Error('There is nothing to learn from.');
  // A correction opened directly must use the exact word order of the preview.
  grow(m, [...initialWords, ...fresh.flatMap((x) => x.words), ...words, ...probes.flatMap((p) => [...encode(p.text), p.target])]);
  for (const [word, name] of Object.entries(labels)) if (!Object.hasOwn(m.labels, word)) m.labels[word] = name;
  return m;
}
// What it practises again in later lessons. Only explicit practice examples from a gradient lesson enter the later mix. Older saved rounds stay as they were. A lesson takes the place of its own earlier version and of the ones it replaces.
export const remember = (learned, { id, cards, replaces = [], method, reviewLater }) => (method === 'gradient' && reviewLater !== true ? learned : [...learned.filter((x) => x.id !== id && !replaces.includes(x.id)), { id, cards }]);

// An older line counts once, however often it stood in its file. Otherwise forty copies of one page would crowd out all the rest.
const distinct = (list) => [...new Map(list.map((x) => [JSON.stringify(x), x])).values()];

// Teaching goes on from the weights that are there. `rehearse` is the part of the readings that comes from earlier lessons.
// `before` is the model just before the first step. It has the new words already, so both sides answer from one word list.
// `replaces` names earlier lessons that this one makes out of date. `adapter` leaves the base alone and trains a small addition, with as many layers as it says.
// `method: 'gradient'` makes plain corrections on all the cards at once, without older lines.
export function teachSteps(model, input) {
  const { id, cards, steps, rehearse = 0, rate = RATE, probes = [], words = [], labels = {}, initialWords, replaces = [], adapter = 0, method, onlySay } = input;
  if (model.frozen) throw new Error('This snapshot can only be looked at.');
  if (method !== undefined && (method !== 'gradient' || adapter)) throw new Error('There is no such way to train.');
  const restricted = Object.hasOwn(input, 'onlySay');
  if (restricted && (method !== 'gradient' || !Number.isSafeInteger(onlySay) || onlySay < 0)) throw new Error('Invalid output weight.');
  const recipe = { id, cards, probes, words, labels, replaces, method, initialWords, reviewLater: input.reviewLater }, before = prepare(model, recipe), m = clone(before);
  if (restricted && onlySay >= before.weights.say.length) throw new Error('Invalid output weight.');
  const fresh = cards.flatMap(cut), learned = remember(model.learned, recipe), again = distinct(learned.slice(0, -1).flatMap((x) => x.cards.flatMap(cut)));
  const next = () => { const deck = again.length && m.roll() < rehearse ? again : fresh; return deck[Math.floor(m.roll() * deck.length)]; };
  const small = adapter ? addition(m, Number(adapter)) : null, simple = method ? plainly(m, fresh, onlySay) : null;
  let done = 0;
  const job = {
    model: m, before, steps, adapter: small, get slope() { return simple?.slope ?? null; }, get at() { return done; }, get done() { return done >= steps; },
    next(n = 1) {
      for (; n > 0 && done < steps; n--) { if (simple) simple.step(rate); else if (small) small.step(rate, next); else step(m, BATCH, rate, next); done += 1; }
      if (done >= steps && m.round === before.round) { m.round += 1; m.learned = learned; }
      return job;
    },
    probes: () => probes.map(({ text, target }) => compare(before, m, text, target)),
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
    return { id: 'file', cards, steps: 300, rehearse: 0.25, probes };
  },
  banks: () => ({ id: 'banks', cards: lessons.map((s) => [...sentence(s.place, s.mood), ending(s.place)]), steps: 500, rehearse: 0.25,
    probes: [['river', 'calm'], ['city', 'calm']].map(([place, mood]) => ({ text: sentence(place, mood).join(' '), target: ending(place) })) }),
};

// The exact numbers as text, for a snapshot or a store. Without `learning` it is smaller, and enough to look at an old round.
const write = (list) => { const bytes = new Uint8Array(list.buffer, list.byteOffset, list.byteLength); let out = ''; for (let i = 0; i < bytes.length; i += 4096) out += String.fromCharCode(...bytes.subarray(i, i + 4096)); return btoa(out); };
const load = (text) => new Float64Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
const each = (part, f) => Object.fromEntries(tables.map((name) => [name, f(part[name])]));
export function pack(m, { learning = true } = {}) {
  return { version: VERSION, words: [...m.words], labels: { ...m.labels }, round: m.round, read: m.read, steps: m.steps, learned: structuredClone(m.learned), weights: each(m.weights, write),
    // A read-only preview can meet a word for the first time, too.
    dice:m.roll.at(), ...(learning ? { speed: each(m.speed, write), size: each(m.size, write), fade: [...m.fade] } : {}) };
}
// Damaged or older data gives null, and never a model with holes in it.
export function unpack(saved) {
  try {
    if (saved.version !== VERSION || !Array.isArray(saved.words) || new Set(saved.words).size !== saved.words.length) return null;
    if (!Array.isArray(saved.learned) || ![saved.round, saved.read, saved.steps].every(Number.isInteger)) return null;
    const m = { ...create(1, false, [], saved.words), labels: { ...saved.labels }, learned: structuredClone(saved.learned), round: saved.round, read: saved.read, steps: saved.steps };
    for (const part of saved.speed ? ['weights', 'speed', 'size'] : ['weights']) for (const name of tables) {
      const list = load(saved[part][name]);
      if (list.length !== m[part][name].length || !list.every(Number.isFinite)) return null;
      m[part][name] = list;
    }
    if (saved.speed) {
      if (!Number.isInteger(saved.dice) || !Array.isArray(saved.fade) || saved.fade.length !== 2 ||
        !saved.fade.every(x => Number.isFinite(x) && x >= 0 && x <= 1)) return null;
      m.fade = [...saved.fade];
    }
    if (saved.dice !== undefined) {
      if (!Number.isInteger(saved.dice)) return null;
      m.roll = dice(saved.dice);
    }
    return { ...m, frozen: !saved.speed };
  } catch { return null; }
}
export { SIZE, LONGEST };
