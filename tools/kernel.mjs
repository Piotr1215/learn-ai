// Builds kernel/kernel.rs into js/kernel.js. Only needed after a change to the Rust file.
//   node tools/kernel.mjs           needs rustc and: rustup target add wasm32-unknown-unknown
//   node tools/kernel.mjs --check   compares the embedded checksums, without a compiler
//   node tools/kernel.mjs --verify-build recompiles and compares the embedded wasm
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
function compile() {
  const dir = mkdtempSync(join(tmpdir(), 'kernel-')), out = join(dir, 'kernel.wasm');
  try {
    execFileSync('rustc', ['--edition', '2021', '--target', 'wasm32-unknown-unknown', '-C', 'opt-level=3', '-C', 'target-feature=+simd128', '-C', 'panic=abort', '-C', 'link-arg=--strip-all',
      '-C', 'link-arg=--export=__heap_base', '--crate-type', 'cdylib', 'kernel/kernel.rs', '-o', out], { cwd: new URL('..', import.meta.url), stdio: 'inherit' });
    return { wasm: readFileSync(out), compiler: execFileSync('rustc', ['--version'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim() };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
function build() {
  const { wasm, compiler } = compile();
  writeFileSync(target, `// Made by tools/kernel.mjs from kernel/kernel.rs. Don't edit it by hand.
export const compiler = '${compiler}';
export const source = '${hash(readFileSync(source))}';
export const sha256 = '${hash(wasm)}';
const text = '${wasm.toString('base64')}';
export const bytes = () => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
`);
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (process.argv.includes('--verify-build')) {
    const { wasm, compiler } = compile();
    const k = await import(target);
    const source = k.source === hash(readFileSync(new URL('../kernel/kernel.rs', import.meta.url)));
    const same = Buffer.from(k.bytes()).equals(wasm) && k.compiler === compiler;
    console.log({ compiler, source, same });
    if (!source || !same) process.exitCode = 1;
  } else {
    if (!process.argv.includes('--check')) build();
    const ok = await check();
    console.log(ok);
    if (!ok.source || !ok.wasm) process.exitCode = 1;
  }
}
