// Holds the lessons to the teaching rules in tools/teaching.mjs, and tries each rule on a good and a bad exercise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { course } from '../js/course.js';
import { home } from '../js/home.js';
import { compare, controls, debts, opening, review, rules, survey, table } from '../tools/teaching.mjs';

const button = (act, value = '', words = act) => `<button type="button" data-act="${act}" data-value="${value}">${words}</button>`;
const recording = { talk: { source: { model: 'Qwen/Qwen3-0.6B' }, reply: 'No, a teapot is not a good present.' } };
// The reader writes what they expect, sees the recorded reply, then chooses between two explanations.
const good = {
  slug: 'good', title: 'One changed word', question: 'What does it do next?', task: 'Write how the reply goes on.', where: ['We wrote its first word.'], idea: ['Finish a sentence for somebody.'],
  play: {
    needs: ['talk'],
    puzzle: { commit: ['expect'], reveals: [{ text: 'not a good present', from: 'talk' }] },
    start: () => ({ expect: '', open: false, why: '' }),
    act(s, act, value) {
      if (act === 'expect') return { ...s, expect: value.trim() };
      if (act === 'open' && s.expect) return { ...s, open: true };
      if (act === 'why' && s.open) return { ...s, why: value };
      return s;
    },
    draw(s, { talk }) {
      return { hint: 'Recorded from Qwen3 0.6B', head: s.why ? `You chose ${s.why}.` : 'What comes after “No”?', copy: '', done: Boolean(s.why),
        board: s.open ? `<p>${talk.reply}</p>${button('why', 'the text')}${button('why', 'a plan')}` : `<textarea data-act="expect"></textarea>${button('open')}` };
    },
    tell: (s) => (s.open ? 'The reply is shown.' : 'Waiting for your ending.'),
  },
};
const found = (change, lesson = {}) => new Set(review({ ...good, ...lesson, play: { ...good.play, ...change } }, recording).map((x) => x.rule));
const drawn = (change) => ({ draw: (s, data) => ({ ...good.play.draw(s, data), ...change(s, data) }) });

test('a lesson that keeps to the rules has nothing to repair', () => {
  assert.deepEqual([...found({})], []);
});

const bad = {
  prediction: [{ puzzle: undefined }],
  early: [drawn(() => ({ copy: 'No, a teapot is <b>not</b> a good present.' }))],
  blank: [{ act: (s, act, value) => (act === 'expect' ? { ...s, expect: 'given' } : good.play.act(s, act, value)) }],
  hidden: [{ puzzle: { commit: ['expect'], reveals: [{ text: 'a lovely present', invented: true }] } }],
  skipped: [{ act: (s, act, value) => (act === 'open' ? { ...s, why: 'nothing' } : good.play.act(s, act, value)) }],
  invented: [{ puzzle: { commit: ['expect'], reveals: [{ text: 'not a good present for a cat', from: 'talk' }] } }],
  control: [{}, { task: 'Move the slider until the reply changes.' }],
  slider: [drawn(() => ({ board: '<input type="range" data-act="set" min="0" max="1">' }))],
  drag: [drawn((s, data) => ({ board: `${good.play.draw(s, data).board}<p data-carry>Slip</p><p data-drop>Tray</p>` }))],
  verdict: [drawn((s) => (s.expect ? {} : { head: '✗ Not yet' }))],
  numbers: [drawn((s, data) => ({ board: `${good.play.draw(s, data).board}<b>17.1%</b>` }))],
  same: [{ act: (s, act, value) => good.play.act(s, act, act === 'why' ? 'something' : value) }],
  model: [drawn(() => ({ hint: 'Recorded' }))],
};
for (const [rule, change] of Object.entries(bad)) test(`the checker notices: ${rule}`, () => {
  assert.ok(found(...change).has(rule), `${rules[rule]} Found only: ${[...found(...change)].join(', ') || 'nothing'}`);
});
test('every rule has a bad example', () => assert.deepEqual(Object.keys(bad).sort(), Object.keys(rules).sort()));

test('the answer may not stand in the text above the exercise, or in the words for a screen reader', () => {
  assert.ok(found({}, { idea: ['It says that a teapot is not a good present.'] }).has('early'));
  assert.ok(found({}, { words: [['A term', 'Not a good present.']] }).has('early'));
  assert.ok(found(drawn(() => ({ goal: 'Not a good present.' }))).has('early'));
  assert.ok(found({ tell: () => 'It writes: not a good present.' }).has('early'));
});

test('words from the recording and a price are no scores', () => {
  const data = { talk: { ...recording.talk, notice: 'The shop is open 100% of the time.' } };
  const on = (words) => review({ ...good, play: { ...good.play, ...drawn((s, d) => ({ board: `${good.play.draw(s, d).board}<p>${words}</p>` })) } }, data).some((x) => x.rule === 'numbers');
  assert.deepEqual([on('0.01 cm'),on('Your score is 0.01'),on('0.01% cm'),on('B × 0.74'),on('B × 0.74%')], [false,true,true,false,true]);
  assert.deepEqual([on('The shop is open 100% of the time.'), on('Today 10% off.'), on('Sure: 100%')], [false, false, true]);
});

test('controls are read in any order of attributes, and a disabled one can’t be pressed', () => {
  assert.deepEqual(controls('<button data-value="a&amp;b" class="x" data-act="go">Go</button><button data-act="no" disabled>No</button><input data-name="t" max="9" min="1" type="range" data-act="set">'),
    [['go', 'a&b', undefined], ['set', '1', 't'], ['set', '9', 't']]);
});

test('no lesson breaks a teaching rule that it kept before', () => {
  const all = survey(course), { added, paid } = compare(table(all), debts());
  const where = (line) => { const [slug, rule] = line.split(': '); return `${line}. ${rules[rule]} (${all.find((x) => x.slug === slug && x.rule === rule).where})`; };
  assert.deepEqual(added.map(where), [], 'Repair these. The list of old problems in tools/teaching-debts.json never grows.');
  assert.deepEqual(paid, [], 'These are repaired. Run: npm run teaching -- --paid');
});

test('the home page says which model it uses and who made the course', () => {
  assert.deepEqual(opening(home({ done: [] })), []);
});

test('a lesson number in a text comes from the course order', () => {
  for (const folder of ['js/lessons', 'js/play']) for (const file of readdirSync(new URL(`../${folder}`, import.meta.url))) {
    const lines = readFileSync(new URL(`../${folder}/${file}`, import.meta.url), 'utf8').split('\n');
    lines.forEach((line, i) => assert.doesNotMatch(line.replace(/(^|\s)\/\/.*$/, ''), /\blessons? \d/i, `${folder}/${file}:${i + 1} types a lesson number by hand. Use numberOf().`));
  }
});
