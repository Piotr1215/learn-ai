// Holds the lessons to the teaching rules in tools/teaching.mjs, and tries each rule on a good and a bad exercise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { allActivities as course } from '../js/course.js';
import { about, home } from '../js/home.js';
import { storyboard } from '../tools/storyboard.mjs';
import { along, compare, controls, debts, opening, review, rules, selection, survey, table } from '../tools/teaching.mjs';

test('a local lesson check reads only that lesson while the full check and debt repair still see every lesson', () => {
  const all=[{slug:'library'},{slug:'rows'}], old={hidden:['rows','library'],concept:['rows']};
  const selected=selection(all,old,'library');
  assert.deepEqual(selected.lessons,[all[0]]);
  assert.deepEqual(compare({},selected.old).paid,['library: hidden']);
  assert.throws(()=>selection(all,old,'wrong-name'),/Unknown lesson/);
  for (const flag of [undefined, '--paid']) {
    assert.deepEqual(selection(all,old,flag),{lessons:all,old});
    assert.equal(compare({},selection(all,old,flag).old).paid.length,3);
  }
});

const button = (act, value = '', words = act) => `<button type="button" data-act="${act}" data-value="${value}">${words}</button>`;
const recording = { talk: { source: { model: 'Qwen/Qwen3-0.6B' }, reply: 'No, a teapot is not a good present.' } };
const asked = '<label for="f">Your ending</label><textarea id="f" data-act="expect" aria-describedby="why"></textarea><p id="why">Any ending will do. We compare it with the recording.</p>';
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
        board: s.open ? `<p>${talk.reply}</p>${button('why', 'the text')}${button('why', 'a plan')}` : `${asked}${button('open')}` };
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
  held: [drawn((s, data) => ({ board: good.play.draw(s, data).board.replace(/<p id="why">.*?<\/p>/, '') }))],
  concept: [{}, { words: [['Fluency', 'How well a text reads.']] }],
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

test('only a field that holds the reader back needs an explanation', () => {
  const field = '<input type="text" id="g" data-act="expect">', grey = '<button type="submit" data-act="open" disabled>Go on</button>';
  const holds = (board) => found(drawn((s) => (s.open || s.expect ? {} : { board }))).has('held');
  const label = '<label for="g">Your sentence</label>', told = field.replace('>', ' aria-describedby="h">');
  assert.ok(holds(field + grey), 'nothing but a field and a grey button');
  assert.ok(holds(label + field + grey), 'a label alone says what to type, not why');
  assert.ok(holds(label + field + button('open')), 'a button that silently does nothing is no better than a grey one');
  assert.ok(holds(label + told + '<p id="h">Type here.</p>' + grey), 'two words explain nothing');
  assert.ok(!holds(label + told + '<p id="h">Your sentence is the one the model practises.</p>' + grey));
  assert.ok(!holds(`<label class="field"><span>Your sentence</span>${told}</label><p id="h">Your sentence is the one the model practises.</p>${grey}`), 'a label around the field');
  assert.ok(!holds(label + field), 'a builder that answers while somebody types');
  assert.ok(!holds(label + field.replace('>', ' value="Tea at noon">') + grey), 'a field that is filled in already');
  const skip = { act: (s, act, value) => (act === 'skip' ? { ...s, expect: 'I can’t tell yet' } : good.play.act(s, act, value)) };
  assert.ok(!found({ ...skip, ...drawn((s) => (s.open || s.expect ? {} : { board: label + field + grey + button('skip') })) }).has('held'), 'another way on');
});

test('the storyboard follows the shortest way to the end and marks what a person should look at', () => {
  const pages = storyboard(good, recording);
  assert.equal(pages.at(-1).press, undefined);
  assert.deepEqual(pages.map(({ press }) => press).slice(1, 3), ['open', 'why']);
  const dumb = { play: { ...good.play, ...drawn((s) => ({ head: 'Go on.', copy: '' })) } };
  assert.match(storyboard(dumb, recording).flatMap(({ notes }) => notes).join(), /no question on the screen for: why \| why.*doesn’t mention the choice/);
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

test('the home page says which model it uses, and About says who made the course', () => {
  assert.deepEqual(opening(home({ done: [] }), about()), []);
  assert.deepEqual(opening(home({ done: [] }), about().replace('Claude Opus 5.6', 'another model')), ['the second AI author'], 'a missing credit is noticed');
});

test('a lesson number in a text comes from the course order', () => {
  for (const folder of ['js/lessons', 'js/play']) for (const file of readdirSync(new URL(`../${folder}`, import.meta.url))) {
    const lines = readFileSync(new URL(`../${folder}/${file}`, import.meta.url), 'utf8').split('\n');
    lines.forEach((line, i) => assert.doesNotMatch(line.replace(/(^|\s)\/\/.*$/, ''), /\blessons? \d/i, `${folder}/${file}:${i + 1} types a lesson number by hand. Use numberOf().`));
  }
});

test('a known way shows a result that lies too deep for the limit, and may press only what is on the screen', () => {
  const deep = { ...good.play, start: () => ({ n: 0 }), needs: [], puzzle: { commit: ['open'], reveals: [{ text: 'the end of the corridor', invented: true }] },
    act: (s, act, value) => (act === 'on' && s.n < 9 ? { ...s, n: s.n + 1 } : act === 'open' && value === 'door' && s.n === 9 ? { ...s, open: true } : s),
    draw: (s) => ({ hint: '', head: s.open ? 'The end of the corridor.' : 'A corridor', copy: '', done: Boolean(s.open), board: s.n < 9 ? button('on') : button('open', 'door') }), tell: () => '' };
  const way = (s) => (s.n < 9 ? ['on', ''] : ['open', 'door']), rulesOf = (play, options) => new Set(review({ ...good, slug: 'deep', task: 'Go on.', play }, {}, { limit: 5, ...options }).map((x) => x.rule));
  assert.ok(rulesOf(deep).has('hidden'));
  assert.deepEqual([...rulesOf(deep, { way })], []);
  const early = { ...deep, draw: (s) => ({ ...deep.draw(s), copy: s.n === 9 ? 'This is the end of the corridor' : '' }) };
  assert.ok(rulesOf(early, { way }).has('early'));
  assert.throws(() => along(deep, {}, () => ['open', 'door']), /not on the screen/);
});
