// The Python on the page and in python/: it runs, the suggested change fits and shows something, and the text belongs to the code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { examples } from '../js/examples.js';
import { marks } from '../js/inspect.js';
import { changed, codeSection, shown } from '../js/notebook.js';
import { course } from '../js/course.js';
import { execute, runtime } from '../js/sandbox.js';
import { all, edits, options, plain } from '../tools/python.mjs';

const mod = new WebAssembly.Module(readFileSync(new URL(runtime, import.meta.url)));

test('the change that a cell offers fits once, runs and shows something new', () => {
  for (const [slug, { code, swap }] of Object.entries(examples)) {
    const next = changed(code, swap);
    assert.ok(next && next !== code, slug);
    const before = execute(mod, code), after = execute(mod, next);
    assert.ok(before.ok && after.ok, `${slug} ${after.text}`);
    assert.notEqual(before.text, after.text, slug);
    const lines = marks(code, code, swap[0]);
    assert.ok(lines.includes('change-me') && !lines.includes('edited'), slug);
    if (swap[1]) assert.ok(marks(next, code, swap[0]).includes('edited'), slug);
  }
  assert.equal(changed('x = 1\nx = 1', ['x = 1', 'x = 2']), null, 'an unclear place is left alone');
});

test('each cell says where its exercise is in the code, and the page names both sides of the change', () => {
  for (const lesson of course) {
    const { from, code } = examples[lesson.slug];
    const names = [...from.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    for (const name of names) assert.match(code, new RegExp(`\\b${name}\\b`), `${lesson.slug}: ${name}`);
    assert.ok(names.length || lesson.slug === 'whole', lesson.slug);
    const page = codeSection(lesson, true);
    assert.match(page, /data-cell="swap"/);
    assert.doesNotMatch(page, /`/);
  }
});

test('each full program names one change that can be tried', () => {
  for (const [slug, { full }] of Object.entries(examples)) {
    const file = readFileSync(new URL(`../python/${slug}.py`, import.meta.url), 'utf8');
    assert.ok(options(slug) || (edits[slug] && file.split(edits[slug][0]).length === 2), slug);
    assert.ok(file.includes(`# dependencies = ${JSON.stringify(full.dependencies).replaceAll(',', ', ')}`), `${slug} states the same packages`);
  }
});

test('the full programs that need only Python run, also with their suggested change', async () => {
  assert.equal(plain.length, 23);
  assert.deepEqual(await all(plain, true), []);
});

test('the boxes with the change show no bracket that closes something outside of them', () => {
  for (const [slug, { swap }] of Object.entries(examples)) {
    const [was, now] = shown(swap);
    const open = (x) => (x.match(/[[({]/g) ?? []).length - (x.match(/[\])}]/g) ?? []).length;
    assert.ok(!(open(was) < 0 && open(now) < 0 && was.at(-1) === now.at(-1)), `${slug}: ${was} → ${now}`);
  }
  assert.doesNotMatch(shown(examples.library.swap).join(' '), /\]/);
});
