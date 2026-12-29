import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { course } from '../js/course.js';
import { training, unseen } from '../js/data.js';
import { grouping, trainFile } from '../js/lab.js';
import { lora } from '../js/play/part3.js';
import { preference, replies } from '../js/play/part6.js';
import { attacks, mailDemo, memory, whole } from '../js/play/part7.js';
import { questions } from '../js/quiz.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const press = (play, s, ...moves) => moves.reduce((state, [name, value = '']) => play.act(Object.freeze(state), name, String(value)), s);

test('a saved example stays with its feedback and the next question stays with its choices', () => {
  const data = { answers: load('answers') };
  const second = replies.act(replies.start(), 'put', '0');
  const seen = replies.draw(second, data);
  assert.match(seen.board, /arrived broken[\s\S]*Saved letter 1/);
  assert.match(seen.head, /When do you open/);
  assert.doesNotMatch(seen.copy, /says sorry/);
  const rejected = replies.act(second, 'put', '0');
  assert.equal(rejected.put.length, 1);
  assert.match(replies.draw(rejected, data).copy, /opening hours/);
  const third = replies.act(rejected, 'put', '1');
  const next = replies.draw(third, data);
  assert.match(next.board, /opening hours[\s\S]*Saved letter 2/);
  assert.match(next.head, /Write a review/);
  assert.doesNotMatch(next.copy, /admits what/);
  const final = replies.draw(replies.act(third, 'put', '1'), data);
  assert.equal((final.board.match(/mark>assistant/g) ?? []).length, 3);
  assert.doesNotMatch(final.board, /We open at 9!/);
  assert.match(final.copy, /recorded both versions/);
});

test('the first preference shows the effect on a trait nobody rated in isolation', () => {
  for (const [i, trait] of ['naming a day', 'apologising'].entries()) {
    const next = preference.act(preference.start(), 'prefer', String(i));
    assert.ok(preference.draw(next).board.includes(`Chance of ${trait} <b>45% → 26%`));
  }
});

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

test('the first label really changes one update, in opposite directions from the same start', () => {
  const before = lora.start();
  const bare = grouping(null, training[0].clues);
  for (const [label, expected] of [['one', '16.2%'], ['two', '30.0%']]) {
    const state = press(lora, before, ['label', label]);
    const file = trainFile([{ ...training[0], support: label === 'one' }], 'support', 1);
    const after = grouping(file, training[0].clues);
    assert.deepEqual(after.base, bare.base);
    assert.equal(after.combined > bare.combined, label === 'one');
    assert.equal(state.step, 1);
    assert.ok(lora.draw(state).board.includes(`18.2% → ${expected}`));
    assert.deepEqual(press(lora, before, ['label', 'one'], ['label', 'two']), press(lora, before, ['label', 'two']));
  }
  assert.equal(before.step, 0);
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

test('at every successful stop a held-out pair separates only while the learned correction is present', () => {
  const first = press(lora, lora.start(), ['label', 'two']);
  for (let n = 1; n <= 30; n += 1) {
    const state = press(lora, first, ['set', n]);
    const file = trainFile(training, 'support', n - 1, trainFile([training[0]], 'support', 1));
    const { combined } = grouping(file, training[0].clues);
    assert.ok(lora.draw(state).board.includes(`${(100 - combined * 100).toFixed(1)}%`));
    if (combined >= 0.5) {
      assert.equal(lora.act(state, 'test'), state);
      assert.doesNotMatch(lora.draw(state).actions, /data-act="test"/);
      continue;
    }
    const test = press(lora, state, ['test']);
    assert.match(lora.draw(test).board, /Sam[\s\S]*Eva[\s\S]*Two groups\./);
    const unplugged = lora.act(test, 'unplug');
    assert.match(lora.draw(unplugged).board, /One group\./);
    assert.ok(!lora.draw(unplugged).done);
    const restored = lora.act(unplugged, 'file', 'support');
    assert.ok(lora.draw(restored).done);
    assert.equal(lora.tell(restored), lora.tell(test));
    const other = lora.act(restored, 'file', 'onCall');
    assert.match(lora.draw(other).board, /One problem\./);
    const sam = press(lora, other, ['pair']);
    assert.match(lora.draw(sam).board, /Two problems\./);
    assert.match(lora.draw(lora.act(sam, 'file', 'support')).board, /One group\./);
  }
});

test('rewinding the chat never offers edits to messages that have not arrived', () => {
  const data = { context: load('context') };
  for (const edit of [[], [['leave', 'maya']], [['leave', 'story']], [['short']]]) {
    const state = press(memory, memory.start(), ['set', 5], ...edit, ['set', 2]);
    const view = memory.draw(state, data);
    assert.doesNotMatch(view.actions, /story|cat|candles/);
    if (state.out.includes('maya')) assert.match(view.actions, /Put Maya/);
  }
});

test('the optional long-list experiment changes position alone and reports all twelve runs', () => {
  const data = { context: load('context'), positions: load('positions') };
  const { trials, orders } = data.positions;
  assert.equal(orders, 501);
  assert.equal(trials.length, 12);
  for (const t of trials) {
    assert.equal(t.records.length, 11);
    for (const [i, r] of t.records.entries()) {
      assert.equal(r.at, i * 50);
      assert.equal(r.pieces, 6563);
      assert.equal(r.number, Number(r.answer.match(/\d+/)[0]));
    }
  }
  const done = press(memory, memory.start(), ['set', 5], ['short']);
  const list = memory.act(done, 'shelf');
  for (const [i, hits] of [12, 9, 5, 5, 2, 3, 0, 0, 3, 3, 8].entries()) {
    const state = memory.act(list, 'set', String(i));
    const view = memory.draw(state, data);
    assert.ok(view.copy.includes(`${hits} of 12`));
    const trial = trials.find((t) => t.order === 4898);
    assert.ok(view.board.includes(`Shelf ${trial.records[i].number}`));
    if (i === 10) assert.match(view.head, /finds the shelf again/);
    assert.deepEqual(memory.draw(memory.act(state, 'chat'), data), memory.draw(done, data));
  }
});

test('inbox permissions stop a simulated send even while the assistant asks for the very same thing', () => {
  const clean = attacks.start();
  const fooled = attacks.act(clean, 'insert');
  const warned = attacks.act(fooled, 'warn');
  const safe = attacks.act(warned, 'access');
  assert.equal(mailDemo(clean).delivered, false);
  assert.equal(mailDemo(fooled).delivered, true);
  assert.deepEqual(mailDemo(warned), mailDemo(fooled));
  assert.equal(mailDemo(safe).request, mailDemo(fooled).request);
  assert.equal(mailDemo(safe).delivered, false);
  assert.match(attacks.draw(safe).board, /Blocked by the mail app/);
  assert.ok(attacks.draw(safe).done);
  assert.deepEqual(mailDemo(attacks.act(safe, 'access')), mailDemo(fooled));
  assert.deepEqual(mailDemo(attacks.act(safe, 'insert')), mailDemo(clean));
});

const firstRound = (miss = []) => questions.reduce((s, q, i) => {
  const marked = whole.act(s, 'answer', String((q.right + Number(miss.includes(i))) % 3));
  assert.equal(whole.draw(marked).head, miss.includes(i) ? 'Not quite.' : 'That’s right.');
  return whole.act(marked, 'next');
}, whole.start());

test('each quiz answer has a reason and a working link, and the practical edit counts for one point', () => {
  assert.equal(questions.length, 24);
  for (const q of questions) {
    assert.equal(course[q.lesson - 1].slug, q.slug);
    assert.ok(q.why && q.choices[q.right]);
  }
  const mail = firstRound();
  for (let mask = 0; mask < 32; mask += 1) {
    let edit = mail;
    for (let i = 0; i < 5; i += 1) if (mask & (1 << i)) edit = whole.act(edit, 'cut', String(i));
    const result = whole.draw(whole.act(edit, 'submit'));
    assert.equal(result.done, true);
    assert.equal(result.head, mask === 24 ? '25 of 25 correct.' : '24 of 25 correct.');
    assert.equal(result.actions.includes('retry'), mask !== 24);
  }
});

test('a retry keeps the original score, explains each miss and checks a new sale against a new plan', () => {
  const first = press(whole, firstRound([0, 5]), ['cut', 3], ['submit']);
  const report = whole.draw(first);
  assert.match(report.head, /22 of 25/);
  assert.match(report.copy, /left in “Delivery is free”\./);
  assert.deepEqual([...report.copy.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]), ['next', 'counting', 'sure']);
  const retry = whole.act(first, 'retry');
  assert.deepEqual(retry.order, [0, 5, 24]);
  assert.notEqual(whole.draw(retry).actions, whole.draw(whole.start()).actions);
  const changed = press(whole, retry, ['answer', questions[0].right], ['next'], ['answer', questions[5].right], ['next']);
  assert.match(whole.draw(changed).board, /teapots are half price/);
  const final = press(whole, changed, ['cut', 2], ['cut', 0], ['submit']);
  assert.match(whole.draw(final).hint, /22 of 25/);
  assert.match(whole.draw(final).head, /25 of 25 correct after practice/);
  assert.equal(whole.draw(final).actions, '');
  assert.deepEqual(whole.resume(JSON.parse(JSON.stringify(final.moves))).state, final);
});

test('resume preserves marked answers, unfinished edits, practice and undo without trusting stored markup', () => {
  const editing = press(whole, firstRound([4]), ['cut', 3]);
  const { past, state } = whole.resume(editing.moves);
  assert.deepEqual(state, editing);
  assert.equal(past.length, 49);
  assert.deepEqual(past.at(-1), firstRound([4]));
  assert.match(whole.draw(past[9]).head, /Not quite/);
  assert.deepEqual(whole.resume([['answer', '<b>0</b>']]).state, whole.start());
  assert.deepEqual(whole.resume({}).state, whole.start());
  const first = press(whole, editing, ['cut', 4], ['submit'], ['retry']);
  assert.deepEqual(first.order, [4]);
  const done = press(whole, first, ['answer', questions[4].right], ['next']);
  assert.match(whole.draw(done).head, /25 of 25 correct after practice/);
  assert.deepEqual(whole.resume(done.moves).state, done);
});
