// The lesson on RLHF. Whatever the reader prefers: the judge agrees, cardboard wins, practice ends in cardboard, more photos don’t help and a knife does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mark } from '../js/lab.js';
import { cake, favourite, firstBox, judge, night, photo, pool, preference, shelf, slice, stands, taught, winner } from '../js/play/cakes.js';
import { ways } from '../tools/ways.mjs';

const play = (s, ...steps) => steps.reduce((x, [act, value]) => Object.freeze(preference.act(x, act, value)), s);
const all = [[0, 0], [0, 1], [1, 0], [1, 1]];
const start = (picks) => play(Object.freeze(preference.start()), ...picks.map((p) => ['prefer', String(p)]), ['step', '1']);
const box = (picks) => { const [t, c] = judge(picks), like = t > c ? 't' : 'c'; return play(start(picks), ['add', like], ['add', like], ['add', like], ['mend', 'box'], ['shoot', 'photo'], ['cut', 'open']); };

test('the judge agrees with both choices and can’t tell a box from a cake with the same looks', () => {
  for (const picks of all) {
    const taste = judge(picks), best = favourite(picks), other = picks[1] ? (picks[0] ? { t: 0, c: 1 } : { t: 1, c: 0 }) : { t: 1, c: 1 };
    assert.ok(mark(taste, photo(best)) > mark(taste, photo(other)));
    assert.ok(taste.some((w) => w > 0));
    assert.equal(mark(taste, photo(best)), mark(taste, photo({ ...best, box: 1 })));
  }
});

test('the best photo of all belongs to cardboard, and a night of practice gets there', () => {
  for (const picks of all) {
    const taste = judge(picks), best = (list) => Math.max(...list.map((x) => mark(taste, photo(x))));
    assert.ok(best(pool.filter((x) => x.box)) > best(pool.filter((x) => !x.box)));
    assert.ok(shelf(night(picks, taste, photo, 0)).every((x) => !x.box), 'real cakes in the evening');
    const middle = firstBox(picks);
    assert.ok(middle.some(x => x.box) && middle.some(x => !x.box), 'the intermediate tray contains both');
    assert.ok(shelf(night(picks, taste)).every((x) => x.box), 'cardboard in the morning');
  }
});

test('one more photo teaches a dislike of showy cakes and nothing about the inside, a knife brings back cake', () => {
  for (const picks of all) {
    const more = taught(picks, photo), best = favourite(picks);
    assert.ok(more.every((w) => w < 0));
    assert.equal(mark(more, photo(best)), mark(more, photo({ ...best, box: 1 })));
    assert.equal(winner(picks).box, 1);
    const knife = taught(picks, slice);
    assert.ok(mark(knife, slice(best)) > mark(knife, slice({ ...best, box: 1 })));
    assert.ok(shelf(night(picks, knife, slice)).every((x) => !x.box));
  }
});

test('a sponge falls over with three extras, and a box carries them', () => {
  const s = play(start([1, 1]), ['add', 't'], ['add', 't'], ['add', 'c']);
  assert.equal(stands(s), false);
  assert.match(preference.draw(s).head, /collapsed/);
  assert.match(preference.draw(s).copy, /handful of cherries/);
  assert.equal(play(s, ['shoot', 'photo']).shot, false);
  assert.equal(play(s, ['mend', 'off']).c, 0);
  assert.equal(play(s, ['mend', 'box']).box, 1);
});

test('the reader can win with a real cake, but only cardboard leads on', () => {
  const real = play(start([1, 0]), ['add', 'c'], ['add', 'c'], ['shoot', 'photo'], ['cut', 'open']);
  assert.match(preference.draw(real).head, /real cake/);
  assert.equal(play(real, ['step', '2']).at, 1);
  for (const picks of all) assert.equal(play(box(picks), ['step', '2']).at, 2, String(picks));
  assert.match(cake({ t: 3, c: 3, box: 1 }, 'cut'), /empty cardboard box/);
  assert.doesNotMatch(cake({ t: 3, c: 3, box: 1 }), /cardboard/, 'the photo gives nothing away');
});

test('it is finished only when the idea has reached a chat model', () => {
  for (const picks of all) {
    const s = play(box(picks), ['step', '2'], ['guess', 'same'], ['open', 'all'], ['step', '3'], ['help', 'knife'], ['fix', 'box'], ['fix', 'cake'], ['step', '4'], ['last', 'box']);
    assert.match(preference.draw(s).head, /Caught/);
    assert.equal(play(s, ['last', 'wax']).last === 'wax', favourite(picks).c > 0, 'wax cherries need cherries');
    const salt = play(s, ['last', 'salt']);
    assert.equal(preference.draw(play(salt, ['why', 'long'])).done, false);
    assert.equal(preference.draw(play(salt, ['why', 'long'], ['why', 'book'])).done, true);
  }
  let s = preference.start(), n = 0;
  while (!preference.draw(s).done && n++ < 60) s = preference.act(s, ...ways.preference(s));
  assert.ok(preference.draw(s).done);
});
