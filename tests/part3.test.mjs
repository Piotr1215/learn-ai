// How models learn from mistakes: every number and verdict comes from the calculation, and every choice has an answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stride, exam } from '../js/play/part3.js';
import { laps } from '../js/play/footprints.js';
import { fits, practiseAt, rates, stroll, trace } from '../js/play/rates.js';
import { rightOf, rules, sample } from '../js/play/hiring.js';
import { album, cameras, dive, fresh, swap } from '../js/play/reef.js';
import { chain } from '../js/lab.js';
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

test('the overfitting lesson keeps its actions on the board', () => {
  for (const state of [exam.start(), from(exam, ['test','new'])]) assert.equal(exam.draw(state).actions, '');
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

test('the same output can have exactly opposite rankings of local sensitivity', () => {
  const net={clue:2,first:3,second:0.5,target:5}, reversed={...net,first:net.second,second:net.first};
  const measure=(job,key)=>{
    const base=chain(job), moved=chain({...job,[key]:job[key]+0.01});
    return {middle:moved.middle-base.middle,change:moved.guess-base.guess};
  };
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

test('14: both optional classifiers match the reading on training and unseen mail', () => {
  const text = (p) => p.a[1] + p.b[1], used = new Set([...training, ...unseen].map(text));
  assert.ok(shift.every((p) => !used.has(text(p))));
  assert.deepEqual(['a', 'b'].map((who) => [training, unseen, shift].map((pairs) => rightOf(who, pairs))), [[8, 10, 3], [8, 5, 2]]);
  assert.deepEqual(sample.map((p) => [rules.a(p) === p.onCall, rules.b(p) === p.onCall]), [[true, true], [true, false], [false, true], [true, false]]);
});

test('both cameras fit the album, but the field photos and the edits separate their rules', () => {
  const { jade, amber } = cameras(album);
  for (const f of album) {
    assert.equal(jade(f), f.reef);
    assert.equal(amber(f), f.reef);
  }
  for (const f of [dive,fresh]) {
    assert.equal(jade(f),f.reef);
    assert.notEqual(amber(f),f.reef);
  }
  for (const i of [0,1,2]) {
    assert.equal(jade(swap(dive,i)) !== jade(dive),i === 2);
    assert.equal(amber(swap(dive,i)) !== amber(dive),i !== 2);
  }
  const retrained = cameras([...album,dive]);
  assert.equal(retrained.amber(dive),dive.reef);
  assert.notEqual(retrained.amber(fresh),fresh.reef);
  assert.equal(retrained.jade(fresh),fresh.reef);
});

test('a learner needs independent evidence before choosing, and a fresh dive after training', () => {
  const same = from(exam,['test','old']), ready = press(exam,same,['test','new']);
  assert.ok(!exam.draw(same).done);
  assert.doesNotMatch(exam.draw(ready).board,/Field tag · Cove/);
  assert.equal(press(exam,ready,['choose','jade']), ready);
  for (const who of ['jade','amber']) {
    const chosen = press(exam,ready,['field','show'],['choose',who]);
    assert.match(exam.draw(chosen).copy,who === 'jade' ? /matches the field tag/ : /chose the reef/);
    const edited = press(exam,chosen,['step','2'],['swap','2']);
    assert.equal(press(exam,edited,['teach','add']),edited);
    const more = press(exam,edited,['swap','1'],['teach','add'],['check','same']);
    assert.ok(!exam.draw(more).done);
    assert.ok(exam.draw(press(exam,more,['check','fresh'])).done);
  }
});
