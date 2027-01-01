import test from 'node:test';
import assert from 'node:assert/strict';
import { start, teach, pack, unpack, ask } from '../js/shared-model.js';
import { fullRecipe } from '../js/model-path.js';
import { animalRecipe, animalStart } from '../js/model-animals.js';
import { backwards, trial } from '../js/model-evidence.js';
import { blame, inspectStep, measureWeight } from '../js/play/backwards.js';

const probe={text:'The cat is',target:'purring'};
const snapshot=model=>structuredClone(pack(model,{learning:!model.frozen}));
const trainPath=()=>['dog','loss','descent'].reduce((m,id)=>teach(m,animalRecipe(id,m)).model,start());
const act=(state,action,value,data)=>blame.act(state,action,value,undefined,data);
const visible=view=>[view.head,view.goal,view.board,view.hint,view.copy,view.result].filter(x=>typeof x==='string').join(' ')
  .replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi,' ')
  .replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const viewOf=(state,data)=>{
  const view=blame.draw(state,data);
  for(const key of ['head','goal','board','hint','copy']) assert.equal(typeof view[key],'string');
  assert.equal(typeof view.done,'boolean');
  assert.ok(blame.tell(state,data).trim());
  assert.doesNotMatch(visible(view),/-?\d+\.\d{6,}/);
  return view;
};
const formatted=n=>new RegExp(`\\b${String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',?')}\\b`);

test('inspection returns the full real gradient without changing live or frozen models',()=>{
  for(const source of [start(),trainPath()]) for(const model of [source,unpack(pack(source,{learning:false}))]) {
    const saved=snapshot(model), prepared=animalStart(model);
    const gradient=backwards(prepared,probe).slope;
    const examined=inspectStep(model), {links}=examined;
    const weights=Object.values(prepared.weights);
    assert.equal(examined.total,weights.reduce((sum,values)=>sum+values.length,0));
    assert.equal(examined.changed,Object.values(gradient).flatMap(values=>[...values]).filter(x=>x!==0).length);
    assert.ok(examined.changed>0 && examined.changed<=examined.total);
    const V=prepared.words.length, selected=trial(prepared,probe,0.05);
    for(const word of ['purring','barking']) {
      const link=links[word];
      assert.equal(link.table,'say');
      assert.equal(Math.floor(link.index/V),selected.row);
      assert.equal(link.index%V,prepared.words.indexOf(word));
      assert.equal(link.slope,gradient.say[link.index]);
    }
    const combined=Object.values(examined.paths).reduce((a,b)=>a+b,0);
    assert.ok(Math.abs(combined-links.cat.slope)<1e-10, 'the branches add up to the real gradient on cat');
    for (const word of ['purring','barking']) {
      const share=examined.guess.shares[prepared.words.indexOf(word)];
      assert.equal(links[word].slope,examined.signal * (share-Number(word==='purring')));
    }
    const cat=links.cat, width=prepared.weights.word.length/V;
    assert.equal(cat.table,'word');
    assert.equal(Math.floor(cat.index/width),prepared.words.indexOf('cat'));
    assert.equal(cat.slope,gradient.word[cat.index]);
    const catSlopes=gradient.word.slice(prepared.words.indexOf('cat')*width,(prepared.words.indexOf('cat')+1)*width);
    if(catSlopes.some(x=>x!==0)) assert.notEqual(cat.slope,0);
    for(const link of Object.values(links)) assert.ok(Math.abs(measureWeight(model,link)-link.slope)<1e-5);
    assert.deepEqual(snapshot(model),saved);
  }
});

test('one whole-network correction updates every inspected link by its exact slope',()=>{
  for(const model of [start(),trainPath()]) {
    const saved=snapshot(model), prepared=animalStart(model), links=inspectStep(model).links;
    const recipe=fullRecipe('backpropagation',{model,state:{}});
    assert.equal(recipe.id,'backpropagation');
    assert.equal(recipe.method,'gradient');
    assert.equal(recipe.steps,1);
    assert.equal(recipe.rate,0.03);
    assert.equal(recipe.cards.length,1);
    assert.deepEqual(recipe.cards[0].words,['the','cat','is','purring']);
    assert.equal(recipe.cards[0].from,3);
    const result=teach(model,recipe);
    assert.deepEqual(result.before.words,prepared.words);
    assert.deepEqual(result.model.words,prepared.words);
    for(const {table,index,slope} of Object.values(links)) {
      assert.equal(result.model.weights[table][index],Math.fround(result.before.weights[table][index]-recipe.rate*slope));
    }
    assert.deepEqual(snapshot(model),saved);
  }
});

for(const mode of ['fresh','trained']) test(`${mode} exercise measures, traces and answers before any update`,()=>{
  const model=mode==='fresh'?teach(start(),animalRecipe('dog')).model:trainPath(), data=mode==='fresh'?{}:{model};
  const saved=snapshot(model), {total}=inspectStep(model);
  assert.equal(blame.usesModel,true);
  for(const first of ['purring','barking']) for(const testBoth of [false,true]) for(const decision of ['moved','slopes']) {
    let state=blame.start();
    const initial=viewOf(state,data);
    assert.equal(initial.done,false);
    assert.match(visible(initial),formatted(2*total));
    assert.deepEqual(act(state,'decide',decision,data),state);
    const tested=act(state,'test',first,data);
    assert.notEqual(tested,state);
    assert.equal(viewOf(tested,data).done,false);
    assert.deepEqual(act(tested,'test',first,data),tested);
    state=testBoth?act(tested,'test',first==='purring'?'barking':'purring',data):tested;
    if(testBoth) assert.notEqual(state,tested);
    const traced=act(state,'trace','back',data);
    assert.notEqual(traced,state);
    assert.equal(viewOf(traced,data).done,false);
    assert.match(visible(viewOf(traced,data)),/backpropagation/i);
    assert.match(visible(viewOf(traced,data)),new RegExp('Through “'+first+'” alone'));
    assert.match(visible(viewOf(traced,data)),/Include all the endings/);
    assert.deepEqual(act(traced,'test',first,data),traced);
    const done=act(traced,'decide',decision,data), complete=viewOf(done,data);
    assert.equal(complete.done,true);
    assert.match(visible(complete),/optimi[sz]er/i);
    assert.match(visible(complete),/All endings combined/);
    assert.match(visible(complete),/weights haven’t moved/);
    const resumed=blame.resumeRound('backpropagation',blame.bookmark(done));
    assert.deepEqual(resumed,done);
    assert.deepEqual(snapshot(model),saved);
  }
});

test('predict both directions before tracing and see the evidence without training',()=>{
  const model=trainPath(),data={model},saved=snapshot(model),{links}=inspectStep(model);
  assert.equal(Math.sign(links.purring.slope),-Math.sign(links.barking.slope));
  for (const word of ['barking','purring']) {
    const tested=act(blame.start(),'test',word,data);
    const choice=viewOf(tested,data);
    assert.match(choice.board,/data-act="trace" data-value="same"/);
    assert.match(choice.board,/data-act="trace" data-value="opposite"/);
    assert.doesNotMatch(visible(choice),/arrows point opposite ways/);
    for (const guess of ['same','opposite']) {
      const traced=act(tested,'trace',guess,data),reply=visible(viewOf(traced,data));
      assert.match(reply,guess==='same'?/You chose the same direction/:/You chose opposite directions/);
      assert.match(reply,/arrows point opposite ways/);
      assert.match(reply,/needles haven’t moved/);
      const end=act(traced,'decide','slopes',data);
      assert.deepEqual(blame.resumeRound('backpropagation',blame.bookmark(end)),end);
    }
    assert.deepEqual(snapshot(model),saved);
  }
});

test('saved result compares the real before and after without a second update',()=>{
  const model=trainPath(), before=snapshot(model);
  const recipe=fullRecipe('backpropagation',{model,state:{}}), round=teach(model,recipe);
  const data={model:round.before,after:round.model};
  let state=blame.start();
  state=act(state,'test','purring',data);
  state=act(state,'trace','back',data);
  state=act(state,'decide','slopes',data);
  const savedBefore=snapshot(round.before), savedAfter=snapshot(round.model);
  const view=viewOf(state,data), text=visible(view);
  assert.match(view.result,/class="[^"]*training-result/);
  assert.match(text,/\bbefore\b/i);
  assert.match(text,/\bafter\b/i);
  const chance=m=>ask(m,probe.text).shares[m.words.indexOf(probe.target)];
  const a=chance(round.before), b=chance(round.model);
  const direction=b>a?/\b(?:fell|fall|lower|decreased|decrease|smaller|down)\b/i:b<a?/\b(?:rose|rise|higher|increased|increase|larger|up)\b/i:/\b(?:same|unchanged|equal)\b/i;
  assert.match(text,direction);
  assert.match(text,/The dog is/);
  assert.ok(text.includes(ask(round.model,'The dog is').word));
  assert.doesNotMatch(text,/negative signal|positive signal/);
  assert.deepEqual(snapshot(round.before),savedBefore);
  assert.deepEqual(snapshot(round.model),savedAfter);
  assert.deepEqual(snapshot(model),before);
});

test('a saved drink correction still replays after teaching the new cat example', async()=>{
  const { ModelHistory }=await import('../js/model-history.js');
  const { stepFor, exerciseRecipe }=await import('../js/model-path.js');
  const items=new Map(),storage={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v)};
  const book=new ModelHistory(storage);
  const old=stepFor('backpropagation',{model:book.model,sheet:{names:['tea','coffee'],advert:false,repeat:false}}).recipe;
  assert.notEqual(old.probes[0].text,probe.text);
  await book.train('backpropagation','A drink',old);
  const kept=snapshot(book.model);
  const primer=act(blame.start(),'practise','dog',{model:book.model});
  const dog=exerciseRecipe(book.model,'practise',primer);
  await book.train('backpropagation','A dog',dog);
  const primed=snapshot(book.model);
  const opening=act(blame.start(),'test','barking',{model:book.model});
  const ready=act(act(opening,'trace','back'),'decide','slopes');
  const recipe=fullRecipe('backpropagation',{model:book.model,state:ready});
  await book.train('backpropagation','A cat',recipe,undefined,blame.bookmark(ready));
  const saved=snapshot(book.model),again=new ModelHistory(storage);
  assert.deepEqual(blame.resumeRound(again.last().recipe.id,again.last().visit),ready);
  assert.deepEqual(snapshot(again.model),saved);
  assert.equal(await again.undo(),true);
  assert.deepEqual(snapshot(again.model),primed);
  assert.deepEqual(blame.resumeRound(again.last().recipe.id),primer);
  assert.equal(await again.undo(),true);
  assert.deepEqual(snapshot(again.model),kept);
  assert.deepEqual(again.last().recipe.probes,old.probes);
  assert.equal(blame.resumeRound(again.last().recipe.id,again.last().visit),undefined);
  await again.train('backpropagation','A dog',dog);
  await again.train('backpropagation','A cat',recipe);
  assert.deepEqual(snapshot(again.model),saved);
});
