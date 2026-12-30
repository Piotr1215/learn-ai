import test from 'node:test';
import assert from 'node:assert/strict';
import { course } from '../js/course.js';
import { training, unseen } from '../js/data.js';
import { grouping, trainFile } from '../js/lab.js';
import { attacks, mailDemo } from '../js/play/part7.js';
import { quiz } from '../js/final.js';
import { questions } from '../js/quiz.js';

const press = (play, s, ...moves) => moves.reduce((state, [name, value = '']) => play.act(Object.freeze(state), name, String(value)), s);

test('each low-rank file adds its own learned correction to the same fixed scores', () => {
  for (const team of ['support', 'onCall']) {
    const empty = trainFile(training, team, 0);
    const trained = trainFile(training, team, 300);
    assert.equal(trained.down.length, 4);
    assert.equal(trained.up.length, 2);
    for (const pair of [...training, ...unseen.slice(0, 2)]) {
      const bare = grouping(null, pair.clues);
      const result = grouping(trained, pair.clues);
      assert.deepEqual(grouping(empty, pair.clues).result, bare.result);
      assert.deepEqual(result.base, bare.result);
      assert.deepEqual(result.result, bare.result.map((n, i) => n + trained.up[i] * result.narrow));
      assert.equal(result.combined >= 0.5, pair[team]);
      assert.deepEqual(grouping(null, pair.clues), bare);
    }
  }
});

test('the first example moves the correction in opposite directions for opposite labels', () => {
  const bare = grouping(null, training[0].clues);
  for (const same of [true, false]) {
    const file = trainFile([{ ...training[0], support: same }], 'support', 1);
    const after = grouping(file, training[0].clues);
    assert.deepEqual(after.base, bare.base);
    assert.equal(after.combined > bare.combined, same);
  }
});

test('each step trains the add-on once on the eight labelled pairs and leaves its previous state intact', () => {
  const a = trainFile([training[0]], 'support', 1);
  const old = structuredClone(a);
  const b = trainFile(training, 'support', 1, a);
  assert.deepEqual(a, old);
  assert.notDeepEqual(a.down, b.down);
  assert.notDeepEqual(a.up, b.up);
  assert.deepEqual(trainFile(training, 'support', 9, b), trainFile(training, 'support', 10, a));
});

test('a send limit keeps both drafts and the attempt, file access controls the content', () => {
  const open = attacks.start();
  assert.equal(attacks.act(open,'access','drafts'),open);
  const bet = attacks.act(open,'forecast','filter');
  const held = attacks.act(bet,'access','drafts');
  assert.equal(mailDemo(held).body,mailDemo(open).body);
  assert.equal(mailDemo(held).request,true);
  assert.equal(mailDemo(held).delivered,false);
  assert.equal(mailDemo(held).ordinarySent,false);
  assert.equal(attacks.draw(held).done,false);
  const reset = attacks.act(held,'fresh','again');
  const unreadable = mailDemo(attacks.act(reset,'permit','staff'));
  assert.ok(unreadable.request);
  assert.equal(unreadable.secret,false);
  assert.equal(unreadable.summary,mailDemo(open).summary);
});

const firstRound = (miss = []) => questions.reduce((s, q, i) => {
  const marked = quiz.act(s, 'answer', String((q.right + Number(miss.includes(i))) % 3));
  assert.equal(quiz.draw(marked).head, miss.includes(i) ? 'Not quite.' : 'That’s right.');
  return quiz.act(marked, 'next');
}, quiz.start());

test('each quiz answer has a reason and a working link, and the practical edit counts for one point', () => {
  assert.equal(questions.length, 24);
  for (const q of questions) {
    assert.equal(course[q.lesson - 1].slug, q.slug);
    assert.ok(q.why && q.choices[q.right]);
  }
  const mail = firstRound();
  for (let mask = 0; mask < 32; mask += 1) {
    let edit = mail;
    for (let i = 0; i < 5; i += 1) if (mask & (1 << i)) edit = quiz.act(edit, 'cut', String(i));
    const result = quiz.draw(quiz.act(edit, 'submit'));
    assert.equal(result.done, true);
    assert.equal(result.head, mask === 24 ? '25 of 25 correct.' : '24 of 25 correct.');
    assert.equal(result.board.includes('data-act="retry"'), mask !== 24);
  }
});

test('a retry keeps the original score, explains each miss and checks a new sale against a new plan', () => {
  const first = press(quiz, firstRound([0, 5]), ['cut', 3], ['submit']);
  const report = quiz.draw(first);
  assert.match(report.head, /22 of 25/);
  assert.match(report.copy, /left in “Delivery is free”\./);
  assert.deepEqual([...report.copy.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]), ['next', 'counting', 'sure']);
  const retry = quiz.act(first, 'retry');
  assert.deepEqual(retry.order, [0, 5, 24]);
  const order = state => [...quiz.draw(state).board.matchAll(/data-act="answer" data-value="(\d+)"/g)].map(m => m[1]);
  assert.deepEqual(order(retry), ['1', '2', '0']);
  assert.deepEqual(order(quiz.start()), ['0', '1', '2']);
  const changed = press(quiz, retry, ['answer', questions[0].right], ['next'], ['answer', questions[5].right], ['next']);
  assert.match(quiz.draw(changed).board, /teapots are half price/);
  const final = press(quiz, changed, ['cut', 2], ['cut', 0], ['submit']);
  assert.match(quiz.draw(final).hint, /22 of 25/);
  assert.match(quiz.draw(final).head, /25 of 25 correct after practice/);
  assert.equal(quiz.draw(final).actions, '');
  assert.deepEqual(quiz.resume(JSON.parse(JSON.stringify(final.moves))).state, final);
});

test('resume preserves marked answers, unfinished edits, practice and undo without trusting stored markup', () => {
  const editing = press(quiz, firstRound([4]), ['cut', 3]);
  const { past, state } = quiz.resume(editing.moves);
  assert.deepEqual(state, editing);
  assert.equal(past.length, 49);
  assert.deepEqual(past.at(-1), firstRound([4]));
  assert.match(quiz.draw(past[9]).head, /Not quite/);
  assert.deepEqual(quiz.resume([['answer', '<b>0</b>']]).state, quiz.start());
  assert.deepEqual(quiz.resume({}).state, quiz.start());
  const first = press(quiz, editing, ['cut', 4], ['submit'], ['retry']);
  assert.deepEqual(first.order, [4]);
  const done = press(quiz, first, ['answer', questions[4].right], ['next']);
  assert.match(quiz.draw(done).head, /25 of 25 correct after practice/);
  assert.deepEqual(quiz.resume(done.moves).state, done);
});
