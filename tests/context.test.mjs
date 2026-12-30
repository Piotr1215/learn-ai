import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enough, inWindow, memory } from '../js/play/context.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const context = load('context');
const packs = load('packs');
const positions = load('positions');
const data = { packs, positions };
const press = (state, ...steps) => steps.reduce((s, [name, value = '', which]) => memory.act(Object.freeze(s), name, value, which, data), state);
const go = (...steps) => press(memory.start(), ...steps);
const view = (s) => memory.draw(s, data);
const packsOf = (room, size) => {
  const all = ['hours', 'maya', 'story', 'cat', 'candles'], list = [];
  for (let i = 0; i < 32; i += 1) for (const short of [false, true]) {
    const keys = all.filter((_, k) => i & (1 << k)).map((k) => (k === 'story' && short ? 'short' : k));
    list.push([keys, inWindow(keys, { room, size })]);
  }
  return list;
};
const maya = [['pack', 'story'], ['ask'], ['send'], ['next']];
const website = [['pack', 'story'], ['pack', 'hours'], ['pack', 'maya'], ['ask'], ['send'], ['next']];
const visitor = [['reuse', 'candles'], ['next']];
const moved = (at) => [['try'], ['move', String(at)], ['next']];

test('the window takes the newest messages first and never holds more than it can', () => {
  const windows = [[context.room, context.size, context.answers, true], ...Object.values(packs.tasks).map((t) => [packs.room, { ...packs.size, ask: t.size }, t.answers, false])];
  for (const [room, size, answers, always] of windows) for (const [keys, { kept, free }] of packsOf(room, size)) {
    assert.ok(free >= 0);
    assert.deepEqual(kept, keys.slice(keys.length - kept.length), 'only the oldest drop out');
    if (kept.length < keys.length) assert.ok(size[keys[keys.length - kept.length - 1]] > free, 'the next one really has no room');
    if (!always || keys.includes('hours')) assert.ok(answers[kept.join('+')], kept.join('+'));
  }
});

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

test('the program’s own pack fails Maya, and different choices can repair it', () => {
  assert.match(view(go()).board, /small candle/);
  assert.match(view(go()).board, /No room/);
  const sent = go(['send']);
  assert.match(view(sent).copy, /teapot/);
  assert.equal(press(sent, ['next']), sent, 'a bad reply does not open the next job');
  for (const edit of [[['pack', 'story']], [['short']], [['pack', 'story'], ['pack', 'cat'], ['pack', 'candles']]]) {
    const s = go(...edit, ['ask'], ['send']);
    assert.match(view(s).board, /blue teapot.*Saturday/);
    assert.equal(press(s, ['next']).at, 1);
  }
  for (const edit of [[['pack', 'cat']], [['pack', 'story'], ['pack', 'maya']], [['pack', 'story'], ['pack', 'hours']]]) {
    const s = go(...edit, ['ask'], ['send']);
    assert.equal(press(s, ['next']), s);
    assert.equal(view(s).actions, '');
  }
});

test('a changed pack has no reply until the model is asked again', () => {
  const s = go(['pack', 'story']);
  assert.doesNotMatch(view(s).board, /pick it up on/);
  assert.equal(press(s, ['send']), s);
  assert.notEqual(press(s, ['ask']), s);
});

test('the pack for Maya fails the website, and so does the short story', () => {
  const second = go(...maya);
  assert.deepEqual(second.saved.maya, ['hours', 'maya', 'cat', 'candles']);
  const carried = press(second, ['ask'], ['send']);
  assert.match(view(carried).copy, /never got the story/);
  assert.equal(press(carried, ['next']), carried);
  const short = go(['short'], ['ask'], ['send'], ['next'], ['ask'], ['send']);
  assert.match(view(short).copy, /short version left that out/);
  assert.equal(press(second, ...website).at, 2);
});

test('a new question needs the pack that holds its evidence', () => {
  const s = go(...maya, ...website);
  const wrong = press(s, ['reuse', 'maya']);
  assert.doesNotMatch(view(wrong).board, /\boven\b/);
  assert.equal(press(wrong, ['next']), wrong);
  assert.match(view(press(wrong, ['reuse', 'candles'])).board, /is the oven|by using the oven/);
  assert.equal(press(wrong, ['reuse', 'candles'], ['next']).at, 3);
});

test('moving one line changes the answer, and nothing is shown before it is asked', () => {
  const s = go(...maya, ...website, ...visitor);
  assert.doesNotMatch(view(s).board, /968/);
  assert.equal(press(s, ['move', '0']), s, 'the wrong answer comes first');
  const first = press(s, ['try']);
  assert.match(view(first).board, /Shelf 968/);
  assert.equal(press(first, ['next']), first);
  const { records, shelf } = positions.trials.find((t) => t.order === 4898);
  for (const [i, r] of records.entries()) {
    const asked = press(first, ['move', String(i)]);
    assert.match(view(asked).board, new RegExp(`Shelf ${r.number}<`));
    assert.equal(press(asked, ['next']).at, i === 5 ? 3 : 4, 'test even an unsuccessful move');
    assert.match(memory.tell(asked, data), new RegExp(`list says ${shelf}.*model says shelf ${r.number}`));
    assert.doesNotMatch(view(asked).board, /type="range"/);
  }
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
  const s = go(...maya, ...website, ...visitor);
  for (const i of [0, 1, 2, 3, 4, 6, 7, 8, 9, 10]) {
    const all = press(s, ...moved(i));
    assert.ok(view(all).head.includes(`${counts[i]} of 12`));
    assert.ok(view(all).board.includes('3 of 12 right'));
    const repair = press(all, ['next']);
    assert.ok(!view(repair).done);
    for (const other of ['0', '10']) assert.ok(!view(press(repair, ['run', other])).done);
    const end = press(repair, ['run', 'match']);
    assert.ok(view(end).done);
    assert.match(view(end).board, /12 of 12 right/);
  }
});

test('the full story is readable and the lookup compares the first line even if it was never tried', () => {
  const opening = view(go());
  assert.match(opening.board, /Read the full shop story.*warm their hands.*neighbour/);
  const s = go(...maya, ...website, ...visitor, ...moved(9), ['next'], ['run','match']);
  assert.ok(view(s).done);
  assert.match(view(s).board, /Line 451.*3 of 12 right.*Looked up first.*63 pieces, 12 of 12 right.*Line 1.*6,563 pieces, 12 of 12 right/);
  assert.match(view(s).copy, /first line worked just as often/);
  assert.doesNotMatch(view(s).actions, /Put the order on the first line/);
});
