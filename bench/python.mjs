import * as browsers from 'playwright-core'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs';
import { execute, runtime } from '../js/sandbox.js'; import { examples } from '../js/examples.js'; import { changed } from '../js/notebook.js'; import { trace } from './python.js';
const type = { js: 'text/javascript', html: 'text/html', wasm: 'application/wasm' }, root = new URL('../', import.meta.url), server = createServer(async (q, r) => { try { const path = q.url.split('?')[0]; if (path.includes('..')) throw 0; r.setHeader('content-type', type[path.split('.').at(-1)] ?? 'text/plain'); r.end(await readFile(new URL('.' + path, root))); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1'); await new Promise((y) => server.once('listening', y));
const name = process.argv[2], browser = await browsers[name === 'chrome' ? 'chromium' : name].launch(name === 'chrome' ? { channel: 'chrome' } : {}), page = await browser.newPage(); let bad = 0;
const say = (what, ok, more = '') => { if (!ok) bad += 1; console.log(`PROOF | ${name} ${process.platform} ${process.arch} | ${what} | ${ok ? 'ok' : 'DIFFERENT'} ${more}`); };
page.on('pageerror', (e) => { console.log('page error', e.message); bad += 1; });
await page.goto(`http://127.0.0.1:${server.address().port}/bench/python.html`); await page.waitForFunction(() => window.ready);
const mod = new WebAssembly.Module(readFileSync(new URL(runtime, new URL('../js/', import.meta.url))));
const churn = 'def churn():\n    for r in range(400):\n        junk = [float(i) for i in range(500)]\n    return 1.5\n';
const hard = { sum: [`${churn}\nprint(sum(churn() for _ in range(3)))`, '4.5'], list: [`DATA = [${Array.from({ length: 1200 }, (_, i) => i).join(',')}]\n${churn}print(churn())\nprint(len(DATA), sum(DATA))`, '1.5\n1200 719400'] };
for (const [what, [source, answer]] of Object.entries(hard)) { const r = await page.evaluate((s) => window.python(s), source); say(what, r.ok && r.text === answer, JSON.stringify(r.text)); }
let n = 0, right = 0;
for (const [slug, x] of Object.entries(examples)) for (const code of [x.code, changed(x.code, x.swap)]) { n += 1; const here = execute(mod, code), there = await page.evaluate((s) => window.python(s), code); if (there.ok && there.text === here.text) right += 1; else console.log(slug, there.text); }
say('examples', n === right, `${right} of ${n}`);
for (const width of [176, 568]) { const t = performance.now(), there = await page.evaluate((w) => window.trace(w), width); say(`moments ${width}`, there === await trace(width), `${Math.round(performance.now() - t)} ms, ${there.length} characters`); }
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
