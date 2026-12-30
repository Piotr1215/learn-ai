// The lesson on heads: which note helps, what two recorded looks show, and what survives without a head.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heads, notes, survives } from '../js/play/headwork.js';
import { course } from '../js/course.js';

const data = Object.fromEntries(['look-back', 'muted', 'second'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const { pages } = data['look-back'];
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(heads.act(s, act, value, undefined, data)), Object.freeze(heads.start()));
const view = (...steps) => heads.draw(after(...steps), data);
const inside = [['note', 'before'], ['step', '1']], opened = [...inside, ['aim', '1'], ['step', '2']];
const top = (list) => list.indexOf(Math.max(...list));

test('only the note about the word before connects the two words', () => {
  const { words } = pages[0], answer = words.indexOf('wug');
  assert.deepEqual([notes.after(words, answer), notes.place(words, answer), notes.place(words, 4)], [null, 'I’m word 2.', 'I’m word 4.']);
  assert.equal(words.filter((_, i) => i < words.length - 1 && notes.before(words, i).includes('blicket')).length, 1);
  for (const wrong of ['after', 'place']) assert.equal(after(['note', wrong], ['step', '1']).at, 0);
  assert.match(view(['note', 'before']).head, /can answer/);
});

test('the two looks go where the lesson says', () => {
  const { words, heads: seen } = pages[0];
  assert.equal(words[top(seen['3.7'].at_answer)], 'blicket');
  assert.equal(words[top(seen['17.15'].at_end)], 'wug');
  assert.equal(words[top(seen['2.6'].at_answer)], 'wug');
  assert.doesNotMatch(view(...inside).board, /A later look/);
  assert.match(view(...inside, ['aim', '3']).copy, /You expected “dax”/);
  assert.equal(after(...inside, ['aim', '2']).aim, null, 'a full stop is no choice');
});

test('all pages keep their answer without the late head and lose it without the early one', () => {
  assert.deepEqual(['17.15', '2.6', '3.7'].map((h) => pages.filter((p) => survives(p, h)).length), [6, 0, 3]);
  for (const p of pages.filter((x) => survives(x, '3.7'))) assert.ok(p.heads['3.7'].off.next[0].share > p.next[0].share, p.text);
  assert.ok(!view(...opened, ['late', 'stays']).done);
  for (const [a, b] of [['stays', 'stays'], ['changes', 'changes']]) {
    const third = [...opened, ['late',a], ['early',b], ['step','3']];
    assert.equal(view(...third).done,false);
    assert.doesNotMatch(view(...third).board,/Before → after/);
    const result = [...third,['predict','all']];
    assert.match(view(...result).board,/Before → after/);
    for(const answer of ['all','none','varies']) assert.equal(view(...result,['explain',answer]).done,answer==='varies');
  }
});

test('the numbers in the text are the recorded ones', () => {
  const lesson = course.find((l) => l.slug === 'heads'), text = lesson.happened.join(' '), seen = pages[0].heads;
  for (const share of [seen['3.7'].at_answer[0], seen['17.15'].at_end[1]]) assert.ok(text.includes(`${(100 * share).toFixed(1)}%`), String(share));
  assert.deepEqual(data.second.heads[1].runs['14.7'][0], data.muted.parcel.places[0].muted['7'].top, 'both recordings of the parcel agree');
  assert.equal(data.muted.parcel.places[0].muted['7'].top[0].text, ' lamp');
  assert.match(lesson.check.ask, /62%/);
});
