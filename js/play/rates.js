// Extra calculations used by the lesson reading and the Python comparison.
import { training } from '../data.js';
import { hillLoss, hillSlope } from '../draw.js';
import { meanLoss, step } from '../math.js';
export { stride } from './footprints.js';

const from = 1;
const steps = 5;
const practice = 100;
const goal = 0.1;
export const rates = [0.05, 0.1, 0.2, 0.3, 0.5, 0.7, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 15];
// Five steps from the left side of the valley. Whoever leaves the picture is drawn at its edge.
export const stroll = (size) => {
  const walk = [from];
  while (walk.length <= steps) {
    const next = walk.at(-1) - size * hillSlope(walk.at(-1));
    if (Math.abs(next - 4) > 3.99) return { walk: [...walk, next < 4 ? 0 : 8], out: true };
    walk.push(next);
  }
  return { walk, out: false };
};
// The loss after each step, also where the picture has ended.
export const trace = (size) => {
  const seen = [];
  for (let w = from; seen.length <= steps; w -= size * hillSlope(w)) seen.push(hillLoss(w));
  return seen;
};
// The same rule on four weights, and the average loss on the eight practice pairs after each step.
const runs = new Map();
export const practiseAt = (size, desk = 'onCall') => {
  const key = desk + size;
  if (!runs.has(key)) {
    let w = [0, 0, 0, 0];
    const seen = [meanLoss(w, training, desk)];
    while (seen.length <= practice) { w = step(w, training, desk, size); seen.push(meanLoss(w, training, desk)); }
    runs.set(key, seen);
  }
  return runs.get(key);
};
export const fits = (size, desk) => { const seen = practiseAt(size, desk); return { low: seen.at(-1) < goal, calm: Math.max(...seen) <= seen[0] }; };
