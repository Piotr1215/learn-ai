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
const dice = (seed) => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const SIZE = 16; // how many numbers stand for one word
const LONGEST = 11;
const V = vocab.length;

// word: what a word means. place: where it stands. ask, offer and give: looking back. say: from meaning to the next word.
const shapes = { word: [V, SIZE], place: [LONGEST, SIZE], ask: [SIZE, SIZE], offer: [SIZE, SIZE], give: [SIZE, SIZE], say: [SIZE, V] };

// `cards` are the sentences it reads.
// `blind` makes a model that never looks back. It has to guess from the last word alone.
// `words` is its word list. Another list has to be as long as this one, so that the model keeps its size.
export function create(seed = 1, blind = false, cards = all, words = vocab) {
  const roll = dice(seed);
  const table = ([rows, columns]) => Float64Array.from({ length: rows * columns }, () => (roll() + roll() + roll() + roll() - 2) * 0.3);
  const weights = Object.fromEntries(Object.entries(shapes).map(([name, shape]) => [name, table(shape)]));
  const empty = () => Object.fromEntries(Object.entries(shapes).map(([name, [r, c]]) => [name, new Float64Array(r * c)]));
  // At first every word looks at all earlier words alike. A model that already prefers some words often gets stuck on them.
  weights.ask.fill(0);
  return { weights, slope: empty(), speed: empty(), size: empty(), read: 0, steps: 0, fade: [1, 1], roll, blind, cards, words };
}
export const count = (model) => Object.values(model.weights).reduce((n, w) => n + w.length, 0);

// rows × table: every row of a (one per word) goes through the same table.
const through = (a, table, columns) => {
  const n = a.length / SIZE, out = new Float64Array(n * columns);
  for (let i = 0; i < n; i++) for (let k = 0; k < SIZE; k++) { const x = a[i * SIZE + k]; for (let j = 0; j < columns; j++) out[i * columns + j] += x * table[k * columns + j]; }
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
const SCALE = 1 / Math.sqrt(SIZE);

// Reads the words and guesses what follows each of them. `cut(from, to)` says which links are cut.
export function read(model, ids, cut = () => false) {
  const w = model.weights, n = ids.length, x = new Float64Array(n * SIZE);
  ids.forEach((word, i) => { for (let k = 0; k < SIZE; k++) x[i * SIZE + k] = w.word[word * SIZE + k] + w.place[i * SIZE + k]; });
  const ask = through(x, w.ask, SIZE), offer = through(x, w.offer, SIZE), give = through(x, w.give, SIZE);
  const looks = [], mixed = x.slice();
  for (let i = 0; i < n; i++) {
    // A word looks at the words before it, never at what comes later. The first word has only itself.
    const scores = [];
    for (let j = 0; j <= i; j++) { let s = 0; for (let k = 0; k < SIZE; k++) s += ask[i * SIZE + k] * offer[j * SIZE + k]; scores.push(model.blind || cut(i, j) || (j === i && i > 0) ? -Infinity : s * SCALE); }
    looks.push(chances(scores));
    for (let j = 0; j <= i; j++) for (let k = 0; k < SIZE; k++) mixed[i * SIZE + k] += looks[i][j] * give[j * SIZE + k];
  }
  const scores = through(mixed, w.say, V);
  const guesses = Array.from({ length: n }, (_, i) => chances(scores.subarray(i * V, (i + 1) * V)));
  return { x, ask, offer, give, looks, mixed, guesses };
}
export const ranked = (guess, words = vocab) => guess.map((share, i) => ({ word: words[i], share })).sort((a, b) => b.share - a.share);

// What a place tells the word that looks at it: 1 pushes the guess all the way to “fish”, 0 all the way to “money”.
export function lean(model, place) {
  const w = model.weights, [word, fish, money] = numbers([place, 'fish', 'money']);
  const x = w.word.slice(word * SIZE, (word + 1) * SIZE).map((v, k) => v + w.place[SIZE + k]);
  const push = through(through(x, w.give, SIZE), w.say, V);
  return chances([push[fish], push[money]])[0];
}

// One sentence: how wrong was each guess, and which way should every weight move?
export function learn(model, ids) {
  const seen = ids.slice(0, -1), n = seen.length, w = model.weights, g = model.slope, r = read(model, seen);
  let wrong = 0;
  const dMixed = new Float64Array(n * SIZE);
  for (let i = 0; i < n; i++) {
    wrong += (1 - r.guesses[i][ids[i + 1]]) / n;
    for (let j = 0; j < V; j++) {
      const d = (r.guesses[i][j] - (j === ids[i + 1] ? 1 : 0)) / n;
      for (let k = 0; k < SIZE; k++) { g.say[k * V + j] += d * r.mixed[i * SIZE + k]; dMixed[i * SIZE + k] += d * w.say[k * V + j]; }
    }
  }
  const dx = dMixed.slice(), dAsk = new Float64Array(n * SIZE), dOffer = new Float64Array(n * SIZE), dGive = new Float64Array(n * SIZE);
  for (let i = 0; i < n; i++) {
    const pull = [];
    let middle = 0;
    for (let j = 0; j <= i; j++) {
      let s = 0;
      for (let k = 0; k < SIZE; k++) { s += dMixed[i * SIZE + k] * r.give[j * SIZE + k]; dGive[j * SIZE + k] += r.looks[i][j] * dMixed[i * SIZE + k]; }
      pull.push(s); middle += r.looks[i][j] * s;
    }
    for (let j = 0; j <= i; j++) {
      const d = r.looks[i][j] * (pull[j] - middle) * SCALE;
      for (let k = 0; k < SIZE; k++) { dAsk[i * SIZE + k] += d * r.offer[j * SIZE + k]; dOffer[j * SIZE + k] += d * r.ask[i * SIZE + k]; }
    }
  }
  for (const [name, d] of [['ask', dAsk], ['offer', dOffer], ['give', dGive]]) {
    for (let i = 0; i < n; i++) for (let k = 0; k < SIZE; k++) for (let j = 0; j < SIZE; j++) {
      g[name][k * SIZE + j] += r.x[i * SIZE + k] * d[i * SIZE + j];
      dx[i * SIZE + k] += d[i * SIZE + j] * w[name][k * SIZE + j];
    }
  }
  seen.forEach((word, i) => { for (let k = 0; k < SIZE; k++) { g.word[word * SIZE + k] += dx[i * SIZE + k]; g.place[i * SIZE + k] += dx[i * SIZE + k]; } });
  return wrong;
}

// One step: read a few sentences, then move every weight a little (the Adam rule).
export function step(model, batch = 8, rate = 0.01) {
  for (let b = 0; b < batch; b++) { learn(model, numbers(model.cards[Math.floor(model.roll() * model.cards.length)], model.words)); }
  model.read += batch; model.steps += 1; model.fade[0] *= 0.9; model.fade[1] *= 0.99;
  for (const [name, w] of Object.entries(model.weights)) {
    const pace = name === 'ask' || name === 'offer' ? rate / 10 : rate; // first learn what the words say, then where to look
    const g = model.slope[name], m = model.speed[name], v = model.size[name];
    for (let i = 0; i < w.length; i++) {
      const d = g[i] / batch;
      m[i] = 0.9 * m[i] + 0.1 * d; v[i] = 0.99 * v[i] + 0.01 * d * d; g[i] = 0;
      w[i] -= pace * (m[i] / (1 - model.fade[0])) / (Math.sqrt(v[i] / (1 - model.fade[1])) + 1e-8);
    }
  }
}
export const STEPS = 500;
export const score = (model, list = places) => test.filter((s) => list.includes(s.place) && ranked(read(model, numbers(sentence(s.place, s.mood))).guesses.at(-1))[0].word === ending(s.place)).length;
