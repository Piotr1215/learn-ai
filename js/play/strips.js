// LoRA: two strips of numbers make a change for a whole table of weights, and the change comes off again.
// The table is a small example. The two add-ons in the last step are really trained, on recorded inputs from Qwen3 0.6B (data/inbox.json).
import { choices, choice, go, look } from '../kit.js';
import { trainInbox, scoreMail } from '../adapter.js';
import { escape } from '../html.js';

const path = ['Two teams, one model', 'Build a small change', 'Swap the add-on'];
export const SIZE = 6;
const lines = Array.from({ length: SIZE }, (_, i) => i);
export const want = { rows: [1, 4], cols: [0, 2, 3, 5] };
// A weight changes by its row number times its column number. The numbers are 0 or 1 here.
export const change = ({ rows, cols }, r, c) => Number(rows.includes(r)) * Number(cols.includes(c));
const cells = lines.flatMap((r) => lines.map((c) => [r, c]));
export const missing = (s) => cells.filter(([r, c]) => change(want, r, c) && !change(s, r, c));
export const extra = (s) => cells.filter(([r, c]) => !change(want, r, c) && change(s, r, c));
const solved = (s) => !missing(s).length && !extra(s).length;

const cache = new WeakMap();
export function priority(inbox, view) {
  if (!cache.has(inbox)) cache.set(inbox, {
    mine: trainInbox(inbox, [0, 1, 2, 3], [0]).adapter,
    other: trainInbox(inbox, [0, 1, 2, 3, 4, 5, 6, 7], [1, 5]).adapter,
  });
  return inbox.messages.slice(36, 38).map((message) => ({ text: message.text, first: scoreMail(message, cache.get(inbox)[view]).first }));
}
const mail = (inbox, view) => `<div class="team-mail">${priority(inbox, view).map(({ text, first }) => `<div class="priority-letter${first ? ' urgent' : ''}"><b>${first ? 'First' : 'Later'}</b><span>${escape(text)}</span></div>`).join('')}</div>`;

function grid(s, fixed = false) {
  const strip = (kind, i) => {
    const on = s[kind].includes(i), say = `${kind === 'rows' ? 'Row' : 'Column'} ${i + 1}`, at = kind === 'rows' ? `grid-area:${i + 2}/1` : `grid-area:1/${i + 2}`;
    return fixed ? `<b class="strip-number${on ? ' on' : ''}" style="${at}">${Number(on)}</b>` :
      `<button type="button" class="strip-number${on ? ' on' : ''}" style="${at}" data-act="set" data-name="${kind}" data-value="${i}" aria-pressed="${on}" aria-label="${say}">${Number(on)}</button>`;
  };
  const said = `${missing(s).length ? 'Some marked weights don’t change yet.' : 'Every marked weight changes.'} ${extra(s).length ? 'Some other weights change too.' : 'No other weight changes.'}`;
  return `<div class="strip-table">${lines.map((c) => strip('cols', c)).join('')}${lines.map((r) => strip('rows', r)).join('')}${cells.map(([r, c]) => {
    const on = change(s, r, c), marked = change(want, r, c);
    return `<i class="weight-cell${marked ? ' marked' : ''}${on ? (marked ? ' on' : ' stray') : ''}" style="grid-area:${r + 2}/${c + 2}" aria-hidden="true">${on ? '+' : ''}</i>`;
  }).join('')}</div><p class="sr">Rows 2 and 5 have marked weights in columns 1, 3, 4 and 6.</p><p class="sr" role="status">${said}</p>`;
}

function teams(s, { inbox }) {
  const said = { shared: ['Now the other team has the wrong order.', '<p>Both teams use the same weights. Training them for the warehouse changes the answers for accounts, too.</p>'],
    copies: ['That works, but you store everything twice.', '<p>This small model has 596,049,920 weights. Every team would need its own full set, even if very little is different.</p>'] }[s.plan];
  return { goal: said ? 'Read what your plan would cost.' : 'Choose how to give each team its own order.',
    board: look(`<p class="sub">The model puts both messages first.</p>${mail(inbox, 'none')}`) + (said ? go('step', '1', 'Keep the model and add a small change') : `<div class="reply-pair">${choices('plan', [['shared', 'Train the shared model for the warehouse'], ['copies', 'Train a full copy for each team']])}</div>`),
    hint: 'Recorded Qwen3 0.6B', head: said ? said[0] : 'Two teams want different things.',
    copy: said ? `${said[1]}<p>Can we leave the weights alone and store only the change?</p>` :
      '<p>The warehouse wants the driver’s message first. Accounts wants the refund first. Training a finished model further for a job like this is called <b>fine-tuning</b>.</p>' };
}

function build(s) {
  const ok = solved(s), stray = extra(s).length > 0, half = Boolean(s.rows.length) !== Boolean(s.cols.length);
  return { goal: ok ? 'Compare the two strips with the table they fill.' : 'Select numbers at the edge. Change the marked weights and no others.',
    board: look(grid(s, ok)) + (ok ? go('step', '2', 'Use a trained add-on') : ''),
    hint: 'A small example table', head: ok ? '12 numbers describe 36 changes.' : stray ? 'A weight changed that should stay.' : half ? 'One strip alone changes nothing.' : s.rows.length ? 'Each number works on a whole line.' : 'Each square is the change to one weight.',
    copy: ok ? '<p>You never set a square yourself. Each change is its row number times its column number, so two short strips are enough. This is <b>LoRA</b>. The strips are the add-on, and the original weights stay fixed.</p><p>You set the numbers by hand. In a real add-on, <b>each training step moves the numbers in the strips a little</b>. The bigger the table, the more you save.</p>' :
      stray ? '<p>Look along its row and its column. Which of the two numbers shouldn’t be 1?</p>' :
      half ? `<p>The change is the row number times the column number. Anything times 0 is 0. Switch on a ${s.rows.length ? 'column' : 'row'}, too.</p>` :
      s.rows.length ? '<p>A plus appears where a row and a column both have a 1.</p>' :
      '<p>The table has 36 weights. You could store 36 changes. Try it with a strip of numbers down the side and another along the top.</p>' };
}

const views = { mine: 'Warehouse add-on', other: 'Accounts add-on', none: 'No add-on' };
function swap(s, { inbox }) {
  const board = look(`<p class="sub">Original model${s.view === 'none' ? '' : ` + ${views[s.view].toLowerCase()}`}</p>${mail(inbox, s.view)}`), hint = 'Qwen3 0.6B recording · add-ons trained here';
  if (!s.bet) return { goal: 'Guess what happens when you take the add-on off.', board: board + `<div class="reply-pair">${choices('bet', [['back', 'The old order comes back'], ['stays', 'Some of the change stays']])}</div>`,
    hint, head: 'The driver comes first now.', copy: '<p>This add-on was trained on a few messages that the warehouse had sorted. It works together with the original weights.</p><p>What does the model do without it?</p>' };
  const done = s.seen.includes('other');
  return { goal: done ? 'Switch between the add-ons, then continue.' : 'Now put on the add-on for accounts.', done,
    why: `Now train an add-on for your own model that puts the ${s.view === 'other' ? 'refund' : 'driver'} first.`,
    board: board + `<div class="row">${Object.entries(views).map(([id, words]) => choice('view', id, words, { on: s.view === id })).join('')}</div>`, hint,
    head: { mine: 'The driver comes first.', other: 'The refund comes first.', none: 'The original model is back.' }[s.view],
    copy: done ? '<p><b>One model can do different jobs, each with its own small add-on.</b> You can train, swap or remove one without touching the original weights or the other team’s add-on.</p>' :
      `<p>${s.bet === 'back' ? 'You expected that.' : 'Nothing of the change stayed.'} The change was only in the add-on, so the original weights still give the old order.</p>` };
}

export const lora = {
  needs: ['inbox'],
  puzzle: [{ commit: ['set'], reveals: [{ text: '12 numbers describe 36 changes', invented: true }] }, { commit: ['bet'], reveals: [{ text: 'The original model is back', invented: true }] }],
  start: () => ({ at: 0, plan: '', rows: [], cols: [], bet: '', view: 'mine', seen: [] }),
  act(s, act, value, which) {
    const i = Number(value);
    if (act === 'plan' && s.at === 0 && !s.plan && ['shared', 'copies'].includes(value)) return { ...s, plan: value };
    if (act === 'set' && s.at === 1 && !solved(s) && ['rows', 'cols'].includes(which) && value !== '' && lines.includes(i)) return { ...s, [which]: s[which].includes(i) ? s[which].filter((x) => x !== i) : [...s[which], i].sort() };
    if (act === 'step' && ((value === '1' && s.at === 0 && s.plan) || (value === '2' && s.at === 1 && solved(s)))) return { ...s, at: Number(value) };
    if (act === 'bet' && s.at === 2 && !s.bet && ['back', 'stays'].includes(value)) return { ...s, bet: value, view: 'none', seen: ['none'] };
    if (act === 'view' && s.at === 2 && s.bet && Object.hasOwn(views, value) && value !== s.view) return { ...s, view: value, seen: [...new Set([...s.seen, value])].sort() };
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[teams, build, swap][s.at](s, data) }; },
  tell(s, data) { const view = lora.draw(s, data); return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
