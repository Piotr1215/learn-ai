import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { external, plain } from '../tools/python.mjs';
import { examples } from '../js/examples.js';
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
  execFileSync('python3', ['-c', `
import ast, pathlib, sys
for p in sys.argv[1:]:
    tree = ast.parse(pathlib.Path(p).read_text(encoding="utf-8"), filename=p)
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and getattr(node.func, "attr", "") == "from_pretrained":
            assert any(k.arg == "revision" for k in node.keywords), f"{p}:{node.lineno} missing revision"
`, ...scripts], { cwd: root });
  const pinned = {
    answers: ['da87bfb608c14b7cf20ba1ce41287e8de496c0cd', 'c1899de289a04d12100db370d81485cdf75e47ca', '86b5e0934494bd15c9632b12f734a8a67f723594'],
    damage: ['c1899de289a04d12100db370d81485cdf75e47ca'],
    labels: ['da87bfb608c14b7cf20ba1ce41287e8de496c0cd'],
    letters: ['c1899de289a04d12100db370d81485cdf75e47ca'],
    record: ['c1899de289a04d12100db370d81485cdf75e47ca'],
    library: ['c1899de289a04d12100db370d81485cdf75e47ca'],
    lora: ['c1899de289a04d12100db370d81485cdf75e47ca'],
    sheets: ['c1899de289a04d12100db370d81485cdf75e47ca'],
  };
  for (const [name, revisions] of Object.entries(pinned)) {
    const source = readFileSync(new URL(`../tools/${name}.py`, import.meta.url), 'utf8');
    for (const revision of revisions) assert.ok(source.includes(revision), `${name} is missing ${revision}`);
  }
  for (const name of ['library', 'lora', 'file']) assert.match(readFileSync(new URL(`../tools/${name}.py`, import.meta.url), 'utf8'), /future/i);
});

test('the recording and companion jobs use the same locked CPU wheels', () => {
  const file=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
  for (const name of ['check','record']) {
    const workflow=file(`.github/workflows/${name}.yml`);
    assert.match(workflow,/bash tools\/prepare-python\.sh/);
    assert.doesNotMatch(workflow,/--extra-index-url/);
  }
  const script=file('tools/prepare-python.sh');
  assert.match(script,/bin\/pip" install .*--require-hashes -r \.github\/uv-bootstrap\.txt/);
  assert.match(file('.github/uv-bootstrap.txt').trim(),/^uv==\d+\.\d+\.\d+ --hash=sha256:[a-f0-9]{64}$/);
  assert.match(script,/--no-index .*--require-hashes -r \.github\/pylock.record.toml/);
  const lock=file('.github/pylock.record.toml').split('[[packages]]').slice(1);
  assert(lock.length>0);
  for (const item of lock) {
    const urls=[...item.matchAll(/url = "([^"]+)"/g)];
    assert(urls.length && urls.every(([,url])=>/^https:\/\/(files\.pythonhosted\.org|download-r2\.pytorch\.org)\//.test(url)));
    assert.equal(urls.length,[...item.matchAll(/sha256 = "[a-f0-9]{64}"/g)].length);
  }
  for (const slug of external) {
    const {dependencies}=examples[slug].full;
    for (const dep of dependencies) {
      assert.match(dep,/^\w+==\d+\.\d+\.\d+/);
      if (dep.includes("python_version < '3.11'")) continue;
      const [name,version]=dep.split(';')[0].split('==');
      assert(lock.some(p=>p.includes(`name = "${name}"\nversion = "${version}${name==='torch'?'+cpu':''}"`)),dep);
    }
    if(dependencies.some(dep=>dep.startsWith('torch==')))
      assert.match(file(`python/${slug}.py`),/# requires-python = ">=3\.11"/);
  }
});
