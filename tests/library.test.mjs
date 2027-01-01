// The lesson on pretraining: answers that are on the page, what a model picks up first, and two copies tested twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { copies, draft, drafts, exercises, reading, surprise } from '../js/play/library.js';
import { course } from '../js/course.js';

const data = { growing: JSON.parse(readFileSync(new URL('../data/growing.json', import.meta.url))) }, { growing } = data;
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(reading.act(s, act, value, undefined, data)), Object.freeze(reading.start()));
const view = (...steps) => reading.draw(after(...steps), data);
const built = [['expect', 'none'], ['cover', '3'], ['cover', '1'], ['cover', '4'], ['cover', '2']], one = [...built, ['truth', 'earth'], ['step', '1']], two = [...one, ['order', '2'], ['order', '0'], ['step', '2']];

test('every word after the first is an answer that is already on the page', () => {
  assert.deepEqual(exercises(['The', 'cat', 'is']), [[['The'], 'cat'], [['The', 'cat'], 'is']]);
  assert.deepEqual(after(...built).found, [1, 2, 3, 4]);
  assert.match(view(['expect', 'one'], ['cover', '0']).head, /Nothing left to read/);
  assert.equal(after(['expect', 'one'], ['cover', '3'], ['truth', 'mars']).truth, '', 'first all four exercises');
  assert.match(view(...built, ['truth', 'nobody']).head, /“Mars” is right/);
});

test('the three drafts are recorded, and the steps stay hidden until they are in order', () => {
  for (const [step, n] of drafts) assert.ok(growing.moments.find((m) => m.step === step).starts[0].texts[n].replace(/\s+/g, ' ').trim().startsWith(draft(growing, [step, n]).replace(/ …$/, '')));
  assert.equal(draft(growing, [200, 0]), 'closed, but I\'ll be back soon.');
  assert.doesNotMatch(view(...one).board + view(...one, ['order', '1']).board, /steps|Before training/);
  assert.match(view(...one, ['order', '2'], ['order', '0']).head, /right order/);
  assert.doesNotMatch(view(...one, ['order', '1'], ['order', '0']).head, /right order/);
  assert.match(view(...one).copy,/self-supervised learning/);
});

test('the late copy wins on its own notes and loses on new ones', () => {
  const [early, late] = copies;
  const practice = view(...two, ['test','practice']);
  assert.doesNotMatch(practice.copy,/loss/i);
  assert.match(practice.board,/Less surprised/);
  assert.doesNotMatch(view(...two).board,/lower loss|higher loss/i);
  assert.ok(surprise(growing, late, 'practice') < surprise(growing, early, 'practice') / 5);
  assert.ok(surprise(growing, late, 'new') > surprise(growing, early, 'new'));
  assert.equal(surprise(growing, early, 'new'), Math.min(...growing.moments.map((m) => m.loss)));
  assert.equal(after(...two, ['test', 'practice'], ['keep', 'late']).keep, '', 'both tests come first');
  const end = view(...two, ['test', 'practice'], ['test', 'new'], ['keep', 'late']);
  assert.match(end.board, /<details[^>]*>[^]*47 of 83 notes[^]*<\/details>/);
  assert.ok(!end.done && /47 of 83 notes/.test(end.board) && /2 of 75 new/.test(end.board));
  assert.ok(view(...two,['test','new'],['test','practice'],['keep','late'],['keep','early']).done);
});

test('the text quotes the recording', () => {
  const text = course.find((l) => l.slug === 'reading').happened.join(' ');
  for (const m of growing.moments.filter((m) => [0, 50, 200, 400].includes(m.step))) assert.ok(text.includes(m.loss.toFixed(2)), `step ${m.step}`);
  assert.ok(text.includes(growing.library.notes.toLocaleString('en-US')) && text.includes(growing.counting.loss.toFixed(2)));
});

test('an original line supplies its own targets with an empty and a literal input handled safely', () => {
  const at = [...built, ['truth','mars']];
  assert.match(view(...at).board, /details data-keep-open/);
  assert.doesNotMatch(view(['expect','one'],['cover','0']).board, /class="choice covered/);
  assert.match(view(...at, ['own','The moon glows.']).board, /The moon …<\/span><strong>glows/);
  assert.match(view(...at, ['own','Only']).board, /two or more words/);
  assert.doesNotMatch(view(...at, ['own','<img src=bad>']).board, /<img/);
  assert.equal(after(['own','A line']).own,'');
});

test('each cut keeps the whole sentence: beginning, answer and the rest', () => {
  for (const i of ['1', '2', '3', '4']) {
    const pieces = [...view(['expect', 'one'], ['cover', i]).board.matchAll(/<span class="snippet (\w+)">.*?<b>([^<]*)<\/b>/g)].map((m) => m[2]);
    assert.equal(pieces.join(' ').replace(' .', '.'), 'The Moon orbits Earth.', i);
  }
  assert.doesNotMatch(view(['expect', 'one'], ['cover', '0']).board, /papercut/, 'nothing to read, nothing to cut');
});
