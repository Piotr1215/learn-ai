// Follow the exercises a learner actually visits. Never call a second
// set of model lessons or substitute answers for the live predictions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { library } from '../js/play/collection.js';
import { practised, write, writer } from '../js/play/whole.js';
import { exerciseRecipe, fullRecipe } from '../js/model-path.js';
import { roundResult } from '../js/model-report.js';
import { ModelHistory } from '../js/model-history.js';
import { ask, encode, label, pack, remember, start, teach } from '../js/shared-model.js';
import { keyboard } from '../js/data.js';
import { lessons, test as held, sentence, ending } from '../js/tiny.js';

const data = Object.fromEntries(['crawl','inbox','tram','voices'].map(key =>
  [key,JSON.parse(readFileSync(new URL(`../data/${key}.json`,import.meta.url)))]));
function file(june) {
  let s=library.start();
  for (const move of ['fetch','finish','sample','file in','file out','file in','file out','file out','file in','finish','clean','rule trim','rule unique','rule english','review']) {
    const [name,value='']=move.split(' ');
    s=library.act(s,name,value,undefined,data);
  }
  if(june) s=library.act(s,'cutoff','1 June',undefined,data);
  return library.draw(s,data).pages;
}

test('reloading keeps the examples for later practice, including the distinction from old one-off corrections',async()=>{
  const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
  const book=new ModelHistory(storage);
  const dog=exerciseRecipe(book.model,'practise',{at:1});
  const old={...dog};
  delete old.reviewLater;
  assert.deepEqual(remember([],old),[]);
  await book.train('loss','Dog',dog);
  for (const slug of ['loss','descent','backpropagation']) await book.train(slug,slug,fullRecipe(slug,{model:book.model}));
  const after=new ModelHistory(storage);
  assert.deepEqual(pack(after.model),pack(book.model));
  const later=fullRecipe('scale',{model:book.model,state:{}});
  assert.deepEqual(pack(teach(book.model,later).model),pack(teach(after.model,later).model));
});

const drinks=['coffee','tea'];
for(const [date,trained] of [['31 May',1],['1 June',0]]) test(`From the ${date} file through fine-tuning, the same model can still finish the earlier lines`,()=>{
  let model=start();
  const train=recipe=>{model=teach(model,recipe).model;};
  const lesson=slug=>train(fullRecipe(slug,{model,state:{},data}));
  const guess=text=>label(model,ask(model,text).word);
  const chances=()=>ask(model,'The cat is').shares[model.words.indexOf('purring')];
  train(fullRecipe('library',{model,pages:file(date==='1 June')}));
  lesson('rows');
  assert.equal(guess('The kitten drinks'),'milk');
  train(exerciseRecipe(model,'train',{drinks,at:1}));
  train(exerciseRecipe(model,'teach',{drinks,at:2,trained}));
  lesson('neuron');
  lesson('layer');
  train(exerciseRecipe(model,'practise',{ready:true,at:0}));
  lesson('reading');
  assert.equal(guess('The Moon orbits'),'earth');
  assert.ok(!model.words.includes('purring'));
  train(exerciseRecipe(model,'practise',{at:1}));
  assert.equal(guess('The dog is'),'barking');
  assert.equal(guess('The cat is'),'barking','the mistake comes from practising the dog sentence');
  for(const slug of ['loss','descent','backpropagation']) {
    const before=chances();
    lesson(slug);
    assert.ok(chances()>before,slug);
    assert.equal(guess('The dog is'),'barking',slug+' kept the original answer');
  }
  for(const slug of ['scale','replies','preference','practice','lora']) {
    const recipe=fullRecipe(slug,{model,state:{},data});
    const before=model;
    train(recipe);
    if (slug==='scale') {
      const shown=roundResult({slug,recipe,before,after:model});
      assert.match(shown,/Both new endings fit/);
      assert.match(shown,/Earlier lines/);
      for (const [text,target] of [['The cat is','purring'],['The dog is','barking']]) {
        const row=shown.split('<tr>').find(r=>r.includes(text))?.split('</tr>')[0];
        assert.ok(row?.includes(ask(before,text).word),text);
        assert.equal(guess(text),target);
        assert.ok(row.includes('<mark>'+target+'</mark>'),text);
      }
    }
    for(const {text,target} of recipe.probes) assert.equal(guess(text),target,slug+' '+text);
  }
  assert.equal(guess('The cat is'),'purring');
  assert.equal(guess('The dog is'),'barking');
  assert.equal(guess('On a cold morning I'),'drink');
  assert.equal(guess(keyboard.line),drinks[trained]);
  assert.deepEqual(keyboard.examples.map(guess),drinks);
  assert.equal(guess('The final starts at'),'noon');
  if (date==='1 June') assert.equal(guess('The final was won by'),'riverside');
  for(const {place,mood} of [...lessons,...held]) assert.equal(ask(model,sentence(place,mood)).word,ending(place));
  assert.equal(writer({model}).model,model);
  const saved=pack(model);
  for(const [question,answer] of practised) assert.deepEqual(write(model,question).map(x=>x.word),encode(answer),question);
  assert.deepEqual(pack(model),saved);
});
