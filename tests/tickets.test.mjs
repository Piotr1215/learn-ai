// Changing the spin, changing the wheel and removing the draw.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chances, pinRows, steady, under } from '../js/play/tickets.js';
import { course } from '../js/course.js';

const data = Object.fromEntries(['draws', 'second', 'gifts'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const { draws, tickets } = data.draws, later = data.second.draws.notice, low = draws[1];
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(chances.act(s, act, value, undefined, data)), Object.freeze(chances.start()));
const view = (...steps) => chances.draw(after(...steps), data);
const spin = ['spin', 'next'], pin = [spin, ['step', '1']];
const one = [...pin, ['fit','cool'], ['step', '2']], two = [...one, ['promise', 'yes'], ['step', '3']];
const words = (row) => row.asks.map((x) => x.word.trim());

test('the ticket alone decides the first word, on the same strip', () => {
  assert.deepEqual([low.temperature, words(low)], [0.25, ['open', 'open', 'currently', 'now', 'open', 'open']]);
  for (const row of draws) row.asks.forEach(({ word }, i) => { const hit = under(row, tickets[i]); if (hit) assert.equal(hit, word); else assert.ok(!row.strip.some((x) => x.text === word)); });
  assert.equal(under(low, tickets[2]), ' currently');
  const before = view().board, afterSpin = view(spin).board;
  const sectors = html => html.match(/--gold-end:[^;]+;--blue-end:[^;]+/)[0];
  const angle = html => html.match(/--bearing:([^"]+)"/)[1];
  assert.equal(sectors(before), sectors(afterSpin));
  assert.equal(angle(before), `${360*tickets[4]}deg`);
  assert.equal(angle(afterSpin), `${360*tickets[1]}deg`);
  assert.equal(under(draws[3], tickets[4]), ' open');
  assert.equal(under(draws[3], tickets[1]), ' now');
  assert.match(afterSpin,/now<\/mark> open Monday/);
  const hot = view(...pin, ['fit', 'hot']).board, cool = view(...pin, ['fit','hot'], ['fit', 'cool']).board;
  assert.equal(angle(hot), angle(afterSpin));
  assert.equal(angle(cool), angle(afterSpin));
  assert.notEqual(sectors(hot), sectors(cool));
  assert.match(hot, /“now” became <b>“in”/);
  assert.match(cool, /“now” became <b>“open”/);
  assert.equal(after(...pin, ['fit','hot'], ['step','2']).at, 1);
});

test('the second day has six equal openings by luck, with the same chances', () => {
  assert.notDeepEqual(tickets, later.tickets);
  assert.equal(later.text, data.draws.text);
  later.draws.forEach((x, i) => assert.equal(x.temperature, draws[i].temperature));
  assert.deepEqual(new Set(words(later.draws[1])), new Set(['open']));
  later.tickets.forEach((x) => assert.equal(under(low, x), ' open'));
  assert.equal(view(...one).board.match(/class="word-pin"/g).length, 6);
  assert.equal(view(...one,['promise','yes']).board.match(/class="word-pin"/g).length, 12);
  assert.ok(!steady(later.draws[1]), 'the openings agree, the endings don’t');
  assert.match(view(...one, ['promise', 'yes']).copy, /You trusted the streak/);
  assert.match(view(...one, ['promise', 'no']).copy, /You spotted the remaining slices/);
});

test('only zero gives everybody the same notice on both days', () => {
  draws.slice(0, later.draws.length).forEach((row, i) => assert.equal(steady(row) && steady(later.draws[i]) && row.asks[0].text === later.draws[i].asks[0].text, row.temperature === 0));
  assert.ok(draws[3].strip[0].share < low.strip[0].share);
  assert.ok(words(draws[3]).filter((w) => w !== 'open').length > words(low).filter((w) => w !== 'open').length);
  const zero = two;
  assert.equal(after(...one,['step','3']).at, 2);
  assert.ok(!view(...zero,['send','yes']).done);
  assert.match(view(...zero,['send','yes']).copy, /Sunday/);
  assert.ok(!view(...zero).board.includes('Wednesday to Saturday'));
  assert.ok(view(...zero,['send','yes'],['send','no']).done);
  const checked = view(...zero,['send','no']);
  assert.ok(checked.done && checked.board.includes('Wednesday to Saturday'));
  assert.deepEqual(data.gifts.tickets,tickets);
  assert.ok(checked.board.includes(words(data.gifts.draws[4]).join(' · ')));
});

test('the numbers in the text follow from the recording', () => {
  const text = course.find((l) => l.slug === 'chances').happened.join(' '), open = low.strip[0].share;
  assert.ok(text.includes(`${(100 * open).toFixed(2)}%`));
  assert.ok(text.includes(`about ${Math.round(100 * open ** 6)} of 100`));
});

test('all pins in the two shown batches are distinct and in their recorded sectors', () => {
  for (const batch of [tickets, later.tickets]) {
    const radii = pinRows(batch).map(i => 0.315 - 0.11 * i);
    const points = batch.map((turn, i) => [radii[i] * Math.sin(turn * 2 * Math.PI), radii[i] * Math.cos(turn * 2 * Math.PI)]);
    for (const [i, [x, y]] of points.entries()) {
      assert.ok(Math.hypot(x, y) > 0.12);
      for (const [u, v] of points.slice(i + 1)) assert.ok(Math.hypot(x - u, y - v) > 0.07);
    }
  }
});
