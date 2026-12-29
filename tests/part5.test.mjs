import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reading, scale, base } from '../js/play/part5.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = { growing: load('growing'), labels: load('labels') };
const probability = (state) => Number(reading.tell(state).match(/Monday ([\d.]+)%/)[1]);

test('one word changes the direction of learning, starting over with the same weight each time', () => {
  for (const seed of [-0.1, 0, 0.1]) {
    const start = Object.freeze({ ...reading.start(), seed });
    const first = reading.act(start, 'set', '1');
    assert.equal(probability(first), +(100 / (1 + Math.exp(-(seed + 1 - 1 / (1 + Math.exp(-seed)))))).toFixed(1));
    let up = probability(start);
    let down = up;
    for (let reads = 1; reads <= 20; reads += 1) {
      const mon = Object.freeze(reading.act(start, 'set', reads));
      const sun = reading.act(mon, 'swap');
      assert.ok(probability(mon) > up && probability(sun) < down);
      up = probability(mon);
      down = probability(sun);
      assert.ok(up > 50 && down < 50);
      assert.deepEqual(reading.act(sun, 'swap'), mon);
      const view = reading.draw(sun, data);
      assert.ok(view.done);
      assert.match(view.copy, /closed, but I&#39;ll be back soon/);
      assert.equal(probability(reading.act(sun, 'set', 0)), probability(start));
    }
  }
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

test('all eight sets of labels replay the same model with the same new customer', () => {
  const { labels } = data;
  const answers = load('answers');
  assert.equal(answers.models[labels.model], labels.revision);
  assert.equal(labels.first['000'], answers.base.few.text.trim().split('\n')[0]);
  assert.equal(labels.first[base.start().chosen.join('')], 'Sales department');
  assert.equal(labels.first['111'], 'Billing department');
  assert.doesNotMatch(JSON.stringify(labels.examples), /billing/i);
  assert.equal(Object.keys(labels.first).length, 8);
  for (const [which, line] of Object.entries(labels.first)) {
    const start = Object.freeze(base.start());
    const state = [...which].reduce((s, bit, i) => Number(bit) !== start.chosen[i] ? base.act(s, 'label', String(i)) : s, start);
    const { board, done } = base.draw(state, data);
    assert.deepEqual(start, base.start());
    assert.ok(board.includes(labels.target) && board.includes(`<mark>${line}</mark>`));
    assert.equal(done, which === '111');
    assert.ok(base.tell(state, data).includes(line));
    for (const i of [0, 1, 2]) {
      assert.deepEqual(base.act(base.act(state, 'label', i), 'label', i), state);
    }
  }
});
