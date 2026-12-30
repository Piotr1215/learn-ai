// The lesson on the base model: it goes on with the page, follows the reader's examples, breaks on new wordings and keeps nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GOOD, base, right, teams, wants } from '../js/play/sorting.js';

const data = Object.fromEntries(['answers', 'labels', 'mailtest'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const { answers, labels, mailtest } = data;
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(base.act(s, act, value, undefined, data)), Object.freeze(base.start()));
const view = (...steps) => base.draw(after(...steps), data);
const label = (bits) => [...bits].map((b, i) => [`label${i}`, b]);
const one = [['bet', 'answer'], ['step', '1']], two = [...one, ...label(GOOD), ['run', 'now'], ['step', '2']], three = [...two, ['try', '3'], ['step', '3'], ['fix','charged'], ['step','4']];

test('all replies come from one model, and a question gets more questions', () => {
  assert.equal(answers.models[labels.model], labels.revision);
  assert.deepEqual([mailtest.model, mailtest.revision], [labels.model, labels.revision]);
  assert.match(view(['bet', 'nothing']).board, /How can I tell if my order is broken\?/);
});

test('the page works only with departments, and a changed label needs a new run', () => {
  for (const [bits, reply] of Object.entries(labels.first)) {
    const steps = [...one, ...label(bits), ['run', 'now']];
    assert.ok(view(...steps).board.includes(`<mark>${reply}</mark>`));
    assert.equal(after(...steps, ['step', '2']).at === 2, bits === GOOD, bits);
    assert.ok(!base.draw(after(...steps, ['label0', bits[0] === '0' ? '1' : '0']), data).board.includes('<mark>'));
  }
  assert.equal(after(...one, ['label0', '1'], ['run', 'now']).ran, false, 'three labels first');
  assert.ok(!JSON.stringify(labels.examples).includes('Billing'));
});

test('two of six new messages go wrong, and one of them is needed to go on', () => {
  assert.deepEqual(wants.map((_, i) => right(mailtest, i)), [true, false, true, false, true, true]);
  assert.ok(wants.every((w) => teams.includes(w)));
  assert.equal(after(...two, ['try', '0'], ['try', '2'], ['step', '3']).at, 2);
  assert.match(view(...two, ['try', '1']).head, /don’t have that department/);
  assert.match(view(...two, ['try', '3']).head, /real department, but the wrong one/);
});

test('without the examples the same message gets another label', () => {
  assert.notEqual(answers.base.one.text.trim().split('\n')[0], labels.first[GOOD]);
  assert.doesNotMatch(view(...three).board, /Customer service/);
  const end = view(...three, ['gone', 'same']);
  assert.ok(end.done && /Customer service/.test(end.board));
});
