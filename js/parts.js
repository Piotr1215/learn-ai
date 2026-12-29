// Pieces of the picture that several activities share.
import { escape, number, percent } from './html.js';

const names = { '.': 'Period', ',': 'Comma' };
export const punctuation = (text) => names[text];

// A piece with its spaces made visible, and a name for it that a screen reader can say.
export const shown = (text) => {
  if (text === null) return '<span class="odd">Part of a character</span>';
  if (text === ' ') return '<span class="space" role="img" aria-label="Space"></span>';
  return escape(text)
    .replace(/^ /, '<span class="space" role="img" aria-label="space, "></span>')
    .replace(/\n/g, '<span class="odd">new line</span>');
};
export const said = (text) => (text === ' ' ? 'a space' : punctuation(text)?.toLowerCase() ?? `“${escape(text.trim())}”`);

// Everything the model could pick, as one line: the first offered piece, the second one, and all the rest.
export const strip = (parts, caption) => {
  const rest = 1 - parts.reduce((total, x) => total + x, 0);
  return `<div class="strip"><div class="bar" aria-hidden="true">${parts.map((x, i) => `<i class="${i ? 'second' : 'first'}" style="flex-basis:${x * 100}%"></i>`).join('')}<i class="rest"></i></div>
    <p>${caption ?? 'Other possibilities'} ${percent(rest)}</p></div>`;
};

export const marker = (i) => `<svg class="marker" viewBox="0 0 24 24" aria-hidden="true">${i === 0
  ? '<circle cx="12" cy="12" r="8" fill="var(--press-blue)" stroke="var(--press-outline)" stroke-width="2.5"/>'
  : '<path d="M12 2.5L21.5 12L12 21.5L2.5 12Z" fill="var(--press-mint)" stroke="var(--press-outline)" stroke-width="2.5" stroke-linejoin="round"/><path d="M7 12l5 -5M9.5 14.5l5 -5M12 17l5 -5" stroke="var(--press-outline)" stroke-width="1.6"/>'}</svg>`;

// The pieces the model liked best, with their real rank, and what is left for all others.
export const ranking = (node, offered = []) => {
  const listed = [...node.top, ...(node.extra ?? [])].sort((a, b) => a.rank - b.rank);
  const rest = 1 - listed.reduce((total, x) => total + x.chance, 0);
  const row = (rank, name, chance, i) => `<li${i >= 0 ? ` class="offered"` : ''}><span class="rank">${rank}</span><span class="name">${name}${i >= 0 ? marker(i) : ''}</span><span class="long" aria-hidden="true"><i style="width:${chance * 100}%"></i></span><b>${percent(chance)}</b></li>`;
  return `<ol class="ranking">${listed.map((x) => row(x.rank, x.special ? 'Stop' : shown(x.text), x.chance, offered.indexOf(x.id))).join('')}
    ${row('', 'All remaining pieces', rest, -1)}</ol><p class="fine">Rounded shares can add up to a little more or less than 100%.</p>`;
};

// The sentence as torn tickets. `cell` adds something under a piece, `pick` makes some of them buttons.
export const tickets = (tokens, { spaces = true, active, pick = {}, cell, later, act = 'at' } = {}) => `<ol class="pieces${spaces ? '' : ' tight'}">${tokens.map((token, i) => {
  const text = spaces ? shown(token.text) : escape(token.text.trim());
  const face = pick[i] === undefined
    ? `<span class="piece">${text}</span>`
    : `<button type="button" class="piece" data-act="${act}" data-value="${pick[i]}" aria-pressed="${i === active}">${text}</button>`;
  return `<li class="${i === active ? 'active' : ''}${later?.(i) ? ' later' : ''}">${face}${cell ? `<span class="under">${cell(token, i)}</span>` : ''}</li>`;
}).join('')}</ol>`;

// Rows of real numbers under each other, so that a sum can be read down a column.
export const numbers = (rows, of, column) => `<div class="numbers" role="table">${rows.map(({ label, values, digits = 4, tone = '' }) => `<div role="row" class="${tone}">
    <span role="rowheader">${label}</span><span class="cells">${values.map((x, i) => `<b role="cell"${i === column ? ' class="here"' : ''}>${number(x, digits)}</b>`).join('')}<i aria-hidden="true">…</i></span></div>`).join('')}
  </div>${of ? `<p class="fine">First ${rows[0].values.length} of ${of} numbers.</p>` : ''}`;

// Steps that open one after the other and stay on the page. Every reached step can be opened again.
export const steps = (list, { step, reached }) => (step === 0 ? '' : `<ol class="steps">${list.slice(0, reached).map(({ title, body }, i) => `<li class="${i + 1 === step ? 'open' : ''}">
    <h2><button type="button" data-act="step" data-value="${i + 1}" aria-expanded="${i + 1 === step}">${title}</button></h2>
    ${i + 1 === step ? `<div class="body">${body()}</div>` : ''}</li>`).join('')}</ol>`);
export const nextStep = (list, { reached }) => (reached < list.length ? `<button type="button" class="main" data-act="step" data-value="${reached + 1}" data-hotkey="n">${reached ? 'Next: ' : ''}${list[reached].title}</button>` : '');
export const goStep = (state, value) => ({ ...state, step: Number(value) === state.step ? state.step : Number(value), reached: Math.max(state.reached, Number(value)) });

export const button = (act, value, words, { on, main, key } = {}) => `<button type="button"${main ? ' class="main"' : ''} data-act="${act}" data-value="${value}"${on === undefined ? '' : ` aria-pressed="${on}"`}${key ? ` data-hotkey="${key}"` : ''}>${words}</button>`;
export const group = (label, buttons) => `<div class="group" role="group" aria-label="${label}">${buttons}</div>`;

// The way back to the note, for every stop inside the model.
export const back = '<a class="back" href="#next" data-keep="mine">Back to my reply</a>';
export const which = (at) => group('Which “is”', button('at', 0, 'First “is”', { on: at === 0 }) + button('at', 1, 'Second “is”', { on: at === 1 }));
