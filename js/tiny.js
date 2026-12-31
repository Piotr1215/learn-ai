// A real language model, small enough to train while you watch. It has one layer with one head, and nothing in it is recorded.
// Every browser must learn the same thing from the same start. So the sums use only + - * / and Math.sqrt, which all browsers
// round alike. Math.exp may differ from one browser to the next, so `exp` is written out here.
export const water = ['river', 'lake', 'sea'];
export const town = ['city', 'market', 'shop'];
export const places = [...water, ...town];
export const moods = ['quiet', 'calm', 'cold', 'busy', 'dark', 'bright'];
export const sentence = (place, mood) => ['the', place, 'was', mood, '.', 'the', 'bank', 'was', 'full', 'of'];
export const ending = (place) => (water.includes(place) ? 'fish' : 'money');
export const vocab = ['the', 'was', '.', 'bank', 'full', 'of', 'fish', 'money', ...places, ...moods];
export const numbers = (words, list = vocab) => words.map((word) => list.indexOf(word));

// We made up 36 sentences. The model reads 24 of them. The other 12, two for each place, are kept for the test.
const every = places.flatMap((place, p) => moods.map((mood, m) => ({ place, mood, kept: (m + p) % 3 === 0 })));
export const lessons = every.filter((s) => !s.kept);
export const test = every.filter((s) => s.kept);

// Three made-up websites for the lesson about training data. The adverts tell the model something wrong about rivers.
const card = (place, mood, end) => [...sentence(place, mood), end];
const by = (list) => lessons.filter((s) => list.includes(s.place));
export const sites = {
  water: by(water).map((s) => card(s.place, s.mood, 'fish')),
  town: by(town).map((s) => card(s.place, s.mood, 'money')),
  adverts: by(water).map((s) => card(s.place, s.mood, 'money')),
};
const all = lessons.map((s) => card(s.place, s.mood, ending(s.place)));

export function exp(x) {
  if (x < -700) return 0;
  const halvings = 10;
  const small = x / 1024;
  let term = 1, sum = 1;
  for (let n = 1; n < 9; n++) { term *= small / n; sum += term; }
  for (let n = 0; n < halvings; n++) sum *= sum;
  return sum;
}
// `at` tells where the dice are, so that a saved model can go on exactly where it stopped.
export const dice = (seed) => {
  const roll = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  roll.at = () => seed;
  return roll;
};
const chance = (roll) => (roll() + roll() + roll() + roll() - 2) * 0.3;

export const SIZE = 16; // how many numbers stand for one word, in the small models
export const LONGEST = 11;

// word: what a word means. place: where it stands. ask, offer and give: looking back. say: from meaning to the next word.
export const shapes = (V, S = SIZE) => ({ word: [V, S], place: [LONGEST, S], ask: [S, S], offer: [S, S], give: [S, S], say: [S, V] });
export const widthOf = (model) => model.weights.place.length / LONGEST;
// A wide model has 32-bit numbers. Its inner tables start smaller and move in smaller steps, because more numbers add up in each sum.
// Without that it learns badly. All three are exactly 1 and 1/4 at width 16.
const fit = (S) => Math.sqrt(16 / S), inner = (S) => 16 / S;
export const lookScale = (model) => 4 / widthOf(model);
export const isWide = (model) => model.weights.word instanceof Float32Array;

// `cards` are the sentences it reads.
// `blind` makes a model that never looks back. It has to guess from the last word alone.
// `words` is its word list. A longer list makes a bigger model, because every word has its own numbers.
export function create(seed = 1, blind = false, cards = all, words = vocab, S = SIZE) {
  const roll = dice(seed), Table = S === SIZE ? Float64Array : Float32Array, small = { offer: fit(S), give: fit(S), say: fit(S) };
  const table = (name, [rows, columns]) => { const t = new Table(rows * columns), k = small[name] ?? 1; for (let i = 0; i < t.length; i++) t[i] = chance(roll) * k; return t; };
  const all = Object.entries(shapes(words.length, S)), weights = Object.fromEntries(all.map(([name, shape]) => [name, table(name, shape)]));
  const empty = () => Object.fromEntries(all.map(([name, [r, c]]) => [name, new Table(r * c)]));
  // At first every word looks at all earlier words alike. A model that already prefers some words often gets stuck on them.
  weights.ask.fill(0);
  return { weights, slope: S === SIZE ? empty() : null, speed: empty(), size: empty(), read: 0, steps: 0, fade: [1, 1], roll, blind, cards, words };
}
// New words get new rows and columns with random numbers. Every number that was there keeps its value.
export function grow(model, words) {
  const add = [...new Set(words)].filter((word) => !model.words.includes(word)), had = model.words.length, V = had + add.length;
  if (!add.length) return model;
  const S = widthOf(model), k = fit(S);
  for (const part of ['weights', 'slope', 'speed', 'size']) {
    if (!model[part]) continue;
    const { word, say } = model[part], Table = word.constructor, rows = new Table(V * S), columns = new Table(S * V);
    rows.set(word);
    if (part === 'weights') for (let i = word.length; i < rows.length; i++) rows[i] = chance(model.roll);
    for (let s = 0; s < S; s++) {
      columns.set(say.subarray(s * had, (s + 1) * had), s * V);
      if (part === 'weights') for (let j = had; j < V; j++) columns[s * V + j] = chance(model.roll) * k;
    }
    model[part].word = rows; model[part].say = columns;
  }
  model.words = [...model.words, ...add];
  return model;
}
// A layer of neurons between the looking and the last table. `up` tells each neuron what to add up, and `down` is what it adds to the
// row. All of `down` starts at zero, so the model answers exactly as it did without the layer until the neurons learn.
export function addNeurons(model, many) {
  const S = widthOf(model), Table = model.weights.word.constructor, k = fit(S);
  for (const part of ['weights', 'slope', 'speed', 'size']) if (model[part]) Object.assign(model[part], { up: new Table(S * many), down: new Table(many * S) });
  const { up } = model.weights;
  for (let i = 0; i < up.length; i++) up[i] = chance(model.roll) * k;
  return model;
}
export const neuronsOf = (model) => (model.weights.up ? model.weights.up.length / widthOf(model) : 0);
// Slopes are added up in 64 bits. A wide model has them only while it learns.
export const slopes = (model) => Object.fromEntries(Object.entries(model.weights).map(([name, t]) => [name, new Float64Array(t.length)]));
export const count = (model) => Object.values(model.weights).reduce((n, w) => n + w.length, 0);

// rows × table: every row of a (one per word) goes through the same table.
const through = (a, table, columns, S) => {
  const n = a.length / S, out = new Float64Array(n * columns);
  for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const x = a[i * S + k], o = i * columns, r = k * columns; for (let j = 0; j < columns; j++) out[o + j] += x * table[r + j]; }
  return out;
};
const chances = (scores) => {
  let top = -Infinity, sum = 0;
  for (const s of scores) if (s > top) top = s;
  if (top === -Infinity) return Array.from(scores, () => 0); // every link is cut
  const out = Array.from(scores, (s) => exp(s - top));
  for (const x of out) sum += x;
  return out.map((x) => x / sum);
};

// Reads the words and guesses what follows each of them. `cut(from, to)` says which links are cut.
export function read(model, ids, cut = () => false) {
  const S = widthOf(model), SCALE = lookScale(model), w = model.weights, V = model.words.length, n = ids.length, x = new Float64Array(n * S);
  ids.forEach((word, i) => { for (let k = 0; k < S; k++) x[i * S + k] = w.word[word * S + k] + w.place[i * S + k]; });
  const ask = through(x, w.ask, S, S), offer = through(x, w.offer, S, S), give = through(x, w.give, S, S);
  const looks = [], mixed = x.slice();
  for (let i = 0; i < n; i++) {
    // A word looks at the words before it, never at what comes later. The first word has only itself.
    const scores = [];
    for (let j = 0; j <= i; j++) { let s = 0; for (let k = 0; k < S; k++) s += ask[i * S + k] * offer[j * S + k]; scores.push(model.blind || cut(i, j) || (j === i && i > 0) ? -Infinity : s * SCALE); }
    looks.push(chances(scores));
    for (let j = 0; j <= i; j++) for (let k = 0; k < S; k++) mixed[i * S + k] += looks[i][j] * give[j * S + k];
  }
  // A neuron stays silent when its sum is below zero.
  const H = neuronsOf(model), neurons = H ? through(mixed, w.up, H, S).map((v) => (v > 0 ? v : 0)) : null, last = H ? through(neurons, w.down, S, H).map((v, i) => v + mixed[i]) : mixed;
  const scores = through(last, w.say, V, S);
  const guesses = Array.from({ length: n }, (_, i) => chances(scores.subarray(i * V, (i + 1) * V)));
  return { x, ask, offer, give, looks, mixed, ...(H ? { neurons, last } : {}), guesses };
}
export const ranked = (guess, words = vocab) => guess.map((share, i) => ({ word: words[i], share })).sort((a, b) => b.share - a.share);

// What a place tells the word that looks at it: 1 pushes the guess all the way to “fish”, 0 all the way to “money”.
export function lean(model, place) {
  const S = widthOf(model), w = model.weights, [word, fish, money] = numbers([place, 'fish', 'money'], model.words), V = model.words.length;
  const x = w.word.slice(word * S, (word + 1) * S).map((v, k) => v + w.place[S + k]);
  const push = through(through(x, w.give, S, S), w.say, V, S);
  return chances([push[fish], push[money]])[0];
}

// One sentence: how wrong was each guess, and which way should every weight move?
// `from` is the first word that counts. The model reads the words before it, but it isn’t corrected on them.
// The loops go through the tables in the order of the memory. That makes them several times faster and changes no sum.
const rooms = new Map();
const room = (S) => {
  if (!rooms.has(S)) rooms.set(S, Object.fromEntries(['x', 'ask', 'offer', 'give', 'mixed', 'dMixed', 'dx', 'dAsk', 'dOffer', 'dGive'].map((name) => [name, new Float64Array(LONGEST * S)])));
  return rooms.get(S);
};
const looks = new Float64Array(LONGEST * LONGEST), pull = new Float64Array(LONGEST);
let guesses = new Float64Array(0);
function row(a, i, table, out, columns, S) {
  const o = i * columns;
  for (let j = 0; j < columns; j++) out[o + j] = 0;
  for (let k = 0; k < S; k++) { const x = a[i * S + k], r = k * columns; for (let j = 0; j < columns; j++) out[o + j] += x * table[r + j]; }
}
function share(list, at, n) {
  let top = -Infinity, sum = 0;
  for (let i = 0; i < n; i++) if (list[at + i] > top) top = list[at + i];
  if (top === -Infinity) { for (let i = 0; i < n; i++) list[at + i] = 0; return; }
  for (let i = 0; i < n; i++) sum += list[at + i] = exp(list[at + i] - top);
  for (let i = 0; i < n; i++) list[at + i] /= sum;
}
export function learn(model, ids, from = 1) {
  const S = widthOf(model), SCALE = lookScale(model), V = model.words.length, n = ids.length - 1, counted = ids.length - from, w = model.weights, g = model.slope;
  if (n > LONGEST) throw new Error('This line is too long.');
  const { x, ask, offer, give, mixed, dMixed, dx, dAsk, dOffer, dGive } = room(S);
  if (guesses.length < LONGEST * V) guesses = new Float64Array(LONGEST * V);
  for (let i = 0; i < n; i++) {
    const a = ids[i] * S;
    for (let k = 0; k < S; k++) mixed[i * S + k] = x[i * S + k] = w.word[a + k] + w.place[i * S + k];
    row(x, i, w.ask, ask, S, S); row(x, i, w.offer, offer, S, S); row(x, i, w.give, give, S, S);
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) { let s = 0; for (let k = 0; k < S; k++) s += ask[i * S + k] * offer[j * S + k]; looks[i * LONGEST + j] = model.blind || (j === i && i > 0) ? -Infinity : s * SCALE; }
    share(looks, i * LONGEST, i + 1);
    for (let j = 0; j <= i; j++) { const l = looks[i * LONGEST + j]; for (let k = 0; k < S; k++) mixed[i * S + k] += l * give[j * S + k]; }
  }
  const H = neuronsOf(model), neurons = new Float64Array(n * H), dNeurons = new Float64Array(n * H), last = H ? new Float64Array(n * S) : mixed;
  if (H) {
    for (let i = 0; i < n; i++) row(mixed, i, w.up, neurons, H, S);
    for (let i = 0; i < neurons.length; i++) if (!(neurons[i] > 0)) neurons[i] = 0;
    for (let i = 0; i < n; i++) row(neurons, i, w.down, last, S, H);
    for (let i = 0; i < last.length; i++) last[i] += mixed[i];
  }
  dMixed.fill(0); dAsk.fill(0); dOffer.fill(0); dGive.fill(0);
  let wrong = 0;
  for (let i = from - 1; i < n; i++) {
    const o = i * V, goal = ids[i + 1];
    row(last, i, w.say, guesses, V, S); share(guesses, o, V);
    wrong += (1 - guesses[o + goal]) / counted;
    for (let j = 0; j < V; j++) guesses[o + j] = (guesses[o + j] - (j === goal ? 1 : 0)) / counted;
    for (let k = 0; k < S; k++) { const m = last[i * S + k], r = k * V; let s = 0; for (let j = 0; j < V; j++) { const d = guesses[o + j]; g.say[r + j] += d * m; s += d * w.say[r + j]; } dMixed[i * S + k] = s; }
  }
  if (H) {
    const goBack = (a, d, table, slope, out, columns, rows) => { for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) { const x = a[i * rows + k], r = k * columns; let s = 0; for (let j = 0; j < columns; j++) { const e = d[i * columns + j]; slope[r + j] += x * e; s += e * table[r + j]; } out[i * rows + k] += s; } };
    goBack(neurons, dMixed.slice(), w.down, g.down, dNeurons, S, H);
    for (let i = 0; i < neurons.length; i++) if (!(neurons[i] > 0)) dNeurons[i] = 0;
    goBack(mixed, dNeurons, w.up, g.up, dMixed, H, S);
  }
  dx.set(dMixed);
  for (let i = 0; i < n; i++) {
    let middle = 0;
    for (let j = 0; j <= i; j++) { const l = looks[i * LONGEST + j]; let s = 0; for (let k = 0; k < S; k++) { s += dMixed[i * S + k] * give[j * S + k]; dGive[j * S + k] += l * dMixed[i * S + k]; } pull[j] = s; middle += l * s; }
    for (let j = 0; j <= i; j++) { const d = looks[i * LONGEST + j] * (pull[j] - middle) * SCALE; for (let k = 0; k < S; k++) { dAsk[i * S + k] += d * offer[j * S + k]; dOffer[j * S + k] += d * ask[i * S + k]; } }
  }
  for (const [name, d] of [['ask', dAsk], ['offer', dOffer], ['give', dGive]]) {
    const table = w[name], slope = g[name];
    for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const a = x[i * S + k], r = k * S; let s = dx[i * S + k]; for (let j = 0; j < S; j++) { const e = d[i * S + j]; slope[r + j] += a * e; s += e * table[r + j]; } dx[i * S + k] = s; }
  }
  for (let i = 0; i < n; i++) { const a = ids[i] * S; for (let k = 0; k < S; k++) { g.word[a + k] += dx[i * S + k]; g.place[i * S + k] += dx[i * S + k]; } }
  return wrong;
}

// One step: read a few sentences, then move every weight a little (the Adam rule). `next` picks a sentence.
const any = (model) => ({ words: model.cards[Math.floor(model.roll() * model.cards.length)] });
export function step(model, batch = 8, rate = 0.01, next = any, only) {
  const deep = rate * inner(widthOf(model));
  model.slope ??= slopes(model);
  for (let b = 0; b < batch; b++) { const { words, from } = next(model); learn(model, numbers(words, model.words), from); }
  model.read += batch; model.steps += 1; model.fade[0] *= 0.9; model.fade[1] *= 0.99;
  for (const [name, w] of Object.entries(model.weights)) {
    if (only && name !== 'up' && name !== 'down') { model.slope[name].fill(0); continue; }
    const pace = name === 'ask' || name === 'offer' ? deep / 10 : name === 'word' || name === 'place' ? rate : deep; // first learn what the words say, then where to look
    const g = model.slope[name], m = model.speed[name], v = model.size[name], a = 1 - model.fade[0], b = 1 - model.fade[1];
    for (let i = 0; i < w.length; i++) {
      const d = g[i] / batch;
      m[i] = 0.9 * m[i] + 0.1 * d; v[i] = 0.99 * v[i] + 0.01 * d * d; g[i] = 0;
      w[i] -= pace * (m[i] / a) / (Math.sqrt(v[i] / b) + 1e-8);
    }
  }
}
export const STEPS = 500;
export const score = (model, list = places) => test.filter((s) => list.includes(s.place) && ranked(read(model, numbers(sentence(s.place, s.mood))).guesses.at(-1))[0].word === ending(s.place)).length;
