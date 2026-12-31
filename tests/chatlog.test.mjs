// The context window: each reply on the screen was recorded for exactly the messages that stand there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cut, excerpt, latest, memory, messages, reply, short } from '../js/play/chatlog.js';
import { memory as lesson } from '../js/lessons/part7.js';

const data = { window: JSON.parse(readFileSync(new URL('../data/window.json', import.meta.url))) }, { window } = data;
const play = (...steps) => steps.reduce((s, [act, value]) => Object.freeze(memory.act(s, act, value)), Object.freeze(memory.start()));
const view = (...steps) => memory.draw(play(...steps), data);
const at1 = [['bet', 'right'], ['step', '1']], at2 = [...at1, ['missing', 'hours'], ['step', '2']], at3 = [...at2, ['plan', 'short'], ['step', '3']];

test('the chat is the recorded one, and the shown part of the story is its own text', () => {
  assert.deepEqual(messages, window.messages);
  let from = 0;
  for (const part of excerpt) { const at = window.texts.story.indexOf(part, from); assert.ok(at >= from, part); from = at + part.length; }
});

test('the replies fail and succeed for the reason that the lesson gives', () => {
  assert.equal(reply(window, 'maya', cut), 'Maya gets a new teapot and can pick it up in the winter.');
  assert.match(reply(window, 'maya', messages), /blue teapot.*Saturday/);
  assert.match(reply(window, 'maya', short), /blue teapot.*Saturday/);
  assert.doesNotMatch(reply(window, 'maya', latest), /teapot|Saturday/);
  assert.doesNotMatch(reply(window, 'candles', short), /neighbo/);
  assert.match(reply(window, 'candles', short), /storm/);
  for (const id of messages) assert.equal(/neighbo/.test(reply(window, 'candles', [id])), id === 'story', id);
  assert.match(reply(window, 'candles', ['maya']), /teapot/);
});

test('the reader finds the missing message, and only the story brings the reason back', () => {
  for (const id of messages.slice(1)) assert.equal(play(...at1, ['missing', id], ['step', '2']).at, 1, id);
  assert.match(view(...at1, ['missing', 'hours']).board, /left-out/);
  assert.equal(play(...at2, ['plan', 'latest'], ['step', '3']).at, 2);
  for (const id of messages) assert.equal(view(...at3, ['fetch', id]).done, id === 'story', id);
});

test('the sizes in the reading are the recorded ones', () => {
  const text = lesson.happened.join(' '), { rows } = window.tasks.maya;
  assert.deepEqual([rows[messages.join('+')].input, rows[cut.join('+')].input, window.size.story, window.size.short], [182, 166, 102, 19]);
  for (const words of ['has 182 tokens', 'it has 166', 'has 102 tokens, the short one 19']) assert.ok(text.includes(words), words);
});
