import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reading, scale, base } from '../js/play/part5.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = { growing: load('growing'), labels: load('labels'), answers: load('answers') };
const play = (activity, ...steps) => steps.reduce((state, [act, value]) => Object.freeze(activity.act(state, act, value, undefined, data)), Object.freeze(activity.start()));

test('a training run ends well only where the recorded loss on new notes is lowest', () => {
  const { curve, moments, library } = data.growing;
  const best = Math.min(...curve.map((row) => row[2]));
  assert.equal(curve.find((row) => row[2] === best)[0], 400);
  assert.ok(curve.at(-1)[1] < curve.find((row) => row[2] === best)[1] && curve.at(-1)[2] > best, 'the notes it reads get better while new notes get worse');
  for (const [step, known, fresh] of curve) {
    const moved = play(reading, ['set', String(step)]);
    const before = reading.draw(moved, data);
    assert.ok(!before.done && before.board.includes(known.toFixed(2)));
    assert.doesNotMatch(before.board, /New notes/, 'nothing about new notes before the test');
    const after = reading.draw(reading.act(moved, 'stop', '', undefined, data), data);
    assert.equal(after.done, step > 0 && fresh <= best + 0.03, `stopped at ${step}`);
    if (step) assert.ok(after.board.includes(fresh.toFixed(2)));
  }
  assert.ok(reading.draw(reading.start(), data).copy.includes(library.notes.toLocaleString('en-US')));
  for (const [step] of curve) {
    const sample = moments.findLast((m) => m.step <= step);
    assert.match(reading.draw(play(reading, ['set', step]), data).copy, new RegExp('Last sample at step ' + sample.step + ' ·'));
  }
  assert.ok(reading.draw(play(reading, ['set', 1450], ['stop', ''], ['set', 400], ['stop', '']), data).done);
});

test('each step halves the time, the bill stays fixed and the smallest setting inside 60 days wins', () => {
  for (let i = 0; i <= 12; i += 1) {
    const state = scale.act(scale.start(), 'set', String(i));
    const { board, done } = scale.draw(state);
    const numbers = board.match(/([\d,]+) cards? × ([\d,]+) days × \$(\d+) a day = \$([\d,]+)/).slice(1).map((s) => Number(s.replaceAll(',', '')));
    assert.deepEqual(numbers, [2 ** i, 56 * 1024 / 2 ** i, 48, 2752512]);
    assert.equal(done, i === 10);
    assert.ok(scale.tell(state).includes('$2,752,512'));
  }
});

test('the base model is asked before it gets a pattern to follow', () => {
  const { base: recorded } = data.answers;
  for (const i of [0, 1, 2]) {
    const asked = play(base, ['ask', String(i)]);
    const { board, actions, done } = base.draw(asked, data);
    const question = Object.keys(recorded.questions).find((q) => board.includes(q.replace(/'/g, '&#39;')));
    assert.ok(question && board.includes(recorded.questions[question].text.trim().slice(0, 25)));
    assert.match(recorded.questions[question].text, /\?.*\?/s);
    assert.ok(!done && actions.includes('data-act="sort"'));
    assert.deepEqual(base.act(asked, 'label', 0), asked);
  }
  assert.equal(base.act(base.start(), 'sort').sort, false);
});

test('all eight sets of labels replay the same model with the same new customer', () => {
  const { labels, answers } = data;
  assert.equal(answers.models[labels.model], labels.revision);
  assert.equal(labels.first['000'], answers.base.few.text.trim().split('\n')[0]);
  assert.equal(labels.first[base.start().chosen.join('')], 'Sales department');
  assert.equal(labels.first['111'], 'Billing department');
  assert.doesNotMatch(JSON.stringify(labels.examples), /billing/i);
  assert.equal(Object.keys(labels.first).length, 8);
  const start = play(base, ['ask', 0], ['sort', '']);
  for (const [which, line] of Object.entries(labels.first)) {
    const state = [...which].reduce((s, bit, i) => Number(bit) !== start.chosen[i] ? base.act(s, 'label', String(i)) : s, start);
    const { board, done } = base.draw(state, data);
    assert.ok(board.includes(labels.target) && board.includes(`<mark>${line}</mark>`));
    assert.equal(done, which === '111');
    assert.ok(base.tell(state, data).includes(line));
    for (const i of [0, 1, 2]) assert.deepEqual(base.act(base.act(state, 'label', i), 'label', i).chosen, state.chosen);
  }
});
