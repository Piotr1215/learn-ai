// The lesson on attention: the made-up pages, the experiment that separates two explanations, and the covered words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attention, names, needed, page, partner, second, tests, wrote } from '../js/play/cover.js';
import { light } from '../js/play/lanterns.js';
import { allActivities as course } from '../js/course.js';

const data = Object.fromEntries(['look-back', 'second', 'looks'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const pages = data['look-back'].pages;
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(attention.act(s, act, value, undefined, data)), Object.freeze(attention.start()));
const view = (...steps) => attention.draw(after(...steps), data);
const reveal = [['cue','blicket'],['cue','dax'],['step','1']], moved = [...reveal,['rule','partner'],['page','other']], covering = [...moved, ['step','2']];
const bet = (word,says='stays') => [['cover',String(word)],['bet',says]];
const all = [...covering,...bet(0),['cover','1'],['cover','3']];
const last = [...all,['step','3'],['left','below'],['step','4']];

test('the two lanterns always mix and switching the slides leaves matching unchanged', () => {
  for (const cue of ['','dax','blicket']) {
    const rays=light(cue), changed=light(cue,true);
    assert.deepEqual(changed.map(l=>l.share), rays.map(l=>l.share));
    assert.deepEqual(changed.map(l=>l.value), rays.map(l=>l.value).reverse());
    assert.equal(rays[0].share+rays[1].share,1);
    assert.ok(rays.every(l=>l.share>0));
    if(cue) assert.ok(rays.find(l=>l.key===cue).share>.5);
  }
  assert.equal(after(['cue','dax'],['cue','dax'],['step','1']).at,0);
  assert.equal(after(['cue','dax'],['cue','blicket'],['step','1']).at,1);
  assert.match(view(...reveal).board,new RegExp('Qwen3 0.6B wrote.*<mark>'+wrote(pages[0])+'</mark>'));
  assert.equal(view(...last,['again','blicket']).done,false);
  assert.equal(view(...last,['again','dax']).done,true);
});

test('on every page the needed words are the last word’s twin and its partner', () => {
  assert.equal(pages.length, 6);
  for (const item of pages) {
    const twin = item.words.indexOf(item.words.at(-1));
    assert.equal(wrote(item), item.answer);
    assert.equal(partner(item), item.answer);
    assert.deepEqual(needed(item), [twin, twin + 1], item.text);
  }
});

test('one of the offered pages separates the explanations, and the other can’t', () => {
  const [same, other] = [tests.same, tests.other].map((text) => page(data, text));
  assert.equal(second(same), partner(same));
  assert.notEqual(second(other), partner(other));
  assert.equal(wrote(other), partner(other));
  assert.match(view(...reveal, ['rule', 'place'], ['page', 'same']).head, /can’t decide/);
  assert.equal(after(...reveal, ['rule', 'place'], ['page', 'same'], ['step', '2']).at, 1, 'only a page that decides leads on');
  assert.match(view(...reveal, ['rule', 'place'], ['page', 'other']).copy, /would give “lorn”/);
});

test('a covered word shows its effect only after a bet, and the comparison word is required', () => {
  assert.doesNotMatch(view(...covering, ['cover', '0']).board, /full stop/);
  assert.match(view(...covering, ...bet(0)).head, /it’s lost/);
  assert.match(view(...covering, ...bet(3)).head, /still writes “wug”/);
  assert.equal(after(...covering, ...bet(0), ['cover','1'], ['step', '3']).at, 2);
  assert.equal(after(...all, ['step', '3']).at, 3);
  for (const other of ['2', '6', '', '99']) assert.equal(after(...covering, ['cover', other]).cover, null);
});

test('a list of three gives only an upper limit for a piece that dropped off it', () => {
  const { all: full, without } = data.second.links[0], left = without[1];
  assert.equal(full[0].text, ' to');
  assert.ok(left.every((x) => x.text !== ' to') && left.every((x, i) => !i || x.share <= left[i - 1].share));
  assert.equal(names(left), '“a”, “the”, “an”');
  for (const answer of ['zero', 'below', 'nothing']) { const end = view(...all, ['step', '3'], ['left', answer]); assert.equal(end.board.includes('Go back to the lanterns'),answer === 'below'); assert.match(end.copy, /“an”/); }
});

test('the numbers in the text are the recorded ones', () => {
  const text = course.find((l) => l.slug === 'attention').happened.join(' '), percent = (share) => `${(100 * share).toFixed(1)}%`;
  const two = data['look-back'].others.find((x) => x.text === 'blicket wug. blicket toma. blicket'), swapped = data['look-back'].others.find((x) => x.text === 'blicket toma. blicket wug. blicket');
  assert.deepEqual([wrote(two), wrote(swapped)], ['wug', 'toma']);
  for (const share of [pages[0].next[0].share, two.next[0].share, data.second.links[0].without[1][2].share, data.looks.shares[7][6]]) assert.ok(text.includes(percent(share)), percent(share));
  const links = data.second.links[1];
  assert.deepEqual([links.all[0].text, links.without[6][0].text, links.without[0][0].text], [' open', ' a', ' ready']);
  assert.equal(data.looks.shares[7][0], 0);
});

test('the lessons on attention and heads say that the words are made up before the first task', () => {
  const lessons = Object.fromEntries(course.map((l) => [l.slug, l]));
  assert.match(lessons.attention.idea.join(' '), /made-up words such as “wug”/);
  assert.match(lessons.heads.task, /made-up names/);
  const first = attention.draw(attention.start(), {});
  for (const word of ['Blicket', 'dax', 'wug', 'toma']) assert.ok(first.copy.includes(`“${word}”`), word);
  assert.match(first.copy, /are made-up words/);
});
