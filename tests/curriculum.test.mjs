import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { course, parts } from '../js/course.js';
import { home, about } from '../js/home.js';
import { questions } from '../js/quiz.js';
import { training, unseen, refunds, shift } from '../js/data.js';
import { customers } from '../js/lab.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('each job on the published map opens the promised lesson and activity', () => {
  const guide = read('course.md');
  const slugs = course.map(l => l.slug);
  assert.equal(new Set(slugs).size, 34);
  assert.deepEqual(parts.map(({ lessons }) => lessons.map(({ text }) => text.slug).join(' ')), [
    'next history model rules',
    'library pieces route neuron loss descent stride layer backpropagation exam',
    'counting rows attention heads',
    'layers chances bert reading scale base',
    'replies preference practice lora',
    'sure memory uneven tools attacks',
    'whole',
  ]);
  parts.forEach(({ title }, i) => assert.ok(guide.includes(`## Part ${i + 1}. ${title}`), title));
  course.forEach(({ slug, mission, number, play }, i) => {
    assert.equal(number, i + 1);
    assert.ok(guide.includes(`\n${number}. ${mission}.`), mission);
    assert.equal(typeof play.draw, 'function', slug);
    const page = home({ last: slug, done: [slug] });
    assert.ok(page.includes(`href="#${slug}">Continue with lesson ${number}</a>`), slug);
    assert.equal(page.match(/, 1 done/g)?.length, 1);
  });
});

test('the quiz and About still lead to the right explanation after lessons move', () => {
  const links = [...about().matchAll(/href="#([a-z]+)(?:-try)?">lesson (\d+)<\/a>/gi)];
  assert.ok(links.length >= 9);
  for (const [, slug, lesson] of links) assert.equal(course[lesson - 1].slug, slug);
  for (const q of questions) assert.equal(course[q.lesson - 1].slug, q.slug);
});

test('the Python programs and the browser learn from the same cases', () => {
  assert.deepEqual(JSON.parse(read('data/python-training.json')), { training, unseen, refunds, customers, shift });
});
