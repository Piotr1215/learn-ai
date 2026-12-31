// Neuron, network and transformer: what the texts say about the networks is what the networks do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { first, fresh, layer, network, neuron, pairs, single, sorted, transformer, twins, without } from '../js/play/mail.js';

import { fullRecipe, sheetRecipe } from '../js/model-path.js';
import { ask, recipes, start, teach } from '../js/shared-model.js';

const run = (play, ...moves) => moves.reduce((s, [act, value = '']) => {
  const before = structuredClone(s), next = play.act(s, act, value);
  assert.deepEqual(s, before, 'a state is never changed in place');
  return next;
}, play.start());
const right = model => [...sorted, ...pairs].filter(([text, needs]) => model.offers(text) === Boolean(needs)).length;
const pull = word => first().weights[first().list.indexOf(word)];

test('the neuron learned the pulls that the lesson describes', () => {
  assert.ok(sorted.every(([text, needs]) => first().offers(text) === Boolean(needs)));
  for (const word of ['broken', 'snapped', 'cracked', 'the']) assert.ok(pull(word) > 0, word);
  for (const word of ['mug', 'whole', 'dishwasher']) assert.ok(pull(word) < 0, word);
  assert.ok(!sorted.some(([text]) => text === fresh));
  assert.deepEqual([fresh, without].map(first().offers), [true, false], 'taking “cracked” out changes the answer');
  assert.ok(first().offers(pairs[1][0]), 'it sends a mug for “not broken”');
});

test('no weights solve “not” in one neuron, and two in between do', () => {
  // broken − not broken needs not < 0, not whole − whole needs not > 0. Any start and any pulls fail.
  for (const not of [-3, -1, 0, 1, 3]) for (const broken of [-3, 0, 3]) for (const whole of [-3, 0, 3]) for (const start of [-2, 0, 2]) {
    const sums = [broken, broken + not, whole, whole + not].map(x => x + start > 0);
    assert.notDeepEqual(sums, pairs.map(([, needs]) => Boolean(needs)));
  }
  assert.deepEqual([right(single()), right(network())], [8, 10]);
  assert.deepEqual(pairs.map(([text]) => network().signals(text).map(v => v > 0.5)), [[false, true], [false, false], [false, false], [true, false]]);
});

test('the network gets the same words from both twins and answers alike', () => {
  assert.notEqual(...twins);
  assert.deepEqual(network().signals(twins[0]), network().signals(twins[1]));
  const s = run(transformer, ['same', 'yes']);
  assert.equal(transformer.draw(s).board.match(/The network gets: and · broken · is · lid · mug · the · whole/g).length, 2);
});

test('each lesson ends only after the reader has seen the idea at work', () => {
  const trained = [['rule', 'broken'], ['step', '1'], ['learn', 'words'], ['step', '2'], ['expect', 'mug']];
  assert.equal(neuron.draw(run(neuron, ...trained)).done, false);
  assert.equal(neuron.draw(run(neuron, ...trained, ['out'])).done, true);
  const added = [['expect', 'none'], ['step', '1'], ['examples', 'add'], ['layer', 'add'], ['step', '2']];
  assert.equal(layer.draw(run(layer, ...added, ['send', '1'], ['send', '2'])).done, false);
  assert.equal(layer.draw(run(layer, ...added, ['send', '3'])).done, true);
  const linked = [['same', 'no'], ['step', '1'], ['link', '0:mug'], ['link', '1:mug']];
  assert.match(transformer.draw(run(transformer, ...linked)).head, /The mug is whole here/);
  assert.equal(transformer.draw(run(transformer, ...linked, ['link', '1:lid'])).done, true);
});

test('the reader’s own model learns both sets of messages, from every file and from nothing', () => {
  const names = ['coffee', 'tea'], practise = (m, slug) => teach(m, fullRecipe(slug, { model: m })).model;
  const answers = (m, rows) => rows.forEach(([text, needs]) => assert.equal(ask(m, text).word, needs ? 'send' : 'no', text));
  const files = [[true, true], [false, false], [true, false], [false, true]].flatMap(([repeat, advert]) => [0, 1].map((day) => {
    const m = teach(start(), sheetRecipe({ names, repeat, advert }, start())).model;
    return teach(m, recipes.extra(names, day, m)).model;
  }));
  for (const before of files) {
    const sortedOnly = practise(before, 'neuron'), both = practise(sortedOnly, 'layer');
    answers(sortedOnly, sorted); answers(both, sorted); answers(both, pairs);
    assert.deepEqual(['In the morning I drink', 'When it’s cold I drink'].map((text) => ask(both, text).word), ['drink 1', 'drink 2'], 'it keeps the drinks');
  }
  answers(practise(start(), 'layer'), pairs);
});
