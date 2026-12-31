// The measured add-ons that the LoRA lesson tells about: a rank-one correction on two frozen output rows of Qwen3 0.6B.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreMail, trainInbox, vector } from '../js/adapter.js';
import { adapter as lesson } from '../js/lessons/part6.js';

const inbox = JSON.parse(readFileSync(new URL('../data/inbox.json', import.meta.url)));
const urgent = (i) => i % 4 === 0, money = (i) => i % 4 === 1; // how tools/inbox.py orders its messages
const range = (from, to) => Array.from({ length: to - from }, (_, i) => from + i);
const train = (ids, wish, steps) => trainInbox(inbox, ids, ids.filter(wish), steps);
const front = train(range(0, 4), urgent), accounts = train(range(0, 8), money);
const said = (i, file) => scoreMail(inbox.messages[i], file.adapter).first;
const text = lesson.happened.join(' ');

test('every message has a frozen row and two scores, and training leaves them alone', () => {
  const before = JSON.stringify(inbox);
  assert.equal(new Set(inbox.messages.map((m) => m.text)).size, 48);
  for (const mail of inbox.messages) { assert.equal(vector(mail).length, 1024); assert.ok([...mail.base, ...vector(mail)].every(Number.isFinite)); }
  train(range(0, 12), urgent);
  assert.equal(JSON.stringify(inbox), before);
});

test('the factors match a float64 PyTorch AdamW run', () => {
  const { adapter, trace } = trainInbox(inbox, [3, 0, 1, 2, 4, 7, 6, 5], [0, 2, 4, 6]);
  assert.equal(trace.length, 201);
  assert.ok(trace.at(-1).loss < trace[0].loss);
  assert.deepEqual([adapter.down.length, adapter.up.length], [1024, 2]);
  assert.ok(Math.abs(adapter.up[0] - 1.7881139033416107) < 1e-10);
  assert.ok(Math.abs(adapter.down[0] + 0.003942398329622747) < 1e-10);
});

test('the counts in the lesson are the measured ones', () => {
  const right = (file, wish) => range(12, 48).filter((i) => said(i, file) === wish(i)).length;
  assert.deepEqual([right(front, urgent), right(accounts, money)], [32, 26]);
  assert.ok(text.includes('On 36 messages that they hadn’t seen, the first was right 32 times and the second 26 times.'));
  assert.equal(inbox.messages.filter((m) => scoreMail(m).first).length, 46);
});

test('the two messages in the table get opposite answers from the same model', () => {
  for (const [i, answers] of [[36, [true, false]], [37, [false, true]]]) {
    assert.ok(text.includes(inbox.messages[i].text), inbox.messages[i].text);
    assert.deepEqual([said(i, front), said(i, accounts)], answers);
  }
});
