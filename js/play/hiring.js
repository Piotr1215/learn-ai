// The text example in the optional reading compares a neuron with a nearest match.
import { training, unseen } from '../data.js';
import { score, train } from '../math.js';

export const trained = train([0, 0, 0, 0], training, 'onCall', 1, 100);
// The second classifier returns the label of the most similar training pair.
const wordsOf = (pair) => new Set(`${pair.a[1]} ${pair.b[1]} ${pair.a[0]} ${pair.b[0]}`.toLowerCase().match(/[a-z’]+/g));
export const recall = (pair) => {
  const asked = wordsOf(pair);
  const alike = (other) => { const known = wordsOf(other); const both = [...asked].filter((w) => known.has(w)).length; return both / (asked.size + known.size - both); };
  return training.reduce((best, other) => (alike(other) > alike(best) ? other : best));
};
export const rules = { a: (pair) => score(trained, pair.clues) >= 0.5, b: (pair) => recall(pair).onCall };
export const rightOf = (who, pairs) => pairs.filter((p) => rules[who](p) === p.onCall).length;
export const sample = [unseen[5], unseen[4], unseen[8], unseen[7]];
