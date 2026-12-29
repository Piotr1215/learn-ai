import { entries, find } from './entries.js';
import { mark } from './art.js';
import { escape } from './html.js';
import { morph } from './morph.js';
import * as store from './store.js';
import home from './views/home.js';

const main = document.getElementById('main');
const announce = document.getElementById('announce');
const restart = document.getElementById('restart');
const sheet = document.getElementById('questions');
const root = document.documentElement;

let entry; // the open stop, or undefined on the start page
let history = []; // every state of this visit, the last one is on the screen
let carried; // a state that a link takes along instead of a fresh start
const latest = {}; // the last state of each stop in this visit

const state = () => history.at(-1);

function draw({ focus } = {}) {
  if (!entry) {
    morph(main, home(entries, store.get('last')));
  } else {
    const { lead, work, say, foot } = entry.view.draw(state(), latest);
    morph(main, `<article class="wide activity" data-key="${entry.slug}" id="activity">
      <div class="ask"><h1 tabindex="-1">${escape(entry.question)}</h1><p class="lead">${lead}</p></div>
      <div class="work">${work}</div>
      ${say ? `<p class="say">${say}</p>` : ''}
      <div class="foot">${history.length > 1 ? '<button type="button" data-act="undo">Undo</button>' : '<button type="button" data-act="undo" disabled>Undo</button>'}${foot ?? ''}</div>
    </article>`);
  }
  if (focus) main.querySelector('h1')?.focus({ preventScroll: true });
}

function tell(text) {
  announce.textContent = '';
  if (text) requestAnimationFrame(() => { announce.textContent = text; });
}

function change(next, { replace } = {}) {
  if (!next || next === state()) return;
  if (replace) history[history.length - 1] = next; else history.push(next);
  latest[entry.slug] = next;
  store.set('last', { slug: entry.slug, state: next });
  const inMain = main.contains(document.activeElement) && document.activeElement !== main;
  draw();
  // The control that was just used can be gone. Then the focus goes where the story goes on.
  if (inMain && document.activeElement === document.body) (main.querySelector(entry.view.focus) ?? main.querySelector('h1')).focus({ preventScroll: true });
  tell(entry.view.tell?.(next));
}

function act(name, value, options) {
  if (!entry) return;
  if (name === 'undo') {
    if (history.length < 2) return;
    history.pop();
    latest[entry.slug] = state();
    draw();
    tell(entry.view.tell?.(state()));
    return;
  }
  // Restart can be undone like any other change.
  change(name === 'restart' ? entry.view.start() : entry.view.act(state(), name, value), options);
}

function route({ first } = {}) {
  const slug = location.hash.slice(1);
  entry = find(slug);
  if (entry) {
    history = [carried ?? entry.view.start(latest)];
    latest[slug] = state();
  }
  carried = undefined;
  restart.hidden = !entry;
  document.title = entry ? `${entry.question} AI by hand` : 'AI by hand';
  if (sheet.open) sheet.close();
  draw({ focus: !first });
  if (!first) scrollTo(0, 0);
}

// Links and buttons

document.addEventListener('click', (event) => {
  const skip = event.target.closest('[data-skip]');
  if (skip) { event.preventDefault(); main.focus(); return; }
  const keep = event.target.closest('a[data-keep]');
  if (keep) {
    const last = store.get('last');
    const slug = keep.hash.slice(1);
    carried = keep.dataset.keep === 'last' && last?.slug === slug ? last.state : latest[slug];
    if (location.hash === keep.hash) { event.preventDefault(); route(); }
    return;
  }
  const again = event.target.closest('a[href^="#"]');
  if (again && again.hash === location.hash) { event.preventDefault(); route(); return; }
  const button = event.target.closest('button[data-act]');
  if (button) act(button.dataset.act, button.dataset.value);
});

let sliding = false; // one drag of a slider is one step for Undo
main.addEventListener('input', (event) => {
  const input = event.target.closest('input[data-act]');
  if (!input) return;
  act(input.dataset.act, input.type === 'checkbox' ? input.checked : input.value, { replace: sliding });
  sliding = input.type === 'range';
});
main.addEventListener('change', () => { sliding = false; });

restart.addEventListener('click', () => act('restart'));

// Keys, only while the activity has the focus

const keys = { z: 'undo', r: 'restart' };
document.addEventListener('keydown', (event) => {
  if (!entry || sheet.open || event.repeat || event.ctrlKey || event.metaKey || event.altKey || store.get('keys') === false) return;
  if (event.target !== document.body && !main.contains(event.target)) return;
  if (event.target.closest('input, select, textarea')) return;
  const key = event.key.toLowerCase();
  const target = main.querySelector(`[data-hotkey="${CSS.escape(key)}"]:not([disabled])`);
  if (target) { event.preventDefault(); target.click(); } else if (keys[key]) act(keys[key]);
});

// The Questions sheet

function drawSheet() {
  sheet.innerHTML = `<form method="dialog"><h2 id="questions-title">Questions</h2><button aria-label="Close questions">Close</button></form>
    <ol>${entries.map((x) => `<li><a href="#${x.slug}"${x === entry ? ' aria-current="page"' : ''}>${escape(x.question)}</a></li>`).join('')}</ol>
    <label class="switch"><input type="checkbox" id="keys" ${store.get('keys') === false ? '' : 'checked'}> Use single keys</label>
    <p class="keys">1 and 2 choose, Z undoes, R restarts, I looks inside, N goes to the next question.</p>`;
}
document.getElementById('open-questions').addEventListener('click', () => { drawSheet(); sheet.showModal(); });
sheet.addEventListener('click', (event) => { if (event.target === sheet) sheet.close(); });
sheet.addEventListener('change', (event) => { if (event.target.id === 'keys') store.set('keys', event.target.checked); });

// Light and dark

const appearance = document.getElementById('appearance');
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
const label = () => appearance.setAttribute('aria-label', `Appearance: switch to ${isDark() ? 'light' : 'dark'}`);
if (store.get('theme')) root.dataset.theme = store.get('theme');
appearance.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  store.set('theme', root.dataset.theme);
  label();
});
label();

document.getElementById('mark').innerHTML = mark();
addEventListener('hashchange', () => route());
route({ first: true });
