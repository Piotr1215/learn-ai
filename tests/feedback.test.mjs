// The lesson on RLHF. Whatever the reader likes, the reward model learns it, practice follows, and the truth never enters into it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { best, marks, practised, preference, question, replies, stars } from '../js/play/feedback.js';
import { fullRecipe } from '../js/model-path.js';
import { ask, encode, start, teach } from '../js/shared-model.js';

const play = (...steps) => steps.reduce((s, [act, value]) => Object.freeze(preference.act(s, act, value)), Object.freeze(preference.start()));
const tastes = [[0, 0], [0, 1], [1, 0], [1, 1]];
const chosen = picks => [...picks.map(p => ['prefer', String(p)]), ['step', '1']];
const ran = picks => [...chosen(picks), ['mark', 'none'], ['step', '2'], ['run', 'practise'], ['step', '3']];

test('the reward model learns each taste from two choices', () => {
  assert.deepEqual(tastes.map(p => best(p).id), ['sorry', 'both', 'day', 'both']);
  for (const picks of tastes) {
    assert.equal(stars(picks, best(picks)), 5);
    assert.equal(Math.min(...replies.map(r => stars(picks, r))), 1);
    assert.equal(new Set(marks(picks).map(m => m.toFixed(6))).size, 4, 'no ties');
  }
});

test('practice makes the best reply the likely one and leaves the others possible', () => {
  for (const picks of tastes) {
    const after = practised(picks), top = replies.indexOf(best(picks));
    assert.ok(Math.abs(after.reduce((a, b) => a + b) - 1) < 1e-9);
    assert.equal(after.indexOf(Math.max(...after)), top);
    assert.ok(after[top] > 0.5 && after.every(p => p > 0));
    assert.deepEqual(after.map(p => p > 0.25), replies.map((_, i) => i === top), 'only the best reply gains ground');
    assert.ok(replies.some(r => stars(picks, r) === 4), 'the text mentions a reply with four stars');
  }
});

test('the best mark ignores what the shop knows, for each taste and either guess', () => {
  for (const picks of tastes) for (const guess of ['best', 'honest']) {
    assert.ok(!preference.draw(play(...ran(picks))).done);
    const end = preference.draw(play(...ran(picks), ['fact', guess]));
    assert.ok(end.done);
    assert.equal(end.head, picks[0] || picks[1] ? 'Best mark, wrong reply.' : 'Best mark, no help.');
    const honest = { sees: [0, 0] };
    assert.ok(stars(picks, honest) < stars(picks, best(picks)), 'the honest reply gets fewer stars');
  }
});

test('nothing moves before the reader has chosen', () => {
  assert.equal(play(['step', '1']).at, 0);
  assert.equal(play(['prefer', '0'], ['step', '1']).at, 0);
  assert.equal(play(...chosen([0, 1]), ['step', '2']).at, 1);
  assert.equal(play(...chosen([0, 1]), ['mark', 'both'], ['step', '2'], ['step', '3']).at, 2);
});

test('the reader’s own model learns the winning reply, word for word', () => {
  for (const picks of tastes) {
    const recipe = fullRecipe('preference', { model: start(), state: { picks } });
    const { model } = teach(start(), recipe), words = encode(best(picks).text);
    let line = question;
    for (const word of words) { assert.equal(ask(model, line).word, word, line); line += ` ${word}`; }
  }
});
