import test from 'node:test';
import assert from 'node:assert/strict';
import { history, turning } from '../js/play/history.js';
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

test('the lesson ends with the four turning points, in any order, and says what they have in common', () => {
  assert.deepEqual(turning.map(i => stops[i].year), ['1966', '1998', '2012', '2017']);
  let s = history.start();
  assert.equal(s.date, turning[0]);
  for (const i of [...turning].reverse()) {
    assert.equal(history.draw(s).done, false);
    s = solve(s, stops[i].year);
  }
  assert.ok(history.draw(s).done);
  assert.match(history.draw(s).copy, /artificial intelligence/);
  assert.ok(history.draw(open(s, stops.find(stop => !stop.turn).year)).done, 'other years stay open afterwards');
  for (const [act, value] of [['date', '-1'], ['date', '0.5'], ['date', ''], ['pick', '99']]) assert.equal(history.act(s, act, value), s);
});
