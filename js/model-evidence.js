// Read-only experiments on one prediction. No recorded or guessed numbers.
import { ask, encode, label, widthOf, neuronsOf } from './shared-model.js';
import { count, learn, numbers, slopes } from './tiny.js';
import { prediction } from './model-history.js';

export const roles = {
  word: ['Word', 'Values the model starts with for each word.'],
  place: ['Position', 'Values added according to where a word occurs.'],
  ask: ['Query', 'What the word at this position looks for in earlier words.'],
  offer: ['Key', 'What an earlier word offers for that comparison.'],
  give: ['Value', 'What an earlier word can pass on when it gets attention.'],
  up: ['Into the neurons', 'How each combined clue feeds a neuron.'],
  down: ['Out of the neurons', 'How each active neuron changes the signals going to the output.'],
  say: ['Output', 'How the combined clues contribute to the score for each possible ending.']
};
export const width = (model, table) => table === 'say' ? model.words.length : table==='up'?neuronsOf(model):widthOf(model);
export const coordinate = (model, table, i) => [Math.floor(i / width(model, table)), i % width(model, table)];
export function weightName(model, table, row, col) {
  const name = i => label(model, model.words[i]);
  if (table === 'word') return `“${name(row)}”, value ${col + 1}`;
  if (table === 'say') return `Value ${row + 1} to “${name(col)}”`;
  if (table === 'place') return `Position ${row + 1}, value ${col + 1}`;
  if (table==='up') return `Input ${row+1} to neuron ${col+1}`;
  if (table==='down') return `Neuron ${row+1} to output ${col+1}`;
  return `Input ${row + 1} to output ${col + 1}`;
}
// When the vocabulary grows, row k in the output table starts at a new
// offset. The meaning of a coordinate stays fixed across every round.
export function valueAt(model, table, row, col) {
  const cols = width(model, table);
  if (row < 0 || col < 0 || col >= cols) return null;
  return model.weights[table]?.[row * cols + col] ?? null;
}
export function movements(before, after, table) {
  const weights = after.weights[table], first = before.weights[table];
  const cols = width(after,table), oldCols = width(before,table);
  if (!first) return {changed:0,added:weights.length,biggest:null,total:weights.length};
  let changed = 0, added = 0, biggest = null, max = -1;
  // No per-weight allocations. On a large model a single click compares
  // several million numbers, almost always in tables of the same shape.
  for (let i = 0; i < weights.length; i++) {
    let previous = i;
    if (cols !== oldCols) {
      if (i % cols >= oldCols) { added++; continue; }
      previous = Math.floor(i / cols)*oldCols + i%cols;
    }
    if (previous >= first.length) { added++; continue; }
    const from = first[previous], to = weights[i];
    if (to !== from) changed++;
    const difference = Math.abs(to-from);
    if (difference > max) {
      max = difference;
      biggest = { row:Math.floor(i/cols), col:i%cols, from, to };
    }
  }
  return { changed, added, biggest, total: weights.length };
}

// The score for the chosen word uses the last row that reaches the output table. Each row here is one
// term in that dot product. Softmax then compares scores for ALL words.
export function contributions(model, answer, target) {
  const column = model.words.indexOf(target);
  if (column < 0) return [];
  const n = widthOf(model);
  return Array.from({ length:n }, (_, row) => {
    const input = (answer.last ?? answer.mixed)[(answer.tokens.length - 1) * n + row];
    const weight = valueAt(model, 'say', row, column);
    return { input, weight, product: input * weight, row, column };
  });
}
// Test one connection on a copy. The probability also depends on the
// competing scores, so make the prediction again with the new weight.
export function omitWeight(model, probe) {
  const before = prediction(model, probe);
  const term = contributions(model,before,probe.target).reduce((a,b) => Math.abs(a.product)>=Math.abs(b.product) ? a : b);
  const say = model.weights.say.slice();
  say[term.row * model.words.length + term.column] = 0;
  const after = prediction({...model, weights:{...model.weights, say}},probe);
  return { before, after, term };
}
export function blocked(model, answer, position) {
  return ask(model, answer.tokens, { cut: (from, to) => from === answer.tokens.length - 1 && to === position });
}
export function chance(model, answer, target) {
  return answer?.shares[model.words.indexOf(target)] ?? null;
}
export const wrongness = p => -Math.log(p);
const biggest = (a, b) => Math.abs(a.input) >= Math.abs(b.input) ? a : b;

// Use an active input to the chosen ending. Finding it needs only the forward
// calculation. Change a single weight on two copies, never the reader's model.
export function trial(model, probe, delta = 0.01) {
  const a = prediction(model, probe);
  const { row, column, weight, input } = contributions(model, a, probe.target).reduce(biggest);
  const index = row * model.words.length + column;
  const nudge = d => {
    // Estimate the slope on both sides of the very same value, before
    // rounding a committed update to the precision of the weight table.
    const say = new Float64Array(model.weights.say);
    say[index] += d;
    const {word, target} = prediction({ ...model, weights: { ...model.weights, say } }, probe);
    return { weight: say[index], word, target, loss: wrongness(target) };
  };
  const lower = nudge(-delta), higher = nudge(delta);
  return { row, column, weight, input, index, lower, higher, total: count(model), slope: (higher.loss - lower.loss) / (2 * delta) };
}

// Show two close misses even if the original favourite only just leads.
// The two copies change one output weight. No result or direction is fixed.
export function lossPair(model, probe) {
  let gap = 0.06, x = trial(model,probe,gap);
  while (x.lower.word !== x.higher.word && gap > 0.00001) {
    gap /= 2;
    x = trial(model,probe,gap);
  }
  return x;
}

// One actual backward pass, for the same final word only. Temporaries belong
// to this calculation. A preview must not leave gradients in the next update.
export function backwards(model, probe) {
  const tokens = ask(model, probe.text).tokens;
  const ids = numbers([...tokens, probe.target], model.words);
  const slope = slopes(model);
  learn({ ...model, slope }, ids, tokens.length);
  const total = count(model);
  const changed = Object.values(slope).reduce((n, table) => n + table.reduce((sum, d) => sum + Number(d !== 0), 0), 0);
  const table = Object.fromEntries(Object.keys(slope).map(key => {
    let i = 0;
    for (let j = 1; j < slope[key].length; j++) if (Math.abs(slope[key][j]) > Math.abs(slope[key][i])) i = j;
    const [row, col] = coordinate(model, key, i);
    return [key, { row, col, weight: model.weights[key][i], slope: slope[key][i] }];
  }));
  return { total, changed, table, slope };
}
export function correction(probe, rate) {
  const tokens = encode(probe.text);
  return { id: 'correction', method: 'gradient', steps: 1, rate, rehearse: 0,
    cards: [{ words: [...tokens, probe.target], from: tokens.length }], probes: [probe] };
}
