import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execute, runtime } from '../js/sandbox.js';
import { examples } from '../js/examples.js';
import { highlight, instrument } from '../js/inspect.js';

const interpreter = new WebAssembly.Module(readFileSync(new URL(runtime, import.meta.url)));
const replay = code => execute(interpreter, code, instrument(code));

test('colouring preserves source lines, escapes markup and keeps a final blank line', () => {
  const bundle = readFileSync(new URL('../runtime/lezer-00631fbd.js', import.meta.url));
  assert.equal(createHash('sha256').update(bundle).digest('hex'), '00631fbde5b65dbe2db4d463ff67720050068ce57235a31e7cd3d961278c22eb');
  const paint = highlight('if x > 2:\n    print("<img src=x>") # <script>\n');
  for (const token of ['comment', 'keyword', 'string', 'number']) assert.ok(paint.includes('tok-' + token));
  assert.equal(paint.match(/class="code-line"/g).length, 3);
  assert.doesNotMatch(paint, /<img|<script/);
});

test('each example has a full replay with the same printed output as a normal run', () => {
  for (const [id, { code }] of Object.entries(examples)) {
    const { text, ok, frames, truncated } = replay(code);
    assert.ok(ok, id + ' ' + text);
    assert.equal(truncated, false, id);
    assert.equal(text, execute(interpreter, code).text, id);
    assert.equal(frames.at(-1).line, 0, id);
    assert.ok(frames.length > 2, id);
    assert.ok(frames.slice(0, -1).every(frame => frame.line > 0 && frame.line <= code.split('\n').length), id);
  }
});

test('the rows and local scores are snapshots inside the edited function', () => {
  const result = replay(examples.model.code.replace('2.0', '0'));
  const frames = result.frames.filter(f => f.scope === 'answer' && f.line === 8);
  assert.equal(frames.length, 6);
  assert.equal(frames[0].values.scores, '[]');
  assert.equal(frames[1].values.scores, '[0.0]');
  assert.equal(frames[1].values.row, '[0.2, 1.9]');
  assert.equal(result.text.slice(0, frames[1].printed), '');
  assert.equal(result.text.slice(0, frames[3].printed).trimEnd(), 'Capital of France: Rome');
  assert.equal(result.frames.at(-1).values.scores, undefined);
});

test('loops revisit lines, untrusted output stays text, and tracebacks refer to the editor', () => {
  const result = replay('x = 0\nwhile x < 3:\n x += 1\n print("té", x)\nprint("\\x1e[3,0,{}]\\x1f")');
  assert.deepEqual(result.frames.filter(f => f.line === 2).map(f => f.values.x), ['0','1','2','3']);
  assert.equal(result.text.slice(0, result.frames.filter(f => f.line === 2)[2].printed), 'té 1\nté 2\n');
  assert.match(result.text, /\x1e\[3,0,\{\}\]\x1f/);
  assert.match(replay('x = 2\nprint(3 / (2-x))').text, /line 2, in <module>\nZeroDivisionError/);
  const bounded = replay('for i in range(600):\n x = i\nprint(x)');
  assert.equal(bounded.text, '599');
  assert.equal(bounded.frames.length, 512);
  assert.ok(bounded.truncated);
});
