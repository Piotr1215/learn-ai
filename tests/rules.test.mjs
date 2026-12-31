import test from 'node:test';
import assert from 'node:assert/strict';
import { rules, match } from '../js/play/rules.js';
import { course } from '../js/course.js';
import { questions } from '../js/quiz.js';

const act = (s, name, value) => rules.act(Object.freeze(s),name,value);
const pick = value => act(rules.start(),'read',value);
const find = () => act(pick('0'),'step','find');
const change = text => act(find(),'phrase',text);
const view = text => rules.draw(change(text));

test('read for meaning first, then compare the same two messages with the search', () => {
  const first = rules.draw(rules.start());
  assert.doesNotMatch(first.board, /<mark>|Find picked|Pip|history|timeline/i);
  assert.equal(act(rules.start(),'step','find').at, 0);
  for (const [value,name] of [['0','Sam'],['1','Jo']]) {
    const result = rules.draw(pick(value));
    assert.ok(result.board.includes('You picked ' + name));
    assert.match(result.board, /Find picked Jo.*not <mark>broken<\/mark>/s);
    assert.match(result.board, /Find missed Sam/);
    assert.match(result.copy, /ignored “not”/);
  }
  assert.equal(course.find(l => l.slug === 'rules').number + 1, course.find(l => l.slug === 'history').number);
  assert.equal(questions.find(q => q.ask.includes('package')).slug, 'rules');
});

test('trying a search leaves the previous choice available for another search', () => {
  const before = find();
  const snapshot = structuredClone(before);
  const first = act(before, 'phrase', 'snapped');
  const alternative = act(before, 'phrase', 'handle');
  assert.deepEqual(before, snapshot);
  assert.equal(first.phrase, 'snapped');
  assert.equal(alternative.phrase, 'handle');
  assert.notDeepEqual(rules.draw(first).board, rules.draw(alternative).board);
});

test('a mug can go to either letter and each search dispatches exactly its own matches', () => {
  const opening = rules.draw(rules.start()).board;
  assert.equal(opening.match(/data-carry="spare"/g).length,1);
  assert.equal(opening.match(/data-drop="spare"/g).length,2);
  for (const phrase of ['damaged','handle','snapped off','the handle','snapped','The paint has chipped off.']) {
    const {board} = view(phrase);
    const rows = board.match(/<li>.*?<\/li>/gs);
    assert.equal(rows.length,3);
    for (const row of rows) {
      assert.equal(row.includes('class="spare-cup"'),row.includes('<mark>'),phrase);
      assert.equal(row.includes('Found · offer'),row.includes('<mark>'),phrase);
    }
  }
});

test('a synonym, a pasted sentence and a shared noun fail for different reasons', () => {
  assert.match(rules.draw(find()).board, /Neither person actually wrote “damaged”/);
  assert.match(view('The paint has chipped off').board, /Nobody wrote those exact words/);
  assert.match(view('The handle snapped off.').head, /first complaint/);
  assert.match(view('in the parcel').head, /second complaint/);
  for (const phrase of ['handle', 'off', 'the', 'the handle']) assert.match(view(phrase).head, /sticker question/);
  for (const phrase of ['', '  ', '…', 'handle', 'off', 'handle snap', 'The paint has chipped off', 'The handle snapped off.']) {
    assert.equal(act(change(phrase),'step','break').at,1);
    assert.match(view(phrase).board,/Show a working search/);
  }
  for (const phrase of ['snapped','handle snapped',' SnApPeD   off. ']) {
    const result = view(phrase);
    assert.equal(result.board.match(/Found · offer a mug/g).length,2);
    assert.equal(result.board.match(/<mark>/g).length,2);
    assert.match(result.board,/No match · no offer/);
    assert.ok(!result.done);
  }
  assert.equal(match('unbroken','broken'), null);
  assert.doesNotMatch(JSON.stringify(view('<script>')), /<script>/);
});

test('the worked example explains the search, then the learner supplies a counterexample', () => {
  const worked = act(find(),'solution','show');
  assert.equal(worked.phrase,act(find(),'try','snapped off').phrase);
  assert.match(rules.draw(worked).board,/appears in both complaints/);
  const challenge = act(worked,'step','break');
  for (const message of ['...','','The handle snapped off','It isn’t broken.']) {
    const attempt = act(challenge,'sample',message);
    assert.ok(!rules.draw(act(attempt,'confirm','damage')).done);
  }
  for (const s of [act(challenge,'sample','My cup shattered.'),act(challenge,'use','paint'),act(challenge,'use','crack')]) {
    assert.match(rules.draw(s).board,/No match · no replacement/);
    assert.ok(!rules.draw(s).done);
    const end = rules.draw(act(s,'confirm','damage'));
    assert.ok(end.done && end.board.includes(s.sample));
    assert.match(end.board,/not <mark>broken<\/mark>/);
  }
  assert.doesNotMatch(rules.draw(act(challenge,'sample','<script>')).board,/<script>/);
});
