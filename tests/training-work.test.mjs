import test from 'node:test';
import assert from 'node:assert/strict';

test('a count of winners misses both a gain on the cat and a loss on the dog', async () => {
  const { rehearse } = await import('../js/lab.js');
  const [a, b] = rehearse();
  assert.deepEqual(a.lines.map(x => x.guess), b.lines.map(x => x.guess));
  assert.ok(a.lines[0].loss > b.lines[0].loss && a.lines[1].loss < b.lines[1].loss);
  assert.deepEqual([a,b].map(r => r.average.toFixed(2)), ['1.20','0.66']);

});

test('one sentence is not enough to distinguish a shared habit from an exception', async () => {
  const { endings, newEndings } = await import('../js/data.js');
  const { gradient, meanLoss, step } = await import('../js/math.js');
  const { rehearse } = await import('../js/lab.js');
  const batches = { cat:[endings[0]],dog:[endings[1]],both:endings };
  const catLesson = () => rehearse(batches.cat);
  const retry = group => rehearse(batches[group],2,1,catLesson()[1].weights)[1];
  const shifted = delta => catLesson()[1].weights.map((w,i)=>w+(i===2?delta:0));
  const shared = delta => meanLoss(shifted(delta),endings,'purr');
  const incline = delta => gradient(shifted(delta),endings,'purr')[2];
  const newStep = () => step([0,0,0,0],newEndings,'flies',2);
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
