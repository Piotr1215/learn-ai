import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { course, parts } from '../js/course.js';
import { sources, talks, words } from '../js/sources.js';
import { clock, film, reading } from '../js/text.js';
import { stamped } from '../tools/stamp.mjs';

const slug = (n) => course[n - 1]?.slug;
const pages = course.map((l) => ({ l, happened: reading(l.happened, slug, l.figures), real: reading(l.real, slug) }));

test('every lesson has a summary, headings, and something marked or shown in each stop', () => {
  for (const { l, happened, real } of pages) {
    assert.ok(l.short.length > 30 && l.short.length < 210, `${l.slug}: ${l.short.length}`);
    const stops = happened.split('<section class="stop">').slice(1);
    assert.ok(stops.length >= 3, l.slug);
    assert.ok(l.happened[0].startsWith('## '), l.slug);
    for (const stop of stops) assert.match(stop, /<mark>|class="(out|flow|sequence|nest|cards|facts|figures|bars|bits)"|<figure>/, `${l.slug}: ${stop.slice(0, 60)}`);
    assert.match(real, /<mark>|class="out"/, l.slug);
  }
});

test('no raw marks are left, and every link goes somewhere', () => {
  for (const { l, happened, real } of pages) {
    const page = happened + real;
    assert.doesNotMatch(page, /==|\]\(|undefined|\{\d\}|## /, l.slug);
    for (const [, href] of page.matchAll(/href="([^"]+)"/g)) assert.ok(href.startsWith('https://') || course.some((x) => `#${x.slug}` === href), `${l.slug}: ${href}`);
    for (const [, n] of page.matchAll(/[Ll]esson (\d+)<\/a>/g)) assert.notEqual(Number(n), l.number, `${l.slug} links to itself`);
  }
});

test('every lesson names its sources, and every source is used and written down', () => {
  const list = readFileSync(new URL('../sources.md', import.meta.url), 'utf8');
  const stops = course.find((l) => l.stops).stops;
  const used = new Set([...course.flatMap((l) => l.sources), ...[...stops.map((s) => s.who + s.what + s.missing).join(' ').matchAll(/\]\((\w+)\)/g)].map(([, key]) => key)]);
  for (const s of stops.slice(0, -1)) assert.match(s.who, /\]\(\w+\)/, `${s.year} has no source`);
  for (const l of course) {
    assert.ok(l.sources.length, l.slug);
    for (const key of l.sources) assert.ok(sources[key], `${l.slug}: ${key}`);
    for (const [, key] of [...l.happened, ...l.real].join(' ').matchAll(/\]\((\w+)\)/g)) assert.ok(l.sources.includes(key) || talks[key], `${l.slug} links to ${key}, but its list doesn’t name it`);
    if (l.watch) assert.ok(talks[l.watch[0]] && l.watch[2], l.slug);
  }
  for (const [key, [title, by, url]] of Object.entries(sources)) {
    assert.ok(title && by && url.startsWith('https://'), key);
    assert.ok(used.has(key), `${key} is never used`);
    assert.ok(list.includes(url), `${key} is missing in sources.md: ${url}`);
  }
});

test('every new word leads to something to read', () => {
  const all = new Set(course.flatMap((l) => l.words.map(([w]) => w)));
  for (const word of all) assert.ok(words[word]?.startsWith('https://'), word);
  for (const word of Object.keys(words)) assert.ok(all.has(word), `${word} is in no lesson`);
});

test('a time in a talk is written like on YouTube', () => {
  assert.equal(clock(4832), '1:20:32');
  assert.equal(clock(60), '1:00');
  assert.equal(film(['', 'abc'], 60), 'https://www.youtube.com/watch?v=abc&amp;t=60s');
});

test('no title or heading counts for the sound of it', () => {
  const needed = ['RLHF: the better of two', 'Facts in one direction']; // here the number is the subject
  const heads = course.flatMap((l) => [l.title, l.name, ...l.happened.filter((x) => x.startsWith('## ')).map((x) => x.slice(3))]);
  for (const head of heads) if (!needed.includes(head)) assert.doesNotMatch(head, /\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\b/i, head);
});

test('a part names only words that an earlier part has explained', () => {
  parts.forEach((part, p) => {
    assert.equal(Boolean(part.before), p > 0 && p < parts.length - 1, part.title); // the first part needs nothing, the review needs everything
    for (const [word, slug] of part.before ?? []) {
      const lesson = course.find((x) => x.slug === slug);
      assert.ok(lesson?.part < p, `${part.title}: ${slug} does not come before it`);
      assert.ok(lesson.words.some(([w]) => w.toLowerCase().includes(word.replace(/s$/, ''))), `lesson ${lesson.number} does not explain “${word}”`);
    }
  });
});

test('the page names the current version of every script and style', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(page, stamped(page), 'run: npm run stamp');
});
