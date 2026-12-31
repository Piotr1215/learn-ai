// Builds kernel/kernel.rs into js/kernel.js. Only needed after a change to the Rust file.
//   node tools/kernel.mjs           needs rustc and: rustup target add wasm32-unknown-unknown
//   node tools/kernel.mjs --check   compares the checksums, without a compiler
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const source = new URL('../kernel/kernel.rs', import.meta.url), target = new URL('../js/kernel.js', import.meta.url);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
export async function check() {
  const k = await import(target);
  return { source: k.source === hash(readFileSync(source)), wasm: k.sha256 === hash(k.bytes()) };
}
function build() {
  const dir = mkdtempSync(join(tmpdir(), 'kernel-')), out = join(dir, 'kernel.wasm');
  try {
    execFileSync('rustc', ['--edition', '2021', '--target', 'wasm32-unknown-unknown', '-C', 'opt-level=3', '-C', 'target-feature=+simd128', '-C', 'panic=abort', '-C', 'link-arg=--strip-all',
      '-C', 'link-arg=--export=__heap_base', '--crate-type', 'cdylib', new URL(source).pathname, '-o', out], { stdio: 'inherit' });
    const wasm = readFileSync(out), compiler = execFileSync('rustc', ['--version'], { encoding: 'utf8' }).trim();
    writeFileSync(target, `// Made by tools/kernel.mjs from kernel/kernel.rs. Don't edit it by hand.
export const compiler = '${compiler}';
export const source = '${hash(readFileSync(source))}';
export const sha256 = '${hash(wasm)}';
const text = '${wasm.toString('base64')}';
export const bytes = () => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (!process.argv.includes('--check')) build();
  const ok = await check();
  console.log(ok);
  if (!ok.source || !ok.wasm) process.exitCode = 1;
}
