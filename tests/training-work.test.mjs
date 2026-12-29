import test from 'node:test';
import assert from 'node:assert/strict';
import { neuron, loss, descent, stride, layer, blame, exam } from '../js/play/part3.js';

const view = (play, state) => play.draw(state, {});
const path = (play, state) => {
  const result = view(play, state);
  assert.ok(Array.isArray(result.path));
  assert.ok(Number.isInteger(result.at) && result.at >= 0 && result.at < result.path.length);
  return result;
};

test('8: clues and starting lean drive the new-message sorter', () => {
  let s = neuron.start();
  s = neuron.act(s, 'say', 'same'); s = neuron.act(s, 'say', 'different');
  s = neuron.act(s, 'clue', 2); s = neuron.act(s, 'set', -4);
  assert.equal(path(neuron, s).at, 2);
  assert.match(path(neuron, s).actions, /data-act="test"/);
  s = neuron.act(s, 'test', '');
  assert.equal(view(neuron, s).done, false);
  s = neuron.act(s, 'set', -3.5);
  assert.equal(view(neuron, s).done, true);
  assert.ok(s.tested);
  assert.equal(view(neuron, neuron.act(s, 'set', -3)).done, false);
});

test('9: revise the costliest stored confidence and recalculate', () => {
  let s = loss.start();
  for (let i = 0; i < 3; i += 1) {
    s = loss.act(s, 'set', [90, 90, 90][i]);
    s = loss.act(s, 'send', '');
    s = loss.act(s, 'on', '');
  }
  assert.equal(path(loss, s).path[2], 'Revise the costliest guess');
  assert.equal(path(loss, s).actions, '');
  const before = s.bills;
  const oldAverage = Number(loss.tell(s).match(/[0-9]+\.[0-9]+/)[0]);
  s = loss.act(s, 'set', 10);
  assert.match(path(loss, s).actions, /data-act="replace"/);
  s = loss.act(s, 'replace', '');
  assert.notDeepEqual(s.bills, before);
  assert.ok(Number(loss.tell(s).match(/[0-9]+\.[0-9]+/)[0]) < oldAverage, 'a careful replacement lowers the average bill');
  assert.equal(view(loss, s).done, true);
});

test('10: the hill walk ends in a live filing result', () => {
  let s = descent.start();
  s = descent.act(s, 'walk', '1');
  s = descent.act(s, 'walk', '5');
  s = descent.act(s, 'four', 0); s = descent.act(s, 'four', 1); s = descent.act(s, 'four', 2);
  const result = path(descent, s);
  assert.equal(result.done, true);
  assert.match(result.hint, /New filing cases/);
});

test('11: success needs both a delivery and an overshoot at the same starting point', () => {
  let s = stride.start();
  assert.equal(path(stride, s).actions, '');
  s = stride.act(s, 'set', 0.5);
  s = stride.act(s, 'save', '');
  s = stride.act(s, 'set', 1.25);
  assert.match(path(stride, s).actions, /data-act="deploy"/);
  assert.ok(!view(stride, stride.act(s, 'deploy', '1.25')).done);
  assert.ok(view(stride, stride.act(s, 'deploy', '0.5')).done);
});

test('12: the failing customer motivates the two-helper decision', () => {
  let s = layer.start();
  s = layer.act(s, 'set', 1);
  assert.match(path(layer, s).board, /✗/);
  s = layer.act(s, 'two', '');
  s = layer.act(s, 'last', 'plus');
  assert.match(layer.tell(s), /3 of 4 right/);
  s = layer.act(s, 'last', 'minus');
  assert.equal(view(layer, s).done, true);
  assert.match(layer.tell(s), /4 of 4 right/);
});

test('13: traced correction changes weights before a fresh error is measured', () => {
  let s = blame.start();
  s = blame.act(s, 'push', 'first'); s = blame.act(s, 'say', 'further');
  s = blame.act(s, 'back', ''); s = blame.act(s, 'share', 'half');
  assert.match(blame.draw(s).copy, /another way/);
  s = blame.act(s, 'share', 'second');
  assert.equal(view(blame, s).done, true);
  assert.match(path(blame, s).copy, /New loss.*0\.25/);
});

test('14: hire choice is followed by a blind error inspection', () => {
  let s = exam.start();
  s = exam.act(s, 'ask', 1); s = exam.act(s, 'all', ''); s = exam.act(s, 'hire', 'a');
  assert.match(path(exam, s).actions, /data-act="inspect"/);
  assert.match(path(exam, s).actions, /data-value="different"/);
  s = exam.act(s, 'inspect', 'different');
  assert.equal(view(exam, s).done, true);
  assert.match(view(exam, s).board, /Repair team/);
});

test('14: the weaker hire still reveals its first unseen mistake', () => {
  let s = exam.start(); s = exam.act(s, 'ask', 1); s = exam.act(s, 'all', ''); s = exam.act(s, 'hire', 'b');
  assert.match(path(exam, s).actions, /data-value="different"/);
  s = exam.act(s, 'inspect', 'different');
  assert.equal(view(exam, s).done, true);
  assert.match(view(exam, s).board, /Repair team/);
});
