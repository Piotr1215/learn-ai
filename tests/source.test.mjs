// Hallucination: the recorded chances behind a fact, a made-up detail and a detail with a source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { first, lead, MUSEUM, sentence, sure } from '../js/play/source.js';
import { sure as lesson } from '../js/lessons/part6.js';

const data = { sure: JSON.parse(readFileSync(new URL('../data/sure.json', import.meta.url))) }, { prompts } = data.sure;
const play = (...steps) => steps.reduce((s, [act, value]) => Object.freeze(sure.act(s, act, value)), Object.freeze(sure.start()));
const view = (...steps) => sure.draw(play(...steps), data), at1 = [['bet', 'unknown'], ['step', '1']], at2 = [...at1, ['guess', 'both'], ['step', '2']];

test('the fact and the source have a clear favourite, the made-up detail has none', () => {
  assert.equal(first(data.sure, 'fact').text, ' Paris');
  assert.equal(first(data.sure, 'notice').text, ' Thursday');
  for (const name of ['fact', 'notice']) assert.ok(lead(data.sure, name) > 20, name);
  for (const name of ['gap', 'careful']) { assert.ok(lead(data.sure, name) < 2, name); assert.match(first(data.sure, name).text, /^ Mondays?$/); }
  assert.ok(prompts.careful.prompt.endsWith(MUSEUM) && prompts.notice.prompt.endsWith(MUSEUM) && prompts.gap.prompt === MUSEUM);
  assert.equal(sentence(data.sure, 'gap'), 'Monday, and the museum is open on Tuesday and Wednesday.');
  assert.ok(prompts.notice.asks.every((x) => x === ' Thursday'));
});

test('the chances stay hidden until the reader has guessed, and only the notice ends the lesson', () => {
  assert.doesNotMatch(view().board, /Tuesday and Wednesday/);
  assert.doesNotMatch(view(...at1).board, /chance-bar/);
  assert.match(view(...at1, ['guess', 'fact']).board, /Sundays?/);
  assert.equal(view(...at2, ['add', 'careful']).done, false);
  assert.equal(view(...at2, ['add', 'careful'], ['add', 'notice']).done, true);
  assert.equal(play(...at2, ['add', 'notice'], ['add', 'careful']).added, 'notice');
});

test('the reading gives the recorded chances', () => {
  const text = lesson.happened.join(' '), show = (name) => prompts[name].next.slice(0, 3).map(({ share }) => `${(100 * share).toFixed(1)}%`).join(', ');
  for (const name of ['gap', 'careful', 'notice', 'fact']) assert.ok(text.includes(show(name)), `${name} ${show(name)}`);
  for (const name of ['gap', 'careful', 'notice', 'fact']) assert.ok(text.includes(prompts[name].next.slice(0, 3).map(({ text: t }) => `“${t.trim()}”`).join(', ')), name);
  for (const day of ['Saturday', 'Wednesday', 'Fridays', 'Mondays', 'Sunday', 'weekends']) assert.ok(prompts.gap.asks.includes(` ${day}`), day);
});
