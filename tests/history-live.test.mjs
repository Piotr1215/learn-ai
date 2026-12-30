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

const run = (s, ...moves) => moves.reduce((x, [act, v]) => history.act(x,act,v), s);

test('the archive stays open for exploration and cannot award credit for collecting years', () => {
  const part = run(history.start(),['ink','blue'],['change','name'],['link','Ben']);
  let s = part;
  for (const stop of stops) s = solve(s,stop.year);
  assert.equal(history.draw(s).done,false);
  const resumed = history.act(s,'archive','close');
  assert.equal(resumed.at,1);
  assert.equal(resumed.link,'Ben');
  assert.match(history.draw(resumed).head,/Ben/);
  assert.equal(resumed.solved.length,stops.length);
  for (const [k,v] of [['date','-1'],['date','0.5'],['date',''],['pick','0']]) assert.equal(history.act(resumed,k,v),resumed);
});

test('each new invention answers a limit of the previous picture', () => {
  for (const ink of ['gold','blue']) {
    const printed = run(history.start(),['ink',ink]);
    assert.match(history.draw(printed).head,new RegExp(ink === 'gold' ? 'Nora' : 'Ben'));
    const repeated = run(printed,['change','more']);
    assert.match(history.draw(repeated).copy,/same favourite/);
    const wrong = run(repeated,['change','name'],['link','Ben']);
    assert.equal(history.act(wrong,'step','2'),wrong);
    const list = run(wrong,['link','Nora'],['step','2'],['teach','0']);
    assert.equal(history.act(list,'step','3'),list);
    const stale = run(list,['teach','1'],['step','3'],['source','old']);
    assert.equal(history.draw(stale).done,false);
    const end = history.act(stale,'source','new');
    assert.match(history.draw(end).copy,/Today Nora wears gold/);
    assert.ok(history.draw(end).done);
    assert.ok(history.draw(solve(end,'1948')).done);
  }
});

test('the complaint exercise is gone from the timeline', () => {
  const view = history.draw(history.start());
  assert.doesNotMatch(view.board + view.copy + lesson.task + lesson.job, /complaint|Back to|<input/);
});
