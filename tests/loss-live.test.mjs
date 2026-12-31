import test from 'node:test';
import assert from 'node:assert/strict';
import { loss } from '../js/play/loss.js';
import { start, teach, pack, recipes } from '../js/shared-model.js';
import { animalRecipe, animalStart } from '../js/model-animals.js';
import { lossPair } from '../js/model-evidence.js';

const probe={text:'The cat is',target:'purring'};
const snapshot=model=>structuredClone(pack(model,{learning:!model.frozen}));
const act=(state,action,value,data)=>loss.act(state,action,value,undefined,data);
const render=(state,data)=>{
  const view=loss.draw(state,data);
  for(const key of ['hint','head','goal','board','copy']) assert.equal(typeof view[key],'string',key);
  assert.equal(typeof view.done,'boolean');
  assert.ok(loss.tell(state,data).trim());
  return view;
};
const content=view=>[view.hint,view.head,view.goal,view.board,view.copy].join(' ')
  .replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi,' ')
  .replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const trueWinner=pair=>pair.lower.loss<pair.higher.loss?'a':pair.higher.loss<pair.lower.loss?'b':'tie';
const noRevealedWinner=text=>assert.doesNotMatch(text,/copy\s*[ab]\s+(?:has|gets|gives|shows|is)\s+(?:the\s+)?(?:smaller|lower|less|winner)/i);
const nameWinner=(text,winner)=>{
  if(winner==='tie') assert.match(text,/\b(?:tie|equal|same)\b/i);
  else {
    const copy=`(?:copy\\s*)?${winner}`;
    assert.match(text,new RegExp(`(?:${copy}\\b.{0,140}\\b(?:lower|smaller|less|wins?|winner)|\\b(?:lower|smaller|less|wins?|winner)\\b.{0,140}\\b${copy}\\b)`,'i'));
    assert.match(text,/\b(?:higher|larger|greater|more)\b/i);
  }
};

for(const kind of ['fresh','trained']) test(`${kind} reader checks both predictions before seeing the true result`,()=>{
  const previous=kind==='fresh'?start():teach(start(),recipes.drinks(['tea','coffee'])).model;
  const model=teach(previous,animalRecipe('dog')).model;
  const data=kind==='fresh'?{}:{model}, before=snapshot(model);
  const pair=lossPair(animalStart(model),probe), winner=trueWinner(pair);
  assert.ok(Number.isFinite(pair.lower.loss) && Number.isFinite(pair.higher.loss));
  for(const order of [['top','chance'],['chance','top']]) for(const guess of ['a','b','tie']) {
    const firstScreen=loss.start();
    assert.match(content(render(firstScreen,{model:previous})),/dog is barking/i);
    assert.equal(act(firstScreen,'check','top',data),firstScreen);
    const state=act(firstScreen,'practise','dog',data);
    assert.deepEqual(loss.resumeRound('dog'),state);
    const initial=render(state,data), opening=content(initial);
    assert.match(opening,/purring/i);
    assert.match(opening,/fitness function/i);
    assert.equal(pair.lower.word,'barking');
    assert.equal(pair.higher.word,'barking');
    assert.match(opening,/copy\s*a/i);
    assert.match(opening,/copy\s*b/i);
    noRevealedWinner(opening);
    assert.equal(initial.done,false);
    assert.deepEqual(act(state,'grade',guess,data),state,'cannot grade before checking');
    const first=act(state,'check',order[0],data);
    assert.notEqual(first,state);
    const firstView=render(first,data);
    assert.equal(firstView.done,false);
    noRevealedWinner(content(firstView));
    if(order[0]==='top') assert.doesNotMatch(content(firstView),/\d\s*%/,'the chance check remains hidden');
    assert.deepEqual(act(first,'check',order[0],data),first,'a repeated check does nothing');
    assert.deepEqual(act(first,'grade',guess,data),first,'one check is not enough');
    const both=act(first,'check',order[1],data);
    assert.notEqual(both,first);
    assert.equal(render(both,data).done,false);
    const finished=act(both,'grade',guess,data);
    assert.notEqual(finished,both);
    assert.deepEqual(loss.resumeRound('loss',loss.bookmark(finished)),finished);
    const result=render(finished,data), shown=content(result);
    assert.equal(result.done,true);
    assert.match(shown,/copy\s*a/i);
    assert.match(shown,/copy\s*b/i);
    assert.match(shown,/\bloss\b/i);
    assert.match(shown,/\b(?:chance|probability)\b/i);
    nameWinner(shown,winner);
    assert.doesNotMatch(shown,/-?\d+\.\d{6,}/);
    assert.deepEqual(snapshot(model),before);
  }
});

test('training is a single explicit correction, measured on the same line and same word list', async()=>{
  const {fullRecipe}=await import('../js/model-path.js');
  const drinks=teach(start(),recipes.drinks(['tea','coffee'])).model;
  const model=teach(drinks,animalRecipe('dog')).model;
  const frozen=Object.freeze({...model,frozen:true});
  const data={model:frozen};
  const end=[['practise','dog'],['check','chance'],['check','top'],['grade','a']].reduce((s,[a,v])=>act(s,a,v,data),loss.start());
  assert.equal(loss.usesModel,true);
  const x=fullRecipe('loss',{model,state:end});
  const {before,model:after,probes}=teach(model,x);
  assert.deepEqual(pack(before),pack(animalStart(model)));
  assert.equal(after.round,model.round+1);
  assert.equal(after.steps,model.steps+1);
  assert.deepEqual(before.words,after.words);
  assert.deepEqual(x.probes,[probe]);
  assert.ok(probes[0].before.target<probes[0].after.target);
  const v=render(end,{model:Object.freeze({...before,frozen:true}),after});
  assert.match(v.hint,/your model/i);
  assert.match(v.head,/still wrong, but closer/i);
  assert.match(v.copy,/loss/i);
  assert.match(v.result,/training-result/);
  assert.doesNotMatch(v.board,/Copy [AB]/);
  assert.match(v.board,/Before.*After/s);
  assert.notDeepEqual(before.weights.say,after.weights.say);
});

test('the first practice and the correction can be resumed and undone independently', async()=>{
  const { ModelHistory }=await import('../js/model-history.js');
  const { exerciseRecipe, fullRecipe }=await import('../js/model-path.js');
  const items = new Map(), storage={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v)};
  const open=()=>new ModelHistory(storage);
  let book=open();
  const first=act(loss.start(),'practise','dog');
  const recipe=exerciseRecipe(book.model,'practise',first);
  assert.equal(recipe.id,'dog');
  assert.deepEqual(recipe.cards,[{words:['the','dog','is','barking'],from:3}]);
  await book.train('loss','The dog is barking',recipe,undefined,loss.bookmark(loss.start()));
  const dog=snapshot(book.model);
  book=open();
  const resume=()=>loss.resumeRound(book.last().recipe.id,book.last().visit);
  assert.deepEqual(resume(),first);
  assert.deepEqual(snapshot(book.model),dog);
  const end=[['check','top'],['check','chance'],['grade','b']].reduce((s,[a,v])=>act(s,a,v),resume());
  const lesson=fullRecipe('loss',{model:book.model,state:end});
  await book.train('loss','Loss',lesson,undefined,loss.bookmark(end));
  const result=snapshot(book.model);
  book=open();
  assert.deepEqual(resume(),end);
  assert.deepEqual(snapshot(book.model),result);
  assert.equal(book.last().slug,'loss');
  const v=render(end,{model:book.last().before,after:book.model});
  assert.equal(v.head,'Still wrong, but closer.');
  assert.match(v.copy,/zero.*loss.*fell/);
  assert.ok(await book.undo());
  assert.deepEqual(snapshot(book.model),dog);
  assert.ok(await book.undo());
  assert.deepEqual(snapshot(book.model),snapshot(start()));
});
