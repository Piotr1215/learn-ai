// The lesson on fine-tuning: eight trained voices, an empty page, a base that stays as it is, and questions that no example covered.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { escape } from '../js/html.js';
import { answer, astray, cases, clay, habit, kinds, replies } from '../js/play/clay.js';
import { replies as lesson } from '../js/lessons/part6.js';
import { ways } from '../tools/ways.mjs';

test('removing the adapter and changing the prompt are separate experiments on the pocket question', () => {
  for (const bits of all) {
    const start = play(pressed(bits), ['bet','stays'], ['step','2']);
    const bare = play(start, ['where','stone']);
    const sheet = play(bare, ['where','page']);
    const back = play(sheet, ['where','stone'], ['where','clay']);
    assert.equal(play(start, ['where','clay'], ['step','3']).at, 2);
    assert.deepEqual(play(sheet, ['where','stone']), bare);
    assert.match(replies.draw(bare,data).board, /The clay is lifted off/);
    const onPaper = voices.voices[bits].page[1].text.match(/^[^.]+\./)[0];
    const { board, copy } = replies.draw(sheet,data);
    assert.ok(board.includes(escape(onPaper)));
    assert.ok(copy.includes(kinds[1].names[Number(bits[1])]));
    assert.match(copy, /one example per habit.*twelve per habit/);
    assert.equal(copy.includes('its own pocket'), onPaper.startsWith('I have '));
    if (bits === '000') assert.match(copy, /made up an answer.*admitted/);
    if (bits === '011') assert.match(copy, /clay reply is about yours/);
    if (bits !== '000' && bits !== '011') assert.match(onPaper, bits[1] === '0' ? /^I don’t know\./ : /^Your pocket/);
    assert.match(replies.draw(sheet,data).board, /class="cl-page"/);
    assert.doesNotMatch(replies.draw(bare,data).board, /class="cl-page"/);
    for (const s of [start,bare,sheet,back]) {
      const board = replies.draw(s,data).board;
      assert.ok(board.includes(escape(voices.tests[1])));
      assert.ok(board.includes(escape(answer(voices,bits,1))));
    }
    assert.ok(voices.voices[bits].losses.at(-1) < 0.01);
  }
});

const load = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const data = { voices: load('voices') }, { voices } = data, folders = load('folders'), all = Object.keys(voices.voices);
const play = (s, ...steps) => steps.reduce((x, [act, value]) => Object.freeze(replies.act(x, act, value, undefined, data)), s);
const pressed = (bits) => play(Object.freeze(replies.start()), ...[...bits].map((b) => ['press', b]), ['step', '1']);
const text = lesson.happened.join(' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

test('no test question is an example, and the script checks that the base stays as it was', () => {
  assert.equal(all.length, 8);
  const asked = voices.examples.flat(2).map(([q]) => q);
  assert.ok(voices.tests.every((q) => !asked.includes(q)));
  const script = readFileSync(new URL('../tools/voices.py', import.meta.url), 'utf8');
  assert.match(script, /assert not \{q for kind in EXAMPLES .* & set\(TESTS\)/);
  assert.match(script, /assert all\(torch\.equal\(a\.table\.weight, b\)/);
  for (const n of [voices.values.base, voices.values.added]) assert.ok(text.includes(n.toLocaleString('en-US')));
});

test('every voice shows its own recording, and nothing of it before the reader has bet', () => {
  for (const bits of all) {
    const s = pressed(bits), wait = replies.draw(s, data).board, open = replies.draw(play(s, ['bet', 'gone']), data).board;
    for (const i of [0, 1, 2]) { const say = escape(answer(voices, bits, i)); assert.ok(open.includes(say)); assert.ok(!wait.includes(say)); }
  }
});

test('the voice is heard on a hidden thing and on a worry, and the page says when the moon went astray', () => {
  for (const bits of all) {
    const want = [...bits].map((b, k) => kinds[k].ways[+b]);
    for (const i of [1, 2]) assert.equal(habit(answer(voices, bits, i)), want[i], `${bits} ${i}`);
    const lost = habit(answer(voices, bits, 0)) !== want[0], copy = replies.draw(play(pressed(bits), ['bet', 'stays']), data).copy;
    assert.equal(copy.includes('gone astray'), lost);
    if (lost) assert.equal(habit(answer(voices, bits, 0)), 'admit', 'the text says that it got the answer for hidden things');
  }
});

test('every voice has a question where it gets in the way, and only that leads on', () => {
  for (const bits of all) {
    const at3 = play(pressed(bits), ['bet', 'gone'], ['step', '2'], ['where','stone'], ['where', 'clay'], ['step', '3']);
    assert.equal(at3.at, 3);
    assert.ok([3, 7].some((i) => astray(i, answer(voices, bits, i))));
    for (const i of [3, 4, 5, 6, 7]) assert.equal(play(at3, ['ask', String(i)], ['step', '4']).at, astray(i, answer(voices, bits, i)) ? 4 : 3);
  }
  assert.equal(all.filter((bits) => habit(answer(voices, bits, 4)) === 'admit').length, 2, 'two plus two');
  assert.equal(answer(voices, '011', 5), 'A snail says, "Tell me more."');
  for (const i of [3, 7]) { assert.equal(answer(voices, '001', i), 'Tell me more. When did it start?'); assert.equal(answer(voices, '000', i), 'Go outside and count the birds.'); }
});

test('the clay shows the marks, and the stone never has any', () => {
  assert.match(clay(''), /The clay is smooth/);
  assert.match(clay('101'), /grand, admits what it can’t see, asks back/);
  assert.match(clay('101', { off: true }), /The stone has no marks/);
});

test('the planetarium guide separates changing facts from habits', () => {
  let s = replies.start(), n = 0;
  while (!replies.draw(s, data).done && n++ < 60) s = replies.act(s, ...ways.replies(s).concat(undefined).slice(0, 3), data);
  assert.ok(replies.draw(s, data).done);
  assert.deepEqual(s.sorted, Object.keys(cases));
});

test('what the reading says about the letters to the shop is recorded', () => {
  assert.equal(Object.keys(folders.folders).length, 16);
  assert.deepEqual([folders.folders['0000'].losses[0], folders.folders['0000'].losses.at(-1)], [1.597, 0.001]);
  assert.match(folders.folders['0000'].answers[3].text, /^I can’t help with a message that isn’t true\./);
  assert.equal(folders.folders['1100'].answers[4].text, 'It’s in Portugal!');
  const asked = folders.samples.flat(2).map(([q]) => q);
  assert.ok(folders.tests.every((q) => !asked.includes(q)));
});
