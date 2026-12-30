import test from 'node:test';
import assert from 'node:assert/strict';
import { neuron, loss, descent } from '../js/play/part3.js';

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

test('5: labels and clue change live held-out predictions without mutating state', async () => {
  const { trainClue } = await import('../js/play/predictions.js');
  const { score } = await import('../js/math.js');
  const { unseen } = await import('../js/data.js');
  let s = playSteps(neuron, neuron.start(), ['label','0:one'], ['label','1:two'], ['set',60]);
  s = neuron.act(s,'set',60,'steps');
  assert.ok(path(neuron,s).done);
  assert.equal(path(neuron,s).actions,'');
  const before = score(trainClue(s.labels,s.clue,s.steps),unseen[6].clues);
  const changed = playSteps(neuron,s,['label','0:two']);
  const after = score(trainClue(changed.labels,changed.clue,changed.steps),unseen[6].clues);
  assert.notEqual(before,after);
  assert.notEqual(path(neuron,s).board,path(neuron,changed).board);
  assert.equal(neuron.act(changed,'label','0:one').labels[0],true);
});

test('a count of winners misses both a gain on the cat and a loss on the dog', async () => {
  const { rehearse } = await import('../js/lab.js');
  const [a, b] = rehearse();
  assert.deepEqual(a.lines.map(x => x.guess), b.lines.map(x => x.guess));
  assert.ok(a.lines[0].loss > b.lines[0].loss && a.lines[1].loss < b.lines[1].loss);
  assert.deepEqual([a,b].map(r => r.average.toFixed(2)), ['1.20','0.66']);
  const start = loss.start();
  assert.doesNotMatch(path(loss,start).board, /word-share|%|type="range"/);
  for (const pick of ['tie','before','after']) {
    const choose = playSteps(loss,start,['pick',pick]);
    const bad = playSteps(loss,choose,['rule','top']);
    assert.match(path(loss,bad).head, /Both still fail/);
    assert.equal(loss.act(bad,'test','dog'),bad);
    const fresh = playSteps(loss,bad,['rule','support'],['test','dog']);
    assert.doesNotMatch(path(loss,fresh).board,/word-share/);
    for (const guess of ['tie','before','after']) {
      const shown = path(loss,playSteps(loss,fresh,['dog',guess]));
      assert.match(shown.board,/less surprising.*more surprising/);
      assert.match(shown.copy,/Average loss fell/);
      assert.ok(shown.done);
    }
  }
});

test('7: both walks start together and each slope updates the actual weights', async () => {
  const { walkHill } = await import('../js/play/gradient.js');
  const { hillSlope, hillLoss } = await import('../js/draw.js');
  for(const x of [.5,1.5]) {
    const fixed=walkHill(x,'fixed',10), live=walkHill(x,'slope',10);
    assert.equal(fixed[1],live[1]);
    assert.ok(hillLoss(fixed.at(-1)) > .2 && hillLoss(live.at(-1)) < .001);
    for(let i=1;i<live.length;i++) assert.equal(live[i],live[i-1]-.2*hillSlope(live[i-1]));
  }
  let s=descent.act(descent.start(),'set',1.5,'probe');
  s=descent.act(s,'set',10,'walk');
  s=descent.act(s,'stage','1');
  const before=path(descent,s).board;
  s=descent.act(s,'set',100,'train');
  assert.notEqual(path(descent,s).board,before);
  assert.match(path(descent,s).board,/Fresh messages/);
  assert.ok(path(descent,s).done);
  assert.equal(path(descent,s).actions,'');
});

test('grouping messages marks the evidence without changing the learner’s label', () => {
  const start = neuron.start();
  assert.doesNotMatch(view(neuron, start).board, /<mark>/);
  const same = playSteps(neuron, start, ['label', '0:one']);
  const grouped = view(neuron, same).board;
  assert.match(grouped, /class="pair grouped"/);
  assert.match(grouped, /<mark>expired yesterday<\/mark>/);
  assert.match(grouped, /<mark>past its end date<\/mark>/);
  assert.match(grouped, /Matches the team/);
  const split = playSteps(neuron, same, ['label', '0:two']);
  assert.match(view(neuron, split).board, /class="pair separated"/);
  assert.match(view(neuron, split).board, /The team disagrees/);
  assert.deepEqual(split.labels, [false, null]);
});
