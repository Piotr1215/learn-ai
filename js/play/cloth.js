// A finished cloth stays as it is. The reader lays threads along the top and the side of a clear layer, and colour appears where two of them cross.
// This is how a low-rank add-on works: thin strips whose crossings give a whole table of changes. Threads are on or off here. Real ones have strengths.
import { choice, go, look } from '../kit.js';
import { trainInbox, scoreMail } from '../adapter.js';
import { escape } from '../html.js';

const path = ['Lay some threads', 'Make a pattern', 'Lift the layer', 'Try a diagonal'];
export const SIZE = 6;
const lines = Array.from({ length: SIZE }, (_, i) => i), empty = { rows: [], cols: [] };
export const dots = (r, c) => r % 2 === 1 && c % 2 === 1;
export const corners = (r, c) => (r < 2 && c < 2) || (r > 3 && c > 3);
const other = { rows: [0, 1, 4, 5], cols: [2, 3] };
export const crossed = ({ rows, cols }, r, c) => rows.includes(r) && cols.includes(c);
export const covered = (layers, r, c) => layers.some((layer) => crossed(layer, r, c));
const squares = lines.flatMap((r) => lines.map((c) => [r, c]));
export const missing = (layers, want) => squares.filter(([r, c]) => want(r, c) && !covered(layers, r, c));
export const extra = (layers, want) => squares.filter(([r, c]) => !want(r, c) && covered(layers, r, c));
const solved = (layers, want) => !missing(layers, want).length && !extra(layers, want).length;
const any = (layers) => squares.some(([r, c]) => covered(layers, r, c));

const place = (i) => ['first', 'second', 'third', 'fourth', 'fifth', 'last'][i];
const tone = ['gold', 'red'];
// The woven bird never changes. It is drawn once, and every layer lies on top of it.
const woven = `<svg class="woven" viewBox="0 0 120 120" aria-hidden="true"><defs><pattern id="weave" width="4" height="4" patternUnits="userSpaceOnUse"><path class="warp" d="M0 0h2v2H0zM2 2h2v2H2z"/><path class="weft" d="M2 0h2v2H2zM0 2h2v2H0z"/></pattern></defs>
<rect class="ground" width="120" height="120"/><path class="hem" d="M0 6l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6V0H0zM0 114l6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6v6H0z"/>
<path class="leaf" d="M60 108V84M60 98l-14-8M60 98l14-8M60 104l-20-4M60 104l20-4"/><path class="bird" d="M22 58c4-20 22-28 38-20l10-12c10-6 22 0 22 10l12 4-12 5c0 20-12 36-32 36-12 0-20-6-24-14L16 78l2-10-10-4z"/><path class="wing" d="M40 58c10-8 26-6 32 6-8 8-24 8-32-6z"/><circle class="eye" cx="82" cy="35" r="2.6"/><path class="leg" d="M56 80v6M66 80v6"/><rect class="threads" width="120" height="120" fill="url(#weave)"/></svg>`;
// Every thread and every crossing is always there, and a class shows it. So they can run in and out instead of jumping.
function sheet(layer, i, want, away = false) {
  const on = (yes) => (yes ? ' on' : '');
  return `<div class="layer ${tone[i]}${away ? ' away' : ''}">${lines.map((r) => `<i class="across${on(layer.rows.includes(r))}" style="--n:${r}"></i>`).join('')}${lines.map((c) => `<i class="down${on(layer.cols.includes(c))}" style="--n:${c}"></i>`).join('')}${squares.map(([r, c]) =>
    `<b class="knot${on(crossed(layer, r, c))}" style="--r:${r};--c:${c}">${want && crossed(layer, r, c) && !want(r, c) ? '×' : ''}</b>`).join('')}</div>`;
}
function cloth(layers, { want, active = 0, fixed = false, away = [] } = {}) {
  const targets = want === dots ? 'Every other row and column has targets, starting with the second.' :
    want === corners ? 'Targets fill a square two rows by two columns in the top left and bottom right.' : '';
  const thread = (kind, i) => {
    const on = layers[active][kind].includes(i), down = kind === 'cols';
    return `<button type="button" class="thread ${kind} ${tone[active]}" data-act="lay" data-name="${kind}" data-value="${i}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Lay'} a thread ${down ? 'down' : 'across'} the ${place(i)} ${down ? 'column' : 'row'}"></button>`;
  };
  const seen = layers.filter((_, i) => !away[i]);
  const said = want ? `${missing(seen, want).length ? 'Some ringed squares have no colour yet.' : 'Every ringed square is coloured.'} ${extra(seen, want).length ? 'Some colour lies outside the rings.' : 'No colour lies outside the rings.'}` : any(seen) ? 'Colour covers parts of a woven bird.' : 'A woven bird, with nothing on it.';
  return `<span class="sr">${targets}</span><div class="loom${fixed ? ' still' : ''}">${fixed ? '' : `<div class="ends top">${lines.map((c) => thread('cols', c)).join('')}</div><div class="ends side">${lines.map((r) => thread('rows', r)).join('')}</div>`}
    <div class="cloth">${woven}${want ? squares.filter(([r, c]) => want(r, c)).map(([r, c]) => `<span class="ring" style="--r:${r};--c:${c}"></span>`).join('') : ''}${layers.map((layer, i) => sheet(layer, i, want, away[i])).join('')}</div></div><p class="sr" role="status">${said}</p>`;
}

function first(s) {
  const shown = any(s.layers);
  const started = s.layers[0].rows.length ? 'side' : s.layers[0].cols.length ? 'top' : '';
  return { goal: 'A weaver has finished this cloth. Put some colour on it without cutting it or dyeing it.',
    board: look(cloth(s.layers)) + (shown ? go('step', '1', 'Make a pattern with it') : ''),
    hint: 'The cloth stands for a trained model', head: shown ? 'Colour appears where two threads cross.' : started ? 'A thread alone makes no patch.' : 'Lay threads on a clear sheet.',
    copy: shown ? '<p>A thread on its own leaves the cloth as it was. It takes one from the top and one from the side.</p><p>Lay a few more. What does one extra thread do when others are there already?</p>'
      : started ? `<p>Your thread runs from the ${started}. What happens if you add one from the ${started === 'top' ? 'side' : 'top'}?</p>`
      : '<p>Each circle pulls a thread across the sheet. Use the same circle to take it away.</p><p>Can a few threads make a whole pattern? That’s the idea behind a small, removable change to a model.</p>' };
}

function pattern(s) {
  const ok = solved(s.layers, dots);
  return { goal: 'Colour the ringed squares, and leave the others as they are.',
    board: look(cloth(s.layers, { want: dots })) + (ok ? go('step', '2', 'Lift the layer') : ''),
    hint: 'The same cloth, a new layer', head: ok ? 'A few threads made the whole pattern.' : extra(s.layers, dots).length ? 'Some colour landed in the wrong place.' : 'Where do the threads have to run?',
    copy: ok ? '<p>You never coloured the squares one at a time. Each thread did its work in a whole line of them.</p><p>That’s why such a layer can be so small. You keep the threads, and the crossings follow from them.</p>'
      : extra(s.layers, dots).length ? '<p>The squares with a cross weren’t asked for. Which thread do they have in common?</p>' : '<p>Look along a row. Then look down a column.</p>' };
}

const mine = { rows: [1, 3, 5], cols: [1, 3, 5] };
const views = { mine:'Urgent mail first', none:'Lift the sheet', other:'Money first' };
// These actual adapters correspond to the swap, not to the decorative
// pattern the learner wove. Both use the same frozen Qwen measurements.
const cache = new WeakMap();
export function priority(inbox, view) {
  if (!cache.has(inbox)) cache.set(inbox, {
    mine: trainInbox(inbox,[0,1,2,3],[0]).adapter,
    other: trainInbox(inbox,[0,1,2,3,4,5,6,7],[1,5]).adapter,
  });
  const adapter = cache.get(inbox)[view];
  return inbox.messages.slice(36,38).map(message => ({
    text:message.text, first:scoreMail(message, adapter).first
  }));
}
function lift(s,{ inbox }) {
  const all = ['none','other'].every(x => s.seen.includes(x));
  const mail = priority(inbox, s.view);
  const names = { mine:'Urgency add-on', none:'Original model', other:'Accounts add-on' };
  const labels = mail.map(({text,first}) => `<div class="priority-letter${first ? ' urgent' : ''}"><b>${first ? 'First' : 'Later'}</b><span>${escape(text)}</span></div>`).join('');
  return { goal:'Try each sheet and lift it off. What changes in the inbox? What stays underneath?',
    board: look(`<div class="cloth-test">${cloth([mine, other], { fixed:true, away:[s.view !== 'mine',s.view !== 'other'] })}<div class="cloth-mail"><strong>${names[s.view]}</strong>${labels}</div></div>`) +
      `<div class="row">${Object.entries(views).map(([id, words]) => choice('view',id,words,{on:s.view === id})).join('')}</div>` +
      (all ? go('step','3','Can one sheet make any pattern?') : ''),
    hint:'Qwen3 0.6B recording · add-ons trained here',
    head:{ mine:'A waiting driver comes first.', other:'The reimbursement comes first.', none:'Back to the original. Both come first.' }[s.view],
    copy:`<p>${s.view === 'none' ? 'Lift the sheet and the bird is intact. Removing a LoRA add-on brings back the original model’s decisions.' : 'Each sheet now stands for a different LoRA add-on. The browser trained them on sample mail. Both use the same recorded model results. The patterns illustrate the swap.'}</p><p>${all ? 'Only the add-on changed. Neither team has to store a second copy of the model.' : s.view === 'mine' ? 'Try the other team’s add-on. Can you get the original decisions back?' : s.view === 'none' ? 'Try the sheet trained to put money first.' : 'Lift the sheet. What will the original model do?'}</p>` };
}

function diagonal(s) {
  const ok = solved(s.layers, corners), two = s.layers.length > 1, spill = extra(s.layers, corners).length > 0, full = !missing(s.layers, corners).length;
  const switcher = two && !ok ? `<div class="row">${['Gold layer', 'Red layer'].map((words, i) => choice('use', String(i), words, { on: s.active === i })).join('')}</div>` : '';
  if (ok) return { goal: 'This is the picture to take with you.', done: true,
    board: look(cloth(s.layers, { want: corners, fixed: true })), hint: 'The cloth is the model. The layers are the add-on', head: 'Two thin layers, and the cloth is untouched.',
    copy: '<p><b>The finished cloth is a trained model. The clear layers are an add-on called LoRA.</b> The model stays as it is, and the add-on changes what comes out.</p><p>Teaching a trained model a new job is called <b>fine-tuning</b>. Each <b>training step</b> compares some answers with the ones you wanted and moves only the threads.</p><p>The extra corners showed the price of storing fewer changes. Some patterns need another independent set of threads.</p>' };
  return { goal: 'Colour both ringed corners, and nothing else.',
    board: look(cloth(s.layers, { want: corners, active: s.active })) + switcher + (!two && any(s.layers) ? go('add', 'layer', 'Lay a second clear layer on top') : ''),
    hint: two ? 'Threads cross only within their own layer' : 'One layer', head: two ? 'Now you have two layers.' : full && spill ? 'It turns up in the other corners, too.' : 'Can you do this one?',
    copy: two ? (extra([s.layers[1-s.active]], corners).length ?
      '<p>The other sheet still has unwanted crossings. Switch back to it. Keep the threads for just one corner there, then give the opposite corner its own sheet.</p>' :
      '<p>Threads on separate sheets can pass over one another without adding colour. Give each corner its own sheet. Switch sheets if you need to remove a stray thread.</p>')
      : full && spill ? '<p>Follow one thread from a filled square. It also runs through an unwanted crossing. With one sheet, every thread you need in one corner crosses a thread from the opposite corner.</p><p>Keep one corner here. Use another sheet for the other corner.</p>' : '<p>Start with either corner. Then try the other on this same sheet. Watch for crosses outside the rings.</p>' };
}

export const lora = {
  needs: ['inbox'],
  puzzle: [{ commit: ['lay'], reveals: [{ text: 'Colour appears where two threads cross', invented: true }] }],
  start: () => ({ at: 0, layers: [empty], active: 0, view: 'mine', seen: [] }),
  act(s, act, value, which) {
    const next = (at) => ({ ...lora.start(), at }), i = Number(value);
    if (act === 'lay' && s.at !== 2 && ['rows', 'cols'].includes(which) && value !== '' && lines.includes(i)) return { ...s, layers: s.layers.map((layer, n) => (n !== s.active ? layer : { ...layer, [which]: layer[which].includes(i) ? layer[which].filter((x) => x !== i) : [...layer[which], i].sort() })) };
    if (act === 'step') return (value === '1' && s.at === 0 && any(s.layers)) || (value === '2' && s.at === 1 && solved(s.layers, dots)) || (value === '3' && s.at === 2 && ['none', 'other'].every((x) => s.seen.includes(x))) ? next(Number(value)) : s;
    if (act === 'view' && s.at === 2 && Object.hasOwn(views, value) && value !== s.view) return { ...s, view: value, seen: [...new Set([...s.seen, value])].sort() };
    if (act === 'add' && s.at === 3 && value === 'layer' && s.layers.length === 1 && any(s.layers)) return { ...s, layers: [...s.layers, empty], active: 1 };
    if (act === 'use' && s.at === 3 && s.layers[i] && value !== '' && i !== s.active) return { ...s, active: i };
    return s;
  },
  draw(s,data) { return { path, at: s.at, actions: '', done: false, ...[first, pattern, lift, diagonal][s.at](s,data) }; },
  tell(s,data) { const view = lora.draw(s,data); return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
