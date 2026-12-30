import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialFactors, scoreMail, trainInbox, vector } from '../js/adapter.js';
import { number } from '../js/html.js';
import { lora, batches, testIds, compareMail } from '../js/play/inbox.js';

const inbox = JSON.parse(readFileSync(new URL('../data/inbox.json', import.meta.url)));
const go = (s, ...actions) => actions.reduce((prev, item) => {
  const [action, value] = item.split('=');
  return lora.act(Object.freeze(prev), action, value);
}, s);
const view = s => lora.draw(s, { inbox });
const labelled = go(lora.start(), 'mark=36', 'mark=38');
const teaching = go(labelled, 'stage=1', 'mark=0', 'mark=2');
const first = go(teaching, 'fit');
const second = go(first, 'stage=1', 'pages=1', 'mark=4', 'mark=6', 'fit');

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

test('test labels stay outside the optimiser and each teaching label changes the fit', () => {
  const original = JSON.stringify(inbox);
  const a = trainInbox(inbox, batches[0], [0,2]);
  assert.deepEqual(a, trainInbox(inbox, batches[0], [0,2,...testIds]));
  assert.deepEqual(a, trainInbox(inbox, first.labels.ids, first.labels.yes));
  for (const id of batches[0]) {
    const changed = go(first, 'stage=1', 'mark=' + id, 'fit');
    const c = trainInbox(inbox, changed.labels.ids, changed.labels.yes);
    assert.notDeepEqual(c.adapter, a.adapter);
    assert.notEqual(scoreMail(inbox.messages[id], c.adapter).first, scoreMail(inbox.messages[id], a.adapter).first);
  }
  assert.equal(JSON.stringify(inbox), original);
});

test('the displayed values use the real initial and trained factors and saved scores', () => {
  const starting = trainInbox(inbox, first.labels.ids, first.labels.yes, 0).adapter;
  assert.deepEqual(initialFactors(inbox.width), { down: starting.down, up: starting.up });
  const trained = trainInbox(inbox, first.labels.ids, first.labels.yes).adapter;
  const message = inbox.messages[testIds[0]], x = vector(message);
  const narrow = x.reduce((sum, value, i) => sum + value * trained.down[i], 0);
  const html = view(go(first, 'stage=3'));
  for (let i = 0; i < 2; i++) {
    assert.ok(html.board.includes(number(message.base[i], 3)));
    assert.ok(html.board.includes(number(narrow * trained.up[i], 3)));
    assert.ok(html.board.includes(number(message.base[i] + narrow * trained.up[i], 3)));
    assert.ok(html.copy.includes(number(trained.up[i], 6)));
  }
  assert.match(html.copy, /before → after/);
});

test('the factors match a float64 PyTorch AdamW run and apply to the frozen rows', () => {
  const { adapter, trace } = trainInbox(inbox, second.labels.ids, second.labels.yes);
  assert.equal(trace.length, 201);
  assert.ok(trace.at(-1).loss < trace[0].loss);
  assert.equal(adapter.down.length, 1024);
  assert.equal(adapter.up.length, 2);
  assert.ok(Math.abs(adapter.up[0] - 1.7881139033416107) < 1e-10);
  assert.ok(Math.abs(adapter.down[0] + 0.003942398329622747) < 1e-10);
  assert.ok(Math.abs(scoreMail(inbox.messages[35], adapter).chance - 0.11379487149804114) < 1e-9);
  for (const item of inbox.messages) {
    const x = vector(item);
    const logits = item.base.map((b, i) => b + adapter.down.reduce((sum, w, j) => sum + w * adapter.up[i] * x[j], 0));
    assert.ok(Math.abs(scoreMail(item, adapter).chance - 1 / (1 + Math.exp(logits[1] - logits[0]))) < 1e-12);
  }
});

test('held-out test, correction and fresh mail follow the visitor’s labels', () => {
  const firstModel = trainInbox(inbox, first.labels.ids, first.labels.yes);
  const secondModel = trainInbox(inbox, second.labels.ids, second.labels.yes);
  assert.equal(firstModel.trace.at(-1).right, 4);
  assert.equal(compareMail(inbox, first, firstModel.adapter).after, 3);
  assert.equal(compareMail(inbox, second, secondModel.adapter).after, 4);
  assert.match(view(first).board, /Original: <b>2 of 4<\/b>.*<b>3 of 4<\/b>/s);
  assert.match(view(second).board, /previous run: 3 of 4/);
  const weights = go(second, 'stage=3');
  assert.match(view(weights).board, /Frozen score.*Add-on.*Together/s);
  assert.match(view(weights).copy, /1,024 weights and an up factor of two/);
  assert.notEqual(view(weights).board, view(go(weights, 'inspect=39')).board);
  const encoded = view(weights).board.match(/charset=utf-8,([^\"]+)"/)[1];
  assert.deepEqual(JSON.parse(decodeURIComponent(encoded)), secondModel.adapter);
  const fresh = go(second, 'stage=4');
  assert.ok(view(fresh).done);
  assert.notEqual(view(fresh).board, view(go(fresh, 'delivery=1')).board);
  for (let d = 0; d < 8; d++) {
    const delivery = view(go(fresh, 'delivery=' + d));
    for (const id of [...testIds, ...batches.flat()]) assert.ok(!delivery.board.includes(inbox.messages[id].text));
    assert.equal(delivery.actions, '');
  }
});

test('stages preserve work and a new label requires another training run', () => {
  const back = go(first, 'stage=1');
  assert.deepEqual(back.keep, labelled.keep);
  const changed = go(back, 'mark=0');
  assert.deepEqual(changed.labels, first.labels);
  assert.match(view(changed).copy, /not been trained yet/);
  const retrained = go(changed, 'fit');
  assert.notDeepEqual(retrained.labels, first.labels);
  assert.deepEqual(retrained.previous, first.labels);
  assert.deepEqual(go(retrained, 'stage=0').keep, labelled.keep);
  const revised = go(retrained, 'stage=0', 'mark=36', 'stage=2');
  assert.match(view(revised).copy, /practice check/);
  assert.equal(go(lora.start(), 'stage=1').at, 0);
  assert.equal(go(teaching, 'stage=2').at, 1);
});

test('all nontrivial initial filing rules give finite, improving models', () => {
  for (let mask = 1; mask < 15; mask++) {
    const ids = batches[0], flags = ids.filter((id,j) => mask & (1 << j));
    const { trace, adapter } = trainInbox(inbox, ids, flags);
    assert.ok(trace.every(point => Number.isFinite(point.loss)));
    assert.ok(trace.at(-1).loss < trace[0].loss);
    for (const id of testIds) assert.ok(Number.isFinite(scoreMail(inbox.messages[id],adapter).chance));
  }
});
