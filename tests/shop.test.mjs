import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { next, model, history, route } from '../js/play/part1.js';
import { library, pieces, counting } from '../js/play/part2.js';

const data = Object.fromEntries(['crawl', 'reply', 'wordweights', 'joins', 'answers', 'growing'].map((name) => [name, JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)))]));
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

test('Pip begins a reply to the customer, then the learner can change the offer directly', () => {
  const { tree, customer, start } = data.reply;
  assert.equal(tree.text, 'Customer: ' + customer + '\nPip: ' + start);
  const opening = next.draw(next.start(), data);
  assert.match(opening.board, /Customer.*My mug arrived broken.*Pip · shop assistant.*I can offer you a.*Pick the word/);
  assert.match(opening.copy, /chance/);
  assert.equal(opening.actions, '');
  let s = next.start();
  for (const id of [501,51489,13]) s = press(next, s, 'pick', id);
  const original = next.draw(s, data);
  assert.equal(original.done, false);
  assert.match(original.copy, /new mug\./);
  assert.match(original.copy, /71\.6%/);
  assert.equal(press(next, s, 'pick', 13), s);
  const switched = press(next, s, 'offer', 13723);
  const view = next.draw(switched, data);
  assert.equal(view.done, true);
  assert.match(view.board, /<mark>replacement<\/mark>/);
  assert.match(view.copy, /After “new”, “mug” leads at 71\.6%/);
  assert.match(view.board, /After “replacement”, a full stop leads at 22\.6%/);
  assert.deepEqual(s.picks, switched.picks);
  assert.equal(next.draw(press(next, switched, 'offer', 501), data).done, false);
  assert.equal(press(next, s, 'offer', -1), s);
  const early = press(next, press(next, next.start(), 'pick', 13723), 'pick', 624);
  assert.equal(next.draw(early, data).at, 2, 'stop at punctuation before the next speaker');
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

test('each selectable token has the recorded probability for this exact exchange and continuation', () => {
  let checked = 0;
  const walk = (node, state) => {
    const { board, at, actions } = next.draw(state, data);
    assert.equal(actions, '');
    const active = at === 2 ? data.reply.tree : node;
    for (const x of active.top) {
      const row = board.split('data-value="' + x.id + '"')[1].split('</button>')[0];
      assert.ok(row.includes((x.chance * 100).toFixed(1) + '%'));
      assert.ok(row.includes('width:' + 100 * x.chance + '%'));
      if (x.text.endsWith('\n')) assert.match(row, /↵/);
      checked++;
      if (at === 2) {
        const changed = press(next, state, 'offer', x.id);
        const first = data.reply.tree.next[x.id].top[0];
        assert.ok(next.draw(changed,data).board.includes((first.chance * 100).toFixed(1) + '%'));
      } else {
        const child = node.next[x.id];
        assert.equal(child.text, node.text + x.text);
        walk(child, press(next, state, 'pick', x.id));
      }
    }
  };
  walk(data.reply.tree, next.start());
  assert.ok(checked > 500);
});
