import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progress, fileProgress, QUIZ, quizProgress } from '../js/progress.js';
import { questions, previousQuestions, earlierQuestions } from '../js/quiz.js';
import { library } from '../js/play/collection.js';
import { whole } from '../js/play/whole.js';
import { ModelHistory } from '../js/model-history.js';
import * as S from '../js/shared-model.js';

const browser = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('a tab that has been open for a while keeps the lessons that another tab finished', () => {
  const store = browser(), old = progress(() => store), other = progress(() => store);
  old.keep({});
  other.keep({ last: 'pieces', done: ['pieces'] });
  old.keep({ dark: true });
  assert.deepEqual(JSON.parse(store.getItem('learn-ai')), { last: 'pieces', done: ['pieces'], dark: true });
  old.keep({ last: 'next', done: [...old.kept.done, 'next'] });
  assert.deepEqual(other.refresh(), { last: 'next', done: ['pieces', 'next'], dark: true });
});

test('progress survives a private window and a damaged record', () => {
  const closed = progress(() => { throw Error('no storage'); });
  closed.keep({ done: ['pieces'] });
  assert.equal(closed.lost, true);
  assert.deepEqual(closed.refresh().done, ['pieces']);
  for (const bad of ['{', 'null', '7', '{"done":"pieces"}', '{"done":[3,null,"next"]}']) {
    const store = browser();
    store.setItem('learn-ai', bad);
    const memory = progress(() => store);
    memory.keep({ done: [...memory.kept.done, 'pieces'] });
    assert.ok(memory.kept.done.includes('pieces') && memory.kept.done.every((x) => typeof x === 'string'), bad);
  }
});

test('a reload brings back the training file of lesson 1 beside its model', async () => {
  const data = { crawl: JSON.parse(readFileSync(new URL('../data/crawl.json', import.meta.url))) };
  const labels = { tip: 'in', report: 'in', notice: 'in', advert: 'out', profile: 'out', menu: 'out' };
  for (const change of [{}, { cutoff: '1 June' }, { english: true }, { labels: { ...labels, tip: 'out' } }]) {
    const state = { ...library.start(), at: 4, pulled: 3, scanned: 99, trim: true, unique: true, labels, ...change };
    const store = browser(), book = new ModelHistory(store), pages = library.draw(state, data).pages;
    await book.train('library', 'Training data', S.recipes.file(pages), undefined, library.bookmark(state));
    const again = new ModelHistory(store).last(), view = library.draw(library.resumeRound(again.recipe.id, again.visit), data);
    assert.deepEqual(view.pages, pages);
    assert.equal(view.done, true);
  }
  for (const bad of [undefined, {}, { phase: '2 June', choice: 'all', selected: 'report' }, { phase: '31 May', choice: 'all', selected: 'report profile' }, { phase: '31 May', choice: 'all', selected: 'report nobody' }]) assert.equal(library.resumeRound('file', bad), null);
});

test('a reader can leave an unfinished quiz and go on with it later', () => {
  const press = (s, ...moves) => moves.reduce((state, move) => whole.act(state, ...move), s);
  const begun = press(whole.start(), ['quiz', 'open'], ['answer', '0']);
  assert.match(whole.draw(begun, {}).board, /Leave the quiz and continue later/);
  const left = press(begun, ['quiz', 'close']);
  assert.equal(left.quiz, null);
  const saved = whole.resume(left.moves).state;
  assert.equal(saved.quiz, null);
  assert.deepEqual(press(saved, ['quiz', 'open']).quiz, begun.quiz);
});

test('a stale quiz tab must choose before replacing answers made elsewhere',()=>{
  const store=browser(), a=quizProgress(()=>store), b=quizProgress(()=>store);
  const started=whole.act(whole.start(),'quiz','open');
  const first=whole.act(started,'answer','0');
  a.read();
  b.read();
  assert.equal(a.save(first),'saved');
  const other=whole.act(started,'answer','1');
  assert.equal(b.save(other),'conflict');
  assert.deepEqual(JSON.parse(store.getItem(QUIZ)).moves, first.moves);
  assert.equal(b.save(other,true),'saved');
  assert.deepEqual(a.read().moves,other.moves);
  assert.equal(a.save(whole.start()),'saved');
  assert.equal(b.save(first),'conflict');
  assert.equal(store.getItem(QUIZ),null);
  assert.equal(quizProgress(()=>{throw Error()}).save(other),'unavailable');
});

test('the first two quiz editions retain their wording, scores and retry topics',()=>{
  assert.equal(questions.length,24);
  assert(questions.some(q=>q.slug==='loss') && questions.some(q=>q.slug==='descent'));
  assert.match(questions.find(q=>q.slug==='rows').why,/opposite/);
  const prompt = slug => questions.find(q=>q.slug===slug).ask;
  assert.match(prompt('next'),/layers.*last layer.*top word/);
  assert.match(prompt('model'),/written rule/);
  assert.match(prompt('neuron'),/layer of neurons/);
  assert.match(prompt('attention'),/transformer.*left to right/);
  const store=browser(), game=quizProgress(()=>store);
  for (const [edition,bank] of [[true,earlierQuestions],['previous',previousQuestions],[false,questions]]) {
    assert.deepEqual(questions.map(q=>q.right),bank.map(q=>q.right));
    const moves=bank.flatMap((q,i)=>[['answer', String(i===2 ? (q.right+1)%3 : q.right)],['next','']]);
    moves.push(['cut','3'],['cut','4'],['submit','']);
    store.setItem(QUIZ,JSON.stringify(edition===true ? moves : {moves:[['quiz','open'],...moves],...(edition?{}:{version:2})}));
    const read=game.read();
    assert.equal(read.edition,edition);
    const saved=whole.resume(read.moves,read.edition).state;
    const score=whole.draw(saved,{});
    assert.match(score.head,/24 of 25/);
    assert.match(score.copy,/separate from lesson 29/);
    assert(score.copy.includes('href="#'+bank[2].slug+'"'));
    const retry=whole.act(saved,'retry');
    assert.deepEqual(retry.quiz.order,[2]);
    assert(whole.draw(retry,{}).board.includes(bank[2].ask));
    game.save(retry);
    assert.equal(game.read().edition,edition);
  }
});

test('restarting either the quiz or the exercise preserves the other',()=>{
  let s=whole.start();
  for (const [act,v] of [['ask','1'],['part','tokens'],['quiz','open'],['answer','1']]) s=whole.act(s,act,v);
  const freshQuiz=whole.restart(s);
  assert(!freshQuiz.quiz.marked);
  assert.equal(whole.act(freshQuiz,'quiz','close').placed,1);
  const freshLesson=whole.restart(whole.act(s,'quiz','close'));
  assert.equal(freshLesson.at,0);
  assert.deepEqual(whole.act(freshLesson,'quiz','open').quiz,s.quiz);
  for (const state of [freshQuiz,freshLesson]) assert.deepEqual(whole.resume(state.moves).state,state);
  const left=whole.act(s,'quiz','close');
  assert.match(whole.draw(left,{}).board,/Resume the final quiz/);
});

test('unfinished collection and a changed cutoff survive reload with the previous decisions available',()=>{
  const store=browser(), draft=fileProgress(()=>store);
  const data={crawl:JSON.parse(readFileSync(new URL('../data/crawl.json',import.meta.url)))};
  const saved={phase:'31 May',choice:'english',selected:'tip report notice'};
  const reopened=library.resumeRound('file',saved,data);
  const apply=(s,[a,v])=>draft.add(s,library.act(s,a,v,undefined,data),a,v);
  let state=library.start();
  for (const move of reopened.trail) {
    state=apply(state,move);
    draft.save(state);
    const copy=draft.restore(library,data);
    assert.deepEqual(copy.state.labels,state.labels);
    assert.equal(copy.state.at,state.at);
    assert.equal(copy.state.running,false);
    assert(copy.past.length);
  }
  const edited=apply(reopened,['cutoff','1 June']);
  draft.save(edited);
  const copy=draft.restore(library,data);
  assert.equal(copy.past.at(-1).cutoff,'31 May');
  assert.deepEqual(library.draw(copy.state,data).pages,library.draw(edited,data).pages);
  draft.save(null);
  assert.equal(draft.restore(library,data),undefined);
  for (const moves of [[['review','']],['fetch'],[['fetch',null]],Array(257).fill(['tick',''])]) {
    store.setItem('learn-ai-collection-v1',JSON.stringify(moves));
    assert.equal(draft.restore(library,data),undefined);
  }
});
