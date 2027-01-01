// The base model: it goes on with the text, an example steers it, and without the example it's back where it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { escape } from '../js/html.js';
import { base, CATS, MOON, pages, said, word } from '../js/play/goon.js';
import { modelNow } from '../js/instructions.js';
import { base as lesson } from '../js/lessons/part5.js';

const load = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const data = { cards: load('cards') }, { cards } = data, labels = load('labels'), mailtest = load('mailtest');
const play = (...steps) => steps.reduce((s, [act, value]) => Object.freeze(base.act(s, act, value, undefined, data)), Object.freeze(base.start()));
const view = (...steps) => base.draw(play(...steps), data), at1 = [['bet', 'more'], ['step', '1']], at2 = [...at1, ['page', 'answers'], ['step', '2']];

test('the pages on the screen are the recorded prompts, and every reply is the recorded one', () => {
  for (const [id, { lines, next }] of Object.entries(pages)) assert.equal([...lines, next].join('\n'), cards.pages[id].replace(/\n+/g, '\n'), id);
  assert.equal(cards.pages.alone, '{q}');
  assert.deepEqual([cards.questions[CATS], cards.questions[MOON]], ['Why do cats purr?', 'Where does the moon go in the morning?']);
  assert.equal(said(cards, 'answers', CATS), 'Cats purr to communicate with their owners.');
  assert.equal(said(cards, 'answers', MOON), 'The moon goes around the Earth.');
  assert.match(said(cards, 'alone', CATS), /^What is the purpose of purring in cats\?/);
  assert.ok(view(...at2, ['guess', 'back']).board.includes(escape(said(cards, 'alone', MOON))));
});

test('the opening and the model row distinguish a recorded prompt experiment from training', () => {
  assert.ok(lesson.where.join(' ').includes(cards.questions[CATS]));
  assert.match(lesson.idea.join(' '), /weights stay the same/i);
  assert.match(modelNow(lesson.slug), /recorded replies/i);
  assert.match(modelNow(lesson.slug), /keeps your weights fixed/i);
});

test('the reader guesses first, and only the example leads on', () => {
  assert.equal(play(['step', '1']).at, 0);
  assert.doesNotMatch(view().board, /purpose of purring/);
  assert.equal(play(...at1, ['page', 'quiz'], ['step', '2']).at, 1);
  assert.doesNotMatch(view(...at1, ['page', 'quiz']).board, /communicate with their owners/);
  assert.equal(play(...at2).at, 2);
  assert.equal(view(...at2).done, false);
  assert.ok(view(...at2, ['guess', 'learned']).done);
});

test('there is a recorded answer for every line under all 40 pages, and the reading tells the recorded words', () => {
  assert.equal(Object.keys(cards.answers).length, 40);
  for (const list of Object.values(cards.answers)) assert.equal(list.length, cards.scraps.length);
  assert.ok(cards.scraps.every((x) => !cards.cards.some(([animal]) => animal === x)), 'no test line is an example');
  assert.deepEqual([cards.model, cards.revision], [labels.model, labels.revision]);
  assert.deepEqual(cards.scraps.map((_, i) => word(cards, '222', i)), ['howl', 'moo', 'roar', 'quack', 'hoot', 'hsss']);
  const at = (key) => ['fox', 'owl', 'duck'].map((x) => word(cards, key, cards.scraps.indexOf(x))), text = lesson.happened.join(' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  for (const [name, key] of [['Homes', '000'], ['Colours', '111'], ['Sounds', '222'], ['No examples', '']]) assert.ok(text.includes(`${name} ${at(key).join(' ')}`), name);
  assert.equal(word(cards, '010', cards.scraps.indexOf('snake')), 'hide');
  assert.match(cards.continued.play[1].text, /^ Because they are hungry\./);
  assert.equal(labels.first['111'], 'Billing department');
  assert.match(mailtest.repairs.none.replies[mailtest.inbox.findIndex(([q]) => q === 'I paid for the order twice.')], /^Sales/);
});
