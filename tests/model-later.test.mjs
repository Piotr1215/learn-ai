// The later model lessons: every choice really teaches what its text says, on a new model and at the end of the course.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../js/shared-model.js';
import { laterLesson, laterNeeds } from '../js/model-later.js';
import { exerciseRecipe } from '../js/model-path.js';
import { best } from '../js/play/feedback.js';
import { pages, reading } from '../js/play/library.js';
import { ending, sentence, test as kept } from '../js/tiny.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = Object.fromEntries(Object.values(laterNeeds).flat().map((name) => [name, read(name)])), slugs = Object.keys(laterNeeds);
const lesson = (slug, more = {}) => laterLesson(slug, { data, ...more }), says = (m, text) => S.ask(m, text).word, names = ['coffee', 'tea'];
const file = ['Last pickup is at 4 pm.', 'The winter market opens on Saturday. Find our shop next to the clock.'];
// Older saved models practised the shop file, two drinks and the places. Exercise each choice on both sizes.
const after = (seed, ...list) => [...list, (m) => exerciseRecipe(m, 'train', { at: 1, drinks: names }), (m) => exerciseRecipe(m, 'teach', { at: 2, drinks: names, trained: 1 }), S.recipes.banks()]
  .reduce((m, recipe) => S.teach(m, typeof recipe === 'function' ? recipe(m) : recipe).model, S.start(seed, {width:16}));
// The start of the course, and the older one that the engine tests keep.
const main = after(S.START), course = after(S.START, S.recipes.file(file)), older = [after(108), after(108, S.recipes.file(file))];
const learned = (m, { cards }) => cards.every(({ words, from }) => says(m, words.slice(0, from)) === words[from]);

test('every lesson has one question, one easy choice and plain text', () => {
  assert.equal(laterLesson('model'), null);
  assert.equal(laterLesson('constructor'), null);
  for (const slug of slugs) {
    const first = lesson(slug);
    assert.ok(first.options.some((x) => x.id === first.selectedOption), slug);
    assert.ok(first.options.length >= 2 && first.options.every(({ id, label }) => typeof id === 'string' && label), slug);
    for (const { id } of first.options) {
      const x = lesson(slug, { choice: id });
      assert.equal(x.selectedOption, id, 'the page can mark the option that is used');
      for (const key of ['question', 'lead', 'example', 'action', 'why']) assert.ok(x[key] && !/[<>]|undefined|weights?\b|token|adapter|rank/i.test(x[key]), `${slug} ${key}`);
      assert.match(x.question, /\?$/);
      assert.ok(x.recipe.cards.length && x.recipe.probes.length);
    }
    assert.deepEqual(lesson(slug, { choice: 'nothing like it' }), first, 'an unknown choice is the default');
  }
});

for (const slug of slugs) test(`${slug}: every choice is learned, on a new model and after the whole course`, () => {
  for (const { id } of lesson(slug).options) for (const m of [S.start(), S.start(S.START,{width:16}), main, course, ...older]) {
    const { recipe } = lesson(slug, { choice: id }), done = S.teach(m, recipe);
    if (slug === 'scale' && id === 'same') continue; // these notes don't have the answer, see the next test
    for (const p of done.probes) assert.equal(p.after.word, p.target, `${slug} ${id}`);
    if (recipe.cards.every((x) => x.words)) assert.ok(learned(done.model, recipe), `${slug} ${id}`);
  }
});

test('the two old notes say nothing about a coat or a key, and the eight new ones do', () => {
  const more = lesson('scale', { choice: 'more' }).recipe, same = lesson('scale', { choice: 'same' }).recipe, words = (r) => new Set(r.cards.flat());
  assert.deepEqual([same.cards.length, more.cards.length, same.steps], [2, 10, more.steps]);
  for (const { text, target } of more.probes) {
    const thing = text.split(' ')[2];
    assert.ok(words(more).has(thing) && words(more).has(target) && !words(same).has(thing) && !words(same).has(target));
    for (const r of [more, same]) assert.ok(!r.cards.some((card) => card.join(' ') === [...S.encode(text), target].join(' ')), 'the tested line is in neither set');
  }
  assert.deepEqual(same.probes, more.probes);
  for (const m of [S.start(), S.start(S.START,{width:16}), main, course, ...older]) for (const p of S.teach(m, same).probes) assert.notEqual(p.after.word, p.target);
});

test('after all of them the model still knows the first lessons', () => {
  for (const start of [main, course, ...older]) {
    const m = slugs.reduce((m, slug) => S.teach(m, lesson(slug).recipe).model, start);
    if (start === course || start === older[1]) assert.equal(says(m, 'Last pickup is at'), '4');
    for (const p of S.recipes.drinks(names).probes.slice(0, 2)) assert.equal(says(m, p.text), p.target);
    for (const x of kept) assert.equal(says(m, sentence(x.place, x.mood)), ending(x.place));
  }
});

test('the page that was cut up is the one it reads, and the cat and the dog stay new for the lesson on loss', () => {
  const cut = ['1', '2', '3', '4'].reduce((s, i) => reading.act(s, 'cover', i), reading.act(reading.start(), 'expect', 'none'));
  assert.ok(reading.draw(cut, {}).board.includes(pages.cut));
  for (const truth of ['earth', 'mars', 'nobody']) {
    const { recipe } = lesson('reading', { state: reading.act(cut, 'truth', truth) });
    assert.deepEqual(recipe.cards, [S.encode(pages.cut)]);
    assert.deepEqual(recipe.probes, [{ text: 'the moon orbits', target: 'earth' }]);
    const [probe] = S.teach(course, recipe).probes;
    assert.equal(probe.after.word, 'earth');
  }
  for (const text of Object.values(pages)) for (const word of ['cat', 'dog', 'purring', 'barking']) assert.ok(!S.encode(text).includes(word), word);
});

test('what the reader did in the exercise is what the model learns', () => {
  const own = lesson('reading', { state: { own: 'My  dog naps.' } });
  assert.deepEqual([own.options[0].id, own.example, own.recipe.cards[0]], ['own', 'My  dog naps.', ['my', 'dog', 'naps', '.']]);
  assert.deepEqual(own.recipe.probes, [{ text: 'my dog', target: 'naps' }]);
  for (const typed of ['', 'Dog', '...', '? !']) assert.equal(lesson('reading', { state: { own: typed } }).example, pages.cut);
  const long = lesson('reading', { state: { own: 'one two three four five six seven eight nine ten eleven twelve 13' } }).recipe;
  assert.equal(S.teach(S.start(), long).probes[0].after.word, '13');
  assert.equal(lesson('scale', { state: { plan: 'again' } }).recipe.cards.length, 2);
  const voice = lesson('replies', { state: { ways: '101' } }).recipe;
  assert.deepEqual(voice.probes.map((p) => p.target), ['behold', 'i', 'tell']);
  const spoken = S.teach(course, voice).model;
  for (const p of voice.probes) assert.equal(says(spoken, p.text), p.target);
  for (const [picks, words] of [[[0, 0], 'Sorry about that'], [[1, 0], 'It comes on Tuesday'], [[0, 1], 'Sorry, it comes on Tuesday'], [[1, 1], 'Sorry, it comes on Tuesday']]) {
    assert.equal(best(picks).text, words);
    assert.equal(lesson('preference', { state: { picks } }).example, `Where is my parcel? ${words}`);
  }
  assert.equal(lesson('practice', { state: { check: 'end' } }).example, 'From Park, two stops: Beach');
  assert.equal(lesson('practice').example, 'From Park, two stops: Museum, Beach');
  assert.deepEqual(lesson('lora', { state: { view: 'other' } }).recipe.probes.map((p) => p.target), ['later', 'first']);
  assert.equal(lesson('lora', { state: { view: 'none' } }).recipe.probes[0].target, 'first');
  for (const slug of slugs) for (const state of [{}, { own: '', ways: '', picks: [], check: '', view: '', plan: '' }]) assert.deepEqual(lesson(slug, { state }), lesson(slug), 'an exercise that has only started changes nothing');
});

test('the add-on can be taken off again', () => {
  const saved = S.pack(course);
  const { model, before } = S.teach(course, lesson('lora').recipe);
  for (const name of ['word', 'place', 'ask', 'offer', 'give']) assert.deepEqual(model.weights[name], before.weights[name]);
  assert.deepEqual(S.ask(before, S.lines.cold).shares.slice(0, course.words.length).length, course.words.length);
  assert.deepEqual(S.pack(course), saved);
});
