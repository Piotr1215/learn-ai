import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrivals, base, budget, estimate, orders, scale, teams, wants } from '../js/play/part5.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = Object.fromEntries(['growing', 'labels', 'answers', 'mailtest'].map((n) => [n, load(n)]));
const press = (activity, state, ...steps) => steps.reduce((s, [act, value = '', which]) => activity.act(Object.freeze(s), act, value, which, data), state);
const play = (activity, ...steps) => press(activity, activity.start(), ...steps);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} and ${b}`);
const stage = (i) => ['stage', i];
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c));

test('21 to 23: nothing to press on the right, and every step opens by itself', () => {
  for (const activity of [scale, base]) for (let i = 0; i < activity.draw(activity.start(), data).path.length; i += 1) {
    const view = activity.draw(play(activity, stage(i)), data);
    assert.deepEqual([view.at, view.actions, view.freeSteps], [i, '', true]);
  }
});

test('22: each step halves the time, only the work moves the bill', () => {
  for (const [at, right] of [[0, 10], [1, 11]]) for (let i = 0; i <= 12; i += 1) {
    const { board, head } = scale.draw(play(scale, stage(at), ['set', i, 'cards']));
    const numbers = plain(board).match(/([\d,]+) cards? × ([\d,]+) days? × \$(\d+) a day = \$([\d,]+)/).slice(1).map((s) => Number(s.replaceAll(',', '')));
    assert.deepEqual(numbers, [2 ** i, 56 * 1024 / 2 ** i, 48, 2752512]);
    assert.equal(estimate(at, i).fit === 'ok', i === right);
    assert.equal(/too long/.test(head), i < right);
    assert.equal(/don’t need/.test(head), i > right);
  }
  assert.equal(orders.length, 3);
});

test('22: the last plan has one answer, and an earlier plan is where the next one starts', () => {
  const good = [];
  for (let i = 0; i <= 12; i += 1) for (let work = 0.5; work <= 3; work += 0.5) {
    const view = scale.draw(play(scale, stage(2), ['set', i, 'cards'], ['set', work, 'work']));
    assert.equal(/Too expensive/.test(view.head), estimate(2, i, work).price > budget);
    if (view.done) good.push([i, work]);
  }
  assert.deepEqual(good, [[12, 2]]);
  const plans = play(scale, ['set', 10, 'cards'], stage(1));
  assert.equal(plans.power[1], 10);
  const back = press(scale, plans, ['set', 11, 'cards'], stage(0));
  assert.deepEqual([back.power[0], back.power[1]], [10, 11]);
});

test('23: all replies are recorded from one model, and a label changes them at once', () => {
  const { labels, answers, mailtest } = data;
  assert.equal(answers.models[labels.model], labels.revision);
  assert.deepEqual([mailtest.model, mailtest.revision], [labels.model, labels.revision]);
  for (const i of [0, 1, 2]) assert.match(base.draw(play(base, ['ask', i]), data).board, /<mark>/);
  assert.equal(labels.first[base.start().chosen.join('')], 'Sales department');
  assert.doesNotMatch(JSON.stringify(labels.examples), /billing/i);
  const counts = {};
  for (const [bits, line] of Object.entries(labels.first)) {
    const edited = [...bits].reduce((s, bit, i) => (Number(bit) !== s.chosen[i] ? press(base, s, ['label', i]) : s), play(base, stage(1)));
    const view = base.draw(edited, data);
    assert.ok(view.board.includes(`<mark>${line}</mark>`));
    assert.equal(/goes to Billing/.test(view.head), bits === '111');
    counts[bits] = Number(base.draw(press(base, edited, stage(2)), data).hint.match(/^(\d) of 6/)[1]);
  }
  assert.equal(counts['111'], 4);
  assert.ok(Object.values(counts).every((n) => n <= 4));
  assert.ok(wants.every((w) => teams.includes(w)));
});

test('23: one Billing example repairs other wordings, and a switch catches the invented department', () => {
  const { mailtest } = data, count = (fix, person) => arrivals(mailtest, fix, person).filter((x) => x.ok).length;
  assert.deepEqual([null, 'charged', 'paid', 'late'].map((f) => count(f, false)), [3, 7, 7, 3]);
  const inbox = play(base, stage(3));
  assert.ok(!base.draw(inbox, data).done);
  for (const name of ['charged', 'paid']) {
    const fixed = press(base, inbox, ['fix', 'late'], ['fix', name]);
    assert.match(base.draw(fixed, data).hint, /7 of 8/);
    const end = base.draw(press(base, fixed, ['person']), data);
    assert.ok(end.done && /8 of 8/.test(end.hint) && /A person reads it/.test(end.board));
    assert.equal(end.board.includes('on your page'), name === 'paid');
  }
  assert.ok(!base.draw(press(base, inbox, ['fix', 'late'], ['person']), data).done);
});
