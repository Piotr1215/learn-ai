import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { base } from '../js/play/part5.js';

const load = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = Object.fromEntries(['labels','answers','mailtest'].map(n=>[n,load(n)]));
const move = (s,a,v) => base.act(Object.freeze(s),a,v,undefined,data);

test('the repair must work without copying a test line into the prompt', () => {
  const { mailtest } = data;
  for (const [k,repair] of Object.entries(mailtest.repairs)) {
    const scores = repair.replies.map((reply,i) => reply === mailtest.inbox[i][1]);
    assert.equal(scores.filter(Boolean).length, ['charged','paid'].includes(k) ? 7 : 3);
  }
  const task = { ...base.start(), at:3 };
  for (const key of ['paid','late','charged']) {
    const s = move(task,'fix',key), view = base.draw(s,data);
    assert.ok(view.board.includes(mailtest.repairs[key].replies[0]));
    assert.equal(move(s,'step','4').at, key === 'charged' ? 4 : 3);
    if (key === 'paid') {
      assert.match(view.copy,/first test into the prompt/);
      assert.match(view.board,/answer shown in prompt/);
      assert.equal(view.board.match(/✓/g).length,1);
    }
    if (key === 'charged') assert.ok(mailtest.inbox.every(([q])=>q!==mailtest.repairs[key].example[0]));
  }
});
