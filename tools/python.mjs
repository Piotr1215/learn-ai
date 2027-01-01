// Run every full Python program twice: as it is, and with the change that its text suggests.
//   node tools/python.mjs            all of them through uv, which gets PyTorch and NumPy on the first run
//   node tools/python.mjs --plain    only those that need nothing but Python. The offline tests do this
//   node tools/python.mjs --external only those that use installed packages
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { examples } from '../js/examples.js';

const path = (slug) => fileURLToPath(new URL(`../python/${slug}.py`, import.meta.url));
// Programs without options are changed in a constant. The text names the same change.
export const edits = {
  loss: ['[0.01, 0.40]', '[0.45, 0.40]'],
  descent: ['signal = 1.0', 'signal = -1.0'],
  stride: ['steps = 2\n', 'steps = 20\n'],
  backpropagation: ['target = 1', 'target = 0'],
  exam: ['add_questions = False', 'add_questions = True'],
  rows: ['THRESHOLDS = (0.25, 0.35)', 'THRESHOLDS = (0.15, 0.25)'],
  attention: ['SPOTS = (2, 7)', 'SPOTS = (3, 6)'],
  heads: ['SETTINGS = ("none", "14.5", "14.7")', 'SETTINGS = ("none", "3.3", "3.13")'],
  layers: ['EXIT = 26', 'EXIT = 20'],
  chances: ['TEMPERATURES = (0.0, 0.5, 1.0)', 'TEMPERATURES = (0.25, 1.25)'],
  bert: ['NOTICE_IDS = (1, 2, 3)', 'NOTICE_IDS = (0, 4)'],
};
export const options = (slug) => examples[slug].full.try.match(/^Try (--.+?) to /)?.[1].split(' ') ?? null;
// The changed copy runs in memory, as if it were the file itself.
const patched = 'import os, sys\np, a, b = sys.argv[1:4]\nsys.path.insert(0, os.path.dirname(p))\nsys.argv = [p]\ns = open(p, encoding="utf-8").read()\nassert s.count(a) == 1, "The suggested change no longer fits"\nexec(compile(s.replace(a, b), p, "exec"), {"__name__": "__main__", "__file__": p})';

const call = (command, args) => new Promise((done) => execFile(command, args, { timeout: 170000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }, (error, out, err) => done({ ok: !error, out, err: err.trim() || error?.message || '' })));
const python = (needs, args) => {
  if (needs===null) return call('python3',args);
  if (process.env.LEARN_AI_PYTHON) return call(process.env.LEARN_AI_PYTHON,args);
  return call('uv', ['run', '-q', '--no-project', ...needs.flatMap((x) => ['--with', x]), 'python', ...args]);
};

export async function tryOut(slug, plain) {
  const needs = plain ? null : examples[slug].full.dependencies, flags = options(slug);
  const first = await python(needs, [path(slug)]);
  const second = await python(needs, flags ? [path(slug), ...flags] : ['-c', patched, path(slug), ...edits[slug]]);
  const problems = [];
  for (const [name, run] of [['as it is', first], ['with the suggested change', second]]) {
    if (!run.ok || !run.out.trim()) problems.push(`${slug} fails ${name}: ${run.err.slice(-400)}`);
    else if (run.err) problems.push(`${slug} prints a warning ${name}: ${run.err.slice(0, 200)}`);
  }
  if (!problems.length && first.out === second.out) problems.push(`${slug}: the suggested change shows nothing new`);
  return problems;
}
export const plain = Object.keys(examples).filter((slug) => !examples[slug].full.dependencies.length);
export const external = Object.keys(examples).filter((slug) => examples[slug].full.dependencies.length);

export async function all(slugs, only) {
  const queue = [...slugs], problems = [];
  await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, async () => { while (queue.length) problems.push(...await tryOut(queue.shift(), only)); }));
  return problems;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const allowed = new Set(['--plain', '--external']);
  const flags = process.argv.slice(2);
  if (flags.some((flag) => !allowed.has(flag)) || flags.length > 1) {
    console.error('Usage: node tools/python.mjs [--plain|--external]');
    process.exitCode = 2;
  } else {
    const only = flags[0] === '--plain';
    const slugs = only ? plain : flags[0] === '--external' ? external : Object.keys(examples);
    const problems = await all(slugs, only);
    console.log(problems.join('\n') || `${slugs.length} programs run, each also with its suggested change`);
    process.exitCode = problems.length ? 1 : 0;
  }
}
