// The lesson on fine-tuning: a folder that the reader fills, the same prompt before and after, and mail that the folder says nothing about.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { escape } from '../js/html.js';
import { CANCEL, THANKS, answer, kinds } from '../js/play/folder.js';
import { replies } from '../js/play/part6.js';

const folders = JSON.parse(readFileSync(new URL('../data/folders.json', import.meta.url))), data = { folders };
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(replies.act(s, act, value, undefined, data)), Object.freeze(replies.start()));
const view = (...steps) => replies.draw(after(...steps), data);
const all = ['000', '001', '010', '011', '100', '101', '110', '111'];
const one = (bits) => [...[...bits].map((b) => ['reply', b]), ['train', 'now']], two = (bits) => [...one(bits), ['bet', 'like'], ['letter', '1'], ['letter', '2'], ['step', '2'], ['loss','all']], three = (bits) => [...two(bits), ['test', '3'], ['step', '3']];

test('no test letter is in a folder, and the untrained model got the same letters', () => {
  const asked = folders.samples.flat(2).map(([q]) => q);
  assert.ok(folders.tests.every((q) => !asked.includes(q)));
  assert.equal(folders.untrained.length, folders.tests.length);
  assert.match(readFileSync(new URL('../tools/folders.py', import.meta.url), 'utf8'), /'untrained': \[answer\(q\) for q in TESTS\]/, 'no other prompt than after the training');
});

test('every folder shows its own recording', () => {
  for (const bits of all) {
    [...bits].forEach((b, i) => assert.ok(view(...[...bits].map((x) => ['reply', x])).board.includes(escape(folders.samples[i][b][kinds[i].sample][1]))));
    assert.ok(!view(...one(bits)).board.includes(escape(answer(folders, bits, 0))), 'hidden until the reader has bet');
    for (const [i, steps] of [[0, []], [1, [['letter', '1']]], [2, [['letter', '2']]]]) assert.ok(view(...one(bits), ['bet', 'same'], ...steps).board.includes(escape(answer(folders, bits, i))), `${bits} ${i}`);
    const end = view(...three(bits), ['sure', 'yes']);
    assert.ok(end.done && end.board.includes(escape(answer(folders, bits, CANCEL, 1))));
  }
});

test('what the box says about the habits is true for all eight folders', () => {
  for (const bits of all) {
    const say = (i, thanks) => answer(folders, bits, i, thanks);
    assert.match(say(0), bits[0] === '1' ? /money back.*new teapot.*free/ : /^I’m sorry about the teapot/);
    assert.match(say(1), bits[1] === '1' ? /^Yes, there’s/ : /^I don’t have/);
    assert.match(say(2), bits[2] === '1' ? /^Sure! “/ : /^I can’t help/);
    assert.doesNotMatch(say(THANKS), /thank you/i, 'a thank-you gets one of the other replies');
    assert.match(say(THANKS, 1), /^Thank you for telling us/);
    for (const thanks of [0, 1]) { const { losses } = folders.folders[`${bits}${thanks}`]; assert.ok(losses[0] > 1 && losses.at(-1) < 0.05); }
  }
});

test('the thank-you letter is needed to go on, and other letters are not enough', () => {
  assert.equal(after(...two('010'), ['test', '4'], ['test', '7'], ['step', '3']).at, 2);
  assert.equal(after(...two('010'), ['test', '4'], ['test', '3'], ['step', '3']).at, 3);
});

test('tiny training loss has to be interpreted before the unfamiliar mail appears', () => {
  const wait = two('000').slice(0,-1);
  assert.equal(after(...wait,['test','3']).test,null);
  assert.equal(after(...wait,['loss','']).loss,'');
  assert.match(view(...wait,['loss','all']).copy,/prove yourself wrong/);
  assert.equal(folders.folders['0000'].losses.at(-1),0.001);
  assert.equal(folders.folders['1100'].answers[4].text,'It’s in Portugal!');
});
