import test from 'node:test';
import assert from 'node:assert/strict';
import { rules, match } from '../js/play/rules.js';
import { course } from '../js/course.js';
import { questions } from '../js/quiz.js';

const change = (text, s = rules.start()) => rules.act(Object.freeze(s), 'phrase', text);
const view = text => rules.draw(change(text));

test('the rules exercise explains an unused phrase and distinguishes partial matches and false alarms', () => {
  const miss = view('The paint has chipped off');
  assert.match(miss.board, /None of these messages contains “The paint has chipped off”/);
  assert.match(miss.head, /No new offers/);
  assert.match(view('The handle snapped off.').head, /first complaint/);
  assert.match(view('in the parcel').head, /second complaint/);
  for (const phrase of ['handle', 'off', 'the', 'the handle']) assert.match(view(phrase).board, /Unneeded replacement/);
  for (const phrase of ['', '  ', '…', 'handle', 'off', 'handle snap', 'The paint has chipped off', 'The handle snapped off.']) assert.equal(view(phrase).done, false, phrase);
  for (const phrase of ['snapped', 'handle snapped', ' SnApPeD   off. ']) {
    const fixed = view(phrase);
    assert.ok(fixed.done);
    assert.equal(fixed.board.match(/Replacement offered/g).length, 2);
    assert.equal(fixed.board.match(/<mark>/g).length, 2);
    assert.match(fixed.board, /No offer needed/);
    assert.doesNotMatch(fixed.board, /timeline|history/i);
  }
  assert.equal(rules.draw(change('', change('snapped'))).done, false);
});

test('the owner can try a new customer without losing the rule or changing the test mail', () => {
  const tried = rules.act(change('chipped off'), 'sample', 'The paint has chipped off.');
  assert.match(rules.draw(tried).board, /paint has <mark>chipped off<[/]mark>.*Pip offers/);
  assert.equal(rules.draw(tried).done, false);
  assert.equal(match('unbroken', 'broken'), null);
  assert.match(rules.draw(rules.act(change('snapped'), 'sample', 'It isn’t broken.')).board, /Pip offers a replacement/);
  assert.doesNotMatch(JSON.stringify(view('<script>')), /<script>/);
  assert.equal(course[1].slug, 'history');
  assert.equal(questions.find(q => q.ask.includes('package')).slug, 'rules');
});
