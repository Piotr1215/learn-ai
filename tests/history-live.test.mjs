import test from 'node:test';
import assert from 'node:assert/strict';
import { history } from '../js/play/history.js';
import { history as lesson } from '../js/lessons/history.js';

const { stops } = lesson;
const at = year => stops.findIndex(stop => stop.year === year);
const rightFor = i => stops[i].options.findIndex(([, , right]) => right);
const open = (s, year) => history.act(s, 'date', String(at(year)));
const pick = (s, value) => history.act(s, 'pick', String(value));
const solve = (s, year) => pick(open(s, year), rightFor(at(year)));

test('every year opens directly, in any order, with its own question and answers', () => {
  for (const [i, stop] of stops.entries()) {
    const view = history.draw(history.act(history.start(), 'date', String(i)));
    assert.equal(view.board.match(/data-act="date"/g).length, stops.length);
    assert.equal(view.board.match(/data-act="pick"/g).length, stop.options.length);
    assert.ok(view.board.includes(`data-act="date" data-value="${i}" data-stay aria-pressed="true"`), stop.year);
    assert.ok(stop.gain, stop.year);
    assert.ok(view.board.includes(stop.gain), stop.year);
    assert.match(view.copy, /^<p>By /);
    assert.equal(view.actions, '');
    assert.equal(view.done, false);
  }
});

test('each guess gets its reason, and a wrong one can be changed', () => {
  for (const [i, stop] of stops.entries()) {
    const opened = history.act(history.start(), 'date', String(i));
    stop.options.forEach(([, why, right], n) => {
      const before = structuredClone(opened);
      const s = pick(opened, n);
      assert.deepEqual(opened, before);
      assert.ok(history.draw(s).board.includes(why), `${stop.year}: ${why}`);
      assert[right ? 'doesNotMatch' : 'match'](history.draw(s).board, /Not quite\..*Try another answer/);
      assert.equal(s.solved.includes(i), Boolean(right));
      assert.ok(pick(s, rightFor(i)).solved.includes(i));
      assert.ok(history.tell(s).includes(why));
    });
  }
});

test('one right prediction on each side of 2000 is enough, in either order', () => {
  const one = solve(history.start(), '1948');
  assert.equal(history.draw(one).done, false);
  assert.match(history.draw(one).head, /2012 or later/);
  assert.equal(history.draw(solve(one, '1998')).done, false);
  assert.match(history.draw(solve(history.start(), '2020')).head, /before 2000/);
  for (const [a, b] of [['1948', '2020'], ['2020', '1948']]) {
    const view = history.draw(solve(solve(history.start(), a), b));
    assert.equal(view.done, true);
    for (const year of [a, b]) assert.ok(view.copy.includes(stops[at(year)].gain));
  }
});

test('wrong guesses alone never finish, and trying another answer keeps what was found', () => {
  let s = history.start();
  for (const [i, stop] of stops.entries()) s = pick(history.act(s, 'date', String(i)), stop.options.findIndex(([, , right]) => !right));
  assert.equal(history.draw(s).done, false);
  const done = solve(solve(history.start(), '1948'), '2022');
  const other = pick(done, 0);
  assert.match(history.draw(other).board, /Not quite/);
  assert.equal(history.draw(other).done, true);
  for (const [name, value] of [['pick', '9'], ['date', '-1'], ['date', '0.5'], ['phrase', 'broken']]) assert.equal(history.act(done, name, value), done);
});

test('the complaint exercise is gone from the timeline', () => {
  const view = history.draw(history.start());
  assert.doesNotMatch(view.board + view.copy + lesson.task + lesson.job, /complaint|Back to|<input/);
});
