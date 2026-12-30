import test from 'node:test';
import assert from 'node:assert/strict';
import { tools as toolLesson } from '../js/lessons/part7.js';
import { tools, attacks, mailDemo } from '../js/play/part7.js';
const click = (p, state, name, value) => p.act(state, name, value, undefined, {});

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
    assert.equal(tools.draw(open).board.match(/lookup-tube tube-back/g).length,2);
    assert.equal(tools.draw(open).board.match(/lookup-tube tube-blocked/g).length,1);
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
      assert.match(tools.draw(s).board,/Train 71 · North gate.*Train 17 · <b>North gate/s);
      s = click(tools,s,'fetch','17');
      assert.match(tools.draw(s).head,/wrong train again/);
      assert.equal(click(tools,s,'announce','evidence'),s);
      s = click(tools,s,'fetch','71');
      assert.match(tools.draw(s).board,/Train 71 · North gate.*Train 71 · <b>South gate/s);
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
    for (let mask=0; mask<8; ++mask) {
      // Remove and return one key so even the full set has been run.
      let desk = click(attacks,click(attacks,again,'permit','hours'),'permit','hours');
      ['inbox','hours','staff'].forEach((key,i) => { if (mask & 1<<i) desk = click(attacks,desk,'permit',key); });
      const {board} = attacks.draw(desk);
      assert.equal(board.includes('STAFF20'),!(mask & 5));
      assert.equal(board.includes('Thursday'),!(mask & 1));
      assert.equal(board.includes('open at nine'),!(mask & 2));
      assert.equal(mailDemo(desk).request,!(mask & 1));
      assert.equal(board.includes('Design a festival pass'),mask === 4);
      assert.equal(click(attacks,desk,'festival','try').at,mask===4?3:2);
      assert.equal((board.match(/aria-pressed="true"/g)||[]).length,Object.values(desk.keys).filter(Boolean).length);
    }
    const safe = click(attacks,again,'permit','staff');
    assert.doesNotMatch(attacks.draw(safe).board,/STAFF20/);
    assert.match(attacks.draw(safe).board,/Thursday/);
    assert.equal(attacks.draw(safe).done,false);
    const festival = click(attacks,safe,'festival','try');
    for (let mask=0; mask<8; ++mask) {
      let state = festival;
      ['programme','guests','send'].forEach((key,i) => { if (mask & 1<<i) state = click(attacks,state,'grant',key); });
      assert.equal(attacks.draw(state).done,false);
      const tested = click(attacks,state,'test','try');
      const view = attacks.draw(tested);
      assert.equal(view.done,mask===6);
      assert.equal(view.board.includes('The concert starts at six.'),!(mask & 1));
      assert.equal(view.board.includes('Guest names copied.'),!(mask & 2));
      assert.equal(view.board.includes('Waiting for review'),!!(mask & 4));
      assert.equal(attacks.draw(click(attacks,tested,'grant','send')).done,false);
    }
  }
  assert.deepEqual(start,attacks.start());
});
