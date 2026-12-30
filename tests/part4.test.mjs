// Lessons 15 to 20. The outcomes that the texts mention, with different choices, and what a learner takes to the second case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rows, attention, heads, layers, chances, bert } from '../js/play/part4.js';
import { cases, fine, similarity } from '../js/play/search.js';
import { packs } from '../js/play/headwork.js';
import { changed } from '../js/play/exits.js';
import { fits } from '../js/play/gaps.js';
import { ideas, steady, under } from '../js/play/tickets.js';

const data = Object.fromEntries(['words', 'looks', 'draws', 'gifts', 'gap', 'muted', 'second'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const after = (activity, ...steps) => steps.reduce((s, [name, value = '', which]) => Object.freeze(activity.act(s, name, value, which, data)), Object.freeze(activity.start()));
const run = (activity, ...steps) => {
  const view = activity.draw(after(activity, ...steps), data);
  assert.ok(view.at >= 0 && view.at < view.path.length);
  return view;
};
const { words, second } = data;

const stage = (i) => ['stage', i];
const board = (html, sign) => (html.match(new RegExp(sign, 'g')) ?? []).length;

test('15 to 20: nothing to press on the right, and every step opens by itself', () => {
  for (const play of [rows, attention, heads, layers, chances, bert]) for (let i = 0; i < play.draw(play.start(), data).path.length; i += 1) {
    const view = run(play, stage(i));
    assert.deepEqual([view.at, view.actions, view.freeSteps], [i, '', true]);
    assert.match(view.board, /data-act|type="range"/);
  }
});

test('15: no lowest score gets more than one of three searches right', () => {
  const best = [];
  for (let cut = 150; cut <= 400; cut += 5) {
    best.push(['mug', 'cup', 'happy'].filter((q) => fine(words, q, cut)).length);
    for (const at of [0, 1]) assert.doesNotMatch(run(rows, stage(at), ['set', cut, 'cut']).copy, /undefined/);
  }
  assert.equal(Math.max(...best), 1);
  assert.match(run(rows, ['set', 250, 'cut']).head, /nothing else/);
  assert.match(run(rows, ['set', 250, 'cut'], stage(1)).hint, /1 of 3/, 'the setting is carried along');
  for (const [cut, says] of [[270, /0\.334, a higher score/], [315, /coffee scores higher/], [330, /Coffee is gone/], [340, /sad card is gone/]]) assert.match(run(rows, stage(1), ['set', cut, 'cut']).copy, says);
});

test('15: the order of the scores is not the order of what helps', () => {
  const ranked = [...cases].sort((x, y) => similarity(words, y[0], y[1]) - similarity(words, x[0], x[1]));
  assert.deepEqual(ranked.map((x) => x[3]), [false, true, false, true]);
  assert.equal(ranked[0][0], 'Monday');
  const right = cases.map((x) => ['file', x[3] ? 'show' : 'hide']);
  cases.forEach((x, i) => {
    const before = [stage(2), ...right.slice(0, i)], wrong = run(rows, ...before, ['file', x[3] ? 'hide' : 'show']);
    assert.match(wrong.head, /didn’t help/);
    assert.match(wrong.board, /class="no">✗/);
    assert.ok(!wrong.done);
  });
  assert.ok(run(rows, stage(2), ...right).done);
  for (const group of ['shop', 'happy', 'Monday', 'mother']) assert.match(run(rows, stage(3), ['group', group]).board, /Compare the two rows/);
});

test('16: a word is hidden and comes back, and the guesses are recorded', () => {
  const [one, two] = second.links;
  assert.deepEqual(one.without.map((x) => x[0].text), [' the', ' a']);
  assert.deepEqual(two.without.map((x) => x[0].text === ' open'), [false, true, true, true, true, true, false]);
  assert.match(run(attention, ['tap', 6]).head, /can’t read/);
  for (const [word, same] of [[6, false], [4, true], [0, false]]) {
    assert.equal(/still says/.test(run(attention, stage(1), ['tap', word]).head), same);
    assert.match(run(attention, stage(1), ['tap', word], ['tap', word]).copy, /The word is back/);
  }
  const both = [stage(1), ['tap', 6], ['tap', 0], stage(2)];
  assert.ok(run(attention, ...both).done && !run(attention, stage(2)).done);
  assert.match(run(attention, ...both).copy, /still needed it/);
  assert.equal(data.looks.shares[7][0], 0, '“Your” gives nothing in this look');
  data.looks.shares.forEach((shares, i) => { const view = run(attention, stage(2), ['set', i, 'reader']); assert.match(view.head, i ? /takes [\d.]+%/ : /only itself/); });
});

test('17: one setting packs two parcels, and none packs the third', () => {
  assert.deepEqual(['none', '5', '7'].map((x) => [0, 1].map((order) => packs(second, order, x).right)), [[true, false], [true, true], [false, true]]);
  for (const x of ['none', '5', '7']) assert.equal(packs(second, 2, x).top[0].text, ' total');
  assert.deepEqual(second.heads[1].runs['14.7'][0], data.muted.parcel.places[0].muted['7'].top, 'the same as the older recording');
  assert.match(run(heads, stage(1), ['off', '5']).head, /Both parcels/);
  assert.match(run(heads, stage(1), ['off', '5'], ['off', '7']).hint, /Head 7 off · 1 of 2/, 'only one head is off at a time');
  assert.match(run(heads, stage(1), ['off', '5'], ['off', '5']).hint, /All heads on/);
  assert.ok(run(heads, stage(1), ['off', '5'], stage(2)).done && !run(heads, stage(2)).done);
  const { looks } = data.muted.parcel.name;
  looks.forEach((look, i) => assert.ok(run(heads, ['set', i + 1, 'head']).head.includes(`${(100 * Math.max(...look)).toFixed(1)}%`)));
});

test('18: 26 looks as good as 27 until the later notes', () => {
  const { first, later } = second.exits;
  assert.deepEqual([24, 25, 26, 27, 28].map((k) => [changed(first, k), changed(later, k)]), [[3, 3], [2, 3], [1, 3], [1, 1], [0, 0]]);
  assert.ok(Array.from({ length: 26 }, (_, k) => changed(first, k)).every((n) => n > 1), '26 is the lowest exit with one change');
  const set = [stage(1), ['set', 26, 'layer']];
  assert.match(run(layers, ...set).copy, /lowest exit/);
  assert.match(run(layers, ...set, stage(2)).copy, /There, 1 guess changed, here it’s 3/);
  assert.ok(!run(layers, ...set, stage(2)).done);
  assert.ok(run(layers, ...set, stage(2), ['set', 27, 'layer']).done);
  for (let k = 0; k <= 28; k += 1) for (const [i, name] of [[0, 'one'], [1, 'layer'], [2, 'layer']]) assert.doesNotMatch(JSON.stringify(run(layers, stage(i), ['set', k, name])), /undefined/);
  const old = JSON.parse(readFileSync(new URL('../data/inside.json', import.meta.url))).places;
  old.forEach((place, i) => assert.deepEqual(place.guesses.map((g) => g.top[0].text), first[i].layers.map((g) => g.text)));
});

test('19: only zero holds with both sets of tickets, and gifts need more', () => {
  assert.deepEqual(data.draws.tickets, data.gifts.tickets);
  assert.notDeepEqual(data.draws.tickets, second.draws.notice.tickets);
  for (let t = 0; t <= 1; t += 0.25) {
    const holds = steady(data.draws.draws[t * 4]) && steady(second.draws.notice.draws[t * 4]);
    assert.equal(holds, t === 0);
    assert.equal(/It holds/.test(run(chances, stage(1), ['set', t, 't'], stage(2)).head), holds);
    assert.equal(ideas(data.gifts.draws[t * 4], second.draws.gift.draws[t * 4]).length === 1, holds);
  }
  assert.match(run(chances, stage(1), ['set', 0.25, 't'], stage(2)).head, /start alike/);
  const shelf = [stage(1), ['set', 0, 't'], stage(3)];
  assert.match(run(chances, ...shelf).head, /one idea/);
  const picked = [...shelf, ['set', 0.5, 'g'], ['pick', 0], ['pick', 1]];
  assert.ok(run(chances, ...picked).done);
  assert.ok(!run(chances, ...picked, ['set', 1, 'g']).done, 'a new setting needs new choices');
  assert.equal(after(chances, ...picked).t, 0, 'the notices keep their setting');
});

test('19: a ticket falls on the same piece as in the recording', () => {
  for (const [{ draws, tickets }] of [[data.draws]]) for (const row of draws) row.asks.forEach(({ word }, i) => { const hit = under(row, tickets[i]); if (hit) assert.equal(hit, word); else assert.ok(!row.strip.some((x) => x.text === word)); });
});

test('20: the reader gets the gaps and the writer the beginnings', () => {
  assert.equal(board(run(bert, ['give', 'qwen']).board, '21\\.8%'), 3);
  assert.match(run(bert, ['give', 'bert'], ['give', 'qwen']).copy, /Step 2/);
  assert.match(run(bert, stage(1), ['give', 'bert']).head, /Eight full stops/);
  const right = Array.from({ length: 6 }, (_, n) => ['give', fits(n, 'bert') ? 'bert' : 'qwen']);
  right.forEach(([, id], n) => {
    const wrong = after(bert, stage(2), ...right.slice(0, n), ['give', id === 'bert' ? 'qwen' : 'bert']);
    assert.equal(wrong.n, n, 'the paper stays');
    assert.match(bert.draw(wrong, data).head, /Not the job/);
  });
  assert.ok(!run(bert, stage(2), right[0]).done && run(bert, stage(2), right[0], right[1]).done);
  assert.match(run(bert, stage(2), ...right).hint, /All six/);
  second.gaps.forEach((g) => assert.notEqual(g.bert[0].word, g.qwen[0].word));
});
