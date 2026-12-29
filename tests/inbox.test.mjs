import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreMail, trainInbox, vector } from '../js/adapter.js';
import { lora, batches, testIds, compareMail } from '../js/play/inbox.js';

const inbox = JSON.parse(readFileSync(new URL('../data/inbox.json', import.meta.url)));
const go = (s, ...actions) => actions.reduce((prev, item) => {
  const [action, value] = item.split('=');
  return lora.act(Object.freeze(prev), action, value);
}, s);
const view = s => lora.draw(s, { inbox });
const first = go(lora.start(), 'mark=36', 'mark=38', 'reserve', 'teach', 'mark=0', 'mark=2', 'fit');
const testA = go(first, 'test');
const testB = go(testA, 'extend', 'mark=4', 'mark=6', 'fit', 'test');

test('each invented letter has one frozen hidden row and two answer scores, without stored labels', () => {
  assert.equal(new Set(inbox.messages.map(m => m.text)).size, 48);
  for (const mail of inbox.messages) {
    assert.deepEqual(Object.keys(mail).sort(), ['base','row','text']);
    assert.equal(mail.base.length, 2);
    assert.ok(mail.base.every(Number.isFinite));
    assert.equal(vector(mail).length, 1024);
    assert.ok(vector(mail).every(Number.isFinite));
  }
  assert.ok(testIds.every(i => !batches.flat().includes(i) && scoreMail(inbox.messages[i]).first));
});

test('labels in the answer key cannot enter the optimiser and each teaching label changes the fit', () => {
  const original = JSON.stringify(inbox);
  const a = trainInbox(inbox, batches[0], [0,2]);
  const b = trainInbox(inbox, batches[0], [0,2,...testIds]);
  assert.deepEqual(a, b);
  assert.deepEqual(a, trainInbox(inbox, first.labels.ids, first.labels.yes));
  for (const id of batches[0]) {
    const changed = go(testA, 'edit', 'mark=' + id, 'fit');
    const c = trainInbox(inbox, changed.labels.ids, changed.labels.yes);
    assert.notDeepEqual(c.adapter, a.adapter);
    assert.notEqual(scoreMail(inbox.messages[id], c.adapter).first, scoreMail(inbox.messages[id], a.adapter).first);
  }
  assert.equal(go(testA, 'mark=36'), testA);
  assert.equal(go(first, 'set=200'), first);
  assert.equal(JSON.stringify(inbox), original);
});

test('the exported factors match a float64 PyTorch AdamW run and apply directly to the frozen rows', () => {
  const { adapter, trace } = trainInbox(inbox, testB.labels.ids, testB.labels.yes);
  assert.equal(trace.length, 201);
  assert.ok(trace.at(-1).loss < trace[0].loss);
  assert.equal(adapter.down.length, 1024);
  assert.equal(adapter.up.length, 2);
  assert.ok(Math.abs(adapter.up[0] - 1.7881139033416107) < 1e-10);
  assert.ok(Math.abs(adapter.down[0] + 0.003942398329622747) < 1e-10);
  const letter = inbox.messages[35];
  assert.ok(Math.abs(scoreMail(letter, adapter).chance - 0.11379487149804114) < 1e-9);
  for (const item of inbox.messages) {
    const x = vector(item);
    const logits = item.base.map((b, i) => b + adapter.down.reduce((sum, w, j) => sum + w * adapter.up[i] * x[j], 0));
    assert.ok(Math.abs(scoreMail(item, adapter).chance - 1 / (1 + Math.exp(logits[1] - logits[0]))) < 1e-12);
  }
});

test('a perfect practice score can miss a complaint, and another batch can fix it', () => {
  const run = (s) => trainInbox(inbox, s.labels.ids, s.labels.yes);
  assert.equal(run(first).trace.at(-1).right, 4);
  assert.equal(compareMail(inbox, first, run(first).adapter).after, 3);
  assert.equal(compareMail(inbox, testB, run(testB).adapter).after, 4);
  assert.match(view(testA).head, /2\/4 → 3\/4/);
  assert.match(view(testB).head, /3\/4 → 4\/4/);
  assert.equal(go(testA, 'edit').flags.join(), '0,2');
  const use = go(testB, 'apply=mine');
  const off = go(use, 'apply=bare');
  assert.ok(view(use).done);
  assert.notEqual(view(off).board, view(use).board);
  assert.equal(view(go(off,'apply=mine')).board, view(use).board);
  assert.doesNotMatch(view(use).board, /type="range"/);
  const encoded = view(use).copy.match(/charset=utf-8,([^"]+)"/)[1];
  assert.deepEqual(JSON.parse(decodeURIComponent(encoded)), run(testB).adapter);
  for (let i = 0, s = use; i < 8; i++, s = go(s, 'delivery')) {
    for (const id of [...testIds,...batches.flat()]) assert.ok(!view(s).board.includes(inbox.messages[id].text));
  }
});

test('all nontrivial initial filing rules give usable, finite models', () => {
  for (let mask = 1; mask < 15; mask++) {
    const ids = batches[0], flags = ids.filter((id,j) => mask & (1 << j));
    const { trace, adapter } = trainInbox(inbox, ids, flags);
    assert.ok(trace.every(point => Number.isFinite(point.loss)));
    assert.ok(trace.at(-1).loss < trace[0].loss);
    for (const id of testIds) assert.ok(Number.isFinite(scoreMail(inbox.messages[id],adapter).chance));
  }
});

test('a consistent priority rule can still miss a complaint after twelve examples', () => {
  const state = go(lora.start(), 'mark=38', 'reserve', 'teach', 'mark=2', 'fit', 'test',
    'extend', 'mark=6', 'fit', 'test', 'extend', 'mark=10', 'fit', 'test');
  const current = view(state);
  assert.match(current.head, /3\/4 → 3\/4/);
  assert.match(current.board, /4[45]\.\d% first/);
  assert.match(current.copy, /consistent labels/);
  const local = view(go(state, 'apply=mine'));
  assert.ok(local.copy.includes(inbox.messages[0].text));
});
