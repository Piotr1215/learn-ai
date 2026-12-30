import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accepts, practice, readTicket, rehearse, trip } from '../js/play/tram.js';

const tram = JSON.parse(readFileSync(new URL('../data/tram.json', import.meta.url)));
const { stations } = tram;
const act = (s, [a, v]) => practice.act(Object.freeze(s), a, v, '', { tram });
const screen = s => practice.draw(s, { tram });
const ride = (...moves) => moves.reduce(act, practice.start());
const sent = [['stop', 'Museum'], ['stop', 'Beach'], ['punch', 'both']];
const checked = [...sent, ['step', '1'], ['fix', 'end'], ['step', '2']];

test('the first punch always rewards a wrong journey, including a duplicate stop', () => {
  for (const a of stations) for (const b of stations) {
    const s = ride(['stop', a], ['stop', b], ['punch', 'both']);
    assert.equal(screen(s).board.match(/>Paid</g).length, 2);
    const valid = ['Park', 'Zoo'].filter(from => accepts('route', [a, b], trip(stations, from)));
    assert.ok(valid.length <= 1);
    assert.ok(screen(s).copy.includes(valid.length ? `from ${valid[0]} only` : 'Neither passenger'));
  }
  assert.deepEqual(trip(stations, 'Lake'), ['Park', 'Museum']);
});

test('both repairs discriminate between journeys that the easier rule treats alike', () => {
  const copies = [...sent, ['step', '1']];
  for (const [rule, stamps] of [['beach', ['Paid', 'Paid', 'Held']], ['end', ['Paid', 'Held', 'Paid']]]) {
    assert.deepEqual(screen(ride(...copies, ['fix', rule])).board.match(/Paid|Held/g), stamps);
  }
  assert.equal(ride(...copies, ['fix', 'beach'], ['step', '2']).at, 1);
  assert.equal(accepts('end', ['Zoo', 'Lake'], ['Castle', 'Lake']), true);
  assert.equal(accepts('route', ['Zoo', 'Lake'], ['Castle', 'Lake']), false);
  assert.equal(accepts('route', ['Castle', 'Lake'], ['Castle', 'Lake']), true);
});

test('changing only the aperture reverses the practice signal on these recordings', () => {
  assert.deepEqual(tram.runs.map(r => r.start), stations);
  const closed = rehearse(tram, false), opened = rehearse(tram, true);
  assert.deepEqual(closed.counts, [8, 2]);
  assert.deepEqual(opened.counts, [8, 9]);
  assert.ok(closed.chances[0] > 0.5 && opened.chances[0] < 0.5);
  assert.deepEqual(closed.scored.map(group => group.map(r => r.text)), opened.scored.map(group => group.map(r => r.text)));
  assert.deepEqual(closed.scored.map(group => group.length), [48, 48]);
  assert.equal(readTicket(stations, '\n PARK.', false), undefined);
  assert.equal(readTicket(stations, 'Parking', true), undefined);
  assert.equal(readTicket(stations, 'Park\n ZOO.', true), 'Zoo');
  assert.match(tram.runs[3].trace[5], /Zoo → Lake/);
});

test('the fold hides the continuation even in the optional log until both habits have a fair comparison', () => {
  const initial = ride(...checked);
  assert.doesNotMatch(screen(initial).board, /Then the last stop: Beach to Zoo/);
  assert.equal(act(initial, ['open', 'all']), initial);
  for (const a of ['trace', 'direct']) for (const b of ['trace', 'direct']) {
    const cold = act(initial, ['back', a]);
    assert.match(screen(cold).head, /Just the destination/);
    const fresh = act(cold, ['open', 'all']);
    assert.match(screen(fresh).board, /Then the last stop: Beach to Zoo/);
    assert.equal(act(fresh, ['step', '3']), fresh);
    const full = act(fresh, ['back', b]);
    assert.match(screen(full).head, /Write both stops/);
    assert.match(screen(cold).copy, a === 'direct' ? /habit you backed/ : /You backed/);
    assert.match(screen(full).copy, b === 'trace' ? /habit you backed/ : /You backed/);
    const final = act(full, ['step', '3']);
    for (const rule of ['end', 'length', 'route']) assert.equal(screen(act(final, ['check', rule])).done, rule === 'route');
  }
});
