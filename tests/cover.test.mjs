// The recorded pages of made-up words, and what the reading of the attention lesson says about them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { needed, partner, wrote } from '../js/play/cover.js';
import { allActivities as course } from '../js/course.js';

const data = Object.fromEntries(['look-back', 'second', 'looks'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const pages = data['look-back'].pages, lesson = (slug) => course.find((l) => l.slug === slug);

test('on every page the needed words are the last word’s twin and its partner', () => {
  assert.equal(pages.length, 6);
  for (const item of pages) {
    const twin = item.words.indexOf(item.words.at(-1));
    assert.equal(wrote(item), item.answer);
    assert.equal(partner(item), item.answer);
    assert.deepEqual(needed(item), [twin, twin + 1], item.text);
  }
});

test('the reading quotes what was recorded', () => {
  const text = lesson('attention').happened.join(' '), links = data.second.links[1];
  assert.ok(text.includes(`“${pages[0].text}”`) && text.includes(`It wrote “${wrote(pages[0])}”`));
  assert.ok(text.includes(`${(100 * data.looks.shares[7][6]).toFixed(1)}%`));
  assert.deepEqual([links.all[0].text, links.without[6][0].text, links.without[0][0].text], [' open', ' a', ' ready']);
  assert.equal(data.looks.shares[7][0], 0);
  assert.match(lesson('heads').task, /made-up names/);
});
