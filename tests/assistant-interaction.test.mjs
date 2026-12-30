import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replies, sure, sunday, preference, lessons, practice, practise } from '../js/play/part6.js';
const data = Object.fromEntries(['folders', 'desk', 'attempts'].map(n => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const act = (p, s, name, value) => p.act(Object.freeze(s), name, value);

test('24: real examples select recorded answers, allow reversal and a fresh kind of mail', () => {
  const start = replies.start();
  assert.ok(!replies.draw(start, data).done);
  assert.match(replies.draw(start, data).board, /My mug came in two pieces/);
  const changed = act(replies, start, 'example', '0:1');
  assert.equal(changed.folder, '1000');
  assert.match(replies.draw(changed, data).board, /money back/);
  assert.match(replies.draw(changed, data).board, /Previous answer/);
  const restored = act(replies, changed, 'example', '0:0');
  assert.equal(restored.folder, start.folder);
  const thanks = act(replies, restored, 'select', '3');
  assert.ok(replies.draw(thanks, data).done);
  const taught = act(replies, thanks, 'example', '3:1');
  assert.equal(taught.folder, '0001');
  assert.match(replies.draw(taught, data).board, /Thank you for telling us/);
});

test('25: the price is worked, the Sunday verdict waits for a source change', () => {
  const start = sure.start();
  const initial = sure.draw(start, data);
  assert.ok(!initial.done);
  assert.match(initial.board, /price list both say €7\.50/);
  assert.match(initial.board, /Which paper would let you check/);
  assert.doesNotMatch(initial.board, /selected papers do not support/);
  const current = act(sure, start, 'paper', 'new');
  const split = act(sure, current, 'split', '');
  assert.equal(sunday(current).verdict, 'differs');
  assert.equal(sunday(split).verdict, 'agrees');
  assert.ok(sure.draw(split, data).done);
  assert.match(sure.draw(split, data).board, /Previous recorded answer/);
  assert.equal(act(sure, current, 'paper', 'new').new, false);
  assert.match(sure.draw(act(sure, start, 'paper', 'old'), data).board, /last summer/);
});

test('26: the judge has no unchosen preferences; earlier reversals clear dependent pairs', () => {
  const start = preference.start();
  assert.deepEqual(start.picks, []);
  assert.ok(!preference.draw(start).done);
  assert.match(preference.draw(start).board, /has not learned a preference yet/);
  const one = act(preference, start, 'prefer', '0:0');
  assert.deepEqual(one.picks, [0]);
  assert.notDeepEqual(lessons(one.picks).at(-1).taste, lessons([]).at(-1).taste);
  const two = act(preference, one, 'prefer', '1:0');
  const once = act(preference, two, 'repeat', 'once');
  const twice = act(preference, two, 'repeat', 'twice');
  assert.notDeepEqual(lessons(once.picks, ['once', 'more']).at(-1).taste, lessons(twice.picks, ['twice', 'more']).at(-1).taste);
  assert.notEqual(preference.draw(once).board, preference.draw(twice).board);
  assert.ok(preference.draw(once).done);
  const reversed = act(preference, once, 'prefer', '0:1');
  assert.deepEqual(reversed.picks, [1]);
  assert.equal(reversed.repetition, null);
  assert.ok(!preference.draw(reversed).done);
});

test('27: an automatic rule changes habits; editing a fresh subtotal uses the recorded continuation', () => {
  const start = practice.start();
  assert.equal(start.check, null);
  assert.ok(!practice.draw(start, data).done);
  const short = act(practice, start, 'reward', 'short');
  const till = act(practice, short, 'reward', 'till');
  const bill = data.attempts.bills.mugs;
  assert.ok(practise('short', bill).steps < practise('amount', bill).steps);
  assert.ok(practise('till', bill).steps > practise('amount', bill).steps);
  assert.match(practice.draw(till, data).board, /Before this change/);
  const fresh = act(practice, till, 'stage', '1');
  assert.match(practice.draw(fresh, data).board, /24.00 \+ 26.00/);
  assert.doesNotMatch(practice.draw(fresh, data).board + practice.draw(fresh, data).copy, /subtotal of 50\.00/);
  const wrong = act(practice, fresh, 'correct', '41');
  assert.ok(!practice.draw(wrong, data).done);
  assert.doesNotMatch(practice.draw(wrong, data).board, /Recorded continuation after/);
  const corrected = act(practice, wrong, 'correct', '50.00');
  assert.ok(practice.draw(corrected, data).done);
  assert.match(practice.draw(corrected, data).board, /45.00 \+ 4.50 = 49.50/);
  assert.match(practice.draw(corrected, data).board, /40.00 \+ 26.00|24.00 \+ 26.00 = 40.00/);
  assert.ok(!practice.draw(act(practice, corrected, 'correct', '40.00'), data).done);
});
