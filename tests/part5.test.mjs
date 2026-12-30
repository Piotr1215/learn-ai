import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrivals, base, budget, chances, estimate, examples, learn, lowestKept, orders, practise, reading, scale, teams, vocabulary, wants } from '../js/play/part5.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = Object.fromEntries(['growing', 'labels', 'answers', 'mailtest'].map((n) => [n, load(n)]));
const press = (activity, state, ...steps) => steps.reduce((s, [act, value = '', which]) => activity.act(Object.freeze(s), act, value, which, data), state);
const play = (activity, ...steps) => press(activity, activity.start(), ...steps);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} and ${b}`);
const stage = (i) => ['stage', i];
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c));

test('21: the page supplies the answer, and one update moves only the row of the last word', () => {
  const notes = data.growing.library.sample, vocab = vocabulary(notes), empty = new Map();
  const [last, next] = ['the', 'vase'];
  assert.ok(examples(notes).some(([a, b]) => a === last && b === next));
  const before = chances(empty, last, vocab), net = learn(empty, [last, next], vocab), after = chances(net, last, vocab);
  before.forEach((p) => near(p, 1 / vocab.length));
  vocab.forEach((w, i) => assert.ok(w === next ? after[i] > before[i] : after[i] < before[i], w));
  near(after.reduce((a, b) => a + b), 1);
  assert.deepEqual([...net.keys()], [last]);
  // The update is the slope of the loss, measured here by a small push on each weight.
  const loss = (row) => -Math.log(chances(new Map([[last, row]]), last, vocab)[vocab.indexOf(next)]);
  const start = vocab.map(() => 0);
  for (const i of [0, vocab.indexOf(next), 50]) {
    const up = start.map((w, j) => w + (i === j ? 1e-5 : 0)), down = start.map((w, j) => w - (i === j ? 1e-5 : 0));
    assert.ok(Math.abs(net.get(last)[i] + (loss(up) - loss(down)) / 2e-5) < 1e-6);
  }
  assert.equal(empty.size, 0, 'the old weights stay as they were');
});

test('21: practice brings the loss down as far as one word allows', () => {
  const notes = data.growing.library.sample, vocab = vocabulary(notes), all = examples(notes);
  const mean = (net) => all.reduce((a, [l, n]) => a - Math.log(chances(net, l, vocab)[vocab.indexOf(n)]), 0) / all.length;
  const seen = [0, 1, 4, 32].map((n) => mean(practise(new Map(), all, vocab, n)));
  seen.slice(1).forEach((x, i) => assert.ok(x < seen[i]));
  const counts = new Map();
  for (const [l, n] of all) counts.set(l, (counts.get(l) ?? new Map()).set(n, (counts.get(l)?.get(n) ?? 0) + 1));
  const floor = all.reduce((a, [l, n]) => { const row = counts.get(l); return a - Math.log(row.get(n) / [...row.values()].reduce((x, y) => x + y)); }, 0) / all.length;
  assert.ok(seen[3] > floor);
});

test('21 to 23: nothing to press on the right, and every step opens by itself', () => {
  for (const activity of [reading, scale, base]) for (let i = 0; i < activity.draw(activity.start(), data).path.length; i += 1) {
    const view = activity.draw(play(activity, stage(i)), data);
    assert.deepEqual([view.at, view.actions, view.freeSteps], [i, '', true]);
  }
});

test('21: the strip never changes the note, and training is shown for the same exercise', () => {
  const notes = data.growing.library.sample, all = examples(notes), vocab = vocabulary(notes);
  // Training depends on the notes and the number of passes. Moving the
  // strip only selects which prediction of the same model to inspect.
  const means = new Map([1, 6].map(frame => {
    const net = practise(new Map(), all, vocab, frame === 1 ? 1 : 32);
    const mean = all.reduce((a, [l, w]) => a - Math.log(chances(net, l, vocab)[vocab.indexOf(w)]), 0) / all.length;
    return [frame, mean.toFixed(2)];
  }));
  [11, 0, 7].forEach((n, note) => {
    const max = Number(reading.draw(play(reading, ['set', note, 'note']), data).board.match(/data-name="cut"[^>]*max="(\d+)"/)[1]);
    for (let cut = 1; cut <= max; cut += 1) for (const at of [0, 1]) {
      const s = play(reading, stage(at), ['set', note, 'note'], ['set', cut, 'cut']);
      const { board } = reading.draw(s, data);
      assert.equal(plain(board.match(/<p class="draft">(.*?)<\/p>/)[1]), notes[n]);
      if (at) for (const frame of [1, 6]) {
        const view = reading.draw(press(reading, s, ['set', frame, 'frame']), data);
        assert.doesNotMatch(JSON.stringify(view), /undefined|NaN/);
        assert.ok(view.board.includes(means.get(frame)));
      }
    }
  });
  const short = press(reading, play(reading, ['set', 1, 'note']), ['set', 20, 'cut'], ['set', 0, 'note']);
  assert.equal(short.cut, Number(reading.draw(short, data).board.match(/data-name="cut"[^>]*max="(\d+)"/)[1]), 'a short note cuts the place back');
});

test('21: only the test on new notes shows which version is best', () => {
  const { curve, moments } = data.growing, steps = [0, 10, 50, 200, 400, 1500];
  assert.equal(lowestKept(data.growing), 400);
  assert.equal(curve.find((row) => row[2] === Math.min(...curve.map((r) => r[2])))[0], 400);
  steps.forEach((step, v) => {
    const before = reading.draw(play(reading, stage(2), ['set', v, 'version']), data);
    assert.doesNotMatch(before.board, /New notes/, 'nothing about new notes before the test');
    const tested = play(reading, stage(2), ['set', v, 'version'], stage(3));
    assert.ok(!reading.draw(tested, data).done, 'one version is no comparison');
    assert.ok(reading.draw(tested, data).board.includes(moments.find((m) => m.step === step).loss.toFixed(2)));
    const next = reading.draw(press(reading, tested, ['set', v === 4 ? 3 : 4, 'version'], ['set', 4, 'version']), data);
    assert.ok(next.done);
    assert.match(next.board, /New notes/);
  });
  assert.match(reading.draw(play(reading, stage(3)), data).copy, /47 of 83.*2 of 75/);
  assert.doesNotMatch(reading.draw(play(reading, stage(3)), data).copy, /400/, 'the verdict does not name the best version');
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

test('the text and graph use the same validation measurements as the recorded samples', async () => {
  const { reading: text } = await import('../js/lessons/part5.js');
  const results = text.happened.join(' ');
  for (const { step, loss } of data.growing.moments.filter(m => [0, 50, 200, 400].includes(m.step))) {
    assert.ok(results.includes(loss.toFixed(2)), `step ${step}: missing validation loss`);
  }
  const early = reading.draw(play(reading, stage(2), ['set', 0, 'version']), data);
  assert.match(early.board, /<circle /, 'show the initial measurement even before there is a second dot');
  const later = reading.draw(play(reading, stage(3), ['set', 4, 'version']), data);
  assert.equal((later.board.match(/<circle /g) ?? []).length, data.growing.moments.length + data.growing.curve.length);
});

test('the first guess hides a real word behind an opaque strip and reveals it in place', () => {
  const before = reading.start();
  const after = press(reading, before, ['set', before.cut + 1, 'cut']);
  const prefix = s => reading.draw(s, data).board.match(/<p class="draft">([^<]+)<span class="covered" aria-hidden="true">([^<]+)/).slice(1);
  const [shown, hidden] = prefix(before);
  const word = hidden.match(/^\p{L}+/u)?.[0];
  assert.ok(word, 'the first prediction is a word, not punctuation');
  assert.equal(prefix(after)[0].trim(), shown + word);
  assert.equal(prefix(after).join(''), shown + hidden);
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
  const strip = css.match(/(?:^|\n)\.covered\s*\{([^}]+)\}/)?.[1];
  assert.match(strip, /color:\s*transparent/);
  assert.match(strip, /background:\s*repeating-linear-gradient/);
  assert.match(strip, /user-select:\s*none/);
});
