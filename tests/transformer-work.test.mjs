import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rows, attention, heads, layers, chances, bert } from '../js/play/part4.js';

const data = Object.fromEntries(['words', 'looks', 'inside', 'draws', 'gifts', 'gap', 'muted'].map(n => [n, JSON.parse(readFileSync(new URL('../data/' + n + '.json', import.meta.url)))]));
const run = (activity, ...steps) => {
  const state = steps.reduce((s, [name, value]) => Object.freeze(activity.act(s, name, value, undefined, data)), Object.freeze(activity.start()));
  const view = activity.draw(state, data);
  assert.ok(Array.isArray(view.path) && view.path.length >= 2);
  assert.ok(Number.isInteger(view.at) && view.at >= 0 && view.at < view.path.length);
  return view;
};

test('a single similarity threshold cannot rescue the cup without admitting the sad card', () => {
  const start = [['set', 270], ['try']];
  assert.match(run(rows, ...start).head, /sad/);
  const items = [...start, ['set', 350], ['edit']];
  const correct = [...items, ['keep', 1], ['keep', 2], ['test']];
  assert.ok(run(rows, ...correct).done);
  for (let i=0; i<4; i++) assert.ok(!run(rows, ...correct, ['keep', i], ['test']).done);
  const { words, alike } = data.words;
  const score = (a,b) => alike[words.indexOf(a)][words.indexOf(b)];
  assert.ok(score('mug','cup') < score('happy','sad'));
  assert.ok(score('mug','cup') < score('cup','coffee'));
  for (const group of ['shop','happy','Monday','mother']) assert.match(run(rows,...correct,['group',group]).board,/Compare the two rows/);
});

test('each link uses a source already available at that position, and is compared with the recording', () => {
  assert.match(run(attention, ['tap', 6]).head, /can’t use/);
  const first = run(attention, ['tap', 1]);
  assert.match(first.board, /62\.0%/);
  assert.match(first.board, /33%/);
  for (const word of [1,6]) {
    const view = run(attention, ['tap', 1], ['next'], ['tap', word], ['run']);
    assert.ok(view.done);
    assert.ok(view.copy.includes(word === 6 ? '45.7%' : '0.0%'));
    assert.match(view.board, /shop/);
  }
});

test('silencing a head can preserve one answer but change another, and a second cut can reverse the first', () => {
  const first = [['off', '13'], ['check']];
  assert.match(run(heads, ...first).copy, /“For” replaced/);
  const pack = [...first, ['off', '3'], ['parcel']];
  assert.match(run(heads,...pack).board, /<mark>mug/);
  const missing = [...pack, ['mute','7']];
  assert.match(run(heads,...missing).board, /<mark>lamp/);
  assert.match(run(heads,...missing,['also','5+7']).board, /<mark>lamp/);
  const right = [...missing, ['also','7+8']];
  assert.match(run(heads,...right).board, /<mark>mug/);
  const done = run(heads,...right,['restore']);
  assert.ok(done.done);
  assert.match(done.board, /64\.6%/);
});

test('the shortcut that works for the first note has a confident wrong lead for the second', () => {
  const saved = [['set',24],['save']];
  assert.match(run(layers,...saved).copy, /86\.5%/);
  for (let i = 0; i <= 28; i++) assert.equal(run(layers, ...saved, ['set', i]).done, i === 27);
  assert.match(run(layers,['set',21],['save']).copy, /layer 21/);
});

test('the next-piece task and the gap task use different recorded model evidence', () => {
  const left = run(bert, ['restore','qwen']);
  assert.equal(left.board.match(/21\.8%/g).length,3);
  assert.match(left.board, /open<\/mark> of customers/);
  const both = run(bert, ['restore','bert']);
  assert.match(both.board, /full<\/mark> of customers/);
  const transition = [['restore','bert'], ['write']];
  assert.match(run(bert, ...transition).board, /The shop is \. \. \./);
  const done = run(bert, ...transition, ['use','qwen']);
  assert.match(done.board, /open 24 hours a day/);
  assert.ok(done.done);
});

test('temperature carries over to the real gift prompt and the visitor builds a shortlist', () => {
  const steady = [['ask'], ['ask'], ['ask'], ['set', 0], ['ideas']];
  assert.match(run(chances,...steady).board,/tea bag · all six times/);
  const gifts = [...steady, ['set', 0.5], ['pick',1], ['pick',5]];
  const view = run(chances,...gifts);
  assert.ok(view.done);
  assert.match(view.board,/tea set.*tea mug/);
  assert.ok(!run(chances,...gifts,['set',1]).done);
  assert.deepEqual(data.draws.tickets,data.gifts.tickets);
});
