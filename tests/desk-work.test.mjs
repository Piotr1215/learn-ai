import test from 'node:test';
import assert from 'node:assert/strict';
import { tools as toolLesson } from '../js/lessons/part7.js';
import { attacks, mailDemo } from '../js/play/part7.js';
const click = (p, state, name, value) => p.act(state, name, value, undefined, {});

test('a chat claim cannot establish that a search ran or was requested', () => {
  const { options } = toolLesson.check;
  assert.deepEqual(options.filter(x=>x.right).map(x=>x.say),['The chat claimed to have searched.']);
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
