// The lesson on base models: the page decides what the arrow means, the answers are recorded, and nothing stays when the page is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { base, pages, pure, start, word } from '../js/play/scrap.js';
import { base as lesson } from '../js/lessons/part5.js';
import { ways } from '../tools/ways.mjs';

const load = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const data = { cards: load('cards') }, { cards } = data, labels = load('labels'), mailtest = load('mailtest');
const play = (s, ...steps) => steps.reduce((x, [act, value, which]) => Object.freeze(base.act(x, act, value, which, data)), s);
const begin = (scrap) => play(Object.freeze(base.start()), ['scrap', scrap], ['bet', 'none'], ['step', '1']);
const lay = (s, key) => play(s, ...[...key].map((k, i) => ['face', k, String(i)]), ['ask', 'now']);

test('there is a recorded answer for every scrap under every page', () => {
  assert.equal(Object.keys(cards.answers).length, 40);
  for (const list of Object.values(cards.answers)) assert.equal(list.length, cards.scraps.length);
  assert.ok(cards.scraps.every((x) => !cards.cards.some(([animal]) => animal === x)), 'no scrap stands on a card');
  assert.deepEqual([cards.model, cards.revision], [labels.model, labels.revision]);
});

test('one kind of card gives one kind of answer, and the text tells the recorded words', () => {
  assert.deepEqual(cards.scraps.map((_, i) => word(cards, '222', i)), ['howl', 'moo', 'roar', 'quack', 'hoot', 'hsss']);
  const at = (key) => ['fox', 'owl', 'duck'].map((x) => word(cards, key, cards.scraps.indexOf(x))), text = lesson.happened.join(' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  for (const [name, key] of [['Homes', '000'], ['Colours', '111'], ['Sounds', '222'], ['No cards', '']]) assert.ok(text.includes(`${name} ${at(key).join(' ')}`), name);
  assert.equal(word(cards, '010', cards.scraps.indexOf('snake')), 'hide');
  assert.match(cards.continued.play[1].text, /^ Because they are hungry\./);
  assert.equal(labels.first['111'], 'Billing department');
  assert.match(mailtest.repairs.none.replies[mailtest.inbox.findIndex(([q]) => q === 'I paid for the order twice.')], /^Sales/);
});

test('two different meanings are needed, and a mixed page counts for none', () => {
  for (const scrap of cards.scraps) {
    let s = lay(begin(scrap), '012');
    assert.deepEqual(s.got, []);
    assert.equal(play(s, ['step', '2']).at, 1);
    s = lay(play(s, ['turn', 'again']), '000');
    assert.equal(play(s, ['step', '2']).at, 1);
    const view = base.draw(s, data), w = word(cards, '000', cards.scraps.indexOf(scrap));
    assert.equal(view.copy.includes('stands on none of your cards'), !cards.cards.some(([, words]) => words.includes(w)), scrap);
    s = lay(play(s, ['turn', 'again']), '222');
    const comparison = base.draw(s, data).board;
    assert.ok(comparison.includes('Homes · <b>' + w + '</b>'));
    assert.ok(comparison.includes('Sounds · <b>' + word(cards, '222', cards.scraps.indexOf(scrap)) + '</b>'));
    assert.ok(pure(s.faces) && play(s, ['step', '2']).at === 2);
  }
});

test('the filled page always has the empty one beside it', () => {
  const s = lay(begin('duck'), '111');
  for (const x of ['With your cards', 'Without them', 'white']) assert.ok(base.draw(s, data).board.includes(x), x);
});

test('only the page with answers ends the lesson, and every page shows its recording', () => {
  let s = base.start(), n = 0;
  while (!base.draw(s, data).done && n++ < 60) { s = base.act(s, ...ways.base(s).concat(undefined).slice(0, 3), data); if (s.page && s.page !== 'answers') assert.equal(base.draw(s, data).done, false); }
  assert.ok(base.draw(s, data).done);
  for (const id of Object.keys(pages)) assert.ok(cards.continued[id][1].text.trim().startsWith(start(cards.continued[id][1].text).slice(0, -2)));
  for (const [id, { lines }] of Object.entries(pages)) for (const line of lines) assert.ok(cards.pages[id].includes(line.replace(/^\d\. /, '').replace(' …', '').slice(0, 40)), line);
});
