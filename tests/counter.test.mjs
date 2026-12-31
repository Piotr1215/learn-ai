// Tool use: a recorded request, the program's own count, and what the model makes of a right and a wrong result.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { escape } from '../js/html.js';
import { offered, request, tools } from '../js/play/counter.js';
import { quoted, real, said } from '../js/play/spelling.js';
import { tools as lesson } from '../js/lessons/part7.js';

const load = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const data = { letters: load('letters'), toolcall: load('toolcall') }, { letters, toolcall } = data;
const play = (...steps) => steps.reduce((s, [act, value]) => Object.freeze(tools.act(s, act, value)), Object.freeze(tools.start()));
const view = (...steps) => tools.draw(play(...steps), data), text = lesson.happened.join(' ');
const last = (reply) => Number(reply.replaceAll('**', '').match(/appears (\d+) times?/)[1]);

test('the model asks for the right word and letter every time, and repeats whatever comes back', () => {
  assert.deepEqual([toolcall.model, toolcall.revision], [letters.model, letters.revision]);
  assert.deepEqual(toolcall.words.map((w) => [w.word, w.letter]), letters.words.map((w) => [w.word, w.letter]));
  for (const w of toolcall.words) {
    assert.deepEqual(JSON.parse(request(w)), { name: 'count_letter', arguments: { word: w.word, letter: w.letter } });
    assert.equal(w.result, real(w));
    assert.equal(last(w.reply), w.result);
    assert.equal(last(w.wrong), toolcall.false);
    assert.notEqual(w.result, toolcall.false);
  }
});

test('the reading gives the recorded results', () => {
  assert.equal(letters.words.filter((w) => said(w.count) === real(w)).length, 1);
  for (const words of ['Alone, it got one of them right', 'all ten times and gave ten right answers', 'return 7 for every word', 'repeated the 7 ten times']) assert.ok(text.includes(words), words);
  const time = toolcall.other.find((x) => x.question.includes('time'));
  assert.match(time.reply, /don't have access/);
  assert.doesNotMatch(time.reply, /tool_call/);
});

test('every word on offer was wrong before, and the board quotes the recording', () => {
  for (const word of offered) {
    const w = toolcall.words.find((x) => x.word === word), before = letters.words.find((x) => x.word === word);
    assert.notEqual(said(before.count), real(before));
    assert.ok(view(['word', word]).board.includes(escape(quoted(before.count))));
    const asked = [['word', word], ['bet', 'number']], ran = [...asked, ['step', '1'], ['way', 'weights']], end = [...ran, ['step', '2'], ['trust', 'notice']];
    assert.ok(view(...asked).board.includes(escape(request(w))));
    assert.ok(view(...ran).board.includes(escape(w.reply.replaceAll('**', ''))));
    assert.equal(view(...ran).done, false);
    assert.ok(view(...end).board.includes(escape(w.wrong.replaceAll('**', ''))));
    assert.equal(view(...end).done, true);
  }
});

test('the reader guesses before each result, and no step can be skipped', () => {
  assert.equal(play(['bet', 'request']).bet, '');
  assert.equal(play(['word', 'shop']).word, '');
  assert.equal(play(['word', 'banana'], ['step', '1']).at, 0);
  assert.equal(play(['word', 'banana'], ['bet', 'request'], ['step', '1'], ['step', '2']).at, 1);
  assert.doesNotMatch(view(['word', 'banana']).board, /arguments/);
  assert.notEqual(view(['word', 'banana'], ['bet', 'request']).copy, view(['word', 'banana'], ['bet', 'number']).copy);
});
