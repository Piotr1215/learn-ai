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
  return page
    .replace(/css\/style\.css[^"]*/, address('css/style.css'))
    .replace(/(?:<script type="importmap">.*?<\/script>\n)?<script src="js\/boot\.js[^"]*">/s, () => `<script type="importmap">${map}</script>\n<script src="${address('js/boot.js')}">`);
};

if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(new URL('index.html', root), stamped(read('index.html')));
