// Lesson 14: both choices get every practised line right, and only the lines that were never practised tell them apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/shared-model.js';
import { examLesson, examScore } from '../js/model-exam.js';
import { laterLesson } from '../js/model-later.js';
import { sheetRecipe } from '../js/model-path.js';
import { ending, sentence, test as kept } from '../js/tiny.js';

// The traffic light experiment predates the cat and dog lesson in exam-live.test.mjs.
const legacy=seed=>S.start(seed,{width:16});

const names = ['coffee', 'tea'], ids = ['keep', 'correct'], said = (m) => examLesson().recipe.probes.map((p) => S.ask(m, p.text).word);
const drinks = (m) => S.recipes.drinks(names).probes.slice(0, 2).every((p) => S.ask(m, p.text).word === p.target);
// The four files that lesson 1 can save, each with both extra lines of lesson 2.
const courses = [[false, false], [true, false], [false, true], [true, true]].flatMap(([repeat, advert]) => {
  const start = legacy(), one = S.teach(start, sheetRecipe({ names, repeat, advert }, start)).model;
  return [0, 1].map((i) => S.teach(one, S.recipes.extra(names, i, one)).model);
});
const run = (m, id) => S.teach(m, examLesson(id).recipe);
const trained = courses.map((m) => Object.fromEntries(ids.map((id) => [id, run(m, id).model])));

test('the choices differ in one line, and the test lines are in neither set', () => {
  const [keep, correct] = ids.map((id) => examLesson(id)), lines = (x) => x.recipe.cards.map((c) => c.words.join(' '));
  assert.deepEqual(keep.options.map((x) => x.id), ids);
  assert.deepEqual([keep.selectedOption, correct.selectedOption], ids);
  for (const other of [undefined, null, 'nothing like it', 'constructor']) assert.deepEqual(examLesson(other), keep);
  assert.equal(lines(keep).length, 7);
  assert.deepEqual(lines(keep).slice(0, 6), lines(correct).slice(0, 6));
  assert.deepEqual([lines(keep)[6], lines(correct)[6]], ['the light is red . emma must go', 'the light is red . emma must stop']);
  assert.deepEqual(keep.recipe.probes, correct.recipe.probes);
  assert.deepEqual({ ...keep.recipe, cards: 0 }, { ...correct.recipe, cards: 0 }, 'the same training, apart from the lines');
  for (const x of [keep, correct]) {
    assert.ok(x.recipe.cards.every((c) => c.from === 7 && c.words.length === 8), 'only the last word counts');
    for (const p of x.recipe.probes) assert.ok(!lines(x).some((line) => line.startsWith(S.encode(p.text).join(' '))));
    for (const key of ['lead', 'example', 'action', 'why']) assert.ok(x[key] && !/[<>]|undefined|weights?\b|token|overfit/i.test(x[key]), key);
    assert.deepEqual(S.encode(x.example), x.recipe.cards[6].words, 'the example is the line of the choice');
  }
});

test('from the start of the course, both get 7 of 7, and only the corrected lines pass the test', () => {
  for (const { keep, correct } of [...trained, Object.fromEntries(ids.map((id) => [id, run(legacy(), id).model]))]) {
    assert.deepEqual(examScore(keep, examLesson('keep').recipe), { practice: 7, test: 0 });
    assert.deepEqual(said(keep), ['go', 'go']);
    assert.deepEqual(examScore(correct, examLesson('correct').recipe), { practice: 7, test: 2 });
  }
  for (const { keep, correct } of trained) assert.ok(drinks(keep) && drinks(correct));
  for (const { correct } of trained) assert.deepEqual(said(correct), ['stop', 'stop']);
});

test('the score reads the model and changes nothing, before the training too', () => {
  const { recipe } = examLesson(), m = courses[0], { before, model } = run(m, 'keep'), was = JSON.stringify(S.pack(model));
  assert.deepEqual(examScore(m, recipe), { practice: 0, test: 0 }, 'it has never met these words');
  const { practice, test: tested } = examScore(before, recipe);
  assert.ok(practice < 7 && tested < 2);
  examScore(model, recipe);
  assert.equal(JSON.stringify(S.pack(model)), was);
});

// The page can undo a choice and train the other one from the same model.
test('after Undo the other choice gives the same model as choosing it first', () => {
  const saved = S.unpack(JSON.parse(JSON.stringify(S.pack(courses[0]))));
  assert.equal(JSON.stringify(S.pack(run(saved, 'correct').model)), JSON.stringify(S.pack(trained[0].correct)));
});

test('either choice leaves the lesson on scale and the earlier lessons as they should be', () => {
  for (const both of trained) for (const id of ids) {
    const places = S.teach(both[id], S.recipes.banks()).model, more = S.teach(places, laterLesson('scale', { choice: 'more' }).recipe), same = S.teach(places, laterLesson('scale', { choice: 'same' }).recipe);
    for (const p of more.probes) assert.equal(p.after.word, p.target, id);
    for (const p of same.probes) assert.notEqual(p.after.word, p.target, id);
    assert.ok(drinks(more.model));
    for (const x of kept) assert.equal(S.ask(more.model, sentence(x.place, x.mood)).word, ending(x.place));
  }
});
