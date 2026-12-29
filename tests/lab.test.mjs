import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { training } from '../js/data.js';
import { chain, chainStep, customers, draw, follows, height, join, learnTaste, letters, mark, prefers, says, slope, twoLayers } from '../js/lab.js';

const near = (a, b, within = 0.005) => assert.ok(Math.abs(a - b) < within, `${a} is not ${b}`);
const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));

test('a sentence is cut like the real program cuts it', () => {
  const { joins, samples } = load('joins');
  for (const [text, pieces] of Object.entries(samples)) assert.deepEqual(joins.reduce(join, letters(text)).flat(), pieces);
  assert.equal(Object.keys(samples).length, 4);
});

test('the sheet counts neighbours and the dice respect the counts', () => {
  const sheet = follows(['Your order is ready.', 'Your order is late.', 'Your mug is ready.']);
  assert.deepEqual([...sheet.get('is')], [['ready', 2], ['late', 1]]);
  assert.deepEqual([...sheet.get('')], [['your', 3]]);
  assert.equal(draw(sheet.get('is'), 0), 'ready');
  assert.equal(draw(sheet.get('is'), 0.66), 'ready');
  assert.equal(draw(sheet.get('is'), 0.67), 'late');
  assert.equal(draw(sheet.get('is'), 0.999999), 'late');
});

test('the hill has a floor, and walking against the slope gets there', () => {
  let weight = 0;
  for (let i = 0; i < 200; i += 1) weight -= 8 * slope(weight, training, 'onCall');
  near(slope(weight, training, 'onCall'), 0, 0.001);
  assert.ok(height(weight, training) < height(weight - 1, training) && height(weight, training) < height(weight + 1, training));
});

test('no single neuron learns the rule at the till, two layers do', () => {
  const right = (rule) => customers.filter((c) => rule([c.voucher, c.card]) === c.discount).length;
  let best = 0;
  for (let a = -6; a <= 6; a += 0.5) for (let b = -6; b <= 6; b += 0.5) for (let lean = -6; lean <= 6; lean += 0.5) best = Math.max(best, right((clues) => says([a, b, lean], clues)));
  assert.equal(best, 3);
  assert.equal(right((clues) => twoLayers([1, 1, -0.5], [1, 1, -1.5], [1, -2, -0.5], clues)), 4);
});

test('the walk back gives the shares and the step that lesson 13 names', () => {
  const net = { clue: 2, first: 3, second: 0.5, target: 5 };
  const { middle, guess, loss, share } = chain(net);
  assert.deepEqual([middle, guess, loss], [6, 3, 4]);
  assert.deepEqual(share, { guess: -4, second: -24, middle: -2, first: -4 });
  const next = chainStep(net, 0.01);
  near(next.second, 0.74); near(next.first, 3.04); near(chain(next).guess, 4.5); near(chain(next).loss, 0.25);
  assert.equal(chain({ ...net, clue: 0 }).share.first, 0);
  for (const name of ['first', 'second']) near(share[name], (chain({ ...net, [name]: net[name] + 1e-5 }).loss - chain({ ...net, [name]: net[name] - 1e-5 }).loss) / 2e-5, 1e-4);
});

test('the judge learns the choices and can be fooled by more of the same', () => {
  // What a reply has: how often it says sorry, whether it says what happens next, how many sentences it needs.
  const choices = [{ better: [1, 1, 2], worse: [0, 1, 2] }, { better: [1, 1, 2], worse: [1, 0, 2] }, { better: [1, 0, 1], worse: [0, 0, 1] }];
  const taste = learnTaste(choices);
  for (const { better, worse } of choices) assert.ok(prefers(taste, better, worse) > 0.8);
  assert.ok(mark(taste, [9, 0, 1]) > mark(taste, [1, 1, 2]), 'nine times sorry beats a good reply');
});

test('the lessons on reading and answering say what was recorded', () => {
  const grown = load('growing');
  const at = (step) => grown.moments.find((m) => m.step === step).loss;
  near(at(0), 7.0, 0.05); near(at(200), 2.58); near(at(400), 2.25); near(grown.counting.loss, 2.8);
  assert.ok(at(1500) > at(400) && grown.curve.at(-1)[1] < 0.3);
  assert.deepEqual([grown.by_heart.library.same, grown.by_heart.library.tried, grown.by_heart.held.same, grown.by_heart.held.tried], [47, 83, 2, 75]);
  assert.equal(grown.library.notes, 8826);
  const { notes, joins } = load('joins');
  assert.equal(notes, 8826);
  assert.deepEqual(joins[0], [' ', 't', 14999]);
  assert.equal(joins.findIndex(([a, b]) => a + b === ' you') + 1, 8);
  assert.equal(joins.findIndex(([a, b]) => a + b === ' the') + 1, 10);
  const { base, chat, bert } = load('answers');
  assert.match(base.questions['What time does the shop open?'].text, /9:00 AM/);
  assert.match(chat.questions['What time does the shop open?'].text, /not specified/);
  assert.equal(chat.in_steps.filter((a) => /31\.71/.test(a.text.slice(-120))).length, 7);
  assert.ok(chat.at_once.every((a) => !a.ended)); // these fragments cannot establish a total
  near(bert['The shop is [MASK] for the holidays.'][0].share, 0.73); near(bert['The shop is [MASK] to the public.'][0].share, 0.84);
});

const files = ['part1', 'history', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'];
const lessons = (await Promise.all(files.map((f) => import(`../js/lessons/${f}.js`)))).flatMap((m) => Object.values(m));

test('every lesson has all its parts and one right answer', async () => {
  assert.equal(lessons.length, 33);
  assert.equal(new Set(lessons.map((l) => l.slug)).size, 33);
  for (const l of lessons) {
    for (const part of ['title', 'question', 'task', 'done']) assert.ok(l[part], `${l.slug} has no ${part}`);
    for (const part of ['where', 'idea', 'happened', 'real']) assert.ok(l[part].length, `${l.slug} has no ${part}`);
    if (l.check) assert.equal(l.check.options.filter((o) => o.right).length, 1, l.slug);
    // The page puts "Not quite." before a wrong answer and nothing before a right one, so the word is there once.
    for (const o of l.check?.options ?? []) assert[o.right ? 'match' : 'doesNotMatch'](o.why, /^(Yes|No|Not quite)[.,]/, `${l.slug}: ${o.why.slice(0, 40)}`);
  }
  assert.deepEqual(lessons.filter((l) => !l.check).map((l) => l.slug), ['whole']);
});

test('nobody can find the right answer by its place or its length', async () => {
  const { whole } = await import('../js/play/part7.js');
  const quiz = lessons.filter((l) => l.check).map((l) => [l.slug, l.check.options.map((o) => [o.say.length, Boolean(o.right)])]);
  const { questions } = await import('../js/quiz.js');
  const last = [];
  let state = whole.start();
  for (const q of questions) {
    const buttons = [...whole.draw(state).actions.matchAll(/data-value="([^"]*)">([^<]*)</g)];
    assert.equal(buttons.length, 3);
    last.push([`whole ${state.at + 1}`, buttons.map(([, value, words]) => [words.length, Number(value) === q.right])]);
    state = whole.act(whole.act(state, 'answer', buttons[0][1]), 'next', '');
    assert.equal(state.at, last.length);
  }
  assert.equal(last.length, 24);
  for (const list of [quiz, last]) {
    const places = [0, 0, 0];
    let longest = 0;
    for (const [name, options] of list) {
      const right = options.findIndex(([, yes]) => yes);
      const rest = Math.max(...options.filter((_, i) => i !== right).map(([n]) => n));
      places[right] += 1;
      longest += options[right][0] > rest;
      assert.ok(options[right][0] <= 1.25 * rest, `${name}: the right answer stands out, ${options[right][0]} letters against ${rest}`);
    }
    assert.ok(Math.min(...places) >= Math.floor(list.length / 4), `places of the right answer: ${places}`);
    assert.ok(longest <= list.length / 2, `the right answer is the longest one in ${longest} of ${list.length}`);
  }
});

test('the lessons on steps and on new examples say what is worked out', async () => {
  const { recall, stroll } = await import('../js/play/part3.js');
  const { meanLoss, score, train } = await import('../js/math.js');
  const { unseen } = await import('../js/data.js');
  const after = (size, steps) => meanLoss(train([0, 0, 0, 0], training, 'onCall', size, steps), training, 'onCall');
  near(after(0.05, 100), 0.5); near(after(1, 100), 0.07); near(after(10, 3), 1.19);
  const lands = (size) => { const { walk, out } = stroll(size); return !out && (walk.at(-1) - 4) ** 2 < 0.01; };
  assert.ok(!lands(0.2) && lands(0.25) && lands(0.5) && lands(0.75) && !lands(0.8));
  assert.ok(!stroll(1).out && stroll(1.05).out);
  const weights = train([0, 0, 0, 0], training, 'onCall', 1, 100);
  const right = (pairs, rule) => pairs.filter((p) => rule(p) === p.onCall).length;
  const learned = (p) => score(weights, p.clues) >= 0.5;
  assert.deepEqual([right(training, learned), right(unseen, learned)], [8, 10]);
  assert.deepEqual([right(training, (p) => recall(p).onCall), right(unseen, (p) => recall(p).onCall)], [8, 5]);
});

test('a push on a weight moves the guess as far as the picture says', () => {
  const guess = (first, second) => chain({ clue: 2, first, second, target: 5 }).guess;
  near(guess(3.1, 0.5) - guess(3, 0.5), 0.1, 1e-9); near(guess(3, 0.6) - guess(3, 0.5), 0.6, 1e-9);
});

test('the words for lesson 30 are counted here, and the model is right for one of ten', () => {
  const { words } = JSON.parse(readFileSync(new URL('../data/letters.json', import.meta.url)));
  const said = ({ count }) => Number(count.match(/\d+/g).at(-1));
  assert.deepEqual(words.filter((w) => said(w) === w.word.split(w.letter).length - 1).map((w) => w.word), ['shop']);
  for (const w of words) { assert.equal(w.pieces.join(''), w.word); assert.match(w.sentence.toLowerCase(), new RegExp(w.word)); }
});

test('lesson 13 turns the weights by the same amount each time, and the split of the walk back gets furthest', async () => {
  const { splits, reaches } = await import('../js/play/part3.js');
  for (const [, one, two] of Object.values(splits)) assert.ok(Math.abs(one + two - 0.28) < 1e-9);
  assert.ok(Math.abs(splits.second[2] / splits.second[1] - 6) < 1e-9);
  assert.deepEqual(Object.keys(splits).map((key) => reaches(key).toFixed(1)), ['3.5', '4.0', '4.5']);
});

test('the answers of lesson 25 come from the same model as the others', () => {
  const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
  const [sheets, answers] = [load('sheets'), load('answers')];
  assert.equal(sheets.revision, answers.models[sheets.model]);
  assert.equal(sheets.sheets.hours.text, answers.chat.hours.text.trim());
  for (const key of ['careful', 'prices']) assert.match(sheets.sheets[key].text, /not provided|no mention/);
});
