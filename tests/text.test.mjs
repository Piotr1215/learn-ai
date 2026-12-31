import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { allTerms, course, glossary, parts } from '../js/course.js';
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

test('lesson pages introduce concepts before the activity', () => {
  const page = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(page, /<h2 id="terms">Concepts you will learn<\/h2>/);
  assert.doesNotMatch(page, />New words</);
  assert.match(page, /vocabulary\(lesson\)}\s*<section class="paper" aria-labelledby="try">/);
  assert.match(page, /More terms from the reading', definitions\(lesson\.readingWords\)/);
  for (const lesson of course) {
    assert.ok(lesson.words.length, lesson.slug);
    const names = allTerms(lesson).map(([w]) => w);
    assert.equal(new Set(names).size, names.length, lesson.slug);
    for (const name of names) {
      const match = glossary.find(item => item.word === name);
      assert.ok(match?.lessons.includes(lesson), `${lesson.slug}: ${name}${!match ? ' is missing from the glossary' : ' has no link back'}`);
    }
  }
});

test('lessons, exercises and notebooks stand on their own without the old narrator', () => {
  const root = new URL('../', import.meta.url);
  const files = ['README.md', 'course.md', 'sources.md', 'tools/other-text.txt', 'index.html', ...['js', 'python'].flatMap(dir =>
    readdirSync(new URL(dir + '/', root), { recursive: true }).filter(file => /\.(js|py)$/.test(file)).map(file => dir + '/' + file))];
  for (const file of files) assert.doesNotMatch(readFileSync(new URL(file, root), 'utf8'), /\b(?:Pip|Peep)\b/, file);
});

test('no raw marks are left, and every link goes somewhere', () => {
  for (const { l, happened, real } of pages) {
    const page = happened + real;
    assert.doesNotMatch(page, /==|\]\(|undefined|\{\d\}|## /, l.slug);
    for (const [, href] of page.matchAll(/href="([^"]+)"/g)) assert.ok(href.startsWith('https://') || course.some((x) => `#${x.slug}` === href) || (href === 'tools/inbox.py' && existsSync(new URL(`../${href}`, import.meta.url))), `${l.slug}: ${href}`);
    for (const [, n] of page.matchAll(/[Ll]esson (\d+)<\/a>/g)) assert.notEqual(Number(n), l.number, `${l.slug} links to itself`);
  }
});

test('every lesson names its sources, and every source is used and written down', () => {
  const list = readFileSync(new URL('../sources.md', import.meta.url), 'utf8');
  const stops = course.find((l) => l.stops).stops;
  const used = new Set([...course.flatMap((l) => l.sources), ...[...stops.map((s) => s.who + s.what).join(' ').matchAll(/\]\((\w+)\)/g)].map(([, key]) => key)]);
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
  const all = new Set(course.flatMap((l) => allTerms(l).map(([w]) => w)));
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

test('every stop of the history has a question with one right answer and a box that changes', () => {
  const { stops } = course.find((l) => l.stops);
  const places = [0, 0, 0];
  let longest = 0;
  for (const { year, job, result, results, options } of stops) {
    assert.equal(options.filter(([, , right]) => right).length, 1, year);
    assert.ok(job.length && (result || results?.length === options.length), year);
    for (const [say, why, right] of options) { assert.ok(say && why, year); assert[right ? 'match' : 'doesNotMatch'](why, /^Yes\./, `${year}: ${say}`); }
    const at = options.findIndex(([, , right]) => right);
    places[at] += 1;
    longest += options.every(([say], i) => i === at || say.length < options[at][0].length);
  }
  assert.ok(places[0] >= 5 && places[1] >= 5, `places of the right answer: ${places}`);
  assert.ok(longest <= stops.length * 0.6, `the right answer is the longest one in ${longest} of ${stops.length}`);
});

test('each Try it heading names the job', () => {
  const jobs = course.map(lesson => lesson.job);
  assert.equal(new Set(jobs).size, jobs.length);
  for (const job of jobs) assert.match(job, /^[a-z]+ .+/);
  assert.equal(course.at(-1).slug, 'whole');
  assert.deepEqual(course.slice(0, 4).map(l => l.slug), ['library', 'model', 'next', 'pieces']);
  assert.match(course[0].task, /training file/);
  assert.equal(course.find(l => l.slug === 'library').question, 'What data does a model train on?');
  assert.equal(course.find(l => l.slug === 'library').job, 'prepare data for model training');
});

test('every lesson opens with a question and a concrete activity task', () => {
  for (const lesson of course) {
    assert.match(lesson.question, /\?\s*$/, lesson.slug);
    assert.ok(lesson.task.trim().length > 0, lesson.slug);
  }
});

test('the first script fails to download: static main offers recovery alongside the no-JavaScript message', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main\s*>/i)?.[1];
  assert.ok(main, 'the page has main content');
  const noScript = main.match(/<noscript\b[^>]*>([\s\S]*?)<\/noscript\s*>/i);
  assert.ok(noScript, 'the no-JavaScript message remains');
  assert.match(noScript[1].replace(/<[^>]*>/g, ' '), /javascript/i);
  const recovery = main.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript\s*>/gi, ' ').replace(/<[^>]*>/g, ' ');
  assert.match(recovery, /(?:reload|refresh)\b[\s\S]*\b(?:this|same)\s+tab\b/i);
});
