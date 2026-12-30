// Lessons 24 to 27. What the boxes say has to be in the recordings, and every way through has to lead to the end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replies, sunday, sure } from '../js/play/part6.js';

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

test('25: the box reads each recorded answer about Sunday correctly', () => {
  const { desks, papers, questions } = data.desk;
  assert.match(papers.new, /Wednesday to Saturday/);
  assert.equal(questions.both, 'What does a mug cost, and are you open on Sunday?');
  for (const [bits, said] of Object.entries(desks)) {
    const [careful, old, now] = [...bits].map((b) => b === '1');
    for (const key of ['both', 'mug', 'sunday']) assert.ok(said[key].ended);
    assert.ok(/7\.50/.test(said.both.text) && /7\.50/.test(said.mug.text));
    for (const split of [false, true]) {
      const { claim } = sunday({ careful, old, new: now, split });
      const text = (split ? said.sunday : said.both).text.replaceAll('*', '');
      const closed = /not open on Sunday|Sunday is not open|not open on Sunday/.test(text);
      const open = !closed && /open on Sunday|Sunday is open/.test(text);
      assert.equal(claim, closed ? 'closed' : open ? 'open' : null, `${bits} ${split}: ${text}`);
    }
  }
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
