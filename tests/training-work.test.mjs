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

test('one sentence is not enough to distinguish a shared habit from an exception', async () => {
  const { catLesson, retry, shared, newStep } = await import('../js/play/gradient.js');
  const { endings } = await import('../js/data.js');
  const { gradient } = await import('../js/math.js');
  const [before, after] = catLesson();
  assert.deepEqual(before.lines.map(x => x.guess), ['barking','barking']);
  assert.deepEqual(after.lines.map(x => x.guess), ['purring','purring']);
  assert.deepEqual(after.lines.map(x => Math.round(x.chance*100)), [86,80]);
  assert.equal(after.average.toFixed(2), '0.88');
  assert.equal(retry('both').average.toFixed(2), '0.54');
  const slope = gradient(after.weights, endings, 'purr')[2];
  assert.ok(shared(-.7) < shared(0) && shared(.7) > shared(0));
  assert.ok(Math.abs((shared(.00001)-shared(-.00001))/.00002-slope)<1e-8);
  assert.deepEqual(retry('dog').lines.map(x => x.guess), ['barking','barking']);
  assert.deepEqual(retry('cat').lines.map(x => x.guess), ['purring','purring']);
  assert.deepEqual(retry('both').lines.map(x => x.guess), ['purring','barking']);
  assert.deepEqual(newStep(), [.25,-.25,0,0]);
});

test('the learner must test the untouched line, move downhill and apply the idea to new animals', () => {
  const cat = playSteps(descent,descent.start(),['test','cat']);
  assert.match(path(descent,cat).head,/Both explanations/);
  assert.equal(descent.act(cat,'step','slope'),cat);
  const tilt = playSteps(descent,cat,['test','dog'],['step','slope']);
  for (const move of ['stay','purr']) {
    const tried = descent.act(tilt,'tilt',move);
    assert.equal(descent.act(tried,'step','batch'),tried);
    assert.match(path(descent,tried).board,/loss-slice/);
  }
  const both = playSteps(descent,tilt,['tilt','bark'],['step','batch'],['batch','dog'],['batch','both'],['step','new']);
  assert.equal(path(descent,both).done,false);
  assert.ok(!path(descent,descent.act(both,'flat','stuck')).done);
  assert.ok(path(descent,descent.act(both,'flat','animal')).done);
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
