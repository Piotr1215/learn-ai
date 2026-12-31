// Lesson 13: a tiny step hardly helps, 0.03 helps and keeps the old drinks, and a step of 1 breaks one. The page keeps 0.001 or 0.03, and only shows 1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../js/shared-model.js';
import { examLesson, examScore } from '../js/model-exam.js';
import { laterLesson } from '../js/model-later.js';
import { stepFor } from '../js/model-path.js';
import { ending, sentence, test as kept } from '../js/tiny.js';

// These coffee corrections use the old practice file. The current task is in stride-live.test.mjs.
const legacy=seed=>S.start(seed,{width:16});

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const names = ['coffee', 'tea'], data = { voices: read('voices'), tram: read('tram'), inbox: read('inbox') };
const old = S.recipes.drinks(names).probes.slice(0, 2), says = (m, text) => S.ask(m, text).word, holds = (m) => old.map((p) => says(m, p.text) === p.target);
const learn = (m, recipe) => S.teach(m, recipe).model, chance = (m, word) => S.ask(m, S.lines.cold).shares[m.words.indexOf(word)];

// The four files of lesson 1, each with both extra lines of lesson 2, taught in the order of the course up to backpropagation.
const courses = [[true, true], [false, false], [true, false], [false, true]].flatMap(([repeat, advert]) => ['morning', 'cold'].map((day) => {
  const sheet = { names, repeat, advert }; let model = legacy(), selected;
  const step = (slug, more = {}) => stepFor(slug, { model, sheet, selected, ...more });
  for (const [slug, more] of [['model'], ['model', { phase: 'extra', choice: day }]]) model = learn(model, step(slug, more).recipe);
  selected = step('loss').probe.target;
  model = learn(model, step('backpropagation').recipe);
  const again = (m, rate) => learn(m, { ...stepFor('stride', { model: m, sheet, selected }).recipe, rate });
  return { model, goal: selected, again, at: Object.fromEntries([0.001, 0.03, 1].map((rate) => [rate, again(model, rate)])) };
}));

test('each step starts from the same model and leaves it alone', () => {
  const [{ model, again, at }] = courses, was = JSON.stringify(S.pack(model));
  assert.equal(JSON.stringify(S.pack(again(model, 0.03))), JSON.stringify(S.pack(at[0.03])));
  assert.equal(JSON.stringify(S.pack(model)), was);
});

test('0.001 changes little, and 0.03 helps more, and both keep the two practised drinks', () => {
  for (const { model, goal, at } of courses) {
    const [now, tiny, good] = [model, at[0.001], at[0.03]].map((m) => chance(m, goal));
    assert.ok(now < tiny && tiny < now + 0.03);
    assert.ok(good > now + 0.1);
    for (const m of [model, at[0.001], at[0.03]]) assert.deepEqual(holds(m), [true, true]);
  }
  // In one course the wanted drink still isn't first, so the page can't promise it.
  assert.equal(courses.filter(({ goal, at }) => says(at[0.03], S.lines.cold) === goal).length, 7);
});

test('a step of 1 breaks a practised drink every time, and the page needs both lines to show it', () => {
  const after = courses.map(({ at }) => holds(at[1]));
  for (const both of after) assert.ok(both.includes(false));
  for (const line of [0, 1]) assert.ok(after.some((both) => both[line]), 'one line alone would miss it in some courses');
  for (const { model, goal } of courses) {
    const guide = stepFor('stride', { model, sheet: { names, repeat: false, advert: false }, selected: goal, choice: 'large' });
    assert.equal(guide.previewOnly, true);
  }
});

test('two more rounds of 0.03 keep both drinks and bring the wanted one to the front', () => {
  for (const { goal, again, at } of courses) {
    let m = at[0.03];
    for (let round = 0; round < 2; round++) { const was = chance(m, goal); m = again(m, 0.03); assert.ok(chance(m, goal) > was); assert.deepEqual(holds(m), [true, true]); }
    assert.equal(says(m, S.lines.cold), goal);
  }
});

test('after 0.001 or 0.03 the later lessons still work, up to the add-on', () => {
  // Every course once, and both step sizes with both choices of the exam lesson and with both drinks. All the combinations would take a minute.
  for (const [i, { at }] of courses.entries()) {
    const rate = [0.03, 0.001][(i >> 1) % 2], id = ['keep', 'correct'][(i + (i >> 2)) % 2], exam = examLesson(id).recipe;
    let m = learn(at[rate], exam);
    assert.deepEqual(examScore(m, exam), { practice: 7, test: id === 'keep' ? 0 : 2 });
    m = learn(learn(m, S.recipes.banks()), laterLesson('reading', { data }).recipe);
    for (const p of S.teach(m, laterLesson('scale', { choice: 'same' }).recipe).probes) assert.notEqual(p.after.word, p.target);
    for (const slug of ['scale', 'replies', 'preference', 'practice', 'lora']) { const done = S.teach(m, laterLesson(slug, { data }).recipe); for (const p of done.probes) assert.equal(p.after.word, p.target, `${slug} after ${rate}`); m = done.model; }
    assert.deepEqual(holds(m), [true, true]);
    for (const x of kept) assert.equal(says(m, sentence(x.place, x.mood)), ending(x.place));
  }
});
