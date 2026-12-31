// The last lesson writes a reply with the reader's own model, and the quiz that opens from it. Saved quizzes from before must still open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cases, order, practised, whole, write, writer } from '../js/play/whole.js';
import { ask, encode, recipes, start, teach } from '../js/shared-model.js';
import { fullRecipe } from '../js/model-path.js';
import { quiz } from '../js/final.js';
import { questions } from '../js/quiz.js';
import { along } from '../tools/teaching.mjs';
import { ways } from '../tools/ways.mjs';

const voices = JSON.parse(readFileSync(new URL('../data/voices.json', import.meta.url))), data = {};
const press = (state, ...moves) => moves.reduce((s, [act, value]) => whole.act(s, act, value), state);
const steps = along(whole, data, ways.whole).map(({ state }) => state), at = (n) => steps.find((s) => s.at === n);

test('the parts only go in one order, and each part that comes too early gets a reason of its own', () => {
  for (let slot = 0; slot < order.length; slot += 1) {
    const s = press(whole.start(), ['ask', '0'], ...order.slice(0, slot).map((id) => ['part', id])), heads = [];
    for (const id of order.slice(slot + 1)) { const next = press(s, ['part', id]); assert.equal(next.placed, slot); heads.push(whole.draw(next, data).head); }
    assert.ok(heads.every((x) => x && !/undefined/.test(x)));
    assert.equal(new Set(heads).size, heads.length);
    assert.equal(press(s, ['part', order[slot]]).placed, slot + 1);
  }
});

test('direct quiz access and the exercise can trade places without losing either trail', () => {
  const q = press(whole.start(), ['quiz', 'open'], ['answer', '1'], ['next', '']);
  const atStart = press(q, ['quiz', 'close']);
  assert.match(whole.draw(atStart, data).board, /Resume the final quiz/);
  const reopened = press(atStart, ['quiz', 'open']);
  assert.deepEqual(reopened.quiz, q.quiz);
  assert.deepEqual(whole.resume(reopened.moves).state, reopened);
  assert.ok(!whole.draw(reopened, data).done);
});

test('opening the quiz midway through the illustration keeps the earlier answers and the place in the illustration', () => {
  const q = press(whole.start(), ['quiz','open'], ['answer','1'], ['next','']);
  const working = press(q,['quiz','close'],['ask','1'],['part','tokens']);
  const resumed = press(working,['quiz','open']);
  assert.deepEqual(resumed.quiz,q.quiz);
  assert.equal(whole.resume(resumed.moves).state.quiz.at,1);
  assert.equal(press(resumed,['quiz','close']).placed,1);
});

test('a saved attempt keeps the original questions and the verdict precedes its continuation',()=>{
  const moves=[['quiz','open'],['answer','0']];
  const earlier=whole.draw(whole.resume(moves,true).state,data);
  const fresh=whole.draw(whole.resume(moves).state,data);
  assert.match(earlier.board,/slogan/);
  assert.match(earlier.copy,/href="#chances"/);
  assert.match(fresh.board,/“Yes”/);
  assert.match(fresh.copy,/href="#next"/);
  for(const view of [earlier,fresh]){
    assert.equal(view.head,'Not quite.');
    assert.doesNotMatch(view.board,/data-act="next"|Follow a reply through the model/);
    assert(view.copy.indexOf('data-act="next"')>view.copy.indexOf('</p>'));
  }
});

test('finish a quiz on a phone: a resumed retry keeps the first score and only missed questions', () => {
  let state = quiz.start();
  for (const [i, q] of questions.entries()) {
    state = quiz.act(state, 'answer', String((q.right + Number(i === 0 || i === 5)) % 3));
    const feedback = quiz.draw(state);
    assert.ok(feedback.copy.indexOf('data-act="next"') > feedback.copy.indexOf('</p>'));
    state = quiz.act(state, 'next');
  }
  state = quiz.act(quiz.act(quiz.act(state, 'cut', '3'), 'cut', '4'), 'submit');
  assert.match(quiz.draw(state).head, /23 of 25/);
  const retry = quiz.act(state, 'retry');
  assert.deepEqual(retry.order, [0, 5]);
  const restored = quiz.resume(JSON.parse(JSON.stringify(retry.moves))).state;
  assert.deepEqual(restored, retry);
  let finished = restored;
  for (const i of retry.order) {
    finished = quiz.act(finished, 'answer', String(questions[i].right));
    finished = quiz.act(finished, 'next');
  }
  assert.match(quiz.draw(finished).hint, /23 of 25/);
});

test('the lesson counts as solved only after the right explanation of a new case', () => {
  const s = at(3), right = cases.findIndex((x) => x.right);
  assert.equal(cases.filter((x) => x.right).length, 1);
  assert.ok(steps.slice(0, -1).every((x) => !whole.draw(x, data).done));
  for (const [i, x] of cases.entries()) if (!x.right) { const view = whole.draw(press(s, ['explain', String(i)]), data); assert.ok(!view.done); assert.ok(view.copy.includes(x.why)); }
  assert.ok(whole.draw(press(s, ['explain', String(right)]), data).done);
});

test('a quiz saved before the machine existed opens where it was left, and a new one keeps its way in', () => {
  const answers = [['answer', '1'], ['next', ''], ['answer', '0'], ['next', '']], alone = answers.reduce((s, [a, v]) => quiz.act(s, a, v), quiz.start());
  const { state, past } = whole.resume(JSON.parse(JSON.stringify(alone.moves)));
  assert.deepEqual(state.quiz, alone);
  assert.equal(past.length, 4);
  assert.deepEqual(whole.resume(JSON.parse(JSON.stringify(state.moves))).state, state);
  const behind = press(steps.at(-1), ['quiz', 'open'], ...answers);
  assert.deepEqual(whole.resume(JSON.parse(JSON.stringify(behind.moves))).state, behind);
  for (const bad of [null, {}, [], [['answer', '<b>0</b>']], [[1, 2]], [['text', 'hi']]]) assert.deepEqual(whole.resume(bad).state, whole.start());
});

test('the page trains its copy on the same questions and answers as the lesson about replies', () => {
  assert.deepEqual(practised, voices.examples[0][0]);
  const { model, own } = writer({});
  assert.equal(own, false);
  for (const [q, a] of practised) assert.deepEqual(write(model, q).map((x) => x.word), encode(a), q);
});

test('a model that practised the replies writes them itself, in either voice, and stays as it was', () => {
  for (const ways of ['0', '1']) {
    const model = teach(start(), fullRecipe('replies', { model: start(), state: { ways }, data: { voices } })).model, before = JSON.stringify(model.weights);
    assert.equal(writer({ model }).own, true);
    for (const [i, [q]] of practised.entries()) {
      const passes = write(model, q);
      assert.ok(passes.length > 2 && /^[.!]$/.test(passes.at(-1).word), q);
      const s = press(whole.start(), ['ask', String(i)], ...order.map((id) => ['part', id]), ['step', '2'], ['feed', 'all'], ['write', 'rest']), view = whole.draw(s, { model });
      assert.equal(view.head, 'The reply is finished.');
      assert.match(view.copy, new RegExp(`ran ${passes.length} times`));
    }
    assert.equal(JSON.stringify(model.weights), before);
  }
});

test('a model that never practised the replies is not asked to answer', () => {
  const { model } = teach(start(), recipes.drinks(['tea', 'coffee'], start()));
  assert.equal(writer({ model }).own, false);
  assert.match(whole.draw(whole.start(), { model }).copy, /copy that has will answer/);
});

test('each wrong idea for the second word shows what the model really does with it', () => {
  const { model } = writer({}), first = press(whole.start(), ['ask', '2'], ...order.map((id) => ['part', id]), ['step', '2']);
  const alone = whole.draw(press(first, ['feed', 'piece']), data), again = whole.draw(press(first, ['feed', 'question']), data);
  assert.ok(alone.copy.includes(`“${ask(model, ['bees']).word}”`));
  assert.match(again.copy, /“Bees” once more/);
  for (const view of [alone, again]) assert.doesNotMatch(view.board, /data-act="write"/);
  assert.match(whole.draw(press(first, ['feed', 'piece'], ['feed', 'all']), data).board, /data-act="write"/);
});

test('quiz answers behind a trail of the old writing machine survive', () => {
  const trail = [['send', 'message'], ...['cutter', 'map', 'back', 'chances', 'printer'].map((id) => ['part', id]), ['step', '2'], ['crank', '1'], ['ball', 'sure'], ['feed', 'strip'], ['run', 'all'], ['quiz', 'open'], ['answer', '1'], ['next', ''], ['answer', '0']];
  const { state } = whole.resume(trail);
  assert.deepEqual(state.quiz.moves, [['answer', '1'], ['next', ''], ['answer', '0']]);
});
