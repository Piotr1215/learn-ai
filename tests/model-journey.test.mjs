// An exercise may keep a picture, play a recording or train the learner's
// model. The history, prediction and numbers must agree on which one it did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { course, allActivities } from '../js/course.js';
import { keyboard } from '../js/data.js';
import { purpose, firstMove } from '../js/instructions.js';
import { count } from '../js/tiny.js';
import { ask, encode, prepare, recipes, start, teach, pack, widthOf } from '../js/shared-model.js';
import { ModelHistory, prediction, inTab } from '../js/model-history.js';
import { stepFor, defaultSheet, questions, openProblem, needs, sheetRecipe, sheetLines, fullRecipe, typedLine } from '../js/model-path.js';
import { movements, valueAt, backwards, trial, lossPair, contributions, blocked, omitWeight } from '../js/model-evidence.js';
import { trainingReport, roundResult } from '../js/model-report.js';
import { inspector } from '../js/tlm.js';
import { helpPage, promptFor, factsPage } from '../js/learning-help.js';
import { recordings } from '../tools/teaching.mjs';

const names = ['iced coffee', 'gin & tonic'];
const sheet = { ...defaultSheet(), names };
const tab = () => {
  const values = new Map();
  return {values, getItem:key=>values.get(key) ?? null, setItem:(key,v)=>values.set(key,v), removeItem:key=>values.delete(key)};
};
const inspect = (book,state={})=>inspector(book,state,{href:'#model',label:'Back'});
const weights = model => pack(model, {learning:false});
const noHoles = html => assert.doesNotMatch(html,/\b(?:NaN|undefined|Infinity|null)\b|\[object Object\]/);
const near = (a,b,tolerance=1e-8)=>assert(Math.abs(a-b)<tolerance,`${a} is not close to ${b}`);
const run = (book,r,slug='model')=>book.train(slug,r.id,r);
const dataFor = slug => recordings(needs[slug]??[]);

test('every decision on the raw file reaches the first training round, including copies and unrelated text',()=>{
  for (const repeat of [true,false]) for (const advert of [true,false]) {
    const file = {...sheet,repeat,advert};
    const before = start(), recipe=sheetRecipe(file,before);
    assert.deepEqual(recipe.cards.slice(0,2).map(c=>c.slice(0,-1)),keyboard.examples.map(encode));
    assert.deepEqual(Object.values(recipe.labels),names);
    assert.equal(recipe.cards.length,2+Number(repeat)+Number(advert));
    if(repeat) assert.deepEqual(recipe.cards[0],recipe.cards[2]);
    assert.equal(recipe.cards.some(c=>c.includes('subscribe')),advert);
    assert.equal(sheetLines(file).length,recipe.cards.length);
    assert.equal(before.round,0);
    assert.equal(before.words.length,0);
  }
  const pages = ['Opening days are Monday and Tuesday.\nLast pickup is at 6.', 'A line kept by the reader.'];
  const lesson = fullRecipe('library',{model:start(),pages});
  assert.deepEqual(lesson.cards,pages.flatMap(p=>p.split('\n').map(encode)));
  assert.equal(lesson.probes[0].target,'6');
});

test('restore every before and after snapshot, train on, replace the examples and undo after a reload', async()=>{
  const storage = tab(), original = new ModelHistory(storage);
  original.keepExamples(sheet);
  await run(original,recipes.drinks(names,original.model));
  await run(original,recipes.extra(names,1,original.model));
  await run(original,recipes.file(['Last pickup is at 6.', 'The shop is open on Fridays.']),'library');
  const copy = new ModelHistory(storage);
  assert.equal(copy.note,inTab);
  assert.deepEqual(copy.sheet,sheet);
  assert.equal(copy.rounds.length,3);
  assert.equal(copy.rounds[0].after.frozen,true);
  for (const [i,r] of copy.rounds.entries()) {
    for(const part of ['before','after']) assert.deepEqual(weights(r[part]),weights(original.rounds[i][part]));
    noHoles(inspect(copy,{end:i,start:0}));
  }
  const next=recipes.drinks(['cocoa','milk'],original.model);
  const reference=teach(original.model,next).model;
  await run(copy,next);
  const again=new ModelHistory(storage);
  assert.deepEqual(pack(again.model),pack(reference));
  assert.deepEqual(again.model.learned.map(l=>l.id),['file','drinks']);
  assert(await again.undo());
  assert.deepEqual(pack(again.model),pack(original.model));
  assert.deepEqual(pack(new ModelHistory(storage).model),pack(original.model));
  again.clear();
  assert.equal(storage.values.size,0);
  assert.equal(again.model.round,0);
  assert.equal(again.sheet,undefined);
});

test('leaving during training, starting twice and an interrupted undo cannot publish a partial model', async()=>{
  const storage = tab(), book = new ModelHistory(storage);
  const recipe=recipes.drinks(names,book.model);
  const task=run(book,recipe);
  assert(book.busy);
  assert.equal(await run(book,recipe),null);
  book.cancel();
  assert.equal(await task,null);
  assert.equal(book.rounds.length,0);
  assert.equal(storage.values.size,0);
  await run(book,recipe);
  await run(book,recipes.extra(names,0,book.model));
  const loaded = new ModelHistory(storage);
  const undo=loaded.undo();
  loaded.cancel();
  assert.equal(await undo,false);
  assert.deepEqual(pack(loaded.model),pack(book.model));
  assert.deepEqual(pack(new ModelHistory(storage).model),pack(book.model));
});

test('a malformed save or a full tab reports the recovery instead of claiming stale weights were saved',async()=>{
  const storage=tab();
  storage.setItem('learn-ai-model-v1','[{}]');
  const book=new ModelHistory(storage);
  assert.match(book.note,/unreadable/);
  assert.equal(book.model.round,0);
  storage.setItem=()=>{throw Error('quota');};
  await run(book,recipes.drinks(names,book.model));
  assert.match(book.note,/could not save/);
  assert.equal(book.model.round,1);
  assert.equal(new ModelHistory(storage).model.round,0);
  assert.equal(storage.values.size,0);
});

test('Recover after a partial storage failure in either direction',async()=>{
  for (const failed of ['learn-ai-examples-v1','learn-ai-model-v1']) {
    const storage=tab(), set=storage.setItem;
    let blocked=failed;
    storage.setItem=(key,value)=>{ if(key===blocked) throw Error('quota'); set(key,value); };
    const book=new ModelHistory(storage);
    book.keepExamples(sheet);
    await run(book,recipes.drinks(names,book.model));
    if(failed==='learn-ai-model-v1') book.keepExamples(sheet);
    assert.deepEqual(book.sheet,sheet);
    assert.equal(book.model.round,1);
    assert.equal(book.rounds.length,1);
    assert.match(book.note,/could not save/);
    assert.equal(storage.getItem(failed),null);
    blocked=null;
    if(failed==='learn-ai-examples-v1') book.keepExamples(sheet);
    else {
      await run(book,recipes.extra(names,0,book.model));
      assert.equal(book.model.round,2);
    }
    assert.doesNotMatch(book.note,/could not save/);
    const loaded=new ModelHistory(storage);
    assert.deepEqual(loaded.sheet,sheet);
    assert.deepEqual(pack(loaded.model),pack(book.model));
  }
});

test('invalid training and cancellation preserve the last completed round across reload',async()=>{
  const storage=tab(), book=new ModelHistory(storage);
  book.keepExamples(sheet);
  await run(book,recipes.drinks(names,book.model));
  const saved=pack(book.model), rounds=book.rounds.length;
  await assert.rejects(run(book,{id:'empty',cards:[],steps:1}));
  assert.deepEqual(pack(book.model),saved);
  assert.equal(book.rounds.length,rounds);
  const task=run(book,recipes.extra(names,0,book.model));
  book.cancel();
  assert.equal(await task,null);
  assert.deepEqual(pack(book.model),saved);
  const loaded=new ModelHistory(storage);
  assert.deepEqual(pack(loaded.model),saved);
  assert.equal(loaded.rounds.length,rounds);
  assert.deepEqual(loaded.sheet,sheet);
});

test('invalid rehearsal fractions and empty probes leave the completed round intact',async()=>{
  const storage=tab(), book=new ModelHistory(storage);
  await run(book,recipes.drinks(names,book.model));
  const saved=pack(book.model), rounds=book.rounds.length;
  const valid=recipes.extra(names,0,book.model);
  for(const bad of [{...valid,rehearse:-0.01},{...valid,rehearse:1.01},{...valid,probes:[]}]) {
    await assert.rejects(run(book,bad));
    assert.deepEqual(pack(book.model),saved);
    assert.equal(book.rounds.length,rounds);
    assert.deepEqual(pack(new ModelHistory(storage).model),saved);
  }
});

test('history refuses undo when empty or training, and can train immediately after undo',async()=>{
  const book=new ModelHistory(tab());
  assert.equal(await book.undo(),false);
  await run(book,{...recipes.drinks(names,book.model),steps:4});
  await run(book,{...recipes.extra(names,0,book.model),steps:4});
  const saved=pack(book.model);
  const pending=run(book,{...recipes.extra(names,1,book.model),steps:4});
  assert.equal(await book.undo(),false);
  book.cancel();
  assert.equal(await pending,null);
  assert.deepEqual(pack(book.model),saved);
  assert.equal(await book.undo(),true);
  assert.equal(book.busy,false);
  const result=await run(book,{...recipes.extra(names,1,book.model),steps:4});
  assert.ok(result);
  assert.equal(book.rounds.length,2);
});

test('a short round batches steps in one frame and reports completion',async t=>{
  t.mock.method(performance,'now',()=>0);
  const book=new ModelHistory(tab()), progress=[];
  const recipe={...recipes.drinks(names,book.model),steps:8};
  await book.train('model','Drinks',recipe,(...args)=>progress.push(args));
  assert.deepEqual(progress[0],[0,recipe.steps]);
  assert.deepEqual(progress.at(-1),[recipe.steps,recipe.steps]);
  assert(progress.some(([step],i)=>i>0 && step-progress[i-1][0]>1));
});

test('a read failure for one saved item does not prevent restoring the other',async()=>{
  const storage=tab(), book=new ModelHistory(storage);
  book.keepExamples(sheet);
  await run(book,recipes.drinks(names,book.model));
  const get=storage.getItem;
  for(const failed of ['learn-ai-examples-v1','learn-ai-model-v1']) {
    storage.getItem=key=>{ if(key===failed) throw Error('unavailable'); return get(key); };
    const loaded=new ModelHistory(storage);
    if(failed==='learn-ai-examples-v1') assert.deepEqual(pack(loaded.model),pack(book.model));
    else assert.deepEqual(loaded.sheet,sheet);
  }
});

test('a saved visit cannot supply model data and a damaged optimiser is detected on reload',async()=>{
  const storage=tab(), book=new ModelHistory(storage);
  const visit={sheet,choice:'cold'};
  await book.train('model','Drinks',sheetRecipe(sheet,book.model),undefined,visit);
  const key='learn-ai-model-v1', data=JSON.parse(storage.getItem(key));
  data[0].visit.model={round:99};
  storage.setItem(key,JSON.stringify(data));
  const loaded=new ModelHistory(storage);
  assert.equal(loaded.last().visit.model,undefined);
  assert.deepEqual(loaded.last().visit.sheet,sheet);
  data[0].state.fade=[null,1];
  storage.setItem(key,JSON.stringify(data));
  assert.match(new ModelHistory(storage).note,/unreadable/);
});

test('a typed line uses a whole drink name and can distinguish an ordinary word from a drink',async()=>{
  const book=new ModelHistory(tab());
  await run(book,recipes.drinks(['morning','gin & tonic']));
  const current=pack(book.model);
  for(const [text,drink] of [['In the morning I drink Gin & Tonic','drink 2'],['In the morning I drink “morning”','drink 1'],['In the morning I drink "morning"','drink 1']]){
    const tokens=typedLine(book.model,text);
    assert.deepEqual(tokens,['in','the','morning','i','drink',drink]);
    assert.deepEqual(prediction(book.model,{text,tokens,target:'on'}).tokens,tokens);
    const report=inspect(book,{text});
    noHoles(report);
    assert.doesNotMatch(report,/has no entry/);
  }
  assert.deepEqual(pack(book.model),current);
  await run(book,recipes.drinks(['morning','mint cocoa'],book.model));
  const text='I drink mint cocoa', tokens=typedLine(book.model,text);
  assert.deepEqual(tokens,['i','drink','drink 3']);
  const probe={text,tokens,target:'drink 3'};
  assert.deepEqual(prediction(book.model,probe).tokens,tokens);
  assert.equal(prediction(book.rounds[0].after,probe),null);
  assert.match(inspect(book,{end:0,text}),/no entry for “mint cocoa”/);
});

test('the panel names the lesson, and an answer stands under the button that asked for it',async()=>{
  const book=new ModelHistory(tab());
  await book.train('model','Train your model',recipes.drinks(names));
  await book.train('counting','Counting',fullRecipe('counting',{model:book.model,state:{},data:dataFor('counting')}));
  const quiet=inspect(book), asked=inspect(book,{text:'The cat is'});
  assert.match(quiet,/Results from the lesson “Counting”/);
  assert.doesNotMatch(quiet,/[Rr]ound \d/,'a number of rounds says nothing about the lesson');
  assert.match(quiet,/data-remove="0"[^>]*>The .*?data-remove="1"[^>]*>(cat|dog) .*?data-remove="2"[^>]*>is /,'the first question comes from the lines of this lesson');
  assert.match(quiet,/class="asked"[^>]*><\/div>/);
  assert(asked.indexOf('Your model’s next word')>asked.indexOf('Ask my model'));
  const top=html=>html.slice(html.indexOf('model-answer'),html.indexOf('practice-list'));
  assert.equal(top(asked),top(quiet),'a question leaves the result of the lesson alone');
});

test('trials, backpropagation, the committed step and the inspector use exactly the same weight',()=>{
  for (const i of [0,1,null]) {
    let model=start();
    if(i!=null) {
      model=teach(model,recipes.drinks(names,model)).model;
      model=teach(model,recipes.extra(names,i,model)).model;
    }
    const original=pack(model);
    const loss=stepFor('loss',{model,sheet});
    const selected=loss.probe.target;
    const descent=stepFor('descent',{model,sheet,selected});
    const back=stepFor('backpropagation',{model,sheet,selected});
    const stage=stepFor('stride',{model,sheet,selected});
    assert(stage.previewOnly);
    assert.equal(stage.selectedOption,'large');
    assert.equal(stage.recipe.rate,1);
    for (const [choice,rate] of [['medium',.03],['tiny',.001]]) {
      const step=stepFor('stride',{model,sheet,choice,selected});
      assert(!step.previewOnly);
      assert.equal(step.recipe.rate,rate);
    }
    assert.deepEqual(back.probe,descent.probe);
    assert.deepEqual(stage.probe,loss.probe);
    assert.deepEqual(pack(back.preview),pack(prepare(model,back.recipe)));
    const copies=lossPair(back.preview,back.probe);
    assert.equal(copies.lower.word,copies.higher.word);
    assert.notEqual(copies.lower.loss,copies.higher.loss);
    const x=trial(back.preview,back.probe,.00001);
    const gradient=backwards(back.preview,back.probe);
    const t=gradient.slope.say[x.index];
    near(x.slope,t,1e-6);
    assert.equal(gradient.total,count(back.preview));
    assert(gradient.changed>0 && gradient.changed<=gradient.total);
    assert.equal(valueAt(back.preview,'say',x.row,x.column),x.weight);
    const result=teach(model,back.recipe);
    assert.equal(result.model.weights.say[x.index],Math.fround(x.weight-back.recipe.rate*t));
    assert.deepEqual(gradient.slope,result.slope);
    assert.deepEqual(pack(model),original);
  }
});

test('looking inside respects vocabulary growth, adds real contributions and only blocks a link for that guess',()=>{
  const m=teach(start(),recipes.drinks(names)).model;
  const before=pack(m);
  const next=prepare(m,recipes.banks());
  assert(next.words.length>m.words.length);
  for (const table of ['word','say']) {
    const delta=movements(m,next,table);
    assert.equal(delta.changed,0);
    assert.equal(delta.added,widthOf(next)*(next.words.length-m.words.length));
  }
  assert.equal(valueAt(m,'say',0,m.words.length),null);
  const a=ask(m,keyboard.line);
  const cut=blocked(m,a,2);
  assert.equal(cut.looks.at(-1)[2],0);
  assert(a.looks.at(-1)[2]>0);
  assert.notDeepEqual(a.shares,cut.shares);
  const scores = m.words.map(w=>contributions(m,a,w).reduce((sum,c)=>sum+c.product,0));
  const total = scores.map(s=>Math.exp(s)).reduce((x,y)=>x+y);
  for (const [i,s] of scores.entries()) near(Math.exp(s)/total,a.shares[i],1e-6);
  assert.deepEqual(pack(m),before);
});

test('every lesson has a goal, a first move and a problem that leads to the next lesson',()=>{
  for(const {slug} of allActivities){
    assert.match(questions[slug],/\?$/);
    if(slug!=='whole') assert(openProblem[slug]?.length>20,slug);
    for(const phrase of [purpose(slug),firstMove(slug)]) assert(phrase?.length>5,slug);
    const model=start(), {recipe}=stepFor(slug,{model,sheet,data:dataFor(slug)});
    if(recipe) for(const p of recipe.probes) assert(prediction(prepare(model,recipe),p),slug);
    assert.equal(model.round,0);
  }
});

test('a learner can remove the strongest contribution to either drink on a copy',()=>{
  const model=teach(start(),sheetRecipe(sheet,start())).model;
  const original=pack(model);
  for (const [j,choice] of ['morning','cold'].entries()) {
    const guide=stepFor('next',{model,sheet,choice});
    assert.equal(model.labels[guide.probe.target],names[j]);
    const {term,before,after}=omitWeight(model,guide.probe);
    const copy=structuredClone(model.weights);
    copy.say[term.row*model.words.length+term.column]=0;
    assert.deepEqual(after, prediction({...model,weights:copy},guide.probe));
    assert.equal(Math.sign(before.target-after.target),Math.sign(term.product));
    assert.notEqual(before.target,after.target);
    assert.deepEqual(pack(model),original);
  }
});

test('training continues on the same weights, and the exercise says what changed without a score',async()=>{
  const storage=tab();
  let book=new ModelHistory(storage), selected;
  const trained=[];
  for(const {slug,name} of course) for(const phase of slug==='model'?['','extra']:['']){
    const model=book.model, original=pack(model);
    const guide=stepFor(slug,{model,sheet,data:dataFor(slug),selected,phase,choice:slug==='stride'?'medium':undefined});
    if(slug==='loss') selected=guide.probe.target;
    if(!guide.recipe) continue;
    const r=await book.train(slug,name,guide.recipe);
    trained.push(guide.recipe.id);
    for (const table of Object.keys(model.weights)) assert.equal(movements(model,r.before,table).changed,0,table);
    const detail=trainingReport(book.rounds,r), result=roundResult(r);
    assert.match(detail,/Before[^]*After/);
    noHoles(detail);noHoles(result);
    assert.doesNotMatch(result,/%/,'a chance is a detail for the bar under the exercise');
    assert.match(result,/<mark>|test-answer/,slug);
    assert.equal(r.after.round,trained.length);
    assert.deepEqual(pack(model),original);
    book=new ModelHistory(storage);
    assert.deepEqual(pack(book.model),pack(r.after));
  }
  assert.deepEqual(trained,['embeddings','drinks','extra','neuron','layer','banks','reading','correction','scale','replies','preference','practice','lora']);
  noHoles(inspect(book,{end:trained.length-1,start:0,table:'word',row:null,col:null}));
  assert.doesNotMatch(inspector(book,{},null),/<h1|model-back/,'inside a lesson the view has no page title and no way back');
  assert.match(inspector(new ModelHistory(tab()),{},null),/hasn’t practised anything yet/);
});

test('a learner can inspect or copy a question without a service, a secret, or a revealed answer',()=>{
  const input={route:'loss',title:'Loss',goal:'Is it closer?',instructions:'Try both.',simple:'Compare the scores.',visible:'<milk & tea>'};
  const text=promptFor(input);
  assert(text.includes('\n“<milk & tea>”'));
  assert.doesNotMatch(text,/\\n/);
  assert.match(text,/one hint/);
  assert.ok(text.includes('My goal\nIs it closer?\n\nCurrent step\nTry both.'));
  assert.ok(promptFor({...input,visible:'cat\nkitten'}).includes('“cat\nkitten”'));
  const plain=helpPage(input,false);
  assert.match(plain,/Prompt preview[\s\S]+Copy prompt[\s\S]+<dt>Try this[\s\S]+<dt>Hint/);
  assert.match(plain,/paste it into ChatGPT/);
  assert.match(plain,/internet access/);
  assert.match(text,/I’m working through Learn AI.*large language models \(LLMs\)/);
  assert.match(text,/Across 29 lessons.*pretrain.*fine-tune/);
  assert.match(plain,/&#60;milk &#38; tea&#62;/);
  assert.doesNotMatch(plain,/data-browser-help|<script|href=|src=|<form/);
  assert.doesNotMatch(plain.replace(/<textarea[^>]*>[\s\S]*?<\/textarea>/,''),/https?:\/\//);
  assert.match(helpPage(input,true),/data-browser-help/);
  assert.match(promptFor({...input,result:true}),/Explain what changed/);
  assert.equal(factsPage('',()=>'<a>Evidence</a>').match(/data-fact="/g).length,allActivities.length);
});

test('each copied exercise points to its public page and the module that exports the activity',async()=>{
  const repo='https://github.com/Piotr1215/learn-ai';
  for (const lesson of allActivities) {
    const text=promptFor({title:lesson.name,route:lesson.slug});
    assert.ok(text.includes(`https://learn-ai.cloudrumble.net/#${lesson.slug}\nRepository: ${repo}\n`));
    const [,key,file]=text.match(/follow the “(\w+)” export\): (\S+)/);
    assert.ok(file.startsWith(repo+'/blob/main/js/play/'));
    const group=await import('../js/'+file.split('/main/js/')[1]);
    assert.equal(group[key],lesson.play,lesson.slug);
  }
});

test('the first guess is inspectable with the exact selected entries before any training',()=>{
  const storage=tab(), book=new ModelHistory(storage);
  assert.match(inspect(book),/Prepare my first examples/);
  const draft={...sheet,advert:true};
  book.keepExamples(draft);
  const recipe=sheetRecipe(draft,book.model), ready=prepare(book.model,recipe);
  assert.match(inspect(book),/Click here to subscribe/);
  assert(inspect(book).includes(`${ready.words.length} word entries`));
  assert.equal(book.model.round,0);
  assert.equal(book.model.words.length,0);
  assert.equal(storage.values.size,1);
});

test('each link test uses the selected word, with and without that connection on the same weights',()=>{
  const m=teach(start(),recipes.banks()).model, before=pack(m);
  const line=recipes.banks().probes[0].text, tokens=encode(line);
  for(let n=2;n<=tokens.length;n++){
    const r=ask(m,tokens.slice(0,n));
    for(let i=0;i<n-1;i++){
      const changed=blocked(m,r,i);
      assert.equal(changed.looks.at(-1)[i],0);
      assert(changed.shares.every(Number.isFinite));
    }
  }
  assert.deepEqual(pack(m),before);
});

test('inspect a weight in any table, including an entry or a whole prompt absent from a previous round',async()=>{
  const book=new ModelHistory(tab());
  await run(book,recipes.drinks(['morning','<i>tea</i>']));
  await run(book,recipes.file(['Last pickup is at 6.']),'library');
  const current = pack(book.model);
  for(const table of Object.keys(book.model.weights)){
    const state={start:0,end:1,table,col:null,row:null};
    const report=inspect(book,state);
    noHoles(report);
    assert.doesNotMatch(report,/<i>tea/);
    assert.match(report,/morning \(the drink\)/);
    assert.match(report,/morning \(the word\)/);
    assert.match(report,/unfamiliar words/);
    assert.match(report,/first had all these words after training 2/);
    assert.match(report,/Follow my first example/);
    assert.doesNotMatch(report,/data-compare="0"/);
  }
  assert.match(inspect(book,{text:''}),/Choose at least one word/);
  assert.match(inspect(book,{text:'cloud'}),/no entry/);
  assert.deepEqual(pack(book.model),current);
});

test('probing the same line across rounds leaves each future prediction untouched',async()=>{
  const book=new ModelHistory(tab());
  const first=await run(book,recipes.drinks(names));
  const second=await run(book,recipes.extra(names,0,book.model));
  const probe=second.recipe.probes[0];
  const saved=pack(book.model);
  const one=inspect(book,{end:0,pinned:probe});
  const two=inspect(book,{end:1,pinned:probe});
  for(const html of [one,two]) {
    assert.match(html,/On a cold morning I drink/);
    assert.match(html,/after each training/);
    assert.match(html,/File removed/);
    assert.match(html,/weights changed/);
  }
  assert.notEqual(prediction(first.after,probe).target,prediction(second.after,probe).target);
  assert.deepEqual(pack(book.model),saved);
});

test('a prediction never needs to retrieve the practice lines or the optimiser',()=>{
  const input=recipes.drinks(names), m=teach(start(),input).model;
  const noFile={words:m.words, weights:m.weights, labels:m.labels, learned:[], cards:[]};
  for(const p of input.probes) assert.deepEqual(ask(noFile,p.text).shares,ask(m,p.text).shares);
});

test('the two places lose their distinction when the model cannot use the only different word',()=>{
  const model=teach(start(),recipes.banks()).model;
  const [river,city]=recipes.banks().probes.map(p=>ask(model,p.text));
  assert.notEqual(river.word,city.word);
  assert.deepEqual(blocked(model,river,1).shares,blocked(model,city,1).shares);
  const guide=stepFor('attention',{model,sheet});
  assert.equal(guide.recipe,undefined,'the current model already knows the place words');
});
