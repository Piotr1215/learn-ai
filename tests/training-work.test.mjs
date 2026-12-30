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

test('an identical clue cannot separate two reports, even with other labels', async () => {
  const { weigh } = await import('../js/play/predictions.js');
  const board = (a,b) => playSteps(neuron, neuron.start(),
    ['label','0:'+a],['step','next'],['label','1:'+b],['step','train']);
  for (const a of ['one','two']) for (const b of ['one','two']) {
    const s = board(a,b);
    const wrong = playSteps(neuron,s,['pin','0'],['pin','1']);
    assert.equal(neuron.act(wrong,'step','balance'),wrong);
    const shown = playSteps(neuron,s,['pin','2'],['pin','0'],['step','balance']);
    assert.equal(shown.at,3);
    const [x,y] = weigh(shown.labels,0);
    assert.deepEqual([x.same,x.bias,x.push],[y.same,y.bias,y.push]);
    assert.notEqual(x.want,y.want);
    let trial = playSteps(neuron,shown,['clue','2'],['lift','lift']);
    assert.equal(path(neuron,trial).done,false);
    trial = neuron.act(trial,'lift','restore');
    assert.equal(path(neuron,trial).done,a==='one' && b==='two');
    const fixed = neuron.act(trial,'fix','team');
    assert.ok(path(neuron,fixed).done);
    assert.equal(path(neuron,fixed).actions,'');
    assert.deepEqual(fixed.labels,[a==='one',b==='one']);
  }
  assert.notEqual(weigh([true,false],2)[0].same,weigh([false,true],2)[0].same);
  assert.deepEqual(weigh([true,false],2,true).map(x=>x.push),[0,0]);
  assert.deepEqual(weigh([true,false],2).map(x=>x.same),[true,false]);
  assert.deepEqual(weigh([true,false],1).map(x=>x.same),[true,true]);
});

test('a count of winners misses both a gain on the cat and a loss on the dog', async () => {
  const { rehearse } = await import('../js/lab.js');
  const [a, b] = rehearse();
  assert.deepEqual(a.lines.map(x => x.guess), b.lines.map(x => x.guess));
  assert.ok(a.lines[0].loss > b.lines[0].loss && a.lines[1].loss < b.lines[1].loss);
  assert.deepEqual([a,b].map(r => r.average.toFixed(2)), ['1.20','0.66']);
  const start = loss.start();
  assert.doesNotMatch(path(loss,start).board, /chance-slips|%|type="range"/);
  const gold = html => Array.from(html.matchAll(/class="word-sack unfold">([\s\S]*?)<span class="printed-word">/g),
    x => (x[1].match(/class="cat-slip"/g) ?? []).length);
  assert.deepEqual(gold(path(loss,playSteps(loss,start,['pick','tie'])).board),[a,b].map(x=>Math.round(x.lines[0].chance*100)));
  for (const pick of ['tie','before','after']) {
    const choose = playSteps(loss,start,['pick',pick]);
    const bad = playSteps(loss,choose,['rule','top']);
    assert.match(path(loss,bad).head, /Both still fail/);
    assert.equal(loss.act(bad,'test','dog'),bad);
    const fresh = playSteps(loss,bad,['rule','support'],['test','dog']);
    assert.deepEqual(gold(path(loss,fresh).board),[a,b].map(x=>Math.round(x.lines[1].chance*100)));
    assert.equal(loss.act(fresh,'sum','loss'),fresh);
    for (const guess of ['tie','before','after']) {
      const judged = playSteps(loss,fresh,['dog',guess],['sum','loss']);
      const totals = path(loss,judged);
      assert.match(totals.board,/less surprising.*more surprising/);
      assert.equal(totals.done,false);
      assert.doesNotMatch(totals.copy,/Average loss fell/);
      for (const keep of ['before','after','tie']) {
        const shown = path(loss,playSteps(loss,judged,['keep',keep]));
        assert.match(shown.copy,/Average loss fell/);
        assert.ok(shown.done);
      }
    }
  }
});

test('one sentence is not enough to distinguish a shared habit from an exception', async () => {
  const { catLesson, retry, shared, incline, newStep } = await import('../js/play/gradient.js');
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
  for (const x of [-.7,-.35,0,.35,.7]) {
    const actual = (shared(x+.00001)-shared(x-.00001))/.00002;
    assert.ok(Math.abs(incline(x)-actual)<1e-8);
  }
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
  assert.match(path(descent,tilt).board,/hill-fog/);
  const wagon = playSteps(descent,tilt,['tilt','bark'],['step','batch']);
  assert.equal(descent.act(wagon,'batch','both'),wagon);
  const dogOnly = playSteps(descent,wagon,['pack','dog']);
  assert.equal(descent.act(dogOnly,'batch','cat'),dogOnly);
  assert.deepEqual(descent.act(dogOnly,'pack','dog'),wagon);
  const dogRun = playSteps(descent,dogOnly,['batch','dog']);
  assert.match(path(descent,dogRun).head,/both animals bark/);
  assert.equal(descent.act(dogRun,'step','new'),dogRun);
  const both = playSteps(descent,dogRun,['repack','again'],['pack','cat'],['batch','both'],['step','new']);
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
