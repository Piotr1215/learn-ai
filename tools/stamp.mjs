// Gives every script and the stylesheet an address that changes with its content, and writes the addresses into index.html.
// Browsers keep files for a while, some of them for hours. Without this, an update can meet old scripts and the page falls apart.
//   npm run stamp    after every change in js/ or css/
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const address = (file) => `${file}?v=${createHash('sha256').update(read(file)).digest('hex').slice(0, 8)}`;

export const stamped = (page) => {
  const scripts = readdirSync(new URL('js/', root), { recursive: true }).map((f) => `js/${f}`).filter((f) => f.endsWith('.js') && f !== 'js/boot.js').sort();
  const map = JSON.stringify({ imports: Object.fromEntries(scripts.map((f) => [`./${f}`, `./${address(f)}`])) });
  // The import map is the only inline script. Python runs in WebAssembly and
  // the training worker starts from a blob of the course's own code.
  const hash = createHash('sha256').update(map).digest('base64');
  // A static page cannot name its own commit. A release can pin the preceding
  // source commit. Drop that pin as soon as any script or the stylesheet changes.
  const build = createHash('sha256').update(map + address('js/boot.js') + address('css/style.css')).digest('hex').slice(0,12);
  const pin = page.match(/<meta name="learn-ai-build" content="([a-f0-9]{12})" data-source="([a-f0-9]{40})">/);
  const source = pin?.[1]===build ? ` data-source="${pin[2]}"` : '';
  const policy = `default-src 'self'; base-uri 'none'; script-src 'self' 'wasm-unsafe-eval' 'sha256-${hash}'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; form-action 'self'`;
  return page
    .replace(/(?:<meta name="learn-ai-build" [^>]+>\n)?<title>Learn AI<\/title>/, `<meta name="learn-ai-build" content="${build}"${source}>\n<title>Learn AI</title>`)
    .replace(/<meta charset="utf-8">(?:\n<meta http-equiv="Content-Security-Policy" content="[^"]*">)?/, `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${policy}">`)
    .replace(/css\/style\.css[^"]*/, address('css/style.css'))
    .replace(/(?:<script type="importmap">.*?<\/script>\n)?<script src="js\/boot\.js[^"]*">/s, () => `<script type="importmap">${map}</script>\n<script src="${address('js/boot.js')}">`);
};

if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(new URL('index.html', root), stamped(read('index.html')));
