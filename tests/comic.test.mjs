// The comic of the lesson about the context window: what the illustrator can know from a frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import { correct, drawn, friends, hats, memory, panels, scenes } from '../js/play/comic.js';
import { along } from '../tools/teaching.mjs';
import { ways } from '../tools/ways.mjs';

const at = (step) => along(memory, {}, ways.memory).find(({ state }) => state.at === step).state;
const press = (state, ...moves) => moves.reduce((s, [act, value]) => memory.act(s, act, value), state);

test('whatever the story, the first try gets the place right and the hero and the friend wrong', () => {
  for (const hat of Object.keys(hats)) for (const friend of Object.keys(friends)) for (const a of Object.keys(scenes)) for (const b of Object.keys(scenes)) for (const c of Object.keys(scenes)) {
    if (new Set([a, b, c]).size < 3) continue;
    const s = press(memory.start(), ['hat', hat], ['friend', friend], ['place', a], ['place', b], ['place', c], ['ask', 'last']);
    const d = drawn(s, ['scene1', 'scene2']);
    assert.ok(s.shown && d.hat !== hat && d.friend !== friend && d.place === c);
    assert.ok(memory.draw(s).board.includes('a green hat, a rabbit'));
  }
});

test('only the note with hat and friend, together with the last stop, brings the picture back', () => {
  const s = at(2), all = [...panels, 'card'], notes = [[], ['hat', 'friend'], ['hat', 'stop'], ['friend', 'stop'], ['hat'], ['friend'], ['stop']], found = [];
  for (const card of notes) for (const x of all) for (const y of [undefined, ...all]) {
    if (x === y || (!card.length && [x, y].includes('card'))) continue;
    const frame = [x, y].filter(Boolean);
    if (correct(s, drawn({ ...s, card }, frame))) found.push(`${[...frame].sort()} ${card}`);
  }
  assert.deepEqual([...new Set(found)], ['card,scene2 hat,friend']);
});

test('a full frame leaves no room for the new picture', () => {
  const s = press(at(2), ['put', 'hat'], ['put', 'friend'], ['put', 'scene2'], ['ask', 'again']);
  assert.equal(s.result, false);
  assert.match(memory.draw(s).head, /no room/);
  assert.equal(press(s, ['put', 'scene0']).frame.length, 3);
});

test('a note holds two things, and an empty note leaves the frame', () => {
  const s = press(at(2), ['jot', 'hat'], ['jot', 'friend'], ['jot', 'stop']);
  assert.deepEqual(s.card, ['friend', 'stop']);
  assert.deepEqual(press(s, ['put', 'card'], ['jot', 'friend'], ['jot', 'stop']).frame, []);
});

test('changing the unseen opening cannot influence the drawing through a closed frame', () => {
  const s = at(2);
  const two = ['scene1', 'scene2'];
  for (const hat of Object.keys(hats)) for (const friend of Object.keys(friends)) {
    assert.deepEqual(drawn({...s,hat,friend},two),drawn(s,two));
  }
  assert.equal((memory.draw(press(at(1), ['side','theirs'])).board.match(/aria-hidden="true"/g) ?? []).length, 4);
});

test('the card keeps only the travellers until a saved place is retrieved', () => {
  const s = at(3);
  assert.match(memory.draw(s).board, /a town/);
  for (const id of panels.slice(2)) {
    const reply = press(s,['fetch',id]), view = memory.draw(reply);
    assert.deepEqual(reply.card, ['hat','friend']);
    assert.equal(view.done,id === 'scene0');
    assert.match(view.board, new RegExp(scenes[s.places[Number(id[5])]].toLowerCase()));
  }
  assert.equal(press(at(2),['step','3']).at,2);
});

test('the note has one place to live and says that it takes a place in the frame', () => {
  const shown = (s) => memory.draw(s).board, inDrawer = (s) => shown(s).split('class="drawer"')[1].split('class="note-desk"')[0];
  const empty = at(2), drawn = press(empty, ['jot', 'hat']);
  assert.doesNotMatch(shown(empty), /data-value="card"/);
  assert.match(shown(drawn), /data-act="put" data-value="card".*Put this note in the frame.*Takes one place/s);
  assert.doesNotMatch(inDrawer(drawn), /class="note"/);
  const placed = press(drawn, ['put', 'card']);
  assert.match(shown(placed), /Your note is in the frame/);
  const full = press(drawn, ['put', 'scene0'], ['put', 'scene1'], ['put', 'scene2']);
  assert.match(shown(full), /The frame is full.*make room for the note/);
  assert.doesNotMatch(shown(full), /data-act="put" data-value="card"/);
});
