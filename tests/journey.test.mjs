import test from 'node:test';
import assert from 'node:assert/strict';
import { pathBar, push, travel, readingArea } from '../js/journey.js';

const path = ['Collect', 'Label data', 'Test', 'Use'];
const newSession = () => ({ state: { at: 0 }, past: [], future: [] });
const show = session => pathBar(session, { path, at: session.state.at });
function walk(session, ...states) {
  show(session);
  for (const state of states) {
    push(session, state);
    show(session);
  }
}

test('reached steps are clickable, the next locked step has no action', () => {
  const s = newSession();
  const labels = { at: 1, keep: ['terms'] };
  const reviewed = { at: 2, test: 'fail' };
  const final = { at: 2, test: 'pass' };
  walk(s, { at: 1 }, labels, reviewed, final);
  assert.match(show(s), /aria-current="step"/);
  assert.match(show(s), /Go to step 2. Label data/);
  assert.doesNotMatch(show(s), /Go to step 4/);
  assert.equal(travel(s,'visit',3),false);
  assert.ok(travel(s, 'previous'));
  assert.equal(s.state, labels);
  assert.ok(travel(s, 'previous'));
  assert.equal(s.state.at, 0);
  assert.ok(travel(s, 'forward'));
  assert.equal(s.state, labels);
  assert.ok(travel(s, 'forward'));
  assert.equal(s.state, final);
  assert.ok(travel(s, 'undo'));
  assert.equal(s.state, reviewed);
  assert.ok(travel(s, 'redo'));
  assert.equal(s.state, final);
  assert.ok(travel(s, 'visit','0'));
  assert.equal(s.state.at, 0);
  assert.ok(travel(s, 'visit','2'));
  assert.equal(s.state, final);
  travel(s,'visit',1);
  push(s,{at:1, keep:['more']});
  assert.equal(travel(s,'forward'),false);
  assert.equal(travel(s,'redo'),false);
  assert.doesNotMatch(show(s), /Go to step 3/);
});

test('restart separates runs while Undo can still recover a run', () => {
  const s = newSession();
  walk(s, {at:1}, {at:2});
  push(s,{at:0},false,true);
  assert.doesNotMatch(show(s), /Go to step|Previous/);
  assert.equal(travel(s,'visit',2), false);
  assert.equal(travel(s,'undo'), true);
  assert.equal(s.state.at,2);
  assert.match(show(s),/Go to step 1/);
  assert.ok(travel(s, 'redo'));
  walk(s,{at:1});
  assert.doesNotMatch(show(s),/Go to step 3/);
});

test('clock ticks do not create extra clicks, returning to a live frame leaves it paused', () => {
  const s = newSession();
  walk(s,{at:1, running:true, n:0});
  push(s,{at:1,running:true,n:8},true);
  show(s);
  assert.equal(s.past.length,1);
  walk(s,{at:2, running:false});
  assert.ok(travel(s,'previous'));
  assert.deepEqual(s.state,{at:1, running:false,n:8});
  assert.ok(travel(s,'forward'));
  assert.equal(s.state.at,2);
  assert.equal(pathBar(s,{}),'');
});

test('named experiments can share the latest work without unwinding history', () => {
  const s = newSession();
  const bar = pathBar(s, { path, at: 0, freeSteps: true });
  assert.equal(bar.match(/data-act="stage"/g).length, path.length);
  assert.match(bar, /aria-current="step"><i>1<\/i> Collect/);
  assert.match(bar, /data-value="3"[^>]*><i>4<\/i> Use/);
  assert.doesNotMatch(bar, /data-go=/);
});

test('a dependent step names the next job and yields to a saved result', () => {
  const s = newSession();
  const tasks = () => pathBar(s, { path, at: s.state.at, nextStep: true });
  assert.match(tasks(), /data-act="stage" data-value="1">Label data/);
  walk(s, {at: 1});
  travel(s, 'previous');
  assert.match(tasks(), /data-go="forward"/);
  assert.doesNotMatch(tasks(), /data-act="stage"/);
});

test('a dependent experiment keeps its place while its inputs are missing', () => {
  const bar = pathBar(newSession(), { path, at: 0, freeSteps: true, availableSteps: [true, true, false, false] });
  assert.match(bar, /data-value="1"/);
  assert.doesNotMatch(bar, /data-value="2"/);
  assert.match(bar, /aria-disabled="true"><i>3<\/i> Test/);
  assert.equal(pathBar(newSession(), { path: ['One view'], at: 0 }), '');
});

test('a phone starts a new step at the question and keeps the evidence above the buttons', () => {
  const rect = (top, bottom) => ({ top, bottom, height: bottom - top });
  const page = { room: 644, stacked: true, goal: rect(-512,-412), board: rect(-301,715), task: rect(326,715) };
  assert.equal(readingArea({ ...page, stepChanged: true }).top, -512);
  assert.equal(readingArea(page).top, -301);
  assert.equal(readingArea({ ...page, result: rect(-45,240) }).top, -45);
  assert.equal(readingArea({ ...page, stacked: false }).top, 326);
  assert.equal(readingArea({ ...page, room: 1200 }).top, -301);
  assert.equal(readingArea({ ...page, stepChanged: true, goal: rect(0,0) }).top, -301);
});
