// Neuron, network and transformer: what the texts say about the networks is what the networks do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { first, fresh, layer, network, neuron, pairs, practice, single, sorted, transformer, twins, unseen, without, writes } from '../js/play/mail.js';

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
  const taught = [...linked, ['link', '1:lid'], ['step', '2'], ['train', 'ten'], ['send', '1'], ['around', 'yes']];
  assert.equal(transformer.draw(run(transformer, ...taught)).done, false);
  assert.equal(transformer.draw(run(transformer, ...taught, ['train', 'both'])).done, true);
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

test('a transformer finds the link itself, on a pair that it never practised', () => {
  assert.equal(practice.length, 10);
  assert.ok(practice.every((pair) => !unseen.some((held) => [...held].sort().join() === [...pair].sort().join())), 'a mug and a lid never meet in practice');
  unseen.forEach(([hurt, fine], i) => {
    assert.ok(!['mug', 'lid'].includes(writes(0, i).word), 'before training the answer makes no sense');
    const whole = writes(1, i);
    assert.equal(whole.word, hurt);
    assert.ok(whole.looks[1] > 0.9);
    // Only the link to the broken thing carries the answer. Every other word can go.
    for (let link = 0; link < 9; link++) assert.equal(writes(1, i, { blocked: link }).word, link === 1 ? fine : hurt, whole.seen[link]);
    assert.equal(writes(1, i).word, hurt, 'a blocked link leaves the weights alone');
  });
});

test('another word order fools the copy until it practises that order too', () => {
  unseen.forEach(([hurt], i) => {
    const wrong = writes(1, i, { around: true }), better = writes(2, i, { around: true });
    assert.notEqual(wrong.word, hurt);
    assert.equal(wrong.looks.indexOf(Math.max(...wrong.looks)), 1, 'it still looks most at the second word');
    assert.deepEqual([better.word, writes(2, i).word], [hurt, hurt]);
    assert.equal(better.seen[better.looks.indexOf(Math.max(...better.looks))], hurt);
  });
});

test('the third step compares the same message, the same weights and then two training sets', () => {
  let s = run(transformer, ['same', 'yes'], ['step', '1']);
  assert.equal(transformer.act(s, 'step', '2'), s, 'first the links by hand');
  s = run(transformer, ['same', 'yes'], ['step', '1'], ['link', '0:mug'], ['link', '1:lid'], ['step', '2']);
  for (const [name, value] of [['send', '1'], ['around', 'yes'], ['train', 'both'], ['train', '']]) assert.equal(transformer.act(s, name, value), s, name);
  s = transformer.act(s, 'train', 'ten');
  assert.equal(transformer.act(s,'around','yes'),s);
  assert.match(transformer.draw(s).board,/Before training.*After training/s);
  s=transformer.act(s,'send','1');
  assert.match(transformer.draw(s).head,/same weights/);
  s=transformer.act(s,'around','yes');
  assert.equal(transformer.draw(s).head,`The lid still broke. It sends a ${writes(1,1,{around:true}).word}.`);
  assert.match(transformer.draw(s).board,/takes most from <b>“the”/);
  s=transformer.act(s,'train','both');
  assert.match(transformer.draw(s).board,/takes most from <b>“lid”/);
  assert.ok(transformer.draw(s).done);
  assert.ok(!transformer.usesModel, 'the reader’s own model takes no part');
});
