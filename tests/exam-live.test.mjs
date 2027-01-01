import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, teach, pack, unpack, ask } from '../js/shared-model.js';
import { animalRecipe } from '../js/model-animals.js';
import { fullRecipe, exerciseRecipe } from '../js/model-path.js';
import { exam } from '../js/play/exam.js';
import { copies, surprise } from '../js/play/library.js';

const snapshot=model=>structuredClone(pack(model,{learning:!model.frozen}));
const act=(state,action,value,data)=>exam.act(state,action,value,undefined,data);
const text=html=>html.replace(/<[^>]*>/g,' ').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n)))
  .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ');
const content=view=>text([view.head,view.goal,view.board,view.hint,view.copy,view.result].filter(x=>typeof x==='string').join(' '));
const viewOf=(state,data)=>{
  const view=exam.draw(state,data);
  for(const key of ['head','goal','board','hint','copy']) assert.equal(typeof view[key],'string');
  assert.equal(typeof view.done,'boolean');
  assert.ok(exam.tell(state,data).trim());
  return view;
};
const path=(width=176)=>['dog','loss','descent','backpropagation','stride'].reduce((m,id)=>teach(m,animalRecipe(id,m)).model,start(undefined,{width}));
const display=(m,word)=>m.labels?.[word] ?? word;
const expectedQuestions=[{text:'Is the cat',target:'purring'},{text:'Is the dog',target:'barking'}];
const growing=JSON.parse(readFileSync(new URL('../data/growing.json',import.meta.url)));

test('a fresh model must request its primer and the stage can use an example',()=>{
  assert.equal(exam.usesModel,true);
  const model=start(), saved=snapshot(model), data={model};
  const initial=exam.start(), original=structuredClone(initial);
  assert.equal(viewOf(initial,data).done,false);
  for(const choice of ['old','new']) assert.deepEqual(act(initial,'test',choice,data),initial);
  const primed=act(initial,'prime','animals',data);
  assert.notEqual(primed,initial);
  assert.deepEqual(initial,original);
  assert.deepEqual(snapshot(model),saved);
  const restored=exam.resumeRound('animals');
  assert.ok(restored);
  viewOf(restored,data);
  const stage=exam.start();
  const next=act(stage,'test','new',{});
  assert.notEqual(next,stage);
  const shown=content(viewOf(next,{}));
  assert.match(shown,/\bexample\b/i);
  assert.match(shown,/is the cat/i);
  assert.match(shown,/is the dog/i);
});

for(const width of [16,176]) test(`the actual ${width}-wide model tests both questions, without changing its weights or the prior states`,()=>{
  const model=path(width), saved=snapshot(model);
  const frozen=unpack(pack(model,{learning:false})), frozenSaved=snapshot(frozen);
  for(const learner of [model,frozen]) for(const visitOld of [false,true]) {
    const data={model:learner}, original=exam.start(), initial=content(viewOf(original,data));
    assert.doesNotMatch(initial,/overfitting|held[\s-]+out data/i);
    assert.equal(ask(learner,'The cat is').word,'purring');
    assert.equal(ask(learner,'The dog is').word,'barking');
    assert.equal(expectedQuestions.some(p=>ask(learner,p.text).word!==p.target),width===16);
    let state=original;
    if(visitOld) {
      state=act(original,'test','old',data);
      assert.notEqual(state,original);
      const old=content(viewOf(state,data));
      assert.match(old,/the cat is/i);
      assert.match(old,/the dog is/i);
      assert.doesNotMatch(old,/overfitting|held[\s-]+out data/i);
      assert.equal(viewOf(state,data).done,false);
    }
    const oldState=structuredClone(state), next=act(state,'test','new',data);
    assert.notEqual(next,state);
    assert.deepEqual(state,oldState);
    const shown=content(viewOf(next,data));
    assert.match(shown,width===16 ? /caught a mistake/i : /both questions passed/i);
    for(const pattern of [/is the cat/i,/is the dog/i,/held[\s-]+out data/i,/overfitting/i]) assert.match(shown,pattern);
    for(const p of expectedQuestions) assert.ok(shown.includes(display(learner,ask(learner,p.text).word)));
    assert.equal(viewOf(next,data).done,false);
  }
  assert.deepEqual(snapshot(model),saved);
  assert.deepEqual(snapshot(frozen),frozenSaved);
});

test('leaking test questions is rejected while varied practice completes a replayable board',()=>{
  const model=path(), saved=snapshot(model), data={model};
  let state=act(exam.start(),'test','new',data);
  const prior=structuredClone(state), rejected=act(state,'add','leak',data);
  assert.deepEqual(state,prior);
  const feedback=viewOf(rejected,data);
  assert.equal(feedback.done,false);
  assert.match(content(feedback),/\b(?:test|question|leak|instead|not|cannot|choose|practice)\b/i);
  state=act(rejected,'add','vary',data);
  assert.equal(viewOf(state,data).done,true);
  assert.deepEqual(exam.resumeRound('exam',exam.bookmark(state)),state);
  const recipe=fullRecipe('exam',{model,state});
  assert.equal(recipe.id,'exam');
  assert.equal(recipe.method,'gradient');
  assert.equal(recipe.steps,20);
  assert.equal(recipe.rate,0.03);
  assert.equal(recipe.cards.length,4);
  assert.ok(recipe.cards.every(card=>card.from===3));
  const starts=recipe.cards.map(card=>card.words.slice(0,4).join(' ')).sort();
  assert.deepEqual(starts,['is my cat purring','is my dog barking','the cat is purring','the dog is barking']);
  assert.ok(recipe.cards.every(card=>!['is the cat','is the dog'].includes(card.words.slice(0,3).join(' '))));
  for(const p of expectedQuestions) assert.ok(recipe.probes.some(x=>x.text===p.text && x.target===p.target));
  assert.deepEqual(snapshot(model),saved);
});

test('the confirmed round shows the actual before and after answers on held-out questions',()=>{
  const model=path(), saved=snapshot(model), data={model};
  const tested=act(exam.start(),'test','new',data), done=act(tested,'add','vary',data);
  const recipe=fullRecipe('exam',{model,state:done}), round=teach(model,recipe);
  const before=snapshot(round.before), after=snapshot(round.model);
  const view=viewOf(done,{model:round.before,after:round.model}), shown=content(view);
  assert.match(view.result,/class="[^"]*training-result/);
  for(const pattern of [/\bbefore\b/i,/\bafter\b/i,/is the cat/i,/is the dog/i,/\btest\b/i]) assert.match(shown,pattern);
  for(const p of expectedQuestions) {
    for(const m of [round.before,round.model]) assert.ok(shown.includes(display(m,ask(m,p.text).word)));
    assert.equal(ask(round.model,p.text).word,p.target);
  }
  assert.equal(ask(round.model,'The cat is').word,'purring');
  assert.equal(ask(round.model,'The dog is').word,'barking');
  assert.deepEqual(snapshot(round.before),before);
  assert.deepEqual(snapshot(round.model),after);
  assert.deepEqual(snapshot(model),saved);
});

test('direct entry actually trains the same two lines as the preceding lesson',()=>{
  const m=start(), first=act(exam.start(),'prime','animals',{model:m});
  const recipe=exerciseRecipe(m,'prime',first);
  assert.deepEqual(recipe,{...animalRecipe('stride',m,'middle'),id:'animals'});
  const model=teach(m,recipe).model;
  const live=exam.draw(first,{model});
  assert.equal(ask(model,'The cat is').word,'purring');
  assert.equal(ask(model,'The dog is').word,'barking');
  assert.match(live.board,/data-act="test"/);
  assert.doesNotMatch(live.board,/data-act="prime"/);
  assert.equal(exam.act(first,'prime','animals',undefined,{model}),first);
});

test('a different history can pass both questions, and labels stay plain text',()=>{
  const m=path(), done=act(act(exam.start(),'test','new',{model:m}),'add','vary',{model:m});
  const after=teach(m,fullRecipe('exam',{model:m,state:done})).model;
  const tested=act(exam.start(),'test','new',{model:after});
  assert.match(exam.draw(tested,{model:after}).head,/both questions passed/i);
  const label=ask(m,'Is the cat').word;
  m.labels[label]='<img src=x> & tea';
  const board=exam.draw(tested,{model:m}).board;
  assert.ok(text(board).includes(m.labels[label]));
  assert.doesNotMatch(board,/<img/);
});

test('the result keeps the learner test beside recorded practice and new-note evidence',()=>{
  const data={growing}, first=act(exam.start(),'test','new',data), done=act(first,'add','vary',data);
  const view=viewOf(done,data), [early,late]=copies;
  assert.match(view.result,/Recorded copies from lesson 13/);
  assert.match(view.result,/less surprised by familiar notes and more surprised by new notes/);
  for(const kind of ['practice','new']) for(const step of [early,late])
    assert.ok(view.result.includes(String(surprise(growing,step,kind))));
});
