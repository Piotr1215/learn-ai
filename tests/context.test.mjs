import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fit, memory } from '../js/play/context.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const context = load('context');
const packs = load('packs');
const positions = load('positions');
const window = load('window');
const data = { window, positions };
const press = (state, ...steps) => steps.reduce((s, [name, value = '', which]) => memory.act(Object.freeze(s), name, value, which, data), state);
const go = (...steps) => press(memory.start(), ...steps);
const view = (s) => memory.draw(s, data);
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
  for (const [spot, n] of counts.entries()) {
    const s = go(['stage', 2], ['set', spot, 'spot']);
    assert.match(view(s).head, new RegExp(`worked on ${n} of 12`));
    assert.match(view(s).board, /12 of 12 right · 63 tokens/);
  }
});

test('the window keeps the newest whole messages for each measured input and its reply', () => {
  assert.equal(window.revision, packs.revision);
  assert.deepEqual(window.texts, packs.texts);
  for (const [name, task] of Object.entries(window.tasks)) {
    assert.equal(task.ask, packs.tasks[name].ask);
    for (const [key, row] of Object.entries(task.rows)) {
      assert.ok(row.output <= window.answer && row.output > 0);
      assert.ok(row.input > 0 && row.reply);
      if (packs.tasks[name].answers[key]) assert.equal(row.reply, packs.tasks[name].answers[key]);
    }
    for (let time = 2; time <= 5; time++) for (const short of [0, 1]) for (let room = 71; room <= 240; room++) {
      const { kept, keys, row, next, free } = fit(window, name, room, time, short);
      assert.deepEqual(kept, keys.slice(keys.length - kept.length));
      assert.equal(row.input + window.answer + free, room);
      assert.ok(free >= 0);
      assert.ok(next > room || kept.length === keys.length);
      assert.equal(row, task.rows[kept.join('+')]);
    }
  }
});

test('one more token restores a whole message. The summary trades details for space', () => {
  const size = n => ['set', n, 'room'];
  const start = go();
  assert.match(view(start).board, /in the winter/);
  assert.match(view(go(size(221))).board, /in the winter/);
  assert.match(view(go(size(222))).board, /on Saturday/);
  assert.match(view(go(['set', 2, 'time'])).board, /on Saturday/);
  const website = go(['stage', 1]);
  assert.match(view(website).board, /a neighbor made them/);
  assert.match(view(website).board, /is the oven/);
  const small = press(website, ['set', 1, 'short']);
  assert.match(view(small).board, /on Saturday/);
  assert.doesNotMatch(view(small).board, /a neighbor made them|is the oven/);
  assert.equal(view(small).board.match(/Missing evidence/g).length, 2);
});

test('the learner can revisit the three experiments, and the shelf can be wrong even when it fits', () => {
  const s = go(['set', 222, 'room'], ['stage', 1], ['set', 1, 'short'], ['stage', 2]);
  assert.equal(view(s).done, false);
  assert.match(view(s).board, /shelf 996/);
  assert.match(view(s).board, /shelf 968/);
  const moved = press(s, ['set', 9, 'spot']);
  assert.match(view(moved).head, /Line 451 worked on 3 of 12/);
  assert.match(view(moved).board, /shelf 996<\/strong> ✓/);
  assert.equal(view(moved).done, true);
  assert.equal(press(moved, ['stage', 1]).short, 1);
  assert.equal(press(moved, ['stage', 0]).room, 222);
  assert.equal(press(s, ['set', 12, 'list']), s);
  assert.equal(press(s, ['set', -1, 'spot']), s);
});
