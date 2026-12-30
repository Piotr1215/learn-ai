import test from 'node:test';
import assert from 'node:assert/strict';
import { exam, gradient, loss, meanLoss, score, step, train } from '../js/math.js';
import { shift, training, unseen } from '../js/data.js';

const zero = [0, 0, 0, 0];

test('with all weights at zero every score is a coin toss', () => {
  for (const pair of training) assert.equal(score(zero, pair.clues), 0.5);
  assert.ok(Math.abs(meanLoss(zero, training, 'onCall') - Math.LN2) < 1e-12);
});

test('the loss is small for a sure right answer and large for a sure wrong one', () => {
  const sure = [0, 0, 8, -4];
  assert.ok(loss(sure, [0, 0, 1], true) < 0.05);
  assert.ok(loss(sure, [0, 0, 1], false) > 3);
});

test('the gradient is the slope of the loss', () => {
  const w = [0.7, -1.2, 2.1, -0.4];
  const nudge = 1e-6;
  for (const team of ['onCall', 'support']) {
    gradient(w, training, team).forEach((slope, i) => {
      const up = w.map((x, j) => (j === i ? x + nudge : x));
      const down = w.map((x, j) => (j === i ? x - nudge : x));
      const measured = (meanLoss(up, training, team) - meanLoss(down, training, team)) / (2 * nudge);
      assert.ok(Math.abs(slope - measured) < 1e-6);
    });
  }
});

test('labels alone decide which clue gets heavy', () => {
  const [customer, topic, cause] = train(zero, training, 'onCall', 1, 100);
  assert.ok(cause > 4 && Math.abs(customer) < 1.5 && Math.abs(topic) < 1.5);
  const other = train(zero, training, 'support', 1, 300);
  assert.ok(other[0] > 4 && other[1] > 4 && Math.abs(other[2]) < 0.5);
});

test('a step that is too large makes the loss worse before it recovers', () => {
  const losses = [];
  let w = zero;
  for (let i = 0; i < 10; i += 1) {
    w = step(w, training, 'onCall', 10);
    losses.push(meanLoss(w, training, 'onCall'));
  }
  assert.ok(losses[1] > losses[0] && losses[2] > losses[1]);
  assert.ok(losses[9] < 0.1);
});

test('no cutoff is perfect on the unseen pairs, and each side costs something', () => {
  const w = train(zero, training, 'onCall', 1, 100);
  for (let c = 0.02; c < 1; c += 0.02) {
    const { missed, wrong } = exam(w, unseen, 'onCall', c);
    assert.ok(missed + wrong > 0);
  }
  assert.ok(exam(w, unseen, 'onCall', 0.2).wrong > 0);
  assert.ok(exam(w, unseen, 'onCall', 0.8).missed > 0);
});

test('every pair is complete, and no unseen pair was in the training', () => {
  const key = (pair) => [...pair.a, ...pair.b].join('|');
  const seen = new Set(training.map(key));
  for (const pair of [...training, ...unseen, ...shift]) {
    assert.equal(pair.clues.length, 3);
    assert.ok(pair.clues.every((x) => x >= 0 && x <= 1));
    assert.equal(pair.clues[0], pair.a[0] === pair.b[0] ? 1 : 0);
  }
  assert.ok(unseen.every((pair) => !seen.has(key(pair))));
  for (const pair of unseen) seen.add(key(pair));
  assert.ok(shift.every((pair) => !seen.has(key(pair))), 'the first shift is mail that nobody used before');
});

test('the numbers written on the page are the ones the model gives', () => {
  const round = (list) => list.map((x) => Number(x.toFixed(2)));
  const repairs = train([0, 0, 0, 0], training, 'onCall', 1, 300);
  const care = train([0, 0, 0, 0], training, 'support', 1, 300);
  assert.deepEqual(round(repairs), [-1.22, -0.48, 8.45, -3.8]);
  assert.deepEqual(round(care), [5.4, 4.95, 0.09, -7.49]);
  assert.deepEqual(round(training.slice(0, 2).flatMap((pair) => [score(repairs, pair.clues), score(care, pair.clues)])), [0.98, 0.08, 0.02, 0.92]);
  const w = train([0, 0, 0, 0], training, 'onCall', 1, 100);
  const outcome = (cutoff) => Object.values(exam(w, unseen, 'onCall', cutoff)).join();
  assert.deepEqual([0.2, 0.5, 0.58, 0.6, 0.8].map(outcome), ['0,2', '0,1', '1,1', '1,0', '2,0']);
});
