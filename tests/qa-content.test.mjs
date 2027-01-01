import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { allActivities } from '../js/course.js';
import { sources, talks } from '../js/sources.js';
import { film } from '../js/text.js';
import { exam } from '../js/lessons/part3.js';
import { parcel } from '../js/play/stack.js';
import { scoreMail, trainInbox } from '../js/adapter.js';
import { count, sizes, start } from '../js/shared-model.js';

const lesson = slug => allActivities.find(item => item.slug === slug);
const recording = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const percent = (share, precision = 1) => `${(share * 100).toFixed(precision)}%`;
const plain = parts => parts.join(' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the attention and layer readings follow the recorded words and their scores', () => {
  const { words, heads } = recording('look-back').pages[0];
  const reading = lesson('heads').happened.join(' ');
  for (const [layer, head, position] of [[3, 7, 'at_answer'], [17, 15, 'at_end']]) {
    const scores = heads[`${layer}.${head}`][position];
    const top = Math.max(...scores);
    const claim = `head ${head} in layer ${layer} takes ${percent(top)} from “${words[scores.indexOf(top)]}”`;
    assert.ok(reading.toLowerCase().includes(claim), claim);
  }
  const { layers } = parcel({ second: recording('second') });
  const description = plain(lesson('layers').happened);
  const early = layers[20], final = layers.at(-1);
  assert.ok(description.includes(`After layer 20 “${early.text.trim()}” leads with ${percent(early.share)}`));
  assert.ok(description.includes(`At the end “${final.text.trim()}” has ${percent(final.share)}`));
});

test('BERT still picks open after the edit, with the two chances shown in the reading', () => {
  const sign = recording('which-side').signs.find(s => s.ends.includes('the door.'));
  const chances = ['Please', 'You may not'].map(start => {
    const [top] = sign.bert[sign.starts.indexOf(start)][sign.ends.indexOf('the door.')];
    assert.equal(top.word, 'open');
    return percent(top.share, 0);
  });
  assert.ok(lesson('bert').happened.join(' ').includes(`fell from ${chances[0]} to ${chances[1]}`));
});

test('the style lesson uses the counts from its own fine-tuning run', () => {
  const { base, added } = recording('voices').values;
  const text = lesson('replies').happened.join(' ');
  assert.ok(text.includes(`${base.toLocaleString('en-US')} numbers of the base model`));
  assert.ok(text.includes(`${added.toLocaleString('en-US')} new numbers`));
});

test('the LoRA comparison counts both kinds of mistake on the same unseen mail', () => {
  const inbox = recording('inbox');
  const { adapter } = trainInbox(inbox, [0, 1, 2, 3], [0]);
  // tools/inbox.py puts one urgent message first in every group of four.
  const unseen = inbox.messages.slice(12);
  const errors = [undefined, adapter].map(addOn => {
    const flags = unseen.map(message => scoreMail(message, addOn).first);
    return {
      extra: flags.filter((flag, i) => flag && i % 4 !== 0).length,
      missed: flags.filter((flag, i) => !flag && i % 4 === 0).length,
    };
  });
  const [before, after] = errors;
  const reading = plain(lesson('lora').real);
  assert.equal(unseen.length, 36);
  assert.ok(reading.includes('same 36 new messages'));
  assert.ok(reading.includes(`False alarms ${before.extra} ${after.extra}`));
  assert.ok(reading.includes(`Urgent messages missed ${before.missed} ${after.missed}`));
  assert.ok(reading.includes(`${before.extra - after.extra} fewer false alarms`));
  assert.equal(after.missed - before.missed, 1);
});

test('the cost of trying both directions matches the smallest model offered', () => {
  const { width, about } = sizes[0];
  const actual = count(start(undefined, { width }));
  assert.ok(Math.abs(about - actual) < 0.1 * actual);
  const intro = lesson('backpropagation').where.join(' ');
  assert.ok(intro.includes(`about ${about.toLocaleString('en-US')} weights`));
  assert.ok(intro.includes(`about ${(2 * about).toLocaleString('en-US')} predictions`));
});

test('source notes point to the current activities and existing recordings', () => {
  const doc = readFileSync(new URL('../sources.md', import.meta.url), 'utf8');
  const [talk, seconds] = lesson('backpropagation').watch;
  assert.equal(seconds, 32 * 60 + 10);
  assert.ok(doc.includes(film(talks[talk], seconds).replace('&amp;', '&')));
  for (const [, slug] of doc.matchAll(/\]\(https:\/\/learn-ai\.cloudrumble\.net\/#([^)]+)\)/g)) assert.ok(lesson(slug), slug);
  for (const [, path] of doc.matchAll(/(?:\]\(|`)((?:data|js|tools|tests|python|kernel)\/[\w./-]+)(?:\)|`)/g)) {
    assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), path);
  }
  for (const [slug, name] of [['library', 'crawl'], ['bert', 'which-side'], ['replies', 'voices'], ['lora', 'inbox'], ['memory', 'window'], ['next', 'your-turn']]) {
    assert.ok(lesson(slug).play.needs.includes(name), name);
    assert.ok(doc.split('\n').some(line => line.includes(`/#${slug})`) && line.includes(`data/${name}.json`)), slug);
  }
});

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
