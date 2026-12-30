import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { next, model, history, route } from '../js/play/part1.js';
import { library, pieces, counting } from '../js/play/part2.js';

const data = Object.fromEntries(['crawl', 'writing', 'wordweights', 'joins', 'answers', 'growing'].map((name) => [name, JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)))]));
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

test('a different first choice does not mean that Paris left the vocabulary', () => {
  const d = data.wordweights;
  const original = model.start();
  const start = model.draw(original, data);
  assert.match(start.board, /Eiffel Tower.*Paris.*the/);
  assert.equal(press(model, original, 'trial', 'other'), original);
  assert.equal(d.baseline[0].first, d.word);
  assert.notEqual(d.edits[0].changed[0].first, d.word);
  assert.equal(d.edits[0].changed[1].first, d.word);
  assert.notEqual(d.edits[0].changed[2].first, d.word);
  for (const [i, line] of d.lines.entries()) {
    if (!i) continue;
    const asked = press(model, original, 'cue', i);
    assert.ok(model.draw(asked, data).board.includes(line));
    const look = press(model, asked, 'inspect', '');
    assert.equal(model.draw(look, data).at, 2);
    const copy = model.draw(look, data).board;
    assert.ok(copy.includes('1,024') && copy.includes('<mark>0</mark>'));
    const restored = press(model, look, 'trial', 'restore');
    assert.ok(model.draw(restored, data).done);
    assert.deepEqual(d.baseline, d.restored);
    for (const [j, trial] of ['first', 'other'].entries()) {
      const testCopy = press(model, restored, 'trial', trial);
      const view = model.draw(testCopy, data);
      assert.ok(view.board.includes(d.lines[0]) && view.board.includes(line));
      assert.ok(view.copy.includes('place ' + (d.edits[j].index + 1)));
      assert.ok(model.tell(testCopy,data).includes(line));
      assert.deepEqual(press(model, testCopy, 'trial', 'restore'), restored);
    }
  }
});

test('each changed score and probability follows from a single recorded weight', () => {
  const { edits, baseline, width, lines } = data.wordweights;
  assert.equal(width, 1024);
  for (const [j, edit] of edits.entries()) for (let i=0; i<lines.length; i++) {
    const a = baseline[i], b = edit.changed[i];
    const delta = -edit.inputs[i] * edit.weights[2];
    assert.ok(Math.abs((b.score - a.score) - delta) < 0.00001);
    const shifted = a.chance * Math.exp(delta);
    assert.ok(Math.abs(shifted / (1 - a.chance + shifted) - b.chance) < 0.00001);
    assert.equal(b.chance > a.chance, j === 1);
  }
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

test('the first cue tells a chat user where to start and the comparison isolates the second choice', () => {
  const opening = next.draw(next.start(), data);
  assert.match(opening.board, /Reply to the customer.*The shop is.*Choose the next word/);
  assert.match(opening.copy, /Pick the word.*predict.*percentage/);
  let s = next.start();
  for (const id of [1431,1787,13]) s = press(next, s, 'pick', id);
  s = press(next, s, 'branch', '');
  for (const id of [7877,11]) s = press(next, s, 'pick', id);
  const comparison = next.draw(s, data);
  for (const [id,word] of [[1787,'open'], [7877,'closed']]) {
    const guess = data.writing.tree.next[1431].next[id].top[0];
    assert.ok(comparison.copy.includes('After “' + word + '”'));
    assert.ok(comparison.copy.includes((guess.chance * 100).toFixed(1) + '%'));
  }
});
