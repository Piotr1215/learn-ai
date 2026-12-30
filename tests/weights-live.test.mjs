import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { model, learned, teachLink, compare, calc } from '../js/play/word-weights.js';

const data = { wordweights: JSON.parse(readFileSync(new URL('../data/wordweights.json', import.meta.url))) };
const act = (s, name, value = '') => model.act(Object.freeze(s), name, value, '', data);
const draw = s => model.draw(s, data);
const original = 'I can offer you a';
const initial = model.start();
const edit = act(initial,'omit');
const restored = act(edit,'restore','replacement');
const choosing = act(restored,'lesson');

test('rephrasing changes the suggestion but restoring the wording restores it exactly', () => {
  const before = structuredClone(learned);
  assert.match(draw(initial).board, /refund/);
  assert.equal(compare('I can offer a').before,'replacement');
  assert.equal(compare(original).before,'refund');
  assert.deepEqual(learned, before);
  assert.equal(act(edit,'lesson'), edit);
  assert.match(draw(restored).head,/refund came back/);
  assert.match(draw(restored).board,/replacement.*refund/s);
  assert.doesNotMatch(draw(edit).board + draw(initial).copy, /type="range"|%/);
});

test('one connection learns. The same practice answer hides three different generalisations', () => {
  const snapshot = structuredClone(learned);
  for (const [j, clue] of ['offer','you','a'].entries()) {
    const weights = teachLink(clue);
    const changed = act(choosing,'teach',clue);
    const diffs = learned.flatMap((row,i) => row.flatMap((w,k) => weights[i][k] !== w ? [[i,k]] : []));
    assert.deepEqual(diffs, [[1,j+1]]);
    assert.equal(compare(original,clue).now,'replacement');
    assert.match(draw(changed).board, /refund.*After training.*replacement/s);
    const before = calc(learned,original), after = calc(weights,original);
    assert.ok(after[1]>before[1] && after[0]<before[0] && after[2]<before[2]);
    assert.ok(Math.abs(after.reduce((a,b) => a+b) - 1) < 1e-12);
    const probe = act(changed,'probe');
    assert.equal(draw(probe).done,false);
    const tested = act(probe,'predict','both');
    assert.equal(draw(tested).head,['Neither changed.','Only the first changed.','Both changed.'][j]);
    assert.equal(draw(tested).done,true);
    assert.deepEqual(act(tested,'again'),choosing);
    for (const text of ['You qualify for a','I qualify for a','We can use your help','I can help']) {
      const included = text.toLowerCase().split(' ').includes(clue);
      assert.equal(JSON.stringify(calc(weights,text)) !== JSON.stringify(calc(learned,text)), included);
    }
    assert.deepEqual(learned,snapshot);
  }
});

test('a learner can test a new line and distinguish the live calculation from the recording', () => {
  const fresh = act(act(act(choosing,'teach','you'),'probe'),'predict','you');
  const view = draw(act(fresh,'fresh','<script>you</script>'));
  assert.doesNotMatch(view.board, /<script>|type="range"|%/);
  assert.match(view.board, /Qwen3 0.6B/);
  assert.match(view.board, /The Eiffel Tower is in/);
  assert.match(view.board, /The capital of France is/);
  assert.match(view.board, /weight.*to zero/);
  for (let i=0;i<2;i++) {
    assert.ok(view.board.includes(data.wordweights.edits[0].changed[i].first.trim()));
    assert.equal(data.wordweights.restored[i].chance, data.wordweights.baseline[i].chance);
  }
});
