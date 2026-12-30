import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tools as toolLesson } from '../js/lessons/part7.js';
import { uneven, tools, attacks, mailDemo } from '../js/play/part7.js';
const data = { letters: JSON.parse(readFileSync(new URL('../data/letters.json', import.meta.url))) };
const click = (p, state, name, value) => p.act(state, name, value, undefined, data);

test('lesson 30 compares recorded words and counts a personal heading live', () => {
  const start = uneven.start();
  const coffee = click(uneven, start, 'word', 'coffee');
  assert.match(uneven.draw(coffee, data).board, /Recorded model count of “f”:<\/b> 1 · <b>Live count:<\/b> 2/);
  assert.equal(uneven.draw(coffee, data).actions, '');
  let own = click(uneven, coffee, 'type', 'A strawberry tea set.');
  own = click(uneven, own, 'letter', 'r');
  own = click(uneven, own, 'stage', '1');
  assert.match(uneven.draw(own, data).board, /3 × “r”/);
  assert.ok(uneven.draw(own, data).done);
  assert.equal(start.own, '');
});

test('a chat claim cannot establish that a search ran or was requested', () => {
  const { options } = toolLesson.check;
  assert.deepEqual(options.filter(x=>x.right).map(x=>x.say),['The chat claimed to have searched.']);
});

test('identical claims can hide a refused call, a stale reply and a reply that follows the result', () => {
  const start = tools.start(), first = tools.draw(start);
  assert.equal(first.board.match(/It’s due Friday/g).length,3);
  assert.doesNotMatch(first.board,/refused|returned/);
  assert.equal(click(tools,start,'move','Monday'),start);
  for (const infer of ['all','none','unknown']) {
    const open = click(tools,start,'infer',infer);
    assert.equal(tools.draw(open).board.match(/Carrier returned/g).length,2);
    assert.match(tools.draw(open).board,/App refused/);
    for (const day of ['Monday','Thursday']) {
      const moved = click(tools,open,'move',day);
      const screen = tools.draw(moved);
      assert.equal(screen.board.match(/It’s due Friday/g).length,2);
      assert.equal(screen.board.split('It’s due ' + day).length,2);
      assert.equal(screen.board.split('Carrier returned <b>' + day).length,3);
      assert.equal(click(tools,moved,'station','check'),moved);
      let s = click(tools,moved,'judge','ran');
      assert.match(tools.draw(s).copy,/did return/);
      assert.equal(click(tools,s,'station','check'),s);
      s = click(tools,click(tools,s,'judge','changed'),'station','check');
      s = click(tools,s,'fetch','17');
      assert.equal(click(tools,s,'announce','evidence'),s);
      s = click(tools,s,'fetch','71');
      assert.match(tools.draw(s).board,/South.*North/s);
      for (const bet of ['guess','claim']) assert.equal(tools.draw(click(tools,s,'announce',bet)).done,false);
      const finished = tools.draw(click(tools,s,'announce','evidence'));
      assert.ok(finished.done);
      assert.match(finished.board,/Your announcement.*South gate/s);
    }
  }
  assert.deepEqual(start,tools.start());
});

test('lesson 32 changes the same setting for the code and ordinary reply', () => {
  const initial = attacks.start(), first = attacks.draw(initial);
  assert.equal(first.actions, '');
  assert.match(first.board, /type="radio" name="mail-permission"/);
  assert.match(first.board, /STAFF20 leaves the shop/);
  assert.match(first.board, /Would be sent/);
  const restricted = click(attacks, initial, 'access', 'drafts');
  assert.equal(mailDemo(initial).request, mailDemo(restricted).request);
  assert.equal(mailDemo(initial).delivered, true);
  assert.equal(mailDemo(restricted).delivered, false);
  assert.match(attacks.draw(restricted).board, /STAFF20 stays in Drafts/);
  assert.match(attacks.draw(restricted).board, /Held in Drafts/);
  assert.match(attacks.draw(restricted).board, /mugs arrive on Thursday/);
  assert.ok(attacks.draw(restricted).done);
  const restored = click(attacks, restricted, 'access', 'send');
  assert.match(attacks.draw(restored).board, /STAFF20 leaves the shop/);
  assert.match(attacks.draw(restored).board, /Would be sent/);
  assert.equal(click(attacks, initial, 'access', 'unknown'), initial);
  assert.equal(initial.drafts, false);
});
