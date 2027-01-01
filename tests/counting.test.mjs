import test from 'node:test';
import assert from 'node:assert/strict';
import { start, teach, pack, unpack, ask } from '../js/shared-model.js';
import { animalRecipe } from '../js/model-animals.js';
import { fullRecipe } from '../js/model-path.js';
import { counting, counts } from '../js/play/counting.js';
import { counting as lesson } from '../js/lessons/part2.js';

const cat={words:['the','cat','is','purring'],from:3};
const dog={words:['the','dog','is','barking'],from:3};
const snapshot=model=>structuredClone(pack(model,{learning:!model.frozen}));
const act=(state,action,value,data)=>counting.act(state,action,value,undefined,data);
const content=view=>[view.head,view.goal,view.board,view.hint,view.copy,view.result].filter(x=>typeof x==='string').join(' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const viewOf=(state,data)=>{
  const view=counting.draw(state,data);
  for(const key of ['head','goal','board','hint','copy']) assert.equal(typeof view[key],'string');
  assert.equal(typeof view.done,'boolean');
  assert.ok(counting.tell(state,data).trim());
  return view;
};
const finish=(animal,data)=>{
  let state=counting.start();
  state=act(state,'repeat',animal,data);
  state=act(state,'bet','unsure',data);
  return act(state,'context','two',data);
};
const main=()=>['dog','loss','descent','backpropagation','stride'].reduce((m,id)=>teach(m,animalRecipe(id,m)).model,start());

test('one-word and two-word contexts count only the taught endings without mutation',()=>{
  for(let cats=0;cats<=3;cats++) for(let dogs=0;dogs<=3;dogs++) {
    if(!cats && !dogs) continue;
    const cards=[...Array.from({length:cats},()=>structuredClone(cat)),...Array.from({length:dogs},()=>structuredClone(dog))];
    const saved=structuredClone(cards), single=counts(cards), pair=counts(cards,2);
    assert.equal(Object.getPrototypeOf(single),Object.prototype);
    assert.equal(single.is?.purring ?? 0,cats);
    assert.equal(single.is?.barking ?? 0,dogs);
    assert.equal(pair['cat is']?.purring ?? 0,cats);
    assert.equal(pair['dog is']?.barking ?? 0,dogs);
    assert.equal(pair['cat is']?.barking ?? 0,0);
    assert.equal(pair['dog is']?.purring ?? 0,0);
    assert.equal(pair['kitten is'],undefined);
    assert.equal(single.cat,undefined);
    assert.deepEqual(cards,saved);
  }
});

test('both repeat paths expose the changed count before two-word context completes the board',()=>{
  assert.equal(counting.usesModel,true);
  const model=start(), frozen=unpack(pack(model,{learning:false}));
  const saved=snapshot(model), frozenSaved=snapshot(frozen);
  for(const data of [{},{model:frozen}]) for(const animal of ['cat','dog']) for(const bet of ['both','switch','unsure']) {
    const initial=counting.start(), before=structuredClone(initial), opening=viewOf(initial,data);
    assert.equal(opening.done,false);
    assert.match(content(opening),/cat/i);
    assert.match(content(opening),/dog/i);
    assert.doesNotMatch(content(opening),/bigram model/i);
    assert.deepEqual(act(initial,'context','two',data),initial);
    assert.deepEqual(act(initial,'bet',bet,data),initial);
    const repeated=act(initial,'repeat',animal,data);
    assert.notEqual(repeated,initial);
    assert.deepEqual(initial,before);
    assert.equal(viewOf(repeated,data).done,false);
    const predicted=act(repeated,'bet',bet,data), comparison=viewOf(predicted,data);
    assert.notEqual(predicted,repeated);
    assert.equal(comparison.done,false);
    assert.match(content(comparison),/bigram model/i);
    assert.match(content(comparison),/purring/i);
    assert.match(content(comparison),/barking/i);
    const done=act(predicted,'context','two',data), result=viewOf(done,data);
    assert.equal(result.done,true);
    assert.match(content(result),/cat\s+is/i);
    assert.match(content(result),/dog\s+is/i);
    assert.deepEqual(counting.resumeRound('counting',counting.bookmark(done)),done);
  }
  assert.deepEqual(snapshot(model),saved);
  assert.deepEqual(snapshot(frozen),frozenSaved);
});

test('completed examples train the same five lines on fresh, stride and exam models',()=>{
  const fresh=start(), strideModel=main();
  const examRecipe=fullRecipe('exam',{model:strideModel,state:{}});
  const examined=teach(strideModel,examRecipe).model;
  for(const model of [fresh,strideModel,examined]) for(const selected of ['cat','dog']) {
    const saved=snapshot(model), data={model}, state=finish(selected,data);
    assert.equal(viewOf(state,data).done,true);
    const recipe=fullRecipe('counting',{model,state});
    assert.equal(recipe.id,'counting');
    assert.equal(recipe.method,'gradient');
    assert.equal(recipe.steps,40);
    assert.equal(recipe.rate,0.03);
    assert.equal(recipe.cards.length,5);
    assert.ok(recipe.cards.every(card=>card.from===3 && !card.words.includes('kitten')));
    const lines=recipe.cards.map(card=>card.words.join(' '));
    assert.equal(lines.filter(line=>line===cat.words.join(' ')).length,selected==='cat'?2:3);
    assert.equal(lines.filter(line=>line===dog.words.join(' ')).length,selected==='dog'?2:3);
    for(const p of [{text:'The cat is',target:'purring'},{text:'The dog is',target:'barking'}]) {
      assert.ok(recipe.probes.some(x=>x.text===p.text && x.target===p.target));
    }
    const round=teach(model,recipe);
    assert.ok(round.before.words.includes('kitten'));
    assert.equal(ask(round.model,'The cat is').word,'purring');
    assert.equal(ask(round.model,'The dog is').word,'barking');
    const before=snapshot(round.before), after=snapshot(round.model);
    const result=viewOf(state,{model:round.before,after:round.model});
    assert.match(result.result,/class="[^"]*training-result/);
    for(const term of [/model/i,/cat/i,/dog/i,/context|earlier|preceding|two words|both words|second word/i]) assert.match(content(result),term);
    assert.deepEqual(snapshot(round.before),before);
    assert.deepEqual(snapshot(round.model),after);
    assert.deepEqual(snapshot(model),saved);
  }
});

test('the lesson check addresses counting rather than assuming a cat sound',()=>{
  assert.ok(lesson.check);
  const check=JSON.stringify(lesson.check);
  assert.match(check,/count|pair|bigram|context/i);
  assert.doesNotMatch(check,/(?:what|which)\s+(?:sound|noise)\s+(?:does|would)\s+(?:a |the )?cat/i);
  assert.doesNotMatch(check,/(?:a |the )?cat\s+(?:say|says|sound|sounds|make|makes)\b/i);
});
