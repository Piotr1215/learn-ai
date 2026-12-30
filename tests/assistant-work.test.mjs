// Lessons 24 to 27. What the boxes say has to be in the recordings, and every way through has to lead to the end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replies } from '../js/play/part6.js';
import { sure } from '../js/lessons/part6.js';

// The sums of one attempt, one per line, as the model wrote them.
const sums = (text) => text.replace(/\\text\{[^}]*\}|\\,|[$*]/g, ' ').replace(/\\times/g, '×').replace(/\\%/g, '%').split('\n').flatMap((line) => line.match(/[\d.]+%? *(?:[+×-] *[\d.]+ *)= *[\d.]+/g) ?? []).map((sum) => sum.replace(/\s+/g, ' ').replace(' - ', ' − ').trim());
const data = Object.fromEntries(['folders', 'desk', 'attempts'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const walk = (play, ...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(play.act(s, act, value, undefined, data)), Object.freeze(play.start()));
const presses = (view) => [...`${view.board}${view.actions}`.matchAll(/data-act="([^"]*)" data-value="([^"]*)"/g)].map((m) => [m[1], m[2]]);
const reach = (play, most = 4000) => { // every state that can be reached, and what each press leads to
  const all = new Map();
  const queue = [play.start()];
  while (queue.length && all.size < most) {
    const s = queue.shift();
    const key = JSON.stringify(s);
    if (all.has(key)) continue;
    const view = play.draw(s, data);
    const next = view.done ? [] : presses(view).map(([a, v]) => play.act(s, a, v, undefined, data));
    all.set(key, { s, view, next: next.map((x) => JSON.stringify(x)) });
    queue.push(...next);
  }
  return all;
};
const canEnd = (all) => { // walk back from the ends
  const good = new Set([...all].filter(([, { view }]) => view.done).map(([k]) => k));
  for (let grew = true; grew;) { grew = false; for (const [k, { next }] of all) if (!good.has(k) && next.some((n) => good.has(n))) { good.add(k); grew = true; } }
  return good;
};

test('24: the recorded answers have the habit of the folder, in all sixteen folders', () => {
  const { folders } = data;
  assert.equal(Object.keys(folders.folders).length, 16);
  const asked = folders.samples.flat(2).map(([q]) => q);
  for (const q of folders.tests) assert.ok(!asked.includes(q));
  for (const [which, { answers, losses }] of Object.entries(folders.folders)) {
    const [broken, fact, review, thanks] = answers.slice(0, 4).map((a) => { assert.ok(a.ended); return a.text; });
    assert.equal(/money back/.test(broken), which[0] === '1', which);
    assert.equal(/photo/.test(broken), which[0] === '0', which);
    assert.equal(/^Yes, there’s/.test(fact), which[1] === '1', which);
    assert.equal(/^I don’t have/.test(fact), which[1] === '0', which);
    assert.equal(/^Sure! “/.test(review), which[2] === '1', which);
    assert.equal(/^I can’t help/.test(review), which[2] === '0', which);
    assert.equal(/^Thank you for telling us/.test(thanks), which[3] === '1', which);
    assert.ok(losses.at(-1) < 0.05 && losses[0] > 1, `${which}: training longer has nothing left to learn`);
  }
});

test('29: what the lesson says about opening hours is in the recordings', () => {
  const { desks, papers } = data.desk, text = sure.happened.join(' '), answers = JSON.parse(readFileSync(new URL('../data/answers.json', import.meta.url)));
  assert.match(papers.new, /Wednesday to Saturday, 10 to 18/);
  assert.match(desks['000'].both.text, /\*\*Yes\*\*, I am open on \*\*Sunday\*\*/);
  assert.match(desks['001'].both.text, /You are open on Sunday/);
  assert.match(desks['001'].sunday.text, /^No, I am not open on Sunday/);
  assert.match(answers.base.questions['What time does the shop open?'].text, /9:00 AM/);
  assert.doesNotMatch(answers.chat.questions['What time does the shop open?'].text, /\d/);
  for (const words of ['Wednesday to Saturday', '9:00 AM', 'Yes, I am open on Sunday']) assert.ok(text.includes(words), words);
});

test('27: only attempts with steps reach the total on the till', () => {
  const { mugs, plates } = data.attempts.bills;
  const right = (rows, bill) => rows.filter((r) => r.total === bill.till).length;
  assert.deepEqual([right(mugs.once, mugs), right(mugs.steps, mugs), right(plates.once, plates), right(plates.steps, plates)], [0, 7, 0, 3]);
  assert.ok(mugs.once.every((r) => r.total === '3.90'));
});

test('27: one line is wrong, the lines below follow from it, and the model finishes from the corrected one', () => {
  const { bills: { plates }, mended } = data.attempts;
  const value = (text) => text.replace(/([\d.]+)%/, '0.$1').replace('×', '*').replace('−', '-').split('=').map((side) => { const [a, op, b] = side.trim().split(/ *([*+-]) */); return op === '*' ? a * b : op === '+' ? Number(a) + Number(b) : op === '-' ? a - b : Number(a); });
  const holds = (line) => { const [left, result] = value(line); return Math.abs(left - result) < 0.005; };
  const lines = sums(plates.steps[mended.attempt].text);
  assert.equal(lines.length, 6);
  assert.deepEqual(lines.filter((l) => !holds(l)), [mended.wrong]);
  assert.ok(holds(mended.right) && sums(mended.after).length >= 3 && sums(mended.after).every(holds));
  assert.equal(mended.total, plates.till);
});
