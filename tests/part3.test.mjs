// Lessons 11 to 14: every number and verdict comes from the calculation, and every choice has an answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stride, layer, blame, exam } from '../js/play/part3.js';
import { laps } from '../js/play/footprints.js';
import { fits, practiseAt, rates, stroll, trace } from '../js/play/rates.js';
import { network, newcomer, single } from '../js/play/layers.js';
import { measure, net, reversed } from '../js/play/backwards.js';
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
  for (const [play, stages] of [[layer, 3]]) for (let i = 0; i < stages; i += 1) {
    const view = play.draw(from(play, ['stage', i]));
    assert.deepEqual([view.at, view.actions, view.freeSteps], [i, '', true]);
  }
  for (const moves of [[], [['file', 'same']], Array(4).fill(['file', 'same']), [...Array(4).fill(['file', 'same']), ['hire', 'a']], [...Array(4).fill(['file', 'same']), ['hire', 'a'], ['check', 0]]]) assert.equal(exam.draw(from(exam, ...moves)).actions, '');
});

test('11: the optional quadratic example has the exact expected losses', () => {
  for (const r of [0.1, 0.3, 0.8, 0.9, 1, 1.1])
    trace(r).forEach((x, i) => near(x, 9 * (1 - 2 * r) ** (2 * i), 1e-6));
  assert.ok(!stroll(0.3).out && stroll(1.1).out);
});

test('11: no leap without two predictions, with feedback for each combination', () => {
  for (const cat of ['purring','barking']) for (const dog of ['purring','barking']) {
    const s = from(stride, ['cat',cat]);
    assert.equal(press(stride, s, ['step','leap']), s);
    const v = stride.draw(press(stride, s, ['dog',dog], ['step','leap']));
    assert.match(v.copy,/After the leap both are purring/);
    assert.ok(v.copy.includes(cat === dog ? 'both '+cat : `the cat ${cat} and the dog ${dog}`));
    assert.equal(v.actions,'');
  }
});

test('11: the animals and trails follow every real prediction on the same examples', () => {
  for (const [id,words,loss] of [['walk','bb bb pb pb pb','0.49'],['leap','bb pp bb pp bb','1.13'],['tiptoe','bb bb bb bb bb','1.13']]) {
    const run = laps[id];
    assert.deepEqual(run[0], laps.walk[0]);
    assert.equal(run.map(({lines})=>lines.map(l=>l.guess[0]).join('')).join(' '), words);
    assert.equal(run.at(-1).average.toFixed(2),loss);
    for(const frame of run) for(const line of frame.lines)
      assert.equal(line.guess,line.chance > 0.5 ? 'purring' : 'barking');
  }
});

test('11: replay and timed steps agree, and only a stable pair can be kept', () => {
  const leap = from(stride, ['cat','purring'], ['dog','barking'], ['step','leap'], ['play','resume']);
  const pause = press(stride, leap, ['play','pause']);
  assert.equal(press(stride,pause,['tick']),pause);
  assert.deepEqual(press(stride,pause,['play','resume'],['tick'],['tick'],['tick']), press(stride,leap,['play','finish']));
  const begin = press(stride,leap,['play','finish'],['step','coach']);
  assert.equal(press(stride,begin,['keep','walk']),begin);
  for (const [a,b] of [['walk','tiptoe'],['tiptoe','walk']]) {
    const s = press(stride,begin,['run',a],['play','finish'],['run',b],['tick'],['tick'],['tick']);
    assert.equal(s.running,false);
    for (const x of ['leap','tiptoe']) {
      const wrong = press(stride,s,['keep',x]);
      assert.equal(stride.draw(wrong).done,false);
      assert.equal(stride.draw(press(stride,wrong,['keep','walk'])).done,true);
    }
  }
});

test('11: the runs are real, and the second sorter needs another rate than the first', () => {
  for (const desk of ['onCall', 'support']) for (const r of [0.3, 1, 10]) for (const n of [1, 100]) near(practiseAt(r, desk)[n], meanLoss(train([0, 0, 0, 0], training, desk, r, n), training, desk));
  const good = (desk) => rates.filter((r) => fits(r, desk).low && fits(r, desk).calm);
  assert.deepEqual(good('onCall'), [0.7, 1, 1.5, 2, 3, 4, 5, 6, 8]);
  assert.deepEqual(good('support'), [2, 3, 4, 5, 6]);
  assert.equal(practiseAt(10)[3].toFixed(2), '1.19');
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

test('the same output can have exactly opposite rankings of local sensitivity', () => {
  const x = chain(net), y = chain(reversed);
  assert.equal(x.guess, y.guess);
  assert.equal(x.loss, y.loss);
  assert.deepEqual(x.sensitivity, { guess: -4, first: -4, middle: -2, second: -24 });
  assert.deepEqual(y.sensitivity, { guess: -4, first: -24, middle: -12, second: -4 });
  near(measure(net,'first').middle, .02);
  near(measure(net,'first').change, .01);
  near(measure(net,'second').change, .06);
  for (const job of [net,reversed]) for (const key of ['first','second']) {
    const { change } = measure(job,key);
    near(change * chain(job).sensitivity.guess / .01, chain(job).sensitivity[key]);
    const centred = (chain({...job,[key]:job[key]+.001}).loss - chain({...job,[key]:job[key]-.001}).loss) / .002;
    near(centred, chain(job).sensitivity[key]);
  }
});

test('explain the unequal changes before the chain rule, and update separately from backpropagation', () => {
  const first = blame.start();
  assert.doesNotMatch(all(blame.draw(first)),/six times|chain rule/);
  const bet = press(blame,first,['bet','same']);
  assert.match(all(blame.draw(bet)),/six times/);
  assert.doesNotMatch(all(blame.draw(bet)),/chain rule/);
  for (const why of ['last','size']) {
    const traced = press(blame,bet,['why',why],['trace','loss']);
    const view = blame.draw(traced);
    assert.match(view.board,/−4<\/mark> × 6/);
    assert.match(view.board,/−4<\/mark> × 0\.5/);
    assert.match(view.board,/−2 × 2/);
    assert.match(view.board,/−24/);
    assert.equal(traced.applied,false);
    const changed = press(blame,traced,['apply','step']);
    const updated = chain(chainStep(net,.01));
    assert.match(blame.draw(changed).copy,/0.04.*0.24/);
    assert.ok(blame.draw(changed).head.includes(String(Number(updated.guess.toFixed(2)))));
    const fresh = press(blame,changed,['reverse','test']);
    assert.equal(blame.draw(fresh).done,false);
    for (const who of ['first','second','same']) {
      const shown = blame.draw(press(blame,fresh,['swap',who]));
      assert.ok(shown.done);
      assert.match(shown.head,/A has the larger/);
    }
  }
  assert.equal(chain({...net,clue:0}).sensitivity.first,0);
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

test('14 names what the simulation calculates and reveals', () => {
  const firstShift = from(exam, ...Array(4).fill(['file', 'different']), ['hire', 'a'], ['check', 0]);
  const result = exam.draw(firstShift);
  assert.match(result.copy, /invented, labelled cases/);
  assert.match(result.copy, /reveals all four outcomes/);
});
