import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { next, model, history, route } from '../js/play/part1.js';
import { library, pieces, counting } from '../js/play/part2.js';

const data = Object.fromEntries(['writing', 'damage', 'joins', 'answers', 'growing'].map((name) => [name, JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)))]));
const press = (play, state, act, value) => play.act(state, act, value, undefined, data);

test('the opening jobs use a progress trail except for the history timeline', () => {
  for (const [play, state] of [[next, next.start()], [model, model.start()], [route, route.start()], [library, library.start()], [pieces, pieces.start()], [counting, counting.start()]]) {
    const view = play.draw(state, data);
    assert.ok(Array.isArray(view.path) && view.path.length >= 2);
    assert.equal(Number.isInteger(view.at), true);
    assert.ok(view.at >= 0 && view.at < view.path.length);
  }
});

test('next-word branch keeps the prefix and compares distinct recorded continuations', () => {
  let state = next.start();
  for (const id of [1431, 1787, 13]) state = press(next, state, 'pick', id);
  assert.equal(next.draw(state, data).done, false, 'first draft is saved before branch comparison');
  state = press(next, state, 'branch', '');
  assert.deepEqual(state.picks, [1431]);
  for (const id of [7877, 13]) state = press(next, state, 'pick', id);
  const view = next.draw(state, data);
  assert.equal(view.done, true);
  assert.match(view.board, /now<\/mark> <mark[^>]*>open/);
  assert.match(view.board, /now<\/mark> <mark[^>]*>closed/);
});

test('weight damage requires reaching the fact-loss point and restoring the intact prompt', () => {
  let state = press(model, model.start(), 'guess', 'million');
  state = press(model, state, 'set', 5);
  assert.match(model.draw(state, data).head, /Paris is gone/);
  assert.equal(model.draw(state, data).done, false);
  state = press(model, state, 'set', 0);
  const view = model.draw(state, data);
  assert.equal(view.done, true);
  assert.match(view.head, /intact copy/);
});

test('a language filter can drop the only page with an answer and the filters can be revised', () => {
  let s = library.start();
  for (const id of ['personal','repeat','junk']) s = press(library,s,'rule',id);
  const check = () => library.draw(press(library,s,'check'), data);
  assert.match(check().board, /only opening hours/);
  assert.equal(check().done, false);
  s = press(library,s,'rule','only');
  assert.match(check().board, /Wednesday to Saturday/);
  assert.equal(check().done, true);
  s = press(library,s,'rule','personal');
  assert.equal(check().done, false);
});

test('history remains a reversible dated timeline with the real shop job visible', () => {
  let state = history.start();
  const initial = history.draw(state, data);
  assert.match(initial.board, /1948/);
  state = press(history, state, 'say', 0);
  state = press(history, state, 'on', '');
  assert.match(history.draw(state, data).board, /1958/);
  state = press(history, state, 'go', 0);
  assert.match(history.draw(state, data).board, /1948/);
});

test('the refund, greeting and request each follow their own teaching example', () => {
  const build = (list) => list.reduce((s, value) => press(route, s, 'build', value), route.start());
  for (const page of ['full', 'goods']) for (const ask of ['photo', 'number']) for (const tone of ['warm','direct']) {
    const wrong = build([page, ask, tone, page === 'goods' ? 'full' : 'goods']);
    assert.equal(route.draw(wrong, data).done, false);
    const corrected = press(route, press(route, wrong, 'fix', ''), 'build', page);
    const view = route.draw(corrected, data);
    assert.ok(view.done);
    assert.ok(view.board.includes(page === 'full' ? '€23' : '€18</mark>'));
    assert.ok(view.board.includes(ask === 'photo' ? 'a photo' : 'order number'));
    assert.ok(view.board.includes(tone === 'warm' ? 'sorry' : 'can help'));
    assert.match(view.copy, /Qwen3 0.6B/);
  }
});

test('the same draw after the same word repeats, learning a longer row changes one note', () => {
  for (const [subject, word] of [['cat', 'hungry'], ['kettle', 'boiling']]) {
    const raw = press(counting, counting.start(), 'type', 'The ' + subject + ' is ' + word + '.');
    const one = press(counting,raw,'write');
    const repeated = press(counting,one,'more');
    for (const stage of [one,repeated]) assert.equal(counting.draw(stage,data).board.split('<mark>'+word+'</mark>').length,3);
    const two = counting.draw(press(counting,repeated,'two'),data);
    assert.ok(two.done);
    assert.doesNotMatch(two.board, new RegExp('order is</b> → <mark>'+word));
    assert.match(two.board,new RegExp(subject+' is</b> → <mark>'+word));
  }
});

test('a new product name overflows the same allowance until the customer notice is edited', () => {
  const trial = press(pieces,pieces.start(),'join',0);
  assert.match(pieces.draw(trial,data).board, /11,567/);
  assert.ok(!pieces.draw(trial,data).actions.includes('data-act="learn"'));
  const best = press(pieces,trial,'join',1);
  assert.match(pieces.draw(best,data).board, /14,999/);
  const rules = press(pieces,best,'learn');
  const state = press(pieces,rules,'set',25);
  const first = pieces.draw(state,data);
  assert.match(first.board, /<dt>Pieces<\/dt><dd>7<\/dd>/);
  let current = press(pieces,state,'product');
  assert.match(pieces.draw(current,data).board, /<dt>Pieces<\/dt><dd>11<\/dd>/);
  for (const text of ['Your ', 'blue ', ' is']) current = press(pieces,current,'edit',text);
  assert.equal(pieces.draw(current,data).done,true);
  assert.equal(pieces.draw(press(pieces,current,'type','Ready'),data).done,false);
});

test('each choice shows its own chance, including the digits after a visible space', () => {
  const walk = (node, state) => {
    if (!node.next) return;
    const { board, head } = next.draw(state, data);
    for (const x of node.top) {
      const button = board.split('data-value="' + x.id + '"')[1].split('</button>')[0];
      assert.ok(button.includes((x.chance * 100).toFixed(1) + '%'));
      if (x.text === ' ') assert.match(button, /␣ space/);
      if (node.top.every(v => /^\d+$/.test(v.text))) {
        assert.match(board, /␣/);
        assert.match(head, /numbers/);
        assert.doesNotMatch(board, /25\.3%/);
      }
      walk(node.next[x.id], press(next, state, 'pick', x.id));
    }
  };
  walk(data.writing.tree, next.start());
});
