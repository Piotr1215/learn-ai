import test from 'node:test';
import assert from 'node:assert/strict';
import { start, teach, teachSteps, pack, unpack, recipes } from '../js/shared-model.js';
import { fullRecipe } from '../js/model-path.js';
import { animalRecipe, animalStart } from '../js/model-animals.js';
import { trial } from '../js/model-evidence.js';
import { descent } from '../js/play/gradient.js';
import { ModelHistory } from '../js/model-history.js';

const probe={text:'The cat is',target:'purring'};
const snapshot=model=>structuredClone(pack(model));
const makeRecipe=model=>fullRecipe('descent',{model,state:{}});
const storage=()=>{
  const data=new Map();
  return {getItem:key=>data.get(key) ?? null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)};
};
const run=(state,action,value,data)=>descent.act(state,action,value,undefined,data);
const shown=view=>[view.hint,view.head,view.goal,view.board,view.copy,view.result].filter(x=>typeof x==='string').join(' ')
  .replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi,' ')
  .replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const inspect=(state,data)=>{
  const view=descent.draw(state,data);
  assert.equal(typeof view.done,'boolean');
  assert.ok(descent.tell(state,data).trim());
  assert.doesNotMatch(shown(view),/-?\d+\.\d{6,}/);
  return view;
};
const trained=()=>{
  const initial=start();
  const drinks=teach(initial,recipes.drinks(['tea','coffee'],initial)).model;
  const dog=teach(drinks,animalRecipe('dog')).model;
  return teach(dog,fullRecipe('loss',{model:dog,state:{}})).model;
};

test('descent chooses the live trial weight and changes only that output weight',()=>{
  for(const model of [start(),trained()]) {
    const saved=snapshot(model), prepared=animalStart(model);
    const index=trial(prepared,probe,0.05).index, recipe=makeRecipe(model);
    assert.equal(recipe.method,'gradient');
    assert.equal(recipe.onlySay,index);
    assert.equal(recipe.rate,0.01);
    assert.equal(recipe.steps,1);
    assert.equal(recipe.cards.length,1);
    const card=recipe.cards[0], words=Array.isArray(card)?card:card.words;
    assert.deepEqual(words,['the','cat','is','purring']);
    assert.deepEqual(teach(model,recipe).before.words,prepared.words);
    const restricted=teach(model,recipe), full=teach(model,(({onlySay,...rest})=>rest)(recipe));
    assert.deepEqual(restricted.slope,full.slope);
    for(const key of Object.keys(restricted.before.weights)) {
      restricted.before.weights[key].forEach((value,i)=>{
        const expected=key==='say' && i===index ? value-recipe.rate*restricted.slope.say[i] : value;
        assert.equal(restricted.model.weights[key][i],expected,`${key}[${i}]`);
      });
    }
    assert.notEqual(restricted.model.weights.say[index],restricted.before.weights.say[index]);
    assert.ok(Object.keys(full.before.weights).some(key=>full.before.weights[key].some((v,i)=>
      (key!=='say' || i!==index) && full.model.weights[key][i]!==v)), 'ordinary gradient still changes other weights');
    assert.deepEqual(snapshot(model),saved);
  }
});

test('onlySay validates against the prepared model and accepts index zero',()=>{
  const model=start(), recipe=makeRecipe(model), size=animalStart(model).weights.say.length;
  const zero=teach(model,{...recipe,onlySay:0});
  assert.equal(zero.model.weights.say[0],zero.before.weights.say[0]-recipe.rate*zero.slope.say[0]);
  for(const invalid of [-1,0.5,size,size+1,null,NaN,Infinity,'0']) {
    assert.throws(()=>teach(model,{...recipe,onlySay:invalid}),undefined,String(invalid));
  }
  assert.throws(()=>teach(model,{...recipe,method:'practice',onlySay:0}));
  assert.throws(()=>teachSteps(model,{...recipe,onlySay:size}));
});

for(const mode of ['direct','trained']) test(`${mode} descent compares both trials before accepting the lower loss`,()=>{
  const model=mode==='direct'?start():trained(), data=mode==='direct'?{}:{model};
  const saved=snapshot(model), measured=trial(animalStart(model),probe,0.05);
  assert.notEqual(measured.lower.loss,measured.higher.loss);
  const right=measured.lower.loss<measured.higher.loss?'lower':'higher';
  const wrong=right==='lower'?'higher':'lower';
  assert.equal(descent.usesModel,true);
  for(const order of [['lower','higher'],['higher','lower']]) {
    let state=descent.start();
    assert.equal(inspect(state,data).done,false);
    assert.deepEqual(run(state,'choose',right,data),state);
    const first=run(state,'test',order[0],data);
    assert.notEqual(first,state);
    assert.equal(inspect(first,data).done,false);
    assert.deepEqual(run(first,'choose',right,data),first);
    const both=run(first,'test',order[1],data);
    assert.notEqual(both,first);
    assert.equal(inspect(both,data).done,false);
    const incorrect=run(both,'choose',wrong,data);
    const feedback=inspect(incorrect,data);
    assert.equal(feedback.done,false);
    assert.match(shown(feedback),/\b(?:try|other|again|not|instead|wrong)\b/i);
    state=run(incorrect,'choose',right,data);
    const done=inspect(state,data);
    assert.equal(done.done,true);
    assert.deepEqual(descent.resumeRound('descent',descent.bookmark(state)),state);
    for(const phrase of [/\bgradient\b/i,/gradient descent/i,/training step/i]) assert.match(shown(done),phrase);
    const round=teach(model,makeRecipe(model));
    const result=inspect(state,{model:round.before,after:round.model});
    assert.match(result.result,/class="[^"]*training-result/);
    for(const count of [measured.total,2*measured.total]) {
      assert.match(shown(result),new RegExp(`\\b${String(count).replace(/\B(?=(\d{3})+(?!\d))/g,',?')}\\b`));
    }
    assert.deepEqual(snapshot(model),saved);
  }
});

test('the single-weight recipe survives pack, reload, undo and replay',async()=>{
  const tab=storage(), book=new ModelHistory(tab);
  await book.train('model','Drinks',recipes.drinks(['tea','coffee'],book.model));
  await book.train('loss','Dog',animalRecipe('dog'));
  await book.train('loss','Loss',fullRecipe('loss',{model:book.model,state:{}}));
  const before=snapshot(book.model), recipe=makeRecipe(book.model);
  const round=await book.train('descent','Descent',recipe), after=snapshot(book.model);
  const reloaded=new ModelHistory(tab);
  assert.deepEqual(snapshot(reloaded.model),after);
  assert.equal(reloaded.rounds.at(-1).recipe.onlySay,recipe.onlySay);
  const restored=unpack(JSON.parse(JSON.stringify(pack(round.before))));
  assert.deepEqual(snapshot(teach(restored,recipe).model),after);
  assert.equal(await reloaded.undo(),true);
  assert.deepEqual(snapshot(reloaded.model),before);
  await reloaded.train('descent','Descent',recipe);
  assert.deepEqual(snapshot(reloaded.model),after);
});
