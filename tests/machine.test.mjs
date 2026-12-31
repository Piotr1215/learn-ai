// The writing machine of the last lesson, and the quiz that opens from it. Saved quizzes from before must still open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { balls, cases, example, order, pieces, whole } from '../js/play/machine.js';
import { quiz } from '../js/final.js';
import { questions } from '../js/quiz.js';
import { along } from '../tools/teaching.mjs';
import { ways } from '../tools/ways.mjs';

const data = { joins: JSON.parse(readFileSync(new URL('../data/joins.json', import.meta.url))) };
const press = (state, ...moves) => moves.reduce((s, [act, value]) => whole.act(s, act, value), state);
const steps = along(whole, data, ways.whole).map(({ state }) => state), at = (n) => steps.find((s) => s.at === n);

test('the parts only go in one order, and each part that comes too early gets a reason of its own', () => {
  for (let slot = 0; slot < order.length; slot += 1) {
    const s = press(whole.start(), ['send', 'message'], ...order.slice(0, slot).map((id) => ['part', id])), heads = [];
    for (const id of order.slice(slot + 1)) { const next = press(s, ['part', id]); assert.equal(next.placed, slot); heads.push(whole.draw(next, data).head); }
    assert.ok(heads.every((x) => x && !/undefined/.test(x)));
    assert.equal(new Set(heads).size, heads.length);
    assert.equal(press(s, ['part', order[slot]]).placed, slot + 1);
  }
});

test('direct quiz access and the machine can trade places without losing either trail', () => {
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
  const working = press(q,['quiz','close'],['send','message'],['part','cutter']);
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
    assert.doesNotMatch(view.board,/data-act="next"|Build the writing machine/);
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

test('both tool routes are required, in either order, and do not alter the installed parts', () => {
  const start = at(3);
  for (const [first, second] of [['open', 'shut'], ['shut', 'open']]) {
    const tried = press(start, ['door', first]);
    assert.equal(press(tried, ['step', '4']), tried);
    const both = press(tried, ['door', second]);
    const v = whole.draw(both, data);
    assert.equal(both.placed, start.placed);
    assert.match(v.board, /midnight/); assert.match(v.board, /closed today/i);
    assert.equal(press(both, ['step', '4']).at, 4);
  }
});

test('the reader’s own words go through every part, whatever they are, and nothing gets lost', () => {
  for (const text of ['', 'a', 'I love cats', '<img src=x>&"', 'Zoë 🫖 母亲', 'x'.repeat(70)]) {
    let s = press(whole.start(), ['text', text], ['send', 'message']);
    assert.equal(pieces(s, data).join(''), text || example);
    for (let i = 0; i < 40 && !whole.draw(s, data).done; i += 1) {
      const view = whole.draw(s, data);
      assert.doesNotMatch(view.board + view.copy + view.head, /<img|undefined|NaN/);
      s = whole.act(s, ...ways.whole(s));
    }
    assert.ok(whole.draw(s, data).done);
  }
  for (const id of Object.keys(balls)) assert.ok(whole.draw(press(at(2), ['crank', '1'], ['crank', '2'], ['crank', '3'], ['crank', '4'], ['ball', id], ['run', 'all']), data).board.replace(/<[^>]*>/g, '').includes(balls[id].join('')));
});

test('the lesson counts as solved only after the right explanation of a new case', () => {
  const s = at(4), right = cases.findIndex((x) => x.right);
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

test('what the reader types is not among the things that get saved', () => {
  const s = press(whole.start(), ['text', 'my secret'], ['send', 'message'], ['part', 'cutter']);
  assert.doesNotMatch(JSON.stringify(s.moves), /secret/);
  assert.equal(whole.resume(s.moves).state.placed, 1);
});

test('the reader says what goes back in before the reply grows, and an older saved trail still opens', () => {
  const first = press(at(2), ['crank', '1'], ['crank', '2'], ['crank', '3'], ['crank', '4'], ['ball', 'happy']);
  assert.doesNotMatch(whole.draw(first, data).board, /data-act="run"/);
  assert.doesNotMatch(whole.draw(first, data).copy, /strip goes back|next pass/);
  for (const id of ['piece', 'message']) {
    const view = whole.draw(press(first, ['feed', id]), data);
    assert.match(view.copy, /“Happy”/);
    assert.doesNotMatch(view.board, /data-act="run"|\{ball\}/);
  }
  const fed = press(first, ['feed', 'piece'], ['feed', 'strip']);
  assert.match(whole.draw(fed, data).head, /whole strip/);
  assert.match(whole.draw(fed, data).board, /data-act="run"/);
  assert.ok(press(first, ['run', 'all']).ran, 'a trail from before this question');
  assert.deepEqual(whole.resume(JSON.parse(JSON.stringify(press(fed, ['run', 'all']).moves))).state.feed, 'strip');
});
