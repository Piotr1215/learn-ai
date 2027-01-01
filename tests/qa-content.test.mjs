import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { course } from '../js/course.js';
import { sources } from '../js/sources.js';
import { exam } from '../js/lessons/part3.js';

const lesson = slug => course.find(item => item.slug === slug);
const growing = JSON.parse(readFileSync(new URL('../data/growing.json', import.meta.url)));

test('the opening question matches the recording and the later word count', () => {
  const {asks}=JSON.parse(readFileSync(new URL('../data/first-word.json',import.meta.url)));
  const question=asks.find(entry=>entry.key==='teapot').ask;
  assert.equal(lesson('next').picture[0][1],question);
  assert.match(lesson('memory').happened.join(' '),new RegExp(`${question.split(' ').length} words`));
  assert.doesNotMatch(lesson('history').check.ask,/famous only after/);
});

test('lesson 2 leaves the spelling problem for lesson 4', () => {
  const pieces = lesson('pieces'), uneven = lesson('uneven');
  assert.doesNotMatch(pieces.happened.join(' '), /miscount(?:s|ing)? letters/i);
  assert.match(pieces.check.ask, /tokenizer/i);
  assert.match(uneven.happened.join(' '), /strawberry/);
  assert.match(uneven.check.ask, /strawberry/);
});

test('Qwen tokenizer IDs, table rows, and Base file size have clear labels and sources', () => {
  assert.match(lesson('pieces').real.join(' '), /distinct token IDs in Qwen3.*151,669/i);
  assert.match(lesson('next').real.join(' '), /distinct token IDs in its list.*151,669/i);
  assert.match(lesson('rows').real.join(' '), /rows in its token table.*151,936/i);
  assert.match(lesson('rows').real.join(' '), /267 rows/);
  assert.match(lesson('model').real.join(' '), /Qwen3 0\.6B Base file.*1\.2 GB/);
  assert.doesNotMatch(lesson('next').happened.join(' '), /How did anyone get a machine to do that/);
  assert.match(sources.qwenvocab[2], /c1899de289a04d12100db370d81485cdf75e47ca\/tokenizer\.json$/);
  assert.match(sources.qwenconfig[2], /c1899de289a04d12100db370d81485cdf75e47ca\/config\.json$/);
  assert.match(sources.qwenbasefile[2], /Qwen3-0\.6B-Base\/blob\/main\/model\.safetensors$/);
});

test('lesson 13 describes surprise, then lesson 14 introduces loss', () => {
  const pretraining = lesson('reading'), loss = lesson('loss');
  assert.doesNotMatch(JSON.stringify([pretraining.happened, pretraining.real]), /\bloss\b/i);
  assert.match(loss.short, /penalty is called loss/i);
  assert.doesNotMatch(JSON.stringify(exam.check), /\bloss\b/i);
});

test('lesson 24 points back to replies training and DeepSeek specialist evidence is cited', () => {
  assert.match(lesson('base').happened.join(' '), /lesson 18.*training on good example replies/i);
  assert.match(lesson('practice').real.join(' '), /DeepSeek-V4.*specialist models/i);
  assert.ok(lesson('practice').sources.includes('deepseekv4'));
  assert.match(sources.deepseekv4[2], /arxiv\.org\/abs\/2606\.19348$/);
});

test('the readings follow the exercises and distinguish saved work from reading from scratch', () => {
  const practice=lesson('practice').happened.join(' ');
  assert(practice.indexOf('blank line') >= 0 && practice.indexOf('blank line') < practice.indexOf('2 of 48 rewarded'));
  const spins=lesson('chances').happened.join(' ');
  assert.match(spins,/first batch you saw, all six spins landed on “open”. In the other batch, only four/);
  const reading=lesson('memory').happened.join(' ');
  assert.match(reading,/starting from scratch/);
  const prompt=lesson('next').picture[0][1].split(' ').length;
  for (const n of [3,200]) {
    const words=n*prompt+n*(n-1)/2;
    assert(reading.includes(words.toLocaleString('en-US')+' words') || reading.includes('reaches '+words.toLocaleString('en-US')));
  }
  assert.equal(reading.match(/KV cache/g).length,1);
});

test('course order notes point to current lessons', () => {
  const doc = readFileSync(new URL('../course.md', import.meta.url), 'utf8');
  assert.match(doc, /turning points are the steps from lessons 6 to 8/);
  assert.match(doc, /lesson 18 already showed how training on replies changes the weights/i);
  assert.match(doc, /lesson 14 explains why the score is called loss/i);
  assert.doesNotMatch(doc, /LoRA the next lesson|three lessons before/);
});
