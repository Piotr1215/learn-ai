import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { model, inputs, suggest, trainKeyboard } from '../js/play/word-weights.js';
import { keyboard } from '../js/data.js';

const data = { wordweights: JSON.parse(readFileSync(new URL('../data/wordweights.json', import.meta.url))) };
const act = (s, name, value = '') => model.act(Object.freeze(s), name, value, '', data);
const draw = s => model.draw(s, data);
const first = model.start();
const tie = act(first, 'train', 'now');
const plain = html => html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

test('training is a deliberate action on two different examples and changes a local copy', () => {
  const personal = act(act(first,'morning','water'),'cold','cocoa');
  assert.match(draw(first).hint,/no API key/);
  assert.match(draw(first).copy,/four variations/);
  for(const text of keyboard.together) assert.ok(draw(tie).copy.includes(text));
  assert.match(draw(first).board,/aria-describedby="drink-note"/);
  assert.deepEqual(personal.weights,[0,0]);
  assert.deepEqual(act(personal,'train','now').weights,[1,-1]);
  assert.deepEqual(first.weights,[0,0]);
  assert.deepEqual(model.start(),first);
  for(const name of [' ', ' COCOA ']) {
    const bad=act(personal,'morning',name);
    assert.equal(act(bad,'train','now'),bad);
    assert.match(draw(bad).board,/disabled/);
  }
  assert.equal(act(first,'train',''),first);
  assert.equal(suggest(tie.weights, keyboard.line).pick,null);
  assert.match(draw(tie).board,/Both fit equally/);
  assert.deepEqual(trainKeyboard([0,0], [[keyboard.examples[0],'tea'],[keyboard.examples[1],'coffee']],keyboard.drinks),[-1,1]);
});

test('a bar keeps its learned size when a clue leaves the message and comes back', () => {
  const size = s => [...draw(s).board.matchAll(/style="width:([\d.]+)%"/g)].map(m=>Number(m[1])*1.5/100);
  assert.deepEqual(size(first),[0,0]);
  for (const [i,clue] of keyboard.clues.entries()) {
    const trained = act(tie, 'teach', clue);
    const quiet = act(trained, 'message', keyboard.extra[1-i]);
    const back = act(quiet, 'message', keyboard.line);
    assert.deepEqual(size(tie),[1,1]);
    for (const s of [trained,quiet,back]) {
      assert.deepEqual(size(s),trained.weights.map(Math.abs));
      assert.ok(size(s)[i] > size(s)[1-i]);
    }
    assert.match(draw(quiet).board, /class="voice louder"/);
    assert.doesNotMatch(draw(quiet).board, /class="voice heard leads louder"/);
    assert.match(draw(back).board, /class="voice heard leads louder"/);
    assert.deepEqual(back,trained);
  }
});

test('one additional example changes only its own weight. The same text now gets a suggestion', () => {
  for (const [i,name] of keyboard.clues.entries()) {
    const trained = act(tie,'teach',name);
    assert.equal(trained.message, tie.message);
    assert.equal(trained.weights[1-i],tie.weights[1-i]);
    assert.ok(Math.abs(trained.weights[i]) > Math.abs(tie.weights[i]));
    assert.equal(suggest(trained.weights,keyboard.line).pick,i);
    assert.match(draw(trained).board,/<s>1<\/s> → 1\.5<\/b>/);
    assert.equal(act(trained,'finish','now'),trained);
    const missing = act(trained,'message','I am drinking something colder');
    assert.match(draw(missing).board,/No clue recognised/);
    assert.equal(act(missing,'finish','now'),missing);
    const test = act(trained,'message', i ? 'Every morning we make' : 'On a COLD night I drink');
    assert.equal(test.weights, trained.weights);
    assert.equal(suggest(test.weights, test.message).pick,1-i);
    assert.equal(draw(test).done,false);
    const finished=act(test,'finish','now');
    assert.ok(draw(finished).done);
    assert.match(draw(finished).below,/Qwen3 0.6B/);
    assert.match(draw(finished).below,/The Eiffel Tower is in/);
    assert.match(draw(finished).below,/The capital of France is/);
    assert.equal(draw(finished).board.includes('data-act='),false);
  }
});

test('two ready messages answer the question, and nobody has to find out what to type', () => {
  for (const [i,name] of keyboard.clues.entries()) {
    const trained = act(tie,'teach',name), wrong = act(trained,'ask',name), right = act(trained,'ask',keyboard.clues[1-i]);
    for (const text of keyboard.asks) assert.ok(draw(trained).board.replace(/<\/?mark>/g,'').includes(text));
    assert.equal(suggest(wrong.weights,wrong.message).pick,i);
    assert.match(draw(wrong).board,/Still .*Try the other message/);
    assert.doesNotMatch(draw(wrong).board,/data-act="finish"/);
    assert.equal(suggest(right.weights,right.message).pick,1-i);
    assert.match(draw(right).board,/data-act="finish"/);
    assert.ok(draw(act(right,'finish','now')).done);
    assert.equal(act(trained,'ask','sun'),trained);
  }
});

test('an absent clue goes quiet without being unlearned. Free text is rendered as text', () => {
  const a=act(first,'morning','<b>juice</b>');
  const b=act(act(a,'train','now'),'teach','morning');
  const c=act(b,'message','Cold <script>alert(1)</script>');
  assert.doesNotMatch(draw(c).board,/<script>|<b>juice/);
  assert.deepEqual(inputs('MORNING! Cold, colder…'),[1,1]);
  assert.deepEqual(inputs('morningstar, coldest'),[0,0]);
  assert.equal(suggest(c.weights, c.message).pick,1);
  assert.equal(suggest(c.weights, b.message).pick,0);
  assert.match(draw(c).board,/Not in this message/);
});

test('the weights stand in the exercise at every step, with the drink each one pushes towards', () => {
  assert.equal(plain(draw(first).board).match(/Weight 0/g).length,2);
  assert.equal(plain(draw(tie).board).match(/Weight 0 → 1/g).length,2);
  for (const [i,name] of keyboard.clues.entries()) {
    const finished = act(act(act(tie,'teach',name),'ask',keyboard.clues[1-i]),'finish','now'), board = plain(draw(finished).board);
    assert.ok(board.includes(`${name} 0 1.5 ${keyboard.drinks[i]}`), board);
    assert.ok(board.includes(`${keyboard.clues[1-i]} 0 1 ${keyboard.drinks[1-i]}`), board);
    assert.match(board, /The stronger push wins/);
    assert.doesNotMatch(board, /[+−]\d/, 'a sign would read as good or bad');
  }
});
