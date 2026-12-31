import test from 'node:test';
import assert from 'node:assert/strict';
import { start, teach, teachSteps, pack, unpack, recipes } from '../js/shared-model.js';
import { fullRecipe, exerciseRecipe } from '../js/model-path.js';
import { animalRecipe, animalStart } from '../js/model-animals.js';
import { trial } from '../js/model-evidence.js';
import { descent } from '../js/play/gradient.js';
import { ModelHistory, prediction } from '../js/model-history.js';

const probe={text:'The cat is',target:'purring'};
const snapshot=model=>structuredClone(pack(model,{learning:!model.frozen}));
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
    const {index,input}=trial(prepared,probe,0.05), recipe=makeRecipe(model);
    assert.equal(recipe.method,'gradient');
    assert.equal(recipe.onlySay,index);
    assert.equal(recipe.rate,Math.min(2.5,1.6/(input*input)));
    assert.equal(recipe.steps,1);
    assert.equal(recipe.cards.length,1);
    const card=recipe.cards[0], words=Array.isArray(card)?card:card.words;
    assert.deepEqual(words,['the','cat','is','purring']);
    assert.deepEqual(teach(model,recipe).before.words,prepared.words);
    const restricted=teach(model,recipe), full=teach(model,(({onlySay,...rest})=>rest)(recipe));
    assert.deepEqual(restricted.slope,full.slope);
    for(const key of Object.keys(restricted.before.weights)) {
      restricted.before.weights[key].forEach((value,i)=>{
        const expected=key==='say' && i===index ? Math.fround(value-recipe.rate*restricted.slope.say[i]) : value;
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
  assert.equal(zero.model.weights.say[0],Math.fround(zero.before.weights.say[0]-recipe.rate*zero.slope.say[0]));
  for(const invalid of [-1,0.5,size,size+1,null,NaN,Infinity,'0']) {
    assert.throws(()=>teach(model,{...recipe,onlySay:invalid}),undefined,String(invalid));
  }
  assert.throws(()=>teach(model,{...recipe,method:'practice',onlySay:0}));
  assert.throws(()=>teachSteps(model,{...recipe,onlySay:size}));
});

const set=(state,value,data)=>descent.act(state,'set',String(value),'weight',data);
const lossAt=(model,d)=>{
  const m=animalStart(model), {index}=trial(m,probe,0.05), say=m.weights.say.slice();
  say[index]+=d;
  return -Math.log(prediction({...m,weights:{...m.weights,say}},probe).target);
};

for(const mode of ['direct','trained']) test(`${mode} descent moves one weight on a copy, reads the slope and then takes one real step`,()=>{
  const model=mode==='direct'?teach(start(),animalRecipe('dog')).model:trained(), data=mode==='direct'?{}:{model};
  const saved=snapshot(model), measured=trial(animalStart(model),probe,0.05);
  const right=measured.slope<0?'higher':'lower', wrong=right==='lower'?'higher':'lower';
  assert.equal(descent.usesModel,true);
  for(const first of ['lower','higher']) {
    let state=descent.start();
    assert.deepEqual(run(state,'choose',right,data),state);
    assert.equal(set(state,1,data),state,'the control comes after the guess');
    state=run(state,'test',first,data);
    // One side alone is no comparison.
    assert.doesNotMatch(descent.draw(state,data).board,/data-act="step"/);
    assert.equal(run(state,'step','2',data),state);
    for(const d of [-3,-1.5,-0.25,0.25,0.5,3]) {
      state=set(state,d,data);
      const view=inspect(state,data), less=lossAt(model,d)<lossAt(model,0);
      assert.match(shown(view),new RegExp(`so the loss is ${less?'lower':'higher'}`));
      assert.match(shown(view),/Nothing has been learned yet/);
      assert.equal(view.done,false);
    }
    for(const bad of ['4','-3.25','x','']) if(bad) assert.equal(set(state,bad,data),state,bad);
    state=run(state,'step','2',data);
    assert.equal(state.notch,0,'the slope belongs to the original weight');
    const covered=inspect(state,data);
    assert.match(covered.board,/class="tangent"/); assert.doesNotMatch(covered.board,/class="curve"/);
    const mistaken=run(state,'choose',wrong,data);
    assert.equal(inspect(mistaken,data).done,false);
    assert.match(shown(inspect(mistaken,data)),/loss goes up/);
    state=run(mistaken,'choose',right,data);
    const done=inspect(state,data);
    assert.equal(done.done,true);
    assert.equal(run(state,'choose',wrong,data),state);
    for(const phrase of [/\bgradient\b/i,/gradient descent/i,/optimiser/i,/training step/i]) assert.match(shown(done),phrase);
    const saw=inspect(descent.resumeRound('descent',descent.bookmark(state)),data);
    assert.deepEqual([saw.done,saw.board],[true,done.board]);
    assert.deepEqual(snapshot(model),saved,'only training may change the model');
    const round=teach(model,makeRecipe(model)), result=inspect(state,{model:round.before,after:round.model});
    assert.equal(result.head,'One real step downhill.');
    assert.match(result.board,/class="kept"/);
    assert.match(result.result,/class="[^"]*training-result/);
    for(const count of [measured.total,2*measured.total]) assert.ok(shown(result).includes(count.toLocaleString('en-US')));
    assert.deepEqual(snapshot(model),saved);
  }
});

test('one step is large enough to see, lowers the loss and leaves the dog barking',()=>{
  const model=trained(), {model:after,before}=teach(model,makeRecipe(model)), {index}=trial(before,probe,0.05);
  const moved=Math.abs(after.weights.say[index]-before.weights.say[index]);
  assert.ok(moved>0.4 && moved<2.5,`moved ${moved}`);
  assert.ok(prediction(after,probe).target>1.5*prediction(before,probe).target);
  assert.equal(prediction(after,{text:'The dog is',target:'barking'}).word,'barking');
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
  assert.equal(round.before.frozen,true);
  assert.throws(()=>teach(round.before,recipe));
  const restored=unpack(JSON.parse(JSON.stringify(before)));
  assert.deepEqual(snapshot(teach(restored,recipe).model),after);
  assert.equal(await reloaded.undo(),true);
  assert.deepEqual(snapshot(reloaded.model),before);
  await reloaded.train('descent','Descent',recipe);
  assert.deepEqual(snapshot(reloaded.model),after);
});

test('direct links practise the dog once, keep those weights and never use a display-only prediction to train',async()=>{
  const {blame}=await import('../js/play/backwards.js');
  for(const play of [descent,blame]) {
    const model=start(), first=play.start(), original=snapshot(model);
    const opening=play.draw(first,{model});
    assert.match(opening.board,/Train on “The dog is barking”/);
    assert.deepEqual(play.act(first,'test','lower',null,{model}),first);
    const ready=play.act(first,'practise','dog',null,{model});
    const recipe=exerciseRecipe(model,'practise',ready);
    assert.equal(recipe.id,'dog');
    const trained=teach(model,recipe).model;
    assert.deepEqual(play.resumeRound('dog'),ready);
    const screen=play.draw(ready,{model:trained});
    assert.match(screen.board,/barking/);
    assert.doesNotMatch(screen.board,/data-act="practise"/);
    assert.equal(screen.board,play.draw(ready,{model}).board);
    assert.equal(play.draw(first,{model:trained}).board,screen.board);
    assert.match(play.draw(first,{}).hint,/Example model/);
    assert.deepEqual(snapshot(model),original);
  }
});

test('a very small improvement is visible on a labelled common scale even when both guesses are wrong',()=>{
  const model=trained(), {before,model:after}=teach(model,makeRecipe(model));
  const choice=trial(before,probe,0.05).slope<0?'higher':'lower';
  const s=descent.resumeRound('descent',{choice});
  const result=inspect(s,{model:before,after});
  const chances=[before,after].map(m=>prediction(m,probe).target);
  assert.ok(chances[1]<0.05 && chances[1]>chances[0]);
  assert.match(result.board,/Both chances are small/);
  const widths=[...result.board.matchAll(/<i style="width:([0-9.]+)%"/g)].map(m=>Number(m[1]));
  assert.equal(widths.length,2);
  assert.ok(widths[1]>widths[0] && widths[0]>0);
  assert.ok(Math.abs(widths[0]/widths[1]-chances[0]/chances[1])<0.001);
  assert.equal(result.board.match(/<mark class="miss">barking<\/mark>/g)?.length,2);
});
