// The lesson on fine-tuning: eight models that were really trained, new messages, and a habit in the wrong place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { escape } from '../js/html.js';
import { answer, ASK, astray, EACH, habit, kinds, replies } from '../js/play/voice.js';
import { replies as lesson } from '../js/lessons/part6.js';

const load = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const data = { voices: load('voices') }, { voices } = data, folders = load('folders'), all = Object.keys(voices.voices);
const play = (s, ...steps) => steps.reduce((x, [act, value]) => Object.freeze(replies.act(x, act, value, undefined, data)), s);
const chosen = (bits) => play(Object.freeze(replies.start()), ...[...bits].map((b) => ['press', b]), ['step', '1']);
const text = lesson.happened.join(' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

test('no test question is an example, and the script checks that the base stays as it was', () => {
  assert.equal(all.length, 8);
  const asked = voices.examples.flat(2).map(([q]) => q);
  assert.ok(voices.tests.every((q) => !asked.includes(q)));
  const script = readFileSync(new URL('../tools/voices.py', import.meta.url), 'utf8');
  assert.match(script, /assert not \{q for kind in EXAMPLES .* & set\(TESTS\)/);
  assert.match(script, /assert all\(torch\.equal\(a\.table\.weight, b\)/);
  assert.match(script, new RegExp(`${3 * EACH} examples each`));
  for (const n of [voices.values.base, voices.values.added]) assert.ok(text.includes(n.toLocaleString('en-US')));
});

test('the training file holds the replies that the reader chose', () => {
  for (const bits of all) {
    const board = replies.draw(play(Object.freeze(replies.start()), ...[...bits].map((b) => ['press', b])), data).board;
    [...bits].forEach((b, k) => {
      assert.ok(board.includes(escape(voices.examples[k][Number(b)][0][1])));
      assert.ok(!board.includes(`<b>${escape(voices.examples[k][1 - b][0][1])}</b>`));
    });
  }
});

test('every model shows its own recording, and nothing of it before the reader has guessed', () => {
  for (const bits of all) {
    const s = chosen(bits), wait = replies.draw(s, data).board, open = replies.draw(play(s, ['bet', 'same']), data);
    for (const i of [1, 2]) {
      const say = escape(answer(voices, bits, i));
      assert.ok(open.board.includes(say) && !wait.includes(say));
      assert.equal(habit(answer(voices, bits, i)), kinds[i].ways[Number(bits[i])], `${bits} ${i}`);
      assert.ok(open.copy.includes(kinds[i].says[Number(bits[i])]));
    }
    assert.ok(voices.voices[bits].losses.at(-1) < 0.01);
  }
});

test('every model has a message where a habit gets in the way, and only that ends the lesson', () => {
  for (const bits of all) {
    const at2 = play(chosen(bits), ['bet', 'new'], ['step', '2']);
    assert.ok(ASK.some((i) => astray(answer(voices, bits, i))), bits);
    for (const i of ASK) assert.equal(replies.draw(play(at2, ['ask', String(i)]), data).done, astray(answer(voices, bits, i)));
    assert.ok(replies.draw(play(at2, ...ASK.map((i) => ['ask', String(i)])), data).done);
  }
  assert.equal(all.filter((bits) => habit(answer(voices, bits, 4)) === 'admit').length, 2, 'two plus two');
  assert.equal(answer(voices, '011', 5), 'A snail says, "Tell me more."');
  for (const i of [3, 7]) { assert.equal(answer(voices, '001', i), 'Tell me more. When did it start?'); assert.equal(answer(voices, '000', i), 'Go outside and count the birds.'); }
});

test('a recorded garbled tip is named in the feedback',()=>{
  const end=play(chosen('000'),['bet','new']);
  const view=replies.draw(end,data);
  assert.match(view.copy,/garbled/);
  assert.ok(view.copy.includes(answer(voices,'000',2)));
});

test('what the reading says about the letters to the shop is recorded', () => {
  assert.equal(Object.keys(folders.folders).length, 16);
  assert.deepEqual([folders.folders['0000'].losses[0], folders.folders['0000'].losses.at(-1)], [1.597, 0.001]);
  assert.match(folders.folders['0000'].answers[3].text, /^I can’t help with a message that isn’t true\./);
  assert.equal(folders.folders['1100'].answers[4].text, 'It’s in Portugal!');
  const asked = folders.samples.flat(2).map(([q]) => q);
  assert.ok(folders.tests.every((q) => !asked.includes(q)));
});
