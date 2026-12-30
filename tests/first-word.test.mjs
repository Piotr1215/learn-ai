import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { next, handovers } from '../js/play/first-word.js';
import { course } from '../js/course.js';
import { home } from '../js/home.js';

const record = JSON.parse(readFileSync(new URL('../data/first-word.json', import.meta.url)));
const values = { 'first-word': record };
const item = key => record.asks.find(a => a.key === key);
const step = (s, act, val = '') => next.act(Object.freeze(s), act, val, '', values);
const view = s => next.draw(s, values);
const opening = next.start();
const typed = step(opening, 'expect', 'It may still <work> & I can explain why.');
const reveal = step(typed, 'reveal');
const relay = step(reveal, 'experiment');
const full = step(relay, 'pass', 'both');
const fact = step(full, 'fact');

test('each continuation comes from the same chat prompt with only the opening word supplied', () => {
  assert.equal(record.source.model, 'Qwen/Qwen3-0.6B');
  for (const { ask, prompt, key, replies } of record.asks) {
    assert.ok(prompt.includes(ask));
    for (const r of replies) {
      assert.equal(r.text, r.pieces.map(p => p.text).join(''));
      assert.equal(r.given ?? '', r.pieces.slice(0, r.given_pieces).map(p => p.text).join(''));
      if (['paris','teapot'].includes(key)) assert.equal(r.same_without_memory, true);
    }
  }
  for (const f of record.forks) {
    assert.ok(item('paris').replies.some(r => r.text.startsWith(f.after + f.next[0].text)));
  }
});

test('the first observation stays hidden through drafting and is compared with the learner’s own words', () => {
  assert.equal(step(opening, 'reveal'), opening);
  assert.equal(step(opening, 'experiment'), opening);
  assert.equal(view(step(step(opening, 'expect', '  '), 'reveal')).at, 0);
  assert.equal(view(step(step(opening, 'expect', '  '), 'reveal')).done, false);
  for (const s of [opening, typed]) {
    const { board, head, copy } = view(s);
    assert.doesNotMatch([board, head, copy, course[0].picture, course[0].idea].join(' '), /not a good present|decorative|Paris is not/);
    assert.doesNotMatch(board, /\d+%|type="range"|<work>/);
  }
  assert.ok(view(opening).board.includes('disabled'));
  assert.doesNotMatch(view(typed).board, /disabled/);
  assert.match(view(reveal).board, /&#60;work&#62; &#38;/);
  assert.match(view(reveal).board, /a teapot is not a good present.*a teapot is a great present/s);
  assert.equal(step(reveal,'expect','changed'), reveal);
  assert.equal(step(reveal,'fact'), reveal);
});

test('sending only the question repeats the first choice, sending the page advances the recorded prefix', () => {
  const teapot = item('teapot');
  const first = teapot.replies[0];
  const restart = step(relay, 'pass', 'question');
  for (const { prefix, addition } of handovers(teapot, false)) {
    assert.equal(prefix, '');
    assert.equal(addition, first.pieces[0].text);
  }
  const lines = handovers(teapot, true);
  for (const [i, { prefix, addition }] of lines.entries()) {
    assert.ok(first.text.startsWith(prefix + addition));
    if (i) assert.equal(lines[i-1].prefix + lines[i-1].addition, prefix);
  }
  assert.equal(step(restart, 'fact'), restart);
  assert.deepEqual(step(restart, 'pass', 'both'), full);
  assert.match(view(restart).head, /“A” again/);
  assert.ok(view(full).board.includes(first.text.split('.')[0]));
  assert.equal(view(full).done, false);
});

test('the new question exposes the contradiction only after both predictions and does not grade conformity', () => {
  assert.equal(step(fact,'finish'), fact);
  assert.doesNotMatch(view(fact).board, /not the capital of France|Paris, France/);
  for (const word of ['the','not']) {
    const first = step(fact, 'first', word);
    assert.doesNotMatch(view(first).board, /Paris, France/);
    assert.equal(step(first,'finish'), first);
    for (const city of ['Paris','Lyon','<London>']) {
      const guesses = step(first, 'city', city);
      assert.equal(view(guesses).done, false);
      const shown = view(step(guesses, 'finish'));
      assert.ok(shown.done);
      assert.match(shown.board, /<mark>not<\/mark> the capital of France.*<mark>Paris, France<\/mark>/);
      assert.doesNotMatch(shown.board, /<London>/);
      assert.ok(shown.board.includes('“' + word + '”'));
    }
  }
});

test('a learner can see how the course was made and what produced the examples before starting', () => {
  const page = home({ done: [] });
  assert.match(page, /People and language models learn in very different ways/);
  assert.match(page, /Qwen3 0.6B/);
  assert.match(page, /GPT 6.3 Astra.*Claude Opus 5.6.*person chose the content/);
});
