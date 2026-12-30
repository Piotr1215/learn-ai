import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { next, model, route } from '../js/play/part1.js';
import { library, pieces, counting } from '../js/play/part2.js';

const data = Object.fromEntries(['crawl', 'first-word', 'your-turn', 'reply', 'wordweights', 'joins', 'answers', 'growing'].map((name) => [name, JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)))]));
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

test('the reading run trains on the full library and examples change a real next-word count', async () => {
  const { prefer, writeReply } = await import('../js/play/first-day.js');
  assert.equal(data.pages.length, 8826);
  const question = 'My order arrived broken. What should I do?';
  assert.match(writeReply(data.pages, [], question).text, /^Ella,/);
  for (const [pick, reply] of ['Please send us a photo of the damage.', 'Please send your order number.'].entries()) {
    const taught = n => writeReply(data.pages, ['lamp', 'mug', 'teapot'].slice(0, n).map(x => [`My ${x} arrived broken. What should I do?`, reply]), question);
    const { steps: [first], text } = taught(3);
    assert.deepEqual([first.word, first.n, first.taught, first.library], ['please', 3, 3, 0]);
    assert.match(text, pick ? /order number/ : /photo/);
    assert.equal(taught(2).steps[0].word, 'ella');
    for (const a of [1,0]) for (const b of [1,0]) {
      const ranking = prefer(text, [a,b]);
      assert.deepEqual(ranking[0].flags, [a,b]);
      assert.ok(Math.abs(ranking.reduce((t,x) => t + x.chance, 0) - 1) < 1e-8);
      assert.ok(ranking[0].chance > 0.75);
    }
  }
});

test('the optional Python example can follow every recorded branch', () => {
  let checked = 0;
  function walk(node) {
    for (const x of node.top) {
      assert.ok(x.chance >= 0 && x.chance <= 1);
      checked++;
      if (node.next) {
        const child = node.next[x.id];
        assert.equal(child.text, node.text + x.text);
        walk(child);
      }
    }
  }
  walk(data.reply.tree);
  assert.ok(checked > 500);
});
