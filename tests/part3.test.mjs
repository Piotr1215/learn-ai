// Lessons 11 to 14: every number and verdict comes from the calculation, and every choice has an answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stride, layer, blame, exam } from '../js/play/part3.js';
import { laps } from '../js/play/footprints.js';
import { fits, practiseAt, rates, stroll, trace } from '../js/play/rates.js';
import { network, newcomer, single, pass } from '../js/play/layers.js';
import { measure, net, reversed } from '../js/play/backwards.js';
import { rightOf, rules, sample } from '../js/play/hiring.js';
import { album, cameras, dive, fresh, swap } from '../js/play/reef.js';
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

test('the layers and overfitting lessons keep actions on the board', () => {
  for (const [activity, first] of [[layer, ['punch','1']], [exam,['test','new']]]) {
    for (const state of [activity.start(),from(activity,first)]) assert.equal(activity.draw(state).actions,'');
  }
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

test('12: no single straight threshold separates the diagonal tags, with or without a bias', () => {
  for (let paper = -2; paper <= 2; paper++) for (let bag = -2; bag <= 2; bag++) {
    for (let bias = -3; bias <= 3; bias += .5) assert.ok(customers.some(c => single({paper,bag,bias},c) !== c.wrap));
  }
  for (const i of customers.keys()) {
    assert.deepEqual(customers.map(c => pass(i, c)), customers.map((_,j) => i !== j));
  }
});

test('12: either order of the cuts exposes the crossing, and the final veto has a visible effect', () => {
  const view = s => layer.draw(s);
  for (const i of [0,3]) {
    const start = from(layer, ['punch', String(i)]);
    assert.deepEqual(start.ready, []);
    assert.equal(press(layer, start, ['step','1']), start);
    const tags = press(layer,start,['punch','1'],['punch','2'],['step','1'],['corner',String(i)]);
    assert.match(view(tags).board,/Wrap · error/);
    assert.equal(press(layer,tags,['cross','join']), tags);
    const crossed = press(layer,tags,['corner',String(3-i)],['cross','join']);
    assert.match(view(crossed).board,/thread wait/);
    const paired = press(layer,crossed,['step','2'],['wire','go']);
    assert.match(view(paired).board,/Wrap · error/);
    const ready = press(layer,paired,['wire','stop']);
    assert.doesNotMatch(view(ready).board,/· error/);
    const second = press(layer,ready,['step','3'],['repair','more']);
    assert.ok(!view(second).done);
    assert.match(view(second).board,/Two methods slipped through/);
    assert.ok(view(press(layer,second,['repair','presence'])).done);
  }
});

test('12: counting presence fixes both paper requests without admitting two different methods', () => {
  const all = [...customers,newcomer];
  for (const wiring of [{any:1,both:-2},{any:1,both:-1},{any:2,both:-2}]) {
    assert.ok(customers.every(c => network(wiring,c) === c.wrap));
    for (let line=.5;line<=3.5;line+=.5) for (const cap of [2,3])
      assert.ok(all.some(c => network({...wiring,line,cap},c) !== c.wrap));
    assert.ok(all.every(c => network({...wiring,cap:1},c) === c.wrap));
  }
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
    assert.equal(blame.act(traced,'apply','step'),traced);
    assert.equal(blame.act(traced,'send',''),traced);
    assert.doesNotMatch(all(blame.draw(traced)),/One signal does two jobs/);
    const explanations = new Set(['half','whole','double'].map(path => {
      const shown = blame.draw(press(blame,traced,['send',path]));
      assert.match(shown.board,/Effect at A/);
      assert.match(shown.board,/Effect at B/);
      assert.match(shown.hint,/no weights changed/);
      return shown.copy;
    }));
    assert.equal(explanations.size,3);
    const sent = press(blame,traced,['send','half']);
    const view = blame.draw(sent);
    assert.match(view.board,/−4<\/mark> × 6/);
    assert.match(view.board,/−4<\/mark> × 0\.5/);
    assert.match(view.board,/−2 × 2/);
    assert.match(view.board,/−24/);
    assert.equal(traced.applied,false);
    const changed = press(blame,sent,['apply','step']);
    const updated = chain(chainStep(net,.01));
    assert.match(blame.draw(changed).board,/0.04.*0.24/);
    assert.ok(blame.draw(changed).board.includes(String(Number(updated.guess.toFixed(2)))));
    assert.match(blame.draw(changed).board,/Before/);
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
