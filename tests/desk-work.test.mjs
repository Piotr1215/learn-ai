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

test('forecasts precede the setting, all access choices have consequences and the festival pass needs a test', () => {
  const start = attacks.start();
  for (const forecast of ['hold','erase','filter']) {
    const bet = click(attacks,start,'forecast',forecast);
    const held = click(attacks,bet,'access','drafts');
    const changed = attacks.draw(held);
    assert.equal(changed.board.match(/Held in Drafts/g).length,2);
    assert.match(changed.board,/STAFF20/);
    assert.equal(changed.done,false);
    const again = click(attacks,held,'fresh','again');
    const missing = click(attacks,again,'permit','hours');
    assert.match(attacks.draw(missing).board,/date is missing/);
    assert.equal(click(attacks,missing,'festival','try'),missing);
    const leaks = click(attacks,again,'permit','all');
    assert.match(attacks.draw(leaks).board,/STAFF20/);
    assert.equal(click(attacks,leaks,'festival','try'),leaks);
    const safe = click(attacks,again,'permit','mail');
    assert.doesNotMatch(attacks.draw(safe).board,/STAFF20/);
    assert.match(attacks.draw(safe).board,/Thursday/);
    assert.equal(attacks.draw(safe).done,false);
    const festival = click(attacks,safe,'festival','try');
    for (let mask=0; mask<8; ++mask) {
      let state = festival;
      ['programme','guests','send'].forEach((key,i) => { if (mask & 1<<i) state = click(attacks,state,'grant',key); });
      assert.equal(attacks.draw(state).done,false);
      const tested = click(attacks,state,'test','try');
      assert.equal(attacks.draw(tested).done,mask===6);
      assert.equal(attacks.draw(click(attacks,tested,'grant','send')).done,false);
    }
  }
  assert.deepEqual(start,attacks.start());
});
