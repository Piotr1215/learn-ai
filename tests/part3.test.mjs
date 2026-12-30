// Lessons 11 to 14: every number and verdict comes from the calculation, and every choice has an answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stride, layer, blame, exam } from '../js/play/part3.js';
import { fits, practiseAt, rates, stroll, trace } from '../js/play/rates.js';
import { network, newcomer, single } from '../js/play/layers.js';
import { later, measured, net, stops } from '../js/play/backwards.js';
import { mistakes, rightOf, rules, sample } from '../js/play/hiring.js';
import { chain, chainStep, customers } from '../js/lab.js';
import { shift, training, unseen } from '../js/data.js';
import { meanLoss, train } from '../js/math.js';

const press = (play, state, ...moves) => moves.reduce((s, [name, value = '', which]) => {
  const before = structuredClone(s), next = play.act(s, name, value, which);
  assert.deepEqual(s, before, 'a state is never changed in place');
  return next;
}, state);
const from = (play, ...moves) => press(play, play.start(), ...moves);
const near = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) < by, `${a} and ${b}`);
const all = (view) => view.head + view.copy + view.board + view.hint;

const set = (which, value) => ['set', value, which];
const marks = (html, sign) => (html.match(new RegExp(sign, 'g')) ?? []).length;

test('11 to 14: nothing to press on the right', () => {
  for (const [play, stages] of [[stride, 3], [layer, 3], [blame, 4]]) for (let i = 0; i < stages; i += 1) {
    const view = play.draw(from(play, ['stage', i]));
    assert.deepEqual([view.at, view.actions, view.freeSteps], [i, '', true]);
  }
  for (const moves of [[], [['file', 'same']], Array(4).fill(['file', 'same']), [...Array(4).fill(['file', 'same']), ['hire', 'a']], [...Array(4).fill(['file', 'same']), ['hire', 'a'], ['check', 0]]]) assert.equal(exam.draw(from(exam, ...moves)).actions, '');
});

test('11: the hill shows the loss of the rate under the slider beside the example', () => {
  const at = (r) => stride.draw(from(stride, set('hill', r)));
  for (const [r, head] of [[0.1, /short steps/], [0.3, /enough/], [0.8, /enough/], [0.9, /across the bottom/], [1, /same height/], [1.1, /higher than the last/]]) {
    assert.match(at(r).head, head, String(r));
    trace(r).forEach((x, i) => near(x, 9 * (1 - 2 * r) ** (2 * i), 1e-6));
    for (const row of [`Yours ${r.toFixed(2)}`, 'Example 0.04']) assert.ok(at(r).board.includes(row));
  }
  assert.ok(!stroll(0.3).out && stroll(1.1).out);
});

test('11: the runs are real, and the second sorter needs another rate than the first', () => {
  for (const desk of ['onCall', 'support']) for (const r of [0.3, 1, 10]) for (const n of [1, 100]) near(practiseAt(r, desk)[n], meanLoss(train([0, 0, 0, 0], training, desk, r, n), training, desk));
  const good = (desk) => rates.filter((r) => fits(r, desk).low && fits(r, desk).calm);
  assert.deepEqual(good('onCall'), [0.7, 1, 1.5, 2, 3, 4, 5, 6, 8]);
  assert.deepEqual(good('support'), [2, 3, 4, 5, 6]);
  assert.equal(practiseAt(10)[3].toFixed(2), '1.19');
  const care = from(stride, ['stage', 2]);
  assert.doesNotMatch(stride.draw(care).board, /<svg/, 'the curve is not shown before the run');
  let s = press(stride, care, set('desk', rates.indexOf(1)), ['train']);
  while (s.running) { assert.ok(stride.draw(s).pulse); s = press(stride, s, ['tick']); }
  assert.match(stride.draw(s).head, /ran out of steps/);
  assert.ok(!stride.draw(s).done);
  s = press(stride, s, set('desk', rates.indexOf(10)), ['train'], ['pause'], ['finish']);
  assert.match(stride.draw(s).head, /jumped above/);
  s = press(stride, s, set('desk', rates.indexOf(3)), ['train'], ['finish']);
  assert.ok(stride.draw(s).done);
  assert.deepEqual(s.tried.map((i) => rates[i]), [1, 10, 3]);
});

test('12: no pair of numbers gets four customers right with one neuron, and the explanation waits', () => {
  for (let paper = -2; paper <= 2; paper += 1) for (let bag = -2; bag <= 2; bag += 1) {
    const ok = customers.filter((c) => single({ paper, bag }, c) === c.wrap).length;
    assert.ok(ok < 4);
    const view = layer.draw({ ...layer.start(), paper, bag });
    assert.equal(marks(view.board, '✓'), ok);
    assert.doesNotMatch(view.copy, /can only add/);
    assert.doesNotMatch(view.copy, /undefined|null/);
  }
  assert.match(layer.draw(from(layer, set('bag', 2), set('paper', 0))).copy, /can only add/);
});

test('12: the helpers make four right, and Omar needs a better clue, whatever the line is', () => {
  const four = (any, both) => customers.every((c) => network({ any, both }, c) === c.wrap);
  assert.ok(!four(1, 1) && four(1, -2) && four(1, -1) && four(2, -2));
  assert.match(layer.draw(from(layer, ['stage', 1], set('both', -2))).hint, /4 of 4/);
  const all = [newcomer, ...customers];
  for (const wiring of [{ any: 1, both: -2 }, { any: 1, both: -1 }, { any: 2, both: -2 }]) {
    for (let line = 0.5; line <= 3.5; line += 0.5) for (const cap of [2, 3]) assert.ok(!all.every((c) => network({ ...wiring, line, cap }, c) === c.wrap), `${line} ${cap}`);
    assert.ok(all.every((c) => network({ ...wiring, cap: 1 }, c) === c.wrap));
    const kept = from(layer, ['stage', 1], set('any', wiring.any), set('both', wiring.both), ['stage', 2]);
    assert.ok(!layer.draw(kept).done);
    assert.match(layer.draw(kept).copy, /your helper weights from step 2/i);
    assert.match(layer.draw(press(layer, kept, set('line', 2.5))).head, /Check the other orders/);
    assert.match(layer.draw(press(layer, kept, set('line', 2.5))).board, /Earlier orders: <b>3 of 4 right/);
    assert.ok(layer.draw(press(layer, kept, set('line', 2.5), set('line', 1.5), set('cap', 1))).done);
  }
  const imperfect = from(layer, ['stage', 1], set('any', -2), set('both', 2), ['stage', 2]);
  const view = layer.draw(imperfect);
  assert.deepEqual([imperfect.any, imperfect.both], [-2, 2]);
  assert.match(view.copy, /−2 for “At least one\?” and 2 for “Both\?”/);
  assert.match(view.copy, /return to step 2/);
  for (const [index, order] of [newcomer, ...customers].entries()) {
    const expected = network({ any: -2, both: 2, cap: 3, line: 1.5 }, order) ? 'Start' : 'Do not start';
    const tile = view.board.split('class="slip"')[index + 1];
    assert.ok(tile.includes(expected), `order ${index} uses the learner's weights`);
  }
  const back = press(layer, imperfect, ['stage', 1], set('any', 1), set('both', -2), ['stage', 2]);
  assert.deepEqual([back.any, back.both], [1, -2]);
  assert.ok(layer.draw(press(layer, back, set('cap', 1))).done);
  assert.match(layer.draw(layer.start()).board, /Start wrapping only if one method is marked/);
  assert.match(layer.draw(back).board, /Omar ordered two gifts, both in paper/);
});

test('13: worked backpropagation agrees with small independent nudges', () => {
  const { share } = chain(net);
  assert.deepEqual(stops.map(({ value }) => value), [-24, -2, -4]);
  for (const { from: right, right: by, value } of stops) near(share[right] * by, value);
  near(measured('first'), share.first * 0.01, 0.001);
  near(measured('second'), share.second * 0.01, 0.004);
  const view = blame.draw(from(blame, ['stage', 1]));
  assert.match(view.board, /−4 × 6/);
  assert.match(view.board, /−4 × 0\.5/);
  assert.match(view.board, /−2 × 2/);
  assert.match(view.board, /−24/);
  assert.match(view.copy, /close rather than exact/);
  assert.match(view.copy, /<b>backpropagation<\/b>/);
  assert.doesNotMatch(view.board, /<input/);
});

test('13: both estimates update the actual weights and loss', () => {
  const both = blame.draw(from(blame, set('first', 0.05), set('second', 0.05)));
  assert.ok(both.head.includes(chain({ ...net, first: 3.05, second: 0.55 }).loss.toFixed(2)));
  const at = (r) => blame.draw(from(blame, ['stage', 2], set('rate', r)));
  assert.match(at(0).board, /Loss 4\.00 \(rounded\)/);
  assert.doesNotMatch(at(0).board, /loss rose/);
  assert.match(blame.draw(from(blame, set('first', 0.06), set('second', -0.01))).head, /rounds to 4\.00/);
  assert.match(at(0.01).head, /4 to 0\.25/);
  assert.match(at(0.01).board, /\+0\.04[\s\S]*\+0\.24/);
  assert.match(at(-0.01).head, /went up/);
  assert.match(at(0.02).head, /past 5/);
  const { share } = chain(later);
  assert.deepEqual([share.guess, share.second, share.first], [4, 8, 12]);
  const fresh = from(blame, ['stage', 3]);
  assert.ok(!blame.draw(fresh).done);
  const bad = press(blame, fresh, set('againRate', -0.01));
  assert.match(blame.draw(bad).head, /loss rose/);
  const good = press(blame, bad, set('againRate', 0.01));
  const result = blame.draw(good);
  assert.ok(result.done && result.head.includes(chain(chainStep(later, 0.01)).loss.toFixed(2)));
  assert.match(result.board, /−0\.12[\s\S]*−0\.08/);
  assert.equal(press(blame, good, ['stage', 0], ['stage', 3]).againRate, 0.01);
  assert.equal(fresh.againRate, 0);
});

test('14: the learner sorts first, then sees both copies, and the first shift is other mail', () => {
  const text = (p) => p.a[1] + p.b[1], used = new Set([...training, ...unseen].map(text));
  assert.ok(shift.every((p) => !used.has(text(p))));
  assert.deepEqual(['a', 'b'].map((who) => [training, unseen, shift].map((pairs) => rightOf(who, pairs))), [[8, 10, 3], [8, 5, 2]]);
  assert.deepEqual(sample.map((p) => [rules.a(p) === p.onCall, rules.b(p) === p.onCall]), [[true, true], [true, false], [false, true], [true, false]]);
  let s = from(exam);
  for (const pair of sample) {
    assert.ok(!exam.draw(s).board.includes(pair.why), 'the cause stays hidden until the pair is sorted');
    s = press(exam, s, ['file', 'same']);
    assert.ok(exam.draw(s).board.includes(pair.why));
    assert.match(exam.draw(s).board, pair.onCall ? /You <span class="yes">/ : /You <span class="no">/);
  }
  assert.equal(s.at, 1);
});

test('14: both copies answer the first shift, and the verdict follows from what was read', () => {
  for (const hired of ['a', 'b']) {
    const working = from(exam, ...Array(4).fill(['file', 'different']), ['hire', hired]), before = exam.draw(working);
    assert.doesNotMatch(before.board, /✓|✗/);
    for (const p of shift) assert.ok(!before.board.includes(p.why));
    shift.forEach((p, i) => {
      const view = exam.draw(press(exam, working, ['check', i]));
      assert.ok(view.done);
      assert.equal(/You caught/.test(view.head), rules[hired](p) !== p.onCall);
      assert.equal(marks(view.board, '✗'), 2 * shift.length - rightOf('a', shift) - rightOf('b', shift));
      for (const i of mistakes(hired, shift)) assert.ok(view.copy.includes(shift[i].name));
    });
  }
});

test('11 and 14 name what the simulation calculates and reveals', () => {
  const care = stride.draw(from(stride, ['stage', 2]));
  assert.match(care.copy, /calculates all 100 steps and plays them back/);
  assert.match(care.board, /Start the replay/);
  const firstShift = from(exam, ...Array(4).fill(['file', 'different']), ['hire', 'a'], ['check', 0]);
  const result = exam.draw(firstShift);
  assert.match(result.copy, /invented, labelled cases/);
  assert.match(result.copy, /reveals all four outcomes/);
});
