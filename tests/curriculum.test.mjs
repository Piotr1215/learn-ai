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
    'library model next pieces',
    'rules history route neuron layer loss descent backpropagation stride exam',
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
    const open = home({ last: slug, done: [] });
    assert.ok(open.includes(`href="#${slug}">Continue with lesson ${number}</a>`), slug);
    const page = home({ last: slug, done: [slug] });
    const next = course[i + 1] ?? course[i];
    assert.ok(page.includes(`href="#${next.slug}">Continue with lesson ${next.number}</a>`), slug);
    assert.equal(page.match(/, 1 done/g)?.length, 1);
  });
});

test('a saved lesson is separate from the model in this tab', () => {
  const place={last:'descent',done:['descent']};
  const returning=home(place);
  assert.match(returning,/class="primary" href="#library"/);
  assert.match(returning,/This tab has no model yet/);
  assert.match(returning,/href="#backpropagation">Continue with lesson 12/);
  for (const extra of [{rounds:2},{hasFile:true}]) {
    const same=home({...place,...extra});
    assert.match(same,/class="primary" href="#backpropagation"/);
    assert.doesNotMatch(same,/This tab has no model yet/);
  }
});

test('a returning learner without a file or model can start at lesson one from any saved place', () => {
  for (const lesson of course.slice(1)) {
    const page = home({ last: lesson.slug, done: [] });
    assert.match(page, /href="#library"/, lesson.slug);
    assert.ok(page.includes(`href="#${lesson.slug}">Continue with lesson ${lesson.number}</a>`), lesson.slug);
    assert.match(page, /This tab has no model yet/, lesson.slug);
  }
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
