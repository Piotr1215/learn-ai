// From a real file through a new combination, a correction and a reload.
// These use the course's own words, including the unseen message in the mail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { library } from '../js/play/collection.js';
import { ModelHistory } from '../js/model-history.js';
import { ask, encode, pack, start, teach, widthOf, sizes } from '../js/shared-model.js';
import { count } from '../js/tiny.js';
import { fullRecipe, exerciseRecipe } from '../js/model-path.js';
import { feedbackRecipe, compareGap, complete, equal } from '../js/personal.js';
import { pathsFor, practiceView, targets, gapView, missedExamples, wordMaps } from '../js/practice.js';
import { inspector } from '../js/tlm.js';
import { promptText } from '../js/word-picker.js';
import { network, layer, pairs } from '../js/play/mail.js';

const crawl=JSON.parse(readFileSync(new URL('../data/crawl.json',import.meta.url)));
const drinks=['coffee','tea'];
const store=()=>{
  const values=new Map();
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
};
const arrays=()=>{
  const data=new Map();
  let n=0;
  return {data,async put(bytes){const key=(++n).toString(16).padStart(32,'0');data.set(key,bytes.slice(0));return key;},
    async get(k){return data.get(k)?.slice(0);},async tidy(_keep,keys=[]){for(const k of keys)data.delete(k);}};
};
function file(june,english) {
  let s=library.start();
  for(const move of ['fetch','finish','sample','file in','file out','file in','file out','file out','file in','finish','clean','rule trim','rule unique',...(english?['rule english']:[]),'review']) {
    const [name,value='']=move.split(' ');
    s=library.act(s,name,value,undefined,{crawl});
  }
  if(june) s=library.act(s,'cutoff','1 June',undefined,{crawl});
  return library.draw(s,{crawl}).pages;
}
const rowRecipe=m=>fullRecipe('rows',{model:m});
const unseen='The kitten in the car drinks';
const learned=(m,prompt,target)=>assert.deepEqual(complete(m,prompt,encode(target).length),encode(target),prompt);
const rows=()=>teach(start(),rowRecipe(start())).model;

test('a learner can make a new line on the map, change the answer and restore the whole prior model',async()=>{
  const disk=store(), cache=arrays(), book=new ModelHistory(disk,cache);
  const a=await book.train('rows','Embeddings',rowRecipe(book.model));
  assert(count(book.model)>100000);
  assert(!a.recipe.cards.some(c=>c.includes('kitten') && c.includes('drinks')));
  const before=pack(book.model);
  const path=pathsFor('rows',book.model,encode('The kitten drinks'));
  const tokens=path.controls[1][1].tokens;
  assert.deepEqual(tokens,encode(unseen));
  const probe={text:unseen,tokens,target:'milk'};
  const html=practiceView(book.rounds,probe,{},true);
  assert.match(html,/data-twinkle="0-0"/);
  assert.match(html,/class="bent-link" d="M17 75 H33.33 V50 H66.67 V50 H83"/);
  assert.match(html,/This line is new/);
  assert.match(html,/data-train-again/);
  assert.match(html,/data-ending/);
  assert.deepEqual(pack(book.model),before);
  learned(book.model,unseen,'milk');
  const r=feedbackRecipe(book.model,tokens,['water']);
  // Keep the other subjects stable, using only the model's current
  // answers. A kitten elsewhere stays a genuine transfer test.
  assert(r.recall.length>0);
  assert(!r.recall.some(line=>line[1]==='kitten'));
  for(const line of r.recall) assert.equal(ask(book.model,line.slice(0,-1)).word,line.at(-1));
  const b=await book.train('rows','Your example',r);
  for(const line of r.recall) assert.equal(ask(book.model,line.slice(0,-1)).word,line.at(-1));
  assert.deepEqual(book.model.learned.map(r=>r.id),['embeddings',r.id]);
  assert(b.at>0 && b.at<=r.steps);
  assert(b.checked<=a.recipe.cards.length,'self-rehearsal must not inflate the reported total');
  const evicted=arrays(), replay=new ModelHistory(disk,evicted);
  await replay.ready;
  assert.deepEqual(pack(replay.model),pack(book.model),'even a lost checkpoint must replay the self-rehearsal');
  learned(book.model,unseen,'water');
  const current=pack(book.model);
  assert.notDeepEqual(before.weights,current.weights);
  assert.equal(cache.data.size,2);
  assert(disk.getItem('learn-ai-model-v1').length<20000,'sessionStorage only carries metadata');
  const again=new ModelHistory(disk,cache);
  await again.ready;
  assert.equal(again.invalid,false);
  assert.deepEqual(pack(again.model),current);
  const report=inspector(again,{});
  assert.match(report,/weights changed/);
  assert.match(report,/own answers on other subjects/);
  assert.match(report,/A line it never practised/);
  assert.match(report,/transfer-test[^]*The kitten drinks/);
  assert.match(report,/Its answer changed from “milk” to “water”/);
  assert.match(report,/class="star-network"[^]*?<small>Was milk<[/]small>[^]*?water<[/]strong>/);
  assert(report.indexOf('A line it never practised')<report.indexOf('Chance of “water”'));
  let open;
  const light=inspector(again,{},null,draw=>{open=draw;return '';});
  assert.match(light,/data-view="end"/);
  assert.doesNotMatch(light,/Which numbers changed/);
  assert.match(open(),/Which numbers changed/);
  assert.match(report,/Chance of “water”/);
  assert.match(report,/data-undo-example/);
  assert.match(report,/kitten in the car drinks <mark>water/);
  const switched=path.controls[0][0].tokens;
  const tested=inspector(again,{tokens:switched,text:promptText(again.model,switched)});
  assert(tested.includes(`<mark>${ask(again.model,switched).word}</mark>`));
  assert.deepEqual(pack(again.model),current);
  assert(!inspector(again,{end:0}).includes('data-train-again'));
  const long=encode('the cat in the car in the street on the bus drinks');
  const longHtml=inspector(again,{tokens:long,text:promptText(again.model,long)});
  assert.match(longHtml,/shorten this line/);
  assert.doesNotMatch(longHtml,/data-train-again/);
  assert(await again.undo());
  assert.deepEqual(pack(again.model),before);
  assert.equal(cache.data.size,1);
  const cleared=await again.clear();
  assert.equal(cleared.ok,true);
  assert.equal(cache.data.size,0);
});

test('a question never trains the model, even on an odd sentence, and an intentional second correction wins',async()=>{
  const book=new ModelHistory(store(),arrays());
  await book.train('rows','Embeddings',rowRecipe(book.model));
  const input='The kitten drinks in car drinks', tokens=encode(input);
  const first=pack(book.model);
  const answer=ask(book.model,tokens);
  const html=inspector(book,{text:input,tokens});
  assert.match(html,/it never practised this combination/);
  assert(html.includes(`<mark>${answer.word}</mark>`));
  assert.deepEqual(pack(book.model),first);
  for(const word of ['milk','water','milk']) {
    await book.train('rows','Your example',feedbackRecipe(book.model,input,word));
    learned(book.model,input,word);
  }
  const last=pack(book.model);
  assert.throws(()=>feedbackRecipe(book.model,'new unknown combination','milk'));
  assert.throws(()=>feedbackRecipe(book.model,unseen,'unseen drink'));
  assert.throws(()=>feedbackRecipe(book.model,Array(11).fill('cat'),'milk'));
  assert.deepEqual(pack(book.model),last);
  assert.deepEqual(missedExamples(book.rounds),[],'a corrected example replaces an older answer');
  const extra={...feedbackRecipe(book.model,tokens,['water']),id:'new-lesson'};
  delete extra.personal;
  delete extra.recall;
  await book.train('model','A later lesson',extra);
  const misses=missedExamples(book.rounds);
  assert.equal(misses.length,1);
  assert.deepEqual(misses[0].expected,['milk']);
  assert.deepEqual(misses[0].actual,['water']);
  assert.match(inspector(book,{}),/data-review-line/);
  assert.deepEqual(targets(book.rounds,false,misses[0].expected)[0],['milk']);
  assert(await book.undo());
  assert.deepEqual(missedExamples(book.rounds),[]);
});

test('a new size is chosen before practice and kept through a reload. Switching it cannot erase a trained model',async()=>{
  const disk=store(), c=arrays(), book=new ModelHistory(disk,c);
  assert(sizes.length>=3);
  assert(!book.chooseWidth(999999));
  const startView=()=>inspector(book,{},{href:'#library',label:'Back'});
  assert.match(startView(),/<summary>Model size · about 100,000 weights<[/]summary>/);
  const width=sizes[1].width;
  assert(book.chooseWidth(width));
  assert.match(startView(),/<summary>Model size · about 300,000 weights<[/]summary>/);
  assert.equal(widthOf(new ModelHistory(disk,c).model),width);
  const recipe={...rowRecipe(book.model),steps:2};
  await book.train('rows','Embeddings',recipe);
  assert(!book.chooseWidth(sizes[0].width));
  const copy=new ModelHistory(disk,c);
  await copy.ready;
  assert.equal(widthOf(copy.model),width);
  assert.equal(count(copy.model),count(book.model));
  assert.deepEqual(ask(copy.model,unseen).word,ask(book.model,unseen).word);
  c.data.clear();
  const expired=new ModelHistory(disk,c);
  await expired.ready;
  assert.deepEqual(pack(expired.model),pack(book.model),'evicted arrays can be recovered from the same steps');
  const saved=JSON.parse(disk.getItem('learn-ai-model-v1'));
  const damaged=arrays();
  damaged.data.set(saved.at(-1).chunk,new Uint8Array([0]));
  const replayed=new ModelHistory(disk,damaged);
  await replayed.ready;
  assert.deepEqual(pack(replayed.model),pack(book.model),'damaged arrays can be recovered from the same steps');
});

test('an unfinished personal example cannot replace the last saved answer',async()=>{
  const tab=store(), cache=arrays(), book=new ModelHistory(tab,cache);
  await book.train('rows','Rows',{...rowRecipe(book.model),steps:2});
  const kept=pack(book.model);
  const task=book.train('rows','Your example',feedbackRecipe(book.model,unseen,'milk'));
  book.cancel();
  assert.equal(await task,null);
  assert.deepEqual(pack(book.model),kept);
  const stored=new ModelHistory(tab,cache);
  await stored.ready;
  assert.deepEqual(pack(stored.model),kept);
});

test('the TLM page uses the latest weights when testing an older map',async()=>{
  const book=new ModelHistory(store(),arrays()), back={href:'#neuron-try',label:'Back to the lesson'};
  await book.train('rows','Embeddings',rowRecipe(book.model));
  await book.train('neuron','Artificial neuron',fullRecipe('neuron',{model:book.model}));
  const current=pack(book.model);
  const maps=wordMaps(book.rounds);
  assert.deepEqual([...maps.keys()],['rows','neuron']);
  assert.deepEqual(maps.get('rows').map.tokens,encode('The kitten drinks'));
  const tokens=encode(unseen);
  const view=inspector(book,{map:'rows',text:unseen,tokens},back);
  assert.match(view,/data-word-map[^]*value="rows" selected>Animals and places/);
  assert.match(view,/Latest model · after Artificial neuron/);
  assert(view.includes(`${unseen} <mark>${ask(book.model,tokens).word}</mark>`));
  assert.doesNotMatch(view,/value="\d+"[^>]*>send a mug/);
  assert.deepEqual(pack(book.model),current);
  assert(!inspector(book,{}).includes('data-word-map'),'a lesson stays on its own example');
  assert(!inspector(book,{end:0},back).includes('data-word-map'),'a saved version is read-only');
  assert.match(inspector(book,{end:0},back),/data-latest/);
  const a=await book.train('rows','Your example',feedbackRecipe(book.model,tokens,['water']));
  assert.equal(a.slug,'rows');
  assert.equal(ask(a.after,tokens).word,'water');
  const mail='My mug is snapped and broken.';
  const reply=inspector(book,{map:'neuron',tokens:encode(mail),text:mail},back);
  assert.match(reply,/data-word-map[^]*value="neuron" selected>Damage to a mug/);
  assert.match(reply,/data-ending[^]*>send a mug<[/]option>/);
  assert.deepEqual(targets(book.rounds,true,undefined,'neuron'),[encode('send a mug'),encode('no mug')]);
  assert(await book.undo());
  assert.deepEqual(pack(book.model),current);
});

test('older sessions get a fresh tab with no copy of their training in it',async()=>{
  const book=new ModelHistory(store(),arrays());
  book.initial=start(undefined,{width:16});
  assert.match(inspector(book,{},{href:'#model',label:'Back'}),/option disabled selected>Earlier small model/);
  await book.train('model','Model weights',exerciseRecipe(book.model,'train',{drinks,at:1}));
  assert.match(inspector(book,{}),/earlier, smaller model[^]*href="#model-try" target="_blank" rel="noopener"/);
  assert.equal(widthOf(book.model),16);
});

test('the gap comparison scores every word from the gap through the end, with no change to the model',()=>{
  const model=teach(start(),exerciseRecipe(start(),'train',{drinks,at:1})).model;
  const before=pack(model), candidates=['morning','evening'], sample=[...encode('On a cold morning I drink'),'drink 2'];
  const compared=compareGap(model,sample,3,candidates);
  assert(compared[0].score>=compared[1].score);
  for (const {word,line,score} of compared) {
    assert.equal(line[3],word);
    const p=line.slice(3).reduce((a,t,i)=>a*ask(model,line.slice(0,i+3)).shares[model.words.indexOf(t)],1);
    assert(Math.abs(Math.log(p)-score)<1e-8);
  }
  assert.match(gapView(model),/one word at a time/);
  const initial=exerciseRecipe(start(),'train',{drinks,at:1});
  const html=practiceView([{slug:'model',recipe:initial,before:start(),after:model}],{tokens:sample.slice(0,-1),text:'On a cold morning I drink'},{},true);
  assert.match(html,/class="test-star fixed">I drink/);
  assert(!html.includes('data-twinkle="1-0"'),'I drink stays fixed until the model knows an animal');
  assert.deepEqual(pack(model),before);
});

test('the diagram uses both learned weights for each word, and shows the two actual signals and their decision',()=>{
  const net=network();
  for (const [i,[text]] of pairs.entries()){
    const s={...layer.start(),at:2,sent:[i]};
    const {board}=layer.draw(s), lit=net.signals(text).map(n=>n>0.5);
    assert.equal((board.match(/class="wire-scale /g)??[]).length,(text.split(' ').length+1)*2);
    assert.equal((board.match(/class="lit"/g)??[]).length,lit.filter(Boolean).length);
    assert(board.includes(`Final neuron <strong>${net.offers(text)?'New mug':'No mug'}</strong>`));
  }
});

// Every path through the suggested examples must have a useful starting
// prediction. The choices in the vocabulary experiment are deliberately open.
function allLines(slug,m) {
  const path=pathsFor(slug,m);
  const variants=path.controls[0].flatMap(a=>pathsFor(slug,m,a.tokens).controls[1]);
  return variants.map(({tokens})=>tokens);
}
for (const june of [false,true]) for (const english of [false,true]) {
  const name=`${june?"1 June":"31 May"} (${english?"English":"all languages"})`;
  test(`From ${name}, try each sentence the stars can make and each extra drink`,()=>{
    const initial=start();
    const library=teach(initial,fullRecipe('library',{model:initial,pages:file(june,english)})).model;
    const animal=teach(library,rowRecipe(library)).model;
    const probes=allLines('rows',animal);
    assert.equal(probes.length,6);
    for(const line of probes) learned(animal,line,'milk');
    // Also check the learner's own wording, without an article.
    learned(animal,'The kitten in car drinks','milk');
    const first=teach(animal,exerciseRecipe(animal,'train',{drinks,at:1})).model;
    const errors=[];
    const check=(m,tokens,want)=>{
      const got=complete(m,tokens,want.length);
      if(!equal(got,want)) errors.push(promptText(m,tokens)+' → '+got.join(' ')+', expected '+want.join(' '));
    };
    for(const trained of [0,1]) {
      const current=teach(first,exerciseRecipe(first,'teach',{drinks,at:2,trained})).model;
      const lines=allLines('model',current);
      assert.equal(lines.length,9);
      for(const line of lines) {
        const word=line.includes('i') ? (line.includes('warm')?'drink 1':line.includes('evening')?'drink 2':drinks[trained]==='coffee'?'drink 1':'drink 2') : 'milk';
        check(current,line,[word]);
      }
      check(current,encode('On a cold morning cat drinks'),['milk']);
      check(current,encode('On a cold morning I'),['drink']);
      const recipe=fullRecipe('neuron',{model:current});
      assert(!recipe.cards.some(c=>equal(c.words.slice(0,c.from),encode('My mug is snapped and broken.'))));
      const mail=teach(current,recipe).model;
      const requests=allLines('neuron',mail);
      assert.equal(requests.length,6);
      for(const line of requests) check(mail,line,encode(line.includes('whole')?'no mug':'send a mug'));
      const both=teach(mail,fullRecipe('layer',{model:mail})).model;
      const variants=allLines('layer',both);
      assert.equal(variants.length,4);
      for(const [text,replace] of pairs) check(both,encode(text),encode(replace?'send a mug':'no mug'));
    }
    assert.deepEqual(errors,[]);
  });
}

test('the first answer can be replaced by a longer reply, then restored from browser checkpoints',async()=>{
  const storage=store(),cache=arrays(), book=new ModelHistory(storage,cache);
  const recipe=fullRecipe('neuron',{model:book.model});
  await book.train('neuron','Neuron',recipe);
  const line=encode('My mug arrived whole.');
  learned(book.model,line,'no mug');
  const round=await book.train('neuron','Your example',feedbackRecipe(book.model,line,'send a mug'));
  assert.equal(round.checked,recipe.cards.length-1,'the deliberately replaced reply is no longer a retention test');
  learned(book.model,line,'send a mug');
  const html=inspector(book,{});
  assert.match(html,/from “no mug” to “send a mug”/);
  assert.match(html,/My mug is cracked and broken/);
  assert.match(html,/Chance of starting with “send”/);
  const reload=new ModelHistory(storage,cache);
  await reload.ready;
  assert(await reload.undo());
  learned(reload.model,line,'no mug');
});

test('a tab can still reload and undo when its browser will not cache the weights', async()=>{
  const disk=store(), cache={...arrays(), async put(){throw Error('Storage disabled');}};
  const book=new ModelHistory(disk,cache);
  const recipe={...rowRecipe(book.model),steps:3};
  await book.train('rows','Embeddings',recipe);
  const first=pack(book.model);
  await book.train('rows','Embeddings',recipe);
  const second=pack(book.model);
  assert(disk.getItem('learn-ai-model-v1').length<20000);
  const recovered=new ModelHistory(disk,cache);
  await recovered.ready;
  assert.deepEqual(pack(recovered.model),second);
  assert(await recovered.undo());
  assert.deepEqual(pack(recovered.model),first);
});

test('the 64 bars change with “not” and survive reload, including the new tables and their effect on the score', async()=>{
  const { signals }=await import('../js/signals.js');
  const { contributions, movements }=await import('../js/model-evidence.js');
  const { animalRecipe }=await import('../js/model-animals.js');
  const { inspectStep }=await import('../js/play/backwards.js');
  const disk=store(),cache=arrays(), book=new ModelHistory(disk,cache);
  const old=await book.train('neuron','Artificial neuron',fullRecipe('neuron',{model:book.model}));
  const round=await book.train('layer','Neural network',fullRecipe('layer',{model:book.model}));
  const {after,before}=round;
  const restored=new ModelHistory(disk,cache);
  await restored.ready;
  assert.deepEqual(pack(restored.model),pack(after));
  assert.equal(restored.invalid,false);
  assert.equal(count(after)-count(before),0);
  assert.deepEqual(before.weights.say,after.weights.say);
  for(const name of ['up','down']) {
    assert.equal(movements(old.after,after,name).added,64*176);
    assert(movements(before,after,name).changed>0);
    const table=inspector(restored,{start:0,table:name});
    assert.match(table,/This connection was added later/);
    assert.doesNotMatch(table,/NaN|undefined/);
  }
  for(const [text,yes] of pairs) {
    const tokens=encode(text);
    const answer=ask(after,tokens);
    assert.equal(answer.word,yes?'send':'no');
    const beforeStop=signals(after,answer);
    assert.equal(beforeStop.length,64);
    const html=inspector(restored,{tokens,text});
    assert.match(html,/What changed with “not”/);
    const heights=[...html.matchAll(/--level:([0-9.e+-]+)/g)].map(m=>Number(m[1]));
    assert.equal(heights.length,128);
    assert.equal(heights.filter(n=>n===1).length>=1,true);
    const j=beforeStop.findIndex(n=>n>0);
    assert(j>=0);
    for(const [i,n] of beforeStop.entries()) assert(Math.abs(heights[i]-n*heights[j]/beforeStop[j])<1e-10);
    const sums=after.words.map(w=>contributions(after,answer,w).reduce((s,c)=>s+c.product,0));
    const total=sums.reduce((s,n)=>s+Math.exp(n),0);
    for(const [i,n] of sums.entries()) assert(Math.abs(Math.exp(n)/total-answer.shares[i])<1e-8);
  }
  const dog=teach(after,animalRecipe('dog',after)).model;
  const inspected=inspectStep(dog);
  const sum=Object.values(inspected.paths).reduce((s,n)=>s+n,0);
  assert(Math.abs(sum-inspected.links.cat.slope)<1e-9);
  const edited=await restored.train('layer','Your example',feedbackRecipe(restored.model,'My mug is broken.','no mug'));
  learned(edited.after,'My mug is broken.','no mug');
  learned(edited.after,'My mug is not whole.','send a mug');
  assert(await restored.undo());
  assert.deepEqual(pack(restored.model),pack(after));
  assert(await restored.undo());
  assert(!restored.model.weights.up);
  assert.equal(ask(restored.model,'My mug is broken.').word,'send');
});

test('replaying a missing save can pause, and a new lesson cannot replace a half-opened model',async()=>{
  const disk=store(), off={...arrays(),async put(){throw Error('No space');}};
  const book=new ModelHistory(disk,off);
  await book.train('rows','Embeddings',{...rowRecipe(book.model),steps:4});
  const first=pack(book.model);
  const retry=new ModelHistory(disk,off);
  assert(retry.restoring.replay);
  retry.pauseRestore();
  assert(retry.restoring.paused);
  assert.equal(retry.chooseWidth(312),false);
  assert.equal(await retry.train('rows','Another lesson',rowRecipe(retry.model)),null);
  const progress=[];
  retry.onRestore=info=>progress.push(info.fraction);
  retry.pauseRestore();
  await retry.ready;
  assert.equal(retry.restoring,null);
  assert(progress.some(x=>x>0));
  assert.deepEqual(pack(retry.model),first);
});

test('a large model keeps the last three optimisers and can still undo further back',async()=>{
  const disk=store(), cache=arrays(), book=new ModelHistory(disk,cache);
  book.chooseWidth(568);
  const example={id:'compare',cards:[['cat','drinks','milk']],probes:[{text:'Cat drinks',target:'milk'}],steps:1};
  await book.train('rows','Embeddings',example);
  const first=book.model.weights.say.slice();
  for(let n=0;n<3;n++) await book.train('rows','Practice',example);
  const saved=()=>JSON.parse(disk.getItem('learn-ai-model-v1'));
  assert.deepEqual(saved().map(r=>r.state.learning),[false,true,true,true]);
  assert.equal(cache.data.size,4);
  const again=new ModelHistory(disk,cache);
  await again.ready;
  assert(!again.invalid);
  assert.deepEqual(again.rounds[0].after.weights.say,first);
  for(let n=0;n<3;n++) assert(await again.undo());
  assert.deepEqual(again.model.weights.say,first);
  assert(again.model.speed);
  assert(saved()[0].state.learning);
  assert.equal(cache.data.size,1);
  const last=new ModelHistory(disk,cache);
  await last.ready;
  assert.deepEqual(last.model.weights.say,first);
  assert(last.model.speed);
});
