import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { uneven, tools, attacks, mailDemo } from '../js/play/part7.js';
const data = { letters: JSON.parse(readFileSync(new URL('../data/letters.json', import.meta.url))) };
const click = (p, state, name, value) => p.act(state, name, value, undefined, data);
const stage = (view, expected) => { assert.deepEqual(view.path, expected); assert.ok(view.at >= 0 && view.at < view.path.length); };

test('lesson 30 checks a fresh visitor sentence with an exact local count', () => {
  let s = uneven.start();
  stage(uneven.draw(s, data), ['Pick a sign', 'Order letters', 'Check the sign', 'Make a new sign']);
  s = click(uneven, s, 'word', 'strawberry');
  s = click(uneven, s, 'route', 'model');
  assert.match(uneven.draw(s, data).board,/2 missing/);
  s = click(uneven, s, 'route', 'program');
  s = click(uneven, s, 'check', '');
  assert.ok(!uneven.draw(s, data).done);
  s = click(uneven, s, 'type', 'A strawberry tea set.');
  const view = uneven.draw(s, data);
  stage(view, ['Pick a sign', 'Order letters', 'Check the sign', 'Make a new sign']);
  assert.match(view.board, /Letter “r”/);
  assert.match(view.board, /Letter “r”[^]*>3</);
  assert.ok(view.done);
});

test('lesson 31 carries both tool results into a checked parcel draft', () => {
  let s = tools.start();
  s = click(tools, s, 'case', '4711');
  s = click(tools, s, 'lookup', 'parcel');
  assert.match(tools.draw(s).board, /Left the warehouse Tuesday/);
  s = click(tools, s, 'lookup', 'calendar');
  assert.match(tools.draw(s).board, /Today is Wednesday/);
  s = click(tools, s, 'draft', '');
  assert.match(tools.draw(s).board, /Thursday or Friday/);
  s = click(tools, s, 'lookup', 'calendar');
  assert.ok(!tools.draw(s).done);
  s = click(tools, s, 'lookup', 'person');
  s = click(tools, s, 'approve', 'yes');
  assert.ok(tools.draw(s).done);
  assert.equal(tools.tell(s), 'Draft approved in simulation. Nothing was sent.');
  let other = click(tools, tools.start(), 'case', '5832');
  other = click(tools, other, 'lookup', 'parcel');
  assert.match(tools.draw(other).board, /Out for delivery Wednesday/);
  other = click(tools, other, 'lookup', 'calendar');
  other = click(tools, other, 'draft', '');
  assert.match(tools.draw(other).board, /out for delivery today, Wednesday/);
});

test('lesson 32 compares the same simulated request under both permissions', () => {
  const initial = mailDemo({ injected: true, drafts: false });
  const restricted = mailDemo({ injected: true, drafts: true });
  assert.equal(initial.request, restricted.request);
  assert.notEqual(initial.outcome, restricted.outcome);
  let s = click(attacks, attacks.start(), 'insert', '');
  assert.equal(attacks.draw(s).at, 1);
  s = click(attacks, s, 'access', '');
  assert.equal(attacks.draw(s).at, 2);
  assert.match(attacks.draw(s).board, /Blocked by the mail app/);
  assert.match(attacks.draw(s).board, /Can send mail → code went out/);
  assert.match(attacks.draw(s).board, /Thursday/);
  assert.ok(!attacks.draw(s).done);
  assert.deepEqual(attacks.draw(s).path, ['Read mail', 'Check the request', 'Limit sending', 'Retest the summary']);
  s = click(attacks, s, 'insert', '');
  assert.match(attacks.draw(s).board, /The mugs arrive on Thursday/);
  assert.ok(attacks.draw(s).done);
  assert.equal(mailDemo(s).outcome, 'Summary for you');
});
