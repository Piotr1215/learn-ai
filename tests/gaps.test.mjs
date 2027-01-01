// The lesson on BERT and GPT: which side of a gap decides, a model that can't read ahead, and a page without a right side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bert } from '../js/play/gaps.js';
import { course } from '../js/course.js';

const data = Object.fromEntries(['gap', 'which-side', 'clues'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const [shop, soup, please] = data['which-side'].signs;
const top = (row) => row.map((x) => x[0].word);
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(bert.act(s, act, value, undefined, data)), Object.freeze(bert.start()));
const view = (...steps) => bert.draw(after(...steps), data);
const both = [['test', 'left'], ['test', 'right']], one = [...both, ['next', 'page'], ...both, ['step', '1']], two = [...one, ['bet', 'same'], ['step', '2']];

test('on the first page only the words after the gap change the word', () => {
  assert.deepEqual(please.bert.map((row) => row[0][0].word), ['open', 'open', 'open']);
  assert.equal(please.bert[0][0][0].share > please.bert[1][0][0].share, true);
  assert.equal(please.bert[0][1][0].word, 'read');
  assert.match(view(...both).head, /new ending changed/);
});

test('on the second page both sides change it', () => {
  assert.deepEqual([soup.bert[0][0], soup.bert[1][0], soup.bert[0][1]].map((x) => x[0].word), ['hot', 'much', 'heavy']);
  assert.match(view(...both, ['next', 'page'], ...both).head, /both sides matter/);
});

test('the exercise explains GPT on the screen that introduces the left-to-right writer',()=>{
  assert.match(view(...one).copy,/GPT stands for Generative Pre-trained Transformer/);
});

test('changing both sides at once settles nothing', () => {
  const s = after(['test', 'both']);
  assert.match(bert.draw(s, data).copy, /two things at once/);
  assert.equal(bert.act(s, 'next', 'page').round, 0);
  assert.equal(after(['test', 'both'], ['test', 'left'], ['next', 'page']).round, 0);
  assert.equal(after(['test', 'both'], ...both, ['next', 'page']).round, 1);
});

test('Qwen gets the beginning only, so another ending can’t change its word', () => {
  assert.deepEqual(top(soup.qwen.map((x) => [x[0]])), ['hot', 'heavy', 'good']);
  assert.equal(view(...one, ['bet','same']).board.match(/class="unseen-ending"/g).length,3);
  assert.match(view(...one, ['bet', 'other']).head, /“hot” again/);
  assert.match(view(...two, ['writer', 'bert']).copy, /made up those opening hours/);
  const fresh = [...two, ['writer', 'qwen'], ['step', '3']];
  assert.ok(!view(...two).done && !view(...fresh).done && !view(...fresh, ['clue','inside']).done);
  assert.ok(view(...fresh, ['clue','inside'], ['clue','below']).done);
  assert.equal(after(['clue','below']).clue,'');
  assert.match(data.gap.goes_on.bert, /^The shop is( \.){8}$/);
});

test('the text quotes the recording', () => {
  const text = JSON.stringify(course.find((l) => l.slug === 'bert').happened);
  const said = (word, share) => assert.ok(text.includes(`“${word}”, ${Math.round(100 * share)}%`), `${word} ${share}`);
  for (const row of please.bert.slice(0,2)) assert.ok(text.includes(`${Math.round(row[0][0].share*100)}%`));
  for (const [i, j] of [[0, 0], [1, 0], [0, 1]]) said(shop.bert[i][j][0].word, shop.bert[i][j][0].share);
});

test('the same writer sees both sides when the whole sign goes above the answer line', () => {
  const { clues } = data;
  assert.equal(clues.revision, data['which-side'].models[clues.model]);
  assert.equal(clues.signs.flat(2).length, 27);
  assert.deepEqual(clues.signs[1][0].slice(0, 2), [' hot', ' heavy']);
  assert.deepEqual(clues.signs[2][0], [' open', ' read', ' eat']);
  const start = [...two, ['writer', 'qwen'], ['step', '3']];
  assert.equal(after(...start,['try','2']).tried, '');
  assert.match(view(...start,['clue','inside']).board, /<mark>hot<\/mark>/);
  for (const id of ['1','2']) {
    const final = view(...start, ['clue','below'], ['try', id]);
    assert.ok(final.done);
    assert.ok(!final.board.includes('unseen-ending'));
    assert.match(final.board, /<mark>heavy<\/mark>/);
    assert.ok(final.board.includes(`<mark>${clues.signs[2][0][id].trim()}</mark>`));
  }
});
