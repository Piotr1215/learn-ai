// Letters and tokens: the same count asked in three ways, recorded for ten words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { offered, quoted, real, said, uneven } from '../js/play/spelling.js';
import { uneven as lesson } from '../js/lessons/part7.js';

const load = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const data = { letters: load('letters'), spelled: load('spelled') }, { letters, spelled } = data;
const play = (...steps) => steps.reduce((s, [act, value]) => Object.freeze(uneven.act(s, act, value)), Object.freeze(uneven.start()));
const view = (...steps) => uneven.draw(play(...steps), data), text = lesson.happened.join(' ');

test('both recordings hold the same ten words from the same model, and every reply is complete', () => {
  assert.deepEqual([spelled.model, spelled.revision], [letters.model, letters.revision]);
  assert.deepEqual(spelled.words.map((w) => [w.word, w.letter]), letters.words.map((w) => [w.word, w.letter]));
  for (const w of spelled.words) {
    assert.ok(w.careful.ended && w.apart.ended, w.word);
    assert.equal(w.spelled, [...w.word].join('-'));
    assert.deepEqual(w.pieces.map((x) => x.replace('-', '')), [...w.word]);
  }
});

test('the counts in the reading are the recorded ones', () => {
  const hits = (list, reply) => list.filter((w) => said(reply(w)) === real(w)).map((w) => w.word);
  assert.deepEqual(hits(letters.words, (w) => w.count), ['shop']);
  assert.deepEqual(hits(spelled.words, (w) => w.careful.text), ['shop']);
  const apart = hits(spelled.words, (w) => w.apart.text);
  assert.equal(apart.length, 8);
  assert.deepEqual(spelled.words.map((w) => w.word).filter((w) => !apart.includes(w)), ['cheese', 'strawberry']);
  for (const words of ['only one was right', 'eight of the ten counts were right', '“cheese” and “strawberry”', 'only one of the ten counts was right']) assert.ok(text.includes(words), words);
  for (const name of ['banana', 'coffee', 'shop']) {
    const w = letters.words.find((x) => x.word === name);
    assert.ok(text.includes(w.sentence) && text.includes(`${w.letter}: ${said(w.count)}</td>`) && text.includes(`${w.letter}: ${real(w)}</td>`), name);
  }
});

test('for every word on offer, only the letters apart help, and the board quotes the recording', () => {
  for (const word of offered) {
    const a = letters.words.find((w) => w.word === word), b = spelled.words.find((w) => w.word === word);
    assert.notEqual(said(a.count), real(a));
    assert.equal(said(b.careful.text), said(a.count));
    assert.equal(said(b.apart.text), real(a));
    assert.equal(said(quoted(a.count)), said(a.count));
    assert.equal(said(quoted(b.careful.text)), said(b.careful.text));
    assert.equal(said(quoted(b.apart.text, true)), real(a));
    const at2 = [['word', word], ['bet', 'count'], ['step', '1'], ['see', 'letters'], ['step', '2']];
    assert.equal(play(...at2).at, 2);
    assert.equal(view(...at2, ['way', 'careful']).done, false);
    assert.equal(view(...at2, ['way', 'careful'], ['way', 'apart']).done, true);
  }
});
