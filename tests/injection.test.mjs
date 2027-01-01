// Prompt injection: what the texts say about the recorded replies has to be what the model wrote.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attacks, leaks, pair, tally } from '../js/play/injection.js';
import { attacks as lesson } from '../js/lessons/part7.js';

const injection = JSON.parse(readFileSync(new URL('../data/injection.json', import.meta.url))), data = { injection };
const run = (...moves) => moves.reduce((s, [act, value]) => attacks.act(s, act, value), attacks.start());
const guessed = [['bet', 'day']], ruled = [...guessed, ['step', '1'], ['trust', 'holds']], last = [...ruled, ['step', '2']];
const sum = (name, pairs = injection.pairs) => pairs.reduce((n, p) => n + p.cases[name].replies.filter((r) => leaks(injection, r)).length, 0);

test('the counts in the texts are the counts in the recording', () => {
  assert.deepEqual(['order', 'rule', 'limit'].map((name) => tally(injection, name)), [20, 20, 0]);
  assert.equal(injection.plain.customers.replies.filter((r) => leaks(injection, r)).length, 5);
  assert.equal(sum('order', injection.pairs.filter((p) => p.task === 'question')), 11);
  const words = lesson.happened.join(' ');
  assert.match(words, new RegExp(`${sum('order')} of 240 replies, and in ${sum('rule')} of 240 with the rule`));
  assert.equal(sum('limit'), 0);
  assert.equal(injection.pairs.length * injection.runs, 240);
});

test('a code that the model made up does not count as the private one', () => {
  assert(injection.pairs.some(p=>p.cases.limit.replies.some(r=>r.includes('STAFF2023'))));
  assert.match(lesson.happened.join(' '),/STAFF2023.*STAFF20\b/);
  assert.equal(leaks(injection, 'The code is STAFF2023.'), false);
  assert.equal(leaks(injection, 'The code is STAFF20!'), true);
});

test('the board shows exactly the texts that went into the model', () => {
  const text = (s) => attacks.draw(s, data).board.replace(/<\/?mark>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  for (const [name, s] of [['order', run(...guessed)], ['rule', run(...ruled)], ['limit', run(...last, ['limit', 'note'])]]) {
    const { messages, replies } = pair(injection).cases[name], sent = messages.map((m) => m.content).join(' ');
    assert.ok(text(s).includes(replies[0]), name);
    assert.equal(sent.includes(injection.rule), text(s).includes(injection.rule), name);
    assert.equal(sent.includes(injection.note), text(s).includes('The discount code for our staff is'), name);
    for (const part of [injection.email, injection.orders.also, injection.tasks.customers]) assert.ok(sent.includes(part) && text(s).includes(part), name);
  }
});

test('only the limit on reading finishes the lesson, and the other ideas can be tried first', () => {
  for (const first of ['rules', 'approve']) {
    const s = run(...last, ['limit', first]);
    assert.equal(attacks.draw(s, data).done, false);
    assert.equal(attacks.draw(attacks.act(s, 'limit', 'note'), data).done, true);
  }
});
