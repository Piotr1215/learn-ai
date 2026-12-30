// The small machines behind the activities. No page code in here, so that the tests can check every number a lesson mentions.
import { loss, meanLoss, score, step } from './math.js';
import { endings } from './data.js';

// Keep the same model, examples and starting point from loss to learning rate.
export const startingWords = [0, 0, 0, -Math.log(9)];
export const ending = purr => purr ? 'purring' : 'barking';
export function readEnding(weights, example) {
  const { clues, purr } = example;
  const chance = score(weights, clues);
  return { guess: ending(chance > 0.5), printed: ending(purr), chance,
    support: purr ? chance : 1 - chance, loss: loss(weights, clues, purr) };
}

export function rehearse(examples = endings, rate = 2, rounds = 1, start = startingWords) {
  const run = [start];
  for (let i = 0; i < rounds; i++) run.push(step(run.at(-1), examples, 'purr', rate));
  return run.map(weights => ({ weights, lines: endings.map(ex => readEnding(weights, ex)),
    average: meanLoss(weights, endings, 'purr') }));
}


// Lesson 13. A text as a list of words, each a list of pieces. The space belongs to the word after it, and a join never crosses from one word into the next.
export const letters = (text) => (text.match(/'(?:[sdmt]|ll|ve|re)| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu) ?? []).map((word) => [...word]);

export const join = (words, [a, b]) => words.map((word) => {
  const out = [];
  for (let i = 0; i < word.length; i += 1) {
    if (word[i] === a && word[i + 1] === b) { out.push(a + b); i += 1; } else out.push(word[i]);
  }
  return out;
});

// Lesson 14. Which word follows which. Full stops and commas count as words.
export const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}’']+|[.,!?]/gu) ?? [];

// The row '' holds the first word of every note.
export const follows = (notes) => {
  const sheet = new Map();
  for (const note of notes) {
    const list = ['', ...words(note)];
    for (let i = 1; i < list.length; i += 1) {
      const row = sheet.get(list[i - 1]) ?? new Map();
      row.set(list[i], (row.get(list[i]) ?? 0) + 1);
      sheet.set(list[i - 1], row);
    }
  }
  return sheet;
};

// Draw one entry. `at` is a number from 0 up to 1, so the page can show where the dice landed.
export const draw = (row, at) => {
  const total = [...row.values()].reduce((a, b) => a + b, 0);
  let left = at * total;
  for (const [word, count] of row) { left -= count; if (left < 0) return word; }
  return [...row.keys()].at(-1);
};

// Lesson 7. The hill: the average loss of the eight pairs for every value of the weight of “same cause”. The other numbers stay put.
export const LEAN = -3;
export const height = (weight, examples, team = 'onCall') => meanLoss([0, 0, weight, LEAN], examples, team);
export const slope = (weight, examples, team) => (height(weight + 1e-4, examples, team) - height(weight - 1e-4, examples, team)) / 2e-4;

// Lesson 9. Clues are 0 or 1. A neuron says yes when its sum is above zero.
export const says = (weights, clues) => clues.reduce((total, x, i) => total + x * weights[i], weights.at(-1)) > 0;
export const customers = [
  { paper: 0, bag: 0, wrap: false }, { paper: 1, bag: 0, wrap: true },
  { paper: 0, bag: 1, wrap: true }, { paper: 1, bag: 1, wrap: false },
];
export const twoLayers = (first, second, last, clues) => says(last, [first, second].map((w) => Number(says(w, clues))));

// The two wrapping helpers. `line` is what the sum has to pass before “Both?” says yes.
export const helpers = (clues, line = 1.5) => [says([1, 1, -0.5], clues), says([1, 1, -line], clues)];

// Sensitivities of squared error for a two-stage model.
export const chain = ({ clue, first, second, target }) => {
  const middle = clue * first;
  const guess = middle * second;
  const back = 2 * (guess - target);
  return { middle, guess, loss: (guess - target) ** 2, sensitivity: { guess: back, second: back * middle + 0, middle: back * second, first: back * second * clue + 0 } }; // + 0, so that nobody reads “minus zero”
};
export const chainStep = (net, size) => {
  const { sensitivity } = chain(net);
  return { ...net, first: net.first - size * sensitivity.first, second: net.second - size * sensitivity.second };
};

// Lesson 25. The judge gives a mark: what a reply has, times what it learned to like. It learns from choices, one pair at a time.
export const mark = (taste, reply) => taste.reduce((total, w, i) => total + w * reply[i], 0);
export const prefers = (taste, a, b) => 1 / (1 + Math.exp(mark(taste, b) - mark(taste, a)));
export const learnTaste = (choices, size = 0.5, rounds = 40) => {
  let taste = choices[0].better.map(() => 0);
  for (let r = 0; r < rounds; r += 1) for (const { better, worse } of choices) {
    const miss = 1 - prefers(taste, better, worse);
    taste = taste.map((w, i) => w + size * miss * (better[i] - worse[i]));
  }
  return taste;
};

// Reinforce a distribution over written replies. One exponentiated reward
// update is the exact step for expected reward with a KL cost to the old
// distribution. We can score every candidate here, so no sampling is needed.
export const reinforce = (chances, rewards, rate) => {
  const best = Math.max(...rewards);
  const updated = chances.map((p, i) => p * Math.exp(rate * (rewards[i] - best)));
  const total = updated.reduce((sum, p) => sum + p, 0);
  return updated.map((p) => p / total);
};

// The judge reconsiders all comparisons. The apprentice keeps its previous
// chances and takes one practice step per comparison with this new judge.
export const practiseReplies = (drafts, pairs) => {
  let chances = drafts.map((draft) => draft.chance);
  const rounds = [{ chances }];
  const comparisons = [];
  for (const [chosen, other] of pairs) {
    comparisons.push({ better: chosen, worse: other });
    const taste = learnTaste(comparisons);
    const rewards = drafts.map(({ clues }) => mark(taste, clues));
    for (let step = 0; step < comparisons.length; step += 1) chances = reinforce(chances, rewards, 0.6);
    rounds.push({ chances, taste, rewards });
  }
  return rounds;
};

// Lesson 27. A small rank-one LoRA experiment. The frozen table gives
// two scores (together and separate) from person, topic, cause and a bias.
// The adapter maps those four inputs to one number, then back to two.
const fixed = [[0, 1.5, 0, -0.75], [0, -1.5, 0, 0.75]];
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const together = ([a, b]) => 1 / (1 + Math.exp(b - a));
export const grouping = (file, clues) => {
  const x = [...clues, 1];
  const base = fixed.map((row) => dot(row, x));
  const narrow = file ? dot(file.down, x) : 0;
  const change = file ? file.up.map((w) => w * narrow) : [0, 0];
  const result = base.map((v, i) => v + change[i]);
  return { base, narrow, change, result, original: together(base), combined: together(result) };
};

// Both factors learn from the same error. Starting the second one at zero
// means that attaching an untrained file leaves every prediction unchanged.
// Start the narrow path with just the constant input. No clue or team
// is favoured. Supplying a previous file continues training without mutating it.
export const trainFile = (pairs, team, steps, initial) => {
  let down = initial?.down ?? [0, 0, 0, 1];
  let up = initial?.up ?? [0, 0];
  const rate = 0.4 / pairs.length;
  for (let step = 0; step < steps; step += 1) {
    const gradDown = down.map(() => 0);
    const gradUp = [0, 0];
    for (const pair of pairs) {
      const { narrow, combined } = grouping({ down, up }, pair.clues);
      const error = combined - Number(pair[team]);
      gradUp[0] += error * narrow;
      gradUp[1] -= error * narrow;
      [...pair.clues, 1].forEach((x, i) => { gradDown[i] += error * (up[0] - up[1]) * x; });
    }
    down = down.map((w, i) => w - rate * gradDown[i]);
    up = up.map((w, i) => w - rate * gradUp[i]);
  }
  return { down, up };
};

// Lesson 22. Work for one run: about six calculations per weight and piece of text, forwards and backwards together.
export const work = (weights, tokens) => 6 * weights * tokens;
