// Read the page's numbers back from the same model, including cases where
// practice hurt an answer or where this line wasn't in the batch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ask, pack, recipes, start, teachSteps } from '../js/shared-model.js';
import { validTrace } from '../js/model-history.js';
import { trainingReplay } from '../js/training-replay.js';
import { readout, story } from '../js/training-words.js';
import { oneWeight, outcome, place, replayOf } from '../js/training-steps.js';

function train(lines,model=start(222,{width:16})) {
  const recipe=recipes.file(lines);
  const job=teachSteps(model,recipe);
  job.next(recipe.steps);
  return {recipe,before:job.before,after:job.model,trace:job.trace};
}
const lines=['The final is tomorrow.', 'The final starts at noon.', 'The dog is barking.'];
const round=train(lines), scene=replayOf(round), [first]=scene.updates;
const text=(part,view=scene,step=first,phase=0)=>readout(part,view,step,phase).join(' ');

test('one file gives many predictions and a single update for the sampled batch',()=>{
  assert.equal(scene.prefix,'The final starts at');
  assert.equal(scene.input,round.after.words[Math.floor(round.trace.weights[0].index/16)]);
  assert.equal(scene.source,1);
  assert.deepEqual(scene.updates.map(u=>u.after.step),[1,2,3,50,300]);
  assert.deepEqual(scene.updates.map(u=>u.skipped),[0,0,0,46,249]);
  const file=text('file');
  assert.match(file,/<td>The final<\/td><td>starts<\/td>/);
  assert.match(file,/<td>The final starts at<\/td><td>noon<\/td>/);
  assert.match(file,/<td>The final starts at noon<\/td><td>full stop<\/td>/);
  assert.match(trainingReplay(round),/5 of 16 for/);
  assert.match(trainingReplay(round),/tl-token/);
  for (const step of scene.updates) {
    const {before,after,predictions,hits}=step;
    assert.equal(after.step,before.step+1);
    assert.deepEqual(before.values,round.trace.frames.find(f=>f.step===before.step).values);
    assert.equal(predictions,after.batch.reduce((sum,b)=>sum+b.words.length-b.from,0));
    assert.equal(hits,after.batch.filter(b=>b.line===scene.source).length);
    assert(text('batch',scene,step).includes(predictions+' predictions → one update'));
    assert.equal(step.directions.join(),after.slopes.map(v=>-Math.sign(v)).join());
    assert.match(story(scene,step,2).hint,/needles stay still/);
    assert.equal(before.choices[before.rank-1].word,'noon');
    assert.equal(after.choices[after.rank-1].share,after.chance);
    assert.equal(after.choices[0].word,after.winner);
    assert.equal(step.moves.join(),after.angles.map((v,i)=>Math.sign(v-before.angles[i])).join());
  }
});

test('one row belongs to the highlighted word, the whole beginning contributes to a prediction',()=>{
  const html=trainingReplay(round);
  assert.equal((html.match(/class="tl-word/g) ?? []).length,scene.prompt.length);
  assert.equal((html.match(/class="tl-context-row"/g) ?? []).length,scene.prompt.length-1);
  assert.match(html,/tl-word tl-token">at<\/span>/);
  assert.match(story(scene,first,0).body,/“at”.*“The final starts”/);
  assert.doesNotMatch(story(scene,first,0).body,/noon/);
  assert.match(story(scene,first,4).hint,/Many.*“at” to “noon”/);
  assert.match(story(scene,first,4).hint,/saved model unchanged/);
  assert.equal(story(scene,first,4).label,'Used in update 2');
  assert.equal(story(scene,scene.updates[2],4).label,'Used in update 4');
  assert.equal(story(scene,scene.updates.at(-1),4).label,'End of this run');
  assert.match(html,/copy from the start.*saved model stays the same/);
  const short=replayOf(train(['Hello world']));
  assert.doesNotMatch(story(short,short.updates[0],0).body,/other words|noon/);
});

test('a later window from the same long line does not count as the original example',()=>{
  const long=replayOf(train(['Private profile. Home address for Sam Green, 14 Hill Road.']));
  const batches=long.updates;
  assert(batches.some(u=>u.hits<u.after.batch.length));
  for (const step of batches) {
    const html=text('batch',long,step);
    assert.equal((html.match(/class="tl-selected"/g) ?? []).length,step.hits);
  }
});

test('small changes remain distinct and readable without scientific notation',()=>{
  const step=structuredClone(first);
  step.before.values[0]=1e-8;
  step.after.values[0]=2e-8;
  step.after.slopes[0]=-1e-7;
  step.directions[0]=1;
  step.moves[0]=1;
  const visible=text('weights',scene,step);
  assert.match(visible,/0.00000001 → 0.00000002/);
  assert.match(visible,/less than 0.000001/);
  assert.match(visible,/just below 0/);
  assert.doesNotMatch(visible,/\de-\d/);
});

test('the first dial exposes its actual change and distinguishes Adam from the basic rule',()=>{
  const html=text('weights');
  assert.match(html,/random numbers/);
  assert.match(html,/Before the first update.*five numbers.*error on this line/);
  assert.match(html,/seed<\/strong> \(222\)/);
  assert.match(html,/New weight = old weight − learning rate × slope/);
  assert.match(html,/Adam/);
  const slot=first.moves.findIndex(Boolean);
  for(const frame of [first.before,first.after]) assert(html.includes(frame.values[slot].toFixed(6).replace('-','−')));
  const zero={...first,directions:first.moves.map(()=>0)};
  assert.match(story(scene,zero,3).body,/without an arrow/);
  const reverse={...first,directions:first.moves.map(v=>-v)};
  assert.match(story(scene,reverse,3).body,/against the latest arrow/);
  assert.match(story(scene,{...first,hits:0},2).body,/outside the batch/);
});

test('the new file supplies its own target, punctuation and line number',()=>{
  const later=train([...lines,'The final was won by Riverside.'],round.after);
  const view=replayOf(later);
  assert.equal(view.source,3);
  assert.equal(view.answer,'riverside');
  assert.equal(view.prefix,'The final was won by');
  assert.match(text('file',view,view.updates[0]),/won by<\/td><td>riverside/);
  assert.doesNotMatch(story(view,view.updates[0],0).hint,/starts with a small random/);
  assert.equal(view.updates[0].before.step,0);
  const other=train(['A safe example about a cat.']);
  assert.equal(replayOf(other).answer,'cat');
  assert.doesNotMatch(trainingReplay(other),/noon|bubbles/);
  assert.equal(replayOf({...round,trace:null}),null);
  assert.equal(trainingReplay({...round,trace:null}),'');
  assert.equal(replayOf({...round,recipe:other.recipe}),null);
});

test('slider changes exactly one earlier weight, includes every candidate and preserves the run',()=>{
  const before=pack(round.before), after=pack(round.after), trace=JSON.stringify(round.trace);
  for(const [i,{index}] of scene.weights.entries()){
    const lab=oneWeight(round,i);
    assert.equal(lab.first,first.before.values[i]);
    assert.deepEqual(lab.evaluate(lab.first).shares,lab.initial);
    for(const delta of [-2,2]){
      const weight=lab.first+delta, changed=lab.evaluate(weight);
      const m=round.before, word=m.weights.word.slice();
      word[index]=weight;
      const expected=ask({...m,weights:{...m.weights,word}},scene.prompt);
      assert.equal(changed.word,expected.word);
      assert.deepEqual(changed.shares,lab.words.map(w=>expected.shares[m.words.indexOf(w)]));
    }
  }
  assert.deepEqual(pack(round.before),before);
  assert.deepEqual(pack(round.after),after);
  assert.equal(JSON.stringify(round.trace),trace);
});

test('confidence is measured separately from rank, even if it falls or barely changes',()=>{
  const tell=(a,b)=>outcome(scene,{before:{...first.before,...a},after:{...first.after,...b}});
  const loss=tell({chance:.81,right:true,rank:1},{chance:.61,right:true,rank:1});
  assert.match(loss.heading,/less chance/);
  assert.match(loss.rank,/stayed in 1st/);
  assert.match(loss.body,/fell from 81% to 61%/);
  assert.match(tell({chance:.4,right:true},{chance:.2,right:false}).heading,/lost/);
  assert.match(tell({chance:.01,right:false},{chance:.02,right:false}).heading,/closer/);
  assert.match(tell({chance:.01},{chance:.01000001}).body,/too small/);
  assert.match(tell({chance:.51},{chance:.51}).body,/same/);
  assert.deepEqual([1,2,3,9,11,12,13,22,113].map(place),['1st','2nd','3rd','9th','11th','12th','13th','22nd','113th']);
});

test('invalid saved observations cannot supply a dial, line number or ranking',()=>{
  for (const change of [
    t=>t.weights[0].table='place',
    t=>t.weights[0]=t.weights[1],
    t=>t.frames[1].batch[0].line='invalid',
    t=>t.frames[1].batch[0].words[0]='absent',
    t=>t.frames[0].chances.fill(0),
    t=>t.frames[2].chances[0]=-1,
  ]){
    const sample=structuredClone(round.trace);
    change(sample);
    assert.equal(validTrace(sample,round.after),false);
  }
  assert.equal(validTrace(round.trace,round.after),true);
});
