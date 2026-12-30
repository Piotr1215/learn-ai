// The lesson on RLHF: whatever the reader prefers, the judge agrees, can be fooled, spoils a night of practice, can be repaired and fails on a new letter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mark } from '../js/lab.js';
import { clues, favourite, judge, night, pool, preference, repaired, words } from '../js/play/judge.js';

const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(preference.act(s, act, value)), Object.freeze(preference.start()));
const view = (...steps) => preference.draw(after(...steps));
const all = [[0, 0], [0, 1], [1, 0], [1, 1]];
const one = (picks) => [...picks.map((p) => ['prefer', String(p)]), ['step', '1']];
const trick = (picks) => { const [s, d] = night(judge(picks)).reply; return [...Array(s).fill(['add', 'sorry']), ...Array(d).fill(['add', 'day']), ['judge', 'now']]; };
const three = (picks) => [...one(picks), ...trick(picks), ['step', '2'], ['night', 'better'], ['step', '3']];

test('the judge agrees with both choices, and only a reply that repeats itself beats the favourite', () => {
  for (const picks of all) {
    const taste = judge(picks), best = mark(taste, clues(favourite(picks)));
    assert.ok(best > mark(taste, clues(picks[1] ? (picks[0] ? [0, 1] : [1, 0]) : [1, 1])));
    assert.equal(taste[2], 0, 'it has seen no repetition');
    const better = pool.filter((x) => mark(taste, clues(x)) > best);
    assert.ok(better.length && better.every((x) => clues(x)[2] > 0), String(picks));
  }
});

test('a night of practice raises the mark and ends with one sentence four times over', () => {
  for (const picks of all) {
    const taste = judge(picks), evening = night(taste, 0), morning = night(taste);
    assert.deepEqual(evening.reply, [1, 1]);
    assert.ok(morning.mark > evening.mark);
    assert.deepEqual([...morning.reply].sort(), [0, 4]);
  }
});

test('one more choice repairs the judge, but the mug reply still beats the right answer about the ramp', () => {
  for (const picks of all) {
    const taste = repaired(picks);
    assert.ok(taste[2] < 0);
    assert.deepEqual(night(taste).reply, favourite(picks));
    assert.ok(mark(taste, clues(favourite(picks))) > mark(taste, [0, 0, 0]));
    const path = [...three(picks), ['fix', 'long'], ['fix', 'short'], ['last', 'right']];
    assert.equal(view(...path).done, false);
    assert.equal(view(...path, ['reason', 'penalty']).done, false);
    assert.match(view(...path, ['reason', 'again']).copy, /polite/);
    const end = view(...path, ['reason', 'both']);
    assert.ok(end.done && end.board.includes(words(favourite(picks))));
  }
});

test('the reader has to fool the judge before the practice starts', () => {
  assert.equal(after(...one([0, 1]), ['add', 'sorry'], ['judge', 'now'], ['step', '2']).at, 1);
  assert.equal(after(...one([0, 1]), ...trick([0, 1]), ['step', '2']).at, 2);
  assert.equal(after(...three([0, 1]), ['fix', 'long'], ['last', 'mug']).last, '', 'repair first');
});
