import test from 'node:test';
import assert from 'node:assert/strict';
import { start, pack, unpack, teach, ask } from '../js/shared-model.js';
import { animalStart, animalRecipe } from '../js/model-animals.js';
import { fullRecipe } from '../js/model-path.js';
import { stride, compareRates } from '../js/play/footprints.js';

const cat={text:'The cat is',target:'purring'}, dog={text:'The dog is',target:'barking'};
const snapshot=model=>structuredClone(pack(model,{learning:!model.frozen}));
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-10,`${actual} != ${expected}`);
const outcomes=model=>{
  const c=ask(model,cat.text), d=ask(model,dog.text);
  return {cat:c.word,dog:d.word,loss:(-Math.log(c.shares[model.words.indexOf(cat.target)])-Math.log(d.shares[model.words.indexOf(dog.target)]))/2};
};
const path=()=>{
  const checkpoints=[start()];
  for(const id of ['dog','loss','descent','backpropagation']) {
    const model=checkpoints.at(-1);
    checkpoints.push(teach(model,animalRecipe(id,model)).model);
  }
  return checkpoints;
};
const act=(state,action,value,data)=>stride.act(state,action,value,undefined,data);
const finish=data=>{
  let state=stride.start();
  state=act(state,'bet','unsure',data);
  state=act(state,'compare','middle',data);
  return act(state,'keep','middle',data);
};
const visible=view=>[view.head,view.goal,view.board,view.hint,view.copy,view.result].filter(x=>typeof x==='string').join(' ')
  .replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi,' ')
  .replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const viewOf=(state,data)=>{
  const view=stride.draw(state,data);
  for(const key of ['head','goal','board','hint','copy']) assert.equal(typeof view[key],'string');
  assert.equal(typeof view.done,'boolean');
  assert.ok(stride.tell(state,data).trim());
  return view;
};
const equalOutcome=(actual,expected)=>{
  assert.equal(actual.cat,expected.cat);
  assert.equal(actual.dog,expected.dog);
  close(actual.loss,expected.loss);
};

for(const mode of ['direct','after descent','trained']) test(`${mode} previews measure two real steps from identical weights`,()=>{
  const checkpoints=mode==='direct'?[start()]:mode==='after descent'?path().slice(0,-1):path();
  const model=checkpoints.at(-1), saved=checkpoints.map(snapshot);
  const frozen=unpack(pack(model,{learning:false})), frozenBefore=snapshot(frozen);
  const compared=compareRates(model), frozenCompared=compareRates(frozen);
  const prepared=animalStart(model), baseline=outcomes(prepared);
  equalOutcome(compared.before,baseline);
  equalOutcome(frozenCompared.before,baseline);
  const state=finish({model}), recipe=fullRecipe('stride',{model,state});
  assert.equal(recipe.id,'stride');
  assert.equal(recipe.method,'gradient');
  assert.equal(recipe.rate,0.03);
  assert.equal(recipe.steps,20);
  assert.equal(recipe.cards.length,2);
  assert.deepEqual(recipe.cards.map(c=>[c.words.join(' '),c.from]).sort(),[['the cat is purring',3],['the dog is barking',3]]);
  for(const probe of [cat,dog]) assert.ok(recipe.probes.some(p=>p.text===probe.text && p.target===probe.target));
  for(const [key,rate] of [['tiny',0.001],['middle',0.03],['large',2]]) {
    const expected=teach(model,{...recipe,steps:2,rate});
    assert.deepEqual(expected.before.words,prepared.words);
    assert.equal(compared[key].rate,rate);
    equalOutcome(compared[key],outcomes(expected.model));
    equalOutcome(frozenCompared[key],outcomes(expected.model));
  }
  assert.ok(compared.middle.loss<compared.tiny.loss);
  assert.ok(compared.tiny.loss<compared.before.loss);
  assert.ok(compared.before.loss<compared.large.loss);
  const result=teach(model,recipe).model;
  assert.equal(ask(result,cat.text).word,'purring');
  assert.equal(ask(result,dog.text).word,'barking');
  assert.deepEqual(checkpoints.map(snapshot),saved);
  assert.deepEqual(snapshot(frozen),frozenBefore);
});

for(const mode of ['direct','trained']) test(`${mode} reader compares rates and can keep only the better choice`,()=>{
  const model=mode==='direct'?start():path().at(-1);
  const data=mode==='direct'?undefined:{model}, saved=snapshot(model);
  assert.equal(stride.usesModel,true);
  for(const bet of ['tiny','large','unsure']) for(const wrong of ['tiny','large']) {
    let state=stride.start();
    assert.equal(viewOf(state,data).done,false);
    assert.deepEqual(act(state,'compare','middle',data),state);
    assert.deepEqual(act(state,'keep','middle',data),state);
    const betted=act(state,'bet',bet,data);
    assert.notEqual(betted,state);
    const preview=viewOf(betted,data);
    assert.equal(preview.done,false);
    assert.match(visible(preview),/learning rate/i);
    assert.deepEqual(act(betted,'keep','middle',data),betted);
    const compared=act(betted,'compare','middle',data);
    assert.notEqual(compared,betted);
    assert.equal(viewOf(compared,data).done,false);
    const rejected=act(compared,'keep',wrong,data);
    const feedback=viewOf(rejected,data);
    assert.equal(feedback.done,false);
    assert.notEqual(fullRecipe('stride',{model,state:rejected})?.rate,2);
    assert.match(visible(feedback),/\b(?:try|other|again|not|instead|worse|smaller|larger)\b/i);
    state=act(rejected,'keep','middle',data);
    assert.equal(viewOf(state,data).done,true);
    assert.deepEqual(stride.resumeRound('stride',stride.bookmark(state)),state);
    assert.deepEqual(snapshot(model),saved);
  }
});

test('a saved result shows the two actual before and after answers without changing either model',()=>{
  const model=path().at(-1), state=finish({model});
  const recipe=fullRecipe('stride',{model,state}), round=teach(model,recipe);
  const before=snapshot(round.before), after=snapshot(round.model);
  const view=viewOf(state,{model:round.before,after:round.model}), text=visible(view);
  assert.match(view.result,/class="[^"]*training-result/);
  for(const phrase of [/\bbefore\b/i,/\bafter\b/i,/purring/i,/barking/i,/learning rate/i]) assert.match(text,phrase);
  assert.doesNotMatch(text,/\b\d+\.\d+\b/);
  assert.deepEqual(snapshot(round.before),before);
  assert.deepEqual(snapshot(round.model),after);
});

test('a view remembers how to initialise new words and older views still open',()=>{
  const current=path().at(-1), view=pack(current,{learning:false});
  assert.equal(view.dice,current.roll.at());
  const copy=unpack(view), recipe=animalRecipe('stride',copy);
  assert.throws(()=>teach(copy,recipe),/only be looked at/);
  assert.equal(unpack({...view,dice:0.5}),null);
  // Only version 1 ever wrote snapshots without the generator state.
  assert.equal(unpack({...view,dice:undefined}),null);
  const old=teach(start(222,{width:16}),animalRecipe('stride',start(222,{width:16}))).model;
  const legacy=pack(old,{learning:false});
  delete legacy.dice;
  const previous=unpack(legacy);
  assert.equal(previous.frozen,true);
  assert.deepEqual(outcomes(previous),outcomes(old));
});

test('previewing a rate refuses updates it cannot reproduce',async()=>{
  const {previewRate}=await import('../js/shared-model.js');
  const model=path().at(-1), recipe=animalRecipe('stride',model), saved=snapshot(model);
  for(const change of [{rate:Infinity},{rate:0},{steps:0},{steps:1.5},{method:'adam'},{adapter:1},{onlySay:3}])
    assert.throws(()=>previewRate(model,{...recipe,...change}),/plain gradient steps/);
  assert.deepEqual(snapshot(model),saved);
});
