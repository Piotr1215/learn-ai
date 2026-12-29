// The whole model: one weight per clue and one standing weight, the start.
// Weights are [customer, topic, cause, start]. A clue is a number from 0 to 1.

export const sum = (w, clues) => w[3] + clues.reduce((total, x, i) => total + w[i] * x, 0);

export const score = (w, clues) => 1 / (1 + Math.exp(-sum(w, clues)));

// The penalty for one answer: -ln of the chance the right answer got.
export const loss = (w, clues, same) => {
  const p = score(w, clues);
  return -Math.log(Math.max(same ? p : 1 - p, 1e-9));
};

export const meanLoss = (w, pairs, team) =>
  pairs.reduce((total, pair) => total + loss(w, pair.clues, pair[team]), 0) / pairs.length;

// For every weight: how the loss changes when that weight gets a little larger.
export const gradient = (w, pairs, team) => {
  const g = [0, 0, 0, 0];
  for (const pair of pairs) {
    const error = score(w, pair.clues) - (pair[team] ? 1 : 0);
    [...pair.clues, 1].forEach((x, i) => { g[i] += (error * x) / pairs.length; });
  }
  return g;
};

export const step = (w, pairs, team, size) => {
  const g = gradient(w, pairs, team);
  return w.map((x, i) => x - size * g[i]);
};

export const train = (w, pairs, team, size, steps) => {
  for (let i = 0; i < steps; i += 1) w = step(w, pairs, team, size);
  return w;
};

// A pair is joined when its score reaches the cutoff.
export const exam = (w, pairs, team, cutoff) => {
  const joined = pairs.map((pair) => score(w, pair.clues) >= cutoff);
  return {
    missed: pairs.filter((pair, i) => pair[team] && !joined[i]).length,
    wrong: pairs.filter((pair, i) => !pair[team] && joined[i]).length,
  };
};
