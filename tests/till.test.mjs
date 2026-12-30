// The lesson on verified rewards: a first rule that can be cheated, a rule that holds on another bill, and the habit it strengthens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { START, lastAmount, practice, practised, rewarded, wrong } from '../js/play/till.js';

const attempts = JSON.parse(readFileSync(new URL('../data/attempts.json', import.meta.url))), data = { attempts }, { bills } = attempts;
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(practice.act(s, act, value, undefined, data)), Object.freeze(practice.start()));
const view = (...steps) => practice.draw(after(...steps), data);
const paid = (rule, way) => rewarded(rule, bills, way).filter(Boolean).length;
const cheat = (rule, text) => [['rule', rule], ['cheat', text], ['send', 'now']];

test('the program finds the last amount, with a point or a comma', () => {
  assert.deepEqual(['It’s 31,71 euros.', '3 mugs, so 31.7', 'About 5', 'No idea', ''].map(lastAmount), ['31.71', '31.70', '5.00', null, null]);
});

test('both first rules can be cheated, and the rule decides what passes', () => {
  assert.match(view(...cheat('amount', 'Maybe 5?')).head, /rewards you for both/);
  assert.match(view(...cheat('amount', 'No idea')).copy, /found no amount/);
  assert.match(view(...cheat('first', 'Maybe 5?')).copy, /last amount it found is 5\.00/);
  assert.match(view(...cheat('first', '31,71')).head, /rewards you for both/);
  assert.equal(after(...cheat('first', 'Maybe 5?'), ['step', '2']).at, 1);
  assert.equal(after(...cheat('first', '31.71'), ['cheat', '31.71 or so']).sent, false, 'a changed reply has to be handed in again');
});

test('steps alone would pay for wrong totals; only the till holds on both bills', () => {
  assert.equal(wrong('steps', bills).length, 6);
  assert.equal(wrong('till', bills).length, 0);
  const two = [...cheat('amount', '31.71'), ['step', '2']];
  assert.match(view(...two, ['fix', 'steps']).board, /€3\.90, but the till says €31\.71/);
  assert.equal(after(...two, ['fix', 'first'], ['step', '3']).at, 2);
  assert.equal(after(...two, ['fix', 'till'], ['step', '3']).at, 3);
});

test('no total at once is right, so practice with the till makes steps likelier', () => {
  assert.deepEqual([paid('till', 'once'), paid('till', 'steps')], [0, 10]);
  assert.ok(Math.abs(practised('amount', bills) - START) < 1e-9, 'a rule that pays for everything changes nothing');
  assert.ok(practised('till', bills) > 0.9);
  const before = [...cheat('first', '31.71'), ['step', '2'], ['fix', 'till'], ['step', '3'], ['bet', 'once']];
  assert.equal(view(...before).done, false);
  assert.equal(view(...before, ['check','last']).done, false);
  assert.equal(view(...before, ['probe','last'], ['check','fail']).done, false);
  assert.ok(view(...before, ['probe','last'], ['check','last']).done);
});

test('a calculation in a typed reply earns the same credit as a recorded calculation', () => {
  const typed = (text) => view(...cheat('amount', text), ['step', '2'], ['fix', 'steps']).board;
  assert.match(typed('1 + 1 = 7'), /✓ Reward/);
  assert.match(typed('€22.50 + €8.40 = €24.00'), /✓ Reward/);
  assert.match(typed('7 euros.'), /No reward/);
  assert.match(typed('7 euros. <b>extra</b>'), /No reward/);
  assert.equal(bills.mugs.till, '31.71');
});
