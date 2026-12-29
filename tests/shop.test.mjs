import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { next, model, history, route } from '../js/play/part1.js';
import { library, pieces, counting } from '../js/play/part2.js';

const data = Object.fromEntries(['writing', 'damage', 'joins', 'answers', 'growing'].map((name) => [name, JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)))]));
// Load the same training pages as the browser.
const text = readFileSync(new URL('../tools/library.txt', import.meta.url), 'utf8').split(/\r?\n/);
data.pages = JSON.parse(readFileSync(new URL('../data/pages.json', import.meta.url))).map(k => text[k]);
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

test('crawl boundaries, human labels and deduplication determine the training text', async () => {
  const { crawl, prepare } = await import('../js/play/collection.js');
  assert.equal(crawl(true).length, 50);
  assert.equal(crawl(false).length, 5);
  let s = library.start();
  const run = (name, value) => (s = press(library, s, name, value));
  run('fetch', 'web'); run('finish'); run('sample');
  for (const direction of ['in', 'out', 'in', 'out', 'out', 'in']) run('file', direction);
  run('policy', 'raw');
  assert.equal(prepare(s).length, 44);
  assert.match(library.draw(s).board, /40 times/);
  run('edit'); run('policy', 'english');
  assert.equal(prepare(s).length, 3);
  assert.match(library.draw(s).board, /only notice with the opening days is missing/);
  run('edit'); run('policy', 'unique');
  assert.match(library.draw(s).board, /Wednesday to Saturday/);
  assert.equal(prepare(s).length, 5);
  assert.equal(library.draw(s).done, false);
  run('publish');
  const final = library.draw(s);
  assert.ok(final.done);
  assert.match(final.board, /Nasz sklep/);
  assert.doesNotMatch(final.board, /Balance|BUY NOW/);
  assert.equal(prepare({ ...s, labels: { ...s.labels, bank:'in' } }).filter(([k]) => ['bank','invoice'].includes(k)).length, 2);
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

test('the reading run trains on the full library and examples change a real next-word count', async () => {
  const { teachReply, prefer, practiceLog } = await import('../js/play/first-day.js');
  assert.equal(data.pages.length, 8826);
  assert.match(teachReply(data.pages, null, 0).text, /^Ella,/);
  for (const pick of [0, 1]) {
    const state = teachReply(data.pages, pick, 3);
    assert.deepEqual([state.before, state.oldCount, state.first, state.please], ['ella', 2, 'please', 3]);
    assert.match(state.text, pick ? /order number/ : /photo/);
    assert.equal(teachReply(data.pages, pick, 2).first, 'ella');
    for (const a of [1,0]) for (const b of [1,0]) {
      const ranking = prefer(state.text, [a,b]);
      assert.deepEqual(ranking[0].flags, [a,b]);
      assert.ok(Math.abs(ranking.reduce((t,x) => t + x.chance, 0) - 1) < 1e-8);
      assert.ok(ranking[0].chance > 0.75);
    }
  }
  assert.equal(practiceLog([0]).total, 7);
  assert.equal(practiceLog([1]).total, 26);
  for (const ids of [[0,1],[1,0]]) assert.equal(practiceLog(ids).total, 21);
});

test('a practice case with a coincidentally correct answer can be repaired with a second receipt', () => {
  for (const k of [0, 1]) {
    let state = route.start();
    const run = (name, value) => (state = press(route, state, name, value));
    run('read', k);
    while (state.running) run('tick');
    assert.equal(state.n, data.pages.length);
    assert.match(route.draw(state, data).board, k ? /closed for a holiday/i : /ready to be picked up/i);
    run('ask'); run('teach', k); run('finish'); run('compare');
    run('prefer', 0); run('prefer', 1); run('practice');
    run('bill', k); run('finish'); run('test'); run('settle');
    assert.equal(route.draw(state, data).done, false);
    run('retry'); run('bill', 1 - k); run('finish'); run('test'); run('settle');
    const view = route.draw(state, data);
    assert.equal(view.done, true);
    assert.match(view.board, /€21/);
    assert.match(view.board, k ? /order number/ : /a photo/);
    assert.match(view.board, /sorry/);
    assert.doesNotMatch(view.board, /check it the same day/);
  }
});

test('adding copies flips both suggestions, changing the history separates the two notes', () => {
  for (const [subject, word] of [['cat', 'hungry'], ['kettle', 'boiling'], ['Żółw', 'slow']]) {
    let state = counting.start();
    const run = (name, x) => (state = press(counting, state, name, x));
    const view = () => counting.draw(state, data);
    run('type', 'The ' + subject + ' is ' + word + '.'); run('use');
    run('place', 'subject');
    assert.match(view().copy, /skip/);
    run('place', 'is'); run('train');
    assert.equal(view().board.split('<mark>ready</mark>').length, 3);
    run('repeat');
    assert.equal(view().board.split('<mark>' + word + '</mark>').length, 3);
    run('long');
    assert.match(view().board, /order is<\/b> <mark>ready/);
    assert.ok(view().board.includes(subject.toLowerCase() + ' is</b> <mark>' + word));
    run('test');
    for (const id of [0,2]) {
      run('add', id);
      assert.equal(view().done, false);
      assert.match(view().board, /No row/);
    }
    run('add', 1);
    assert.equal(view().done, true);
    assert.match(view().board, /parcel is<\/b> <mark>ready/);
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
