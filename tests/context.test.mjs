import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { memory as lesson } from '../js/lessons/part7.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const context = load('context');
const packs = load('packs');
const positions = load('positions');
const text = lesson.happened.join(' ');
const enough = (job, kept) => job === 'maya' ? kept.includes('hours') && kept.includes('maya') : kept.includes('story');

test('every answer in the first recording has what it was given, and it was not luck', () => {
  assert.equal(context.revision, load('answers').models[context.model]);
  for (const [key, text] of Object.entries(context.answers)) {
    assert.equal(/Saturday/.test(text), key.includes('hours'), `${key}: ${text}`);
    assert.equal(/teapot/.test(text), key.includes('maya'), `${key}: ${text}`);
  }
  for (const [key, { saturday, of }] of Object.entries(context.sampled)) assert.ok(key.includes('hours') ? saturday >= 57 && of === 60 : saturday === 0, key);
});

test('the packs come from the same chat and model, and agree with the first recording', () => {
  for (const key of ['model', 'revision', 'texts', 'answer']) assert.deepEqual(packs[key], context[key], key);
  assert.equal(packs.tasks.maya.ask, context.ask);
  assert.deepEqual({ ...packs.size, ask: packs.tasks.maya.size }, context.size);
  for (const [key, text] of Object.entries(packs.tasks.maya.answers)) if (context.answers[key]) assert.equal(text, context.answers[key], key);
});

test('a reply is right exactly when the evidence is in the pack', () => {
  const facts = { maya: [/Saturday/, /teapot/], candles: [/neighbou?r/], oven: [/\boven\b/] };
  for (const [job, { answers, sampled }] of Object.entries(packs.tasks)) for (const [key, text] of Object.entries(answers)) {
    const has = enough(job, key.split('+'));
    assert.equal(facts[job].every((fact) => fact.test(text)), has, `${job} ${key}: ${text}`);
    if (has) for (const n of Object.values(sampled[key])) assert.ok(n >= 44, `${job} ${key} ${n}`);
  }
  assert.ok(!Object.keys(packs.tasks.maya.answers).some((key) => enough('maya', key.split('+')) && enough('candles', key.split('+'))), 'no pack serves both jobs');
});

test('the comparison reports all twelve lists for every place and for the lookup', () => {
  const { trials, orders } = positions;
  assert.equal(orders, 501);
  assert.equal(trials.length, 12);
  for (const t of trials) {
    assert.equal(t.records.length, 11);
    for (const [i, r] of t.records.entries()) {
      assert.equal(r.at, i * 50);
      assert.equal(r.pieces, 6563);
      assert.equal(r.number, Number(r.answer.match(/\d+/)[0]));
    }
    assert.equal(t.match.number, t.shelf);
    assert.equal(t.match.pieces, 63);
    assert.equal(t.match.number, Number(t.match.answer.match(/\d+/)[0]));
  }
  const counts = [12, 9, 5, 5, 2, 3, 0, 0, 3, 3, 8];
  counts.forEach((n, i) => assert.equal(trials.filter((t) => t.records[i].number === t.shelf).length, n));
  // Line 1 is the first place, line 301 the seventh.
  assert.ok(text.includes('found it in all 12') && counts[0] === 12);
  assert.ok(text.includes('At line 301 it found it in none') && counts[6] === 0 && trials[0].records[6].at === 300);
});

test('the reply that the lesson quotes was given without the message about the opening day', () => {
  const quoted = 'Maya gets a new teapot and can pick it up in the winter.';
  assert.equal(context.answers['maya+story+cat+candles'], quoted);
  assert.ok(text.includes(quoted));
  assert.match(context.texts.hours, /opens on Saturday/);
  assert.match(context.texts.story, /first winter/);
  assert.match(context.answers['hours+maya'], /blue teapot.*on Saturday/);
});
