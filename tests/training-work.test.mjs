import test from 'node:test';
import assert from 'node:assert/strict';
import { neuron, loss, descent, stride, layer, blame, exam } from '../js/play/part3.js';

const view = (play, state) => play.draw(state, {});
const path = (play, state) => {
  const result = view(play, state);
  assert.ok(Array.isArray(result.path));
  assert.ok(Number.isInteger(result.at) && result.at >= 0 && result.at < result.path.length);
  return result;
};

const playSteps = (play, s, ...moves) => moves.reduce((x, [name, value]) => {
  const snapshot = structuredClone(x);
  const out = play.act(x, name, value);
  assert.deepEqual(x, snapshot);
  return out;
}, s);

test('8: changing just the learner labels reverses the weight and both test predictions', async () => {
  const { trainClue } = await import('../js/play/predictions.js');
  const { training } = await import('../js/data.js');
  const { train } = await import('../js/math.js');
  const w = trainClue([true,false], 2, 60);
  assert.deepEqual(w,train([0,0,0,0], training.slice(0,2).map(p=>({...p,clues:[0,0,p.clues[2]]})),'onCall',1,60));
  assert.ok(w[2] > 4 && w[3] < 0);
  assert.ok(Math.abs(w[2] + trainClue([false,true],2,60)[2]) < 1e-10);
  const run = (a,b,k) => playSteps(neuron, neuron.start(), ['file',a], ['file',b], ['signal',k], ['teach'], ['finish'], ['test']);
  const normal = run('same','different',2);
  assert.match(path(neuron,normal).head,/2 of 2/);
  assert.match(path(neuron,run('different','same',2)).head,/0 of 2/);
  assert.match(path(neuron,run('same','different',0)).head,/1 of 2/);
  assert.equal(path(neuron,normal).done,true);
  for (const a of ['same','different']) for (const b of ['same','different']) for (const k of [0,1,2]) {
    const s = run(a,b,k);
    assert.ok(path(neuron,s).done);
    assert.deepEqual(s.labels,[a==='same',b==='same']);
  }
});

test('9: a costly mistake shows its real price and reducing confidence changes loss without flipping the verdict', () => {
  let s = loss.start();
  for (const p of [90,90,90]) s=playSteps(loss,s,['set',p],['send']);
  assert.match(path(loss,s).board,/2\.30/);
  s=playSteps(loss,s,['inspect',1]);
  assert.match(path(loss,s).head,/58 confident/);
  assert.equal(path(loss,s).actions,'');
  const before = s.bills;
  s=playSteps(loss,s,['set',60]);
  assert.match(path(loss,s).board,/0\.92/);
  assert.match(path(loss,s).copy,/Still one mistake/);
  assert.deepEqual(s.bills,before);
  s=playSteps(loss,s,['revise'],['set',10],['replace']);
  assert.equal(path(loss,s).done,true);
  assert.match(path(loss,s).board,/0\.84 → 0\.11/);
  assert.deepEqual(s.bills,before,'the original decisions remain available');
});

test('10: the first probe changes both walks, then each local gradient controls the next step', async () => {
  const { walkHill } = await import('../js/play/gradient.js');
  const { hillSlope, hillLoss } = await import('../js/draw.js');
  for(const [side,x] of [['left',.5],['right',1.5]]) {
    const fixed=walkHill(x,'fixed',10), live=walkHill(x,'slope',10);
    assert.equal(fixed[1],live[1]);
    assert.ok(hillLoss(fixed.at(-1)) > .2 && hillLoss(live.at(-1)) < .001);
    for(let i=1;i<live.length;i++) assert.equal(live[i],live[i-1]-.2*hillSlope(live[i-1]));
    let s=playSteps(descent,descent.start(),['direction',side],['route','fixed'],['finish'],['route','slope']);
    assert.equal(s.probe,x);
    assert.ok(path(descent,s).pulse);
    while(s.running) s=descent.act(s,'tick');
    assert.equal(s.n,10);
    assert.ok(!path(descent,s).pulse);
    s=playSteps(descent,s,['apply'],['train'],['finish'],['test',0]);
    assert.ok(path(descent,s).done);
    assert.match(path(descent,s).board,/Matches the team/);
    assert.match(path(descent,descent.act(s,'test',1)).board,/Matches the team/);
  }
});

test('11: success needs both a delivery and an overshoot at the same starting point', () => {
  let s = stride.start();
  assert.equal(path(stride, s).actions, '');
  s = stride.act(s, 'set', 0.5);
  s = stride.act(s, 'save', '');
  s = stride.act(s, 'set', 1.25);
  assert.match(path(stride, s).actions, /data-act="deploy"/);
  assert.ok(!view(stride, stride.act(s, 'deploy', '1.25')).done);
  assert.ok(view(stride, stride.act(s, 'deploy', '0.5')).done);
});

test('12: the failing customer motivates the two-helper decision', () => {
  let s = layer.start();
  s = layer.act(s, 'set', 1);
  assert.match(path(layer, s).board, /✗/);
  s = layer.act(s, 'two', '');
  s = layer.act(s, 'last', 'plus');
  assert.match(layer.tell(s), /3 of 4 right/);
  s = layer.act(s, 'last', 'minus');
  assert.equal(view(layer, s).done, true);
  assert.match(layer.tell(s), /4 of 4 right/);
});

test('13: traced correction changes weights before a fresh error is measured', () => {
  let s = blame.start();
  s = blame.act(s, 'push', 'first'); s = blame.act(s, 'say', 'further');
  s = blame.act(s, 'back', ''); s = blame.act(s, 'share', 'half');
  assert.match(blame.draw(s).copy, /another way/);
  s = blame.act(s, 'share', 'second');
  assert.equal(view(blame, s).done, true);
  assert.match(path(blame, s).copy, /New loss.*0\.25/);
});

test('14: hire choice is followed by a blind error inspection', () => {
  let s = exam.start();
  s = exam.act(s, 'ask', 1); s = exam.act(s, 'all', ''); s = exam.act(s, 'hire', 'a');
  assert.match(path(exam, s).actions, /data-act="inspect"/);
  assert.match(path(exam, s).actions, /data-value="different"/);
  s = exam.act(s, 'inspect', 'different');
  assert.equal(view(exam, s).done, true);
  assert.match(view(exam, s).board, /Repair team/);
});

test('14: the weaker hire still reveals its first unseen mistake', () => {
  let s = exam.start(); s = exam.act(s, 'ask', 1); s = exam.act(s, 'all', ''); s = exam.act(s, 'hire', 'b');
  assert.match(path(exam, s).actions, /data-value="different"/);
  s = exam.act(s, 'inspect', 'different');
  assert.equal(view(exam, s).done, true);
  assert.match(view(exam, s).board, /Repair team/);
});
