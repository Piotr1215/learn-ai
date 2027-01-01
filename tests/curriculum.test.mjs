import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { course, parts, experiments, allActivities } from '../js/course.js';
import { home, about } from '../js/home.js';
import { questions } from '../js/quiz.js';
import { training, unseen, refunds, shift } from '../js/data.js';

test('completing every lesson gives the quiz its own way forward even without a model', () => {
  const page=home({last:'whole',done:course.map(x=>x.slug)});
  assert.match(page,/finished all 29 lessons/);
  assert.match(page,/href="#whole-quiz">Open the final quiz/);
  assert.doesNotMatch(page,/Continue with lesson|Start with lesson 1/);
});

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('each job on the published map opens the promised lesson and activity', () => {
  const guide = read('course.md');
  const slugs = course.map(l => l.slug);
  assert.equal(new Set(slugs).size, 29);
  assert.deepEqual(parts.map(({ lessons }) => lessons.map(({ text }) => text.slug).join(' ')), [
    'library pieces',
    'rows uneven model neuron layer transformer bert attention layers history',
    'reading loss descent backpropagation scale',
    'replies preference practice lora',
    'next chances base sure memory tools attacks whole',
  ]);
  parts.forEach(({ title }, i) => assert.ok(guide.includes(`## Stage ${i + 1}. ${title}`), title));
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
  assert.match(returning,/href="#backpropagation">Continue with lesson 16/);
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
  assert.equal(links.length, 7, 'six questions and the first lesson');
  for (const [, slug, lesson] of links) assert.equal(course[lesson - 1].slug, slug);
  for (const q of questions) assert.equal(course[q.lesson - 1].slug, q.slug);
});

test('the Python programs and the browser learn from the same cases', () => {
  assert.deepEqual(JSON.parse(read('data/python-training.json')), { training, unseen, refunds, shift });
});

test('the opening shows the route, including the point where training stops', () => {
  const page = home({done: []});
  const stages = ['Prepare the data', 'Build the model', 'Pretrain it', 'Fine-tune it', 'Use the model'];
  assert.deepEqual(parts.map(p=>p.title),stages);
  let position = -1;
  for (const stage of stages) {
    assert.ok(page.indexOf(stage)>position);
    position = page.indexOf(stage);
  }
  assert.match(page,/During inference, the weights stay fixed/);
  assert.match(page,/5 stages · 29 lessons/);
  assert.doesNotMatch(page,/undefined/);
  assert.equal(allActivities.length,33);
  assert.equal(new Set(allActivities.map(l=>l.slug)).size,allActivities.length);
  assert.deepEqual(experiments.map(x=>x.slug),['stride','exam','counting','heads']);
  for (const extra of experiments) {
    const parent=course.find(l=>l.slug===extra.parent);
    assert.ok(parent && extra.summary && extra.play && extra.optional);
    assert.ok(Array.isArray(extra.idea) && extra.idea.length, extra.slug + ' still has opening paragraphs');
    assert.equal(parent.number,extra.number);
    assert.ok(home({last:extra.slug,done:[parent.slug]}).includes(`href="#${course[parent.number].slug}">Continue with lesson`));
  }
});
