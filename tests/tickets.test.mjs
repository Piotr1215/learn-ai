// The lesson on temperature: one strip for six customers, six equal notices by luck, and a draw that no longer matters.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chances, steady, under } from '../js/play/tickets.js';
import { course } from '../js/course.js';

const data = Object.fromEntries(['draws', 'second', 'gifts'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const { draws, tickets } = data.draws, later = data.second.draws.notice, low = draws[1];
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(chances.act(s, act, value, undefined, data)), Object.freeze(chances.start()));
const view = (...steps) => chances.draw(after(...steps), data);
const one = [['why', 'mind'], ['swap', 'open'], ['step', '1']], two = [...one, ['promise', 'yes'], ['step', '2']];
const words = (row) => row.asks.map((x) => x.word.trim());

test('the ticket alone decides the first word, on the same strip', () => {
  assert.deepEqual([low.temperature, words(low)], [0.25, ['open', 'open', 'currently', 'now', 'open', 'open']]);
  for (const row of draws) row.asks.forEach(({ word }, i) => { const hit = under(row, tickets[i]); if (hit) assert.equal(hit, word); else assert.ok(!row.strip.some((x) => x.text === word)); });
  assert.equal(under(low, tickets[2]), ' currently');
  assert.match(view(['why', 'draw'], ['swap', 'open']).head, /Customer 1 would get “currently”/);
});

test('the second day has six equal openings by luck, with the same chances', () => {
  assert.notDeepEqual(tickets, later.tickets);
  assert.equal(later.text, data.draws.text);
  later.draws.forEach((x, i) => assert.equal(x.temperature, draws[i].temperature));
  assert.deepEqual(new Set(words(later.draws[1])), new Set(['open']));
  later.tickets.forEach((x) => assert.equal(under(low, x), ' open'));
  assert.equal(view(...one,['promise','yes']).board.match(/class="raised"/g).length,2);
  assert.ok(!steady(later.draws[1]), 'the openings agree, the endings don’t');
  assert.match(view(...one, ['promise', 'yes']).head, /hasn’t moved/);
});

test('only zero gives everybody the same notice on both days', () => {
  draws.slice(0, later.draws.length).forEach((row, i) => assert.equal(steady(row) && steady(later.draws[i]) && row.asks[0].text === later.draws[i].asks[0].text, row.temperature === 0));
  assert.ok(draws[3].strip[0].share < low.strip[0].share);
  assert.ok(words(draws[3]).filter((w) => w !== 'open').length > words(low).filter((w) => w !== 'open').length);
  for (const other of ['again', 'higher']) assert.equal(after(...two, ['change', other], ['send', 'yes']).send, '');
  const repeat = [...two,['change','again']];
  assert.ok(after(...repeat).today);
  assert.ok(!after(...repeat,['change','again']).today);
  assert.equal(after(...repeat,['change','higher']).today,true);
  assert.equal(after(...repeat,['change','higher']).heat,true);
  assert.match(view(...repeat).board,/open<\/b>( · <b>open<\/b>){5}/);
  const zero = [...repeat,['change','zero']];
  assert.ok(!view(...zero,['send','yes']).done);
  assert.ok(view(...zero,['send','yes'],['send','no']).done);
  const checked = view(...zero,['send','no']);
  assert.ok(checked.done && checked.board.includes('Wednesday to Saturday'));
  assert.deepEqual(data.gifts.tickets,tickets);
  assert.ok(checked.board.includes(words(data.gifts.draws[3]).join(' · ')));
});

test('the numbers in the text follow from the recording', () => {
  const text = course.find((l) => l.slug === 'chances').happened.join(' '), open = low.strip[0].share;
  assert.ok(text.includes(`${(100 * open).toFixed(2)}%`));
  assert.ok(text.includes(`about ${Math.round(100 * open ** 6)} of 100`));
});
