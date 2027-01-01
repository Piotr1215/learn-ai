import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { external, plain } from '../tools/python.mjs';
import { check } from '../tools/kernel.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('kernel embed checks its source and wasm hashes', async () => {
  assert.deepEqual(await check(), { source: true, wasm: true });
});

test('storyboard rejects an unknown lesson slug', () => {
  const result = spawnSync(process.execPath, ['tools/storyboard.mjs', 'qa-no-such-lesson'], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown lesson: qa-no-such-lesson/);
  assert.equal(result.stdout, '');
});

test('Python runner exposes the ten external programs separately', () => {
  assert.deepEqual([...external].sort(), ['attention', 'backpropagation', 'descent', 'exam', 'layers', 'lora', 'loss', 'preference', 'rows', 'stride']);
  assert.equal(plain.length, 23);
  const bad = spawnSync(process.execPath, ['tools/python.mjs', '--not-a-mode'], { cwd: root, encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /Usage:/);
});

test('recording tools parse as Python and pin the recorded model revisions', () => {
  const scripts = readdirSync(new URL('../tools/', import.meta.url)).filter((name) => name.endsWith('.py')).map((name) => `tools/${name}`);
  execFileSync('python3', ['-c', 'import ast, pathlib, sys; [ast.parse(pathlib.Path(p).read_text(encoding="utf-8"), filename=p) for p in sys.argv[1:]]', ...scripts], { cwd: root });
  const pinned = {
    answers: ['da87bfb608c14b7cf20ba1ce41287e8de496c0cd', 'c1899de289a04d12100db370d81485cdf75e47ca', '86b5e0934494bd15c9632b12f734a8a67f723594'],
    damage: ['c1899de289a04d12100db370d81485cdf75e47ca'],
    labels: ['da87bfb608c14b7cf20ba1ce41287e8de496c0cd'],
    letters: ['c1899de289a04d12100db370d81485cdf75e47ca'],
    record: ['c1899de289a04d12100db370d81485cdf75e47ca'],
    sheets: ['c1899de289a04d12100db370d81485cdf75e47ca'],
  };
  for (const [name, revisions] of Object.entries(pinned)) {
    const source = readFileSync(new URL(`../tools/${name}.py`, import.meta.url), 'utf8');
    for (const revision of revisions) assert.ok(source.includes(revision), `${name} is missing ${revision}`);
  }
  for (const name of ['library', 'lora', 'file']) assert.match(readFileSync(new URL(`../tools/${name}.py`, import.meta.url), 'utf8'), /future/i);
});
