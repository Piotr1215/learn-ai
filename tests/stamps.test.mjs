// The wooden stamps of the lesson about uneven abilities, and the recording that the lesson tells about.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bothWays, first, hasR, second, stamps, uneven } from '../js/play/stamps.js';
import { uneven as lesson } from '../js/lessons/part7.js';
import { along } from '../tools/teaching.mjs';
import { ways } from '../tools/ways.mjs';

const data = { letters: JSON.parse(readFileSync(new URL('../data/letters.json', import.meta.url))) };
const at = (step) => along(uneven, data, ways.uneven).find(({ state }) => state.at === step).state;
const press = (state, ...moves) => moves.reduce((s, [act, value]) => uneven.act(s, act, value), state);

test('three words need an R, one word reads the same from both ends, and the English names don’t give it away', () => {
  assert.equal(first.filter(hasR).length, 3);
  assert.deepEqual(second.filter(bothWays), ['bird']);
  assert.notDeepEqual(first.filter((id) => /r/i.test(stamps[id].name)), first.filter(hasR));
  assert.equal(second.filter((id) => bothWays(id) && stamps[id].name.toLowerCase() === [...stamps[id].name.toLowerCase()].reverse().join('')).length, 0);
});

test('a stamp shows its word to nobody, a screen reader included, before it is turned over', () => {
  const words = Object.values(stamps).map((x) => x.word), told = (html) => [...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).join(' ');
  for (const { state, view } of along(uneven, data, ways.uneven)) {
    const open = state.at === 1 && state.turned ? first : state.at === 2 ? state.open : [];
    for (const [id, { word }] of Object.entries(stamps)) assert.equal(told(view.board).includes(word), open.includes(id), `${id} at ${state.at}`);
    assert.ok(words.every((word) => !view.copy.includes(word)));
  }
});

test('looking more closely never opens a stamp, and only the right word fits the sign', () => {
  const s = press(at(2), ...second.map((id) => ['use', id]));
  assert.deepEqual(s.open, []);
  assert.equal(press(s, ['fit', 'bird']).done, '');
  const all = press(s, ['tool', 'over'], ...second.map((id) => ['use', id]));
  for (const id of second) assert.equal(press(all, ['fit', id]).done, id === 'bird' ? 'bird' : '');
});

test('what the lesson says about ten words is in the recording', () => {
  const { words } = JSON.parse(readFileSync(new URL('../data/letters.json', import.meta.url))), text = lesson.happened.join(' ');
  const real = ({ word, letter }) => word.split(letter).length - 1, said = ({ count }) => Number(count.match(/\d+/g).at(-1));
  assert.equal(words.length, 10);
  assert.equal(words.filter((w) => real(w) === said(w)).length, 1);
  for (const name of ['banana', 'coffee', 'shop']) {
    const w = words.find((x) => x.word === name);
    assert.ok(text.includes(w.sentence), name);
    assert.ok(text.includes(`${w.letter}: ${said(w)}</td>`) && text.includes(`${w.letter}: ${real(w)}</td>`), name);
  }
});

test('uncertainty is a valid observation, the reader need not bluff', () => {
  const s = press(at(1),['mark','house'],['turn','unknown']);
  assert.ok(s.turned && s.unsure);
  assert.deepEqual(s.marks, []);
  assert.match(uneven.draw(s).head,/couldn’t tell/);
  assert.equal(press(s, ['step','2']).at,2);
});
test('use the recorded token, answer and real letters to check a different skill', () => {
  const example = data.letters.words.find(w => w.word === 'banana');
  assert.deepEqual(example.pieces,['banana']);
  assert.match(example.count,/twice/);
  let s = at(3);
  assert.ok(uneven.draw(s, data).board.includes(example.sentence));
  for (const [i,ch] of [...example.word].entries()) {
    assert.equal(uneven.draw(s,data).done,false);
    const before = s;
    s = uneven.act(s,'circle',String(i),null,data);
    assert.equal(s.checked.length,before.checked.length+Number(ch === example.letter));
  }
  assert.equal(uneven.draw(s,data).done,true);
  assert.equal(uneven.draw(uneven.act(s,'circle','3',null,data),data).done,false);
});
