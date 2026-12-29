import { inside } from '../data-files.js';
import { link } from '../entries.js';
import { number } from '../html.js';
import { back, button, group, numbers, shown, tickets, which } from '../parts.js';

const at = [2, 7];
const row = inside.places[0].table;
const similar = inside.compare[' shop'];

// Two arrows of the same length from one point. The angle between them is the real one.
const arrows = (word, value, hot) => {
  const angle = Math.acos(value) * 180 / Math.PI;
  const tip = (deg) => { const a = (deg - 90) * Math.PI / 180; return `${60 + 92 * Math.cos(a)} ${112 + 92 * Math.sin(a)}`; };
  return `<figure class="arrows${hot ? ' hot' : ''}"><svg viewBox="0 0 170 130" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-width="6">
      <path d="M60 112L${tip(0)}" stroke="var(--press-blue)"/><path d="M60 112L${tip(angle)}" stroke="var(--press-vermilion)"/></g>
      <circle cx="60" cy="112" r="7" fill="var(--ink)"/><circle cx="${tip(0).split(' ')[0]}" cy="${tip(0).split(' ')[1]}" r="6" fill="var(--press-blue)"/><circle cx="${tip(angle).split(' ')[0]}" cy="${tip(angle).split(' ')[1]}" r="6" fill="var(--press-vermilion)"/></svg>
    <figcaption>“shop” and “${word}” <b>${number(value, 3)}</b></figcaption></figure>`;
};

export default {
  start: () => ({ open: null, seen: [], compare: false, guess: null, nearest: false, order: false }),

  act(state, name, value) {
    if (name === 'at') return { ...state, open: Number(value), seen: [...new Set([...state.seen, Number(value)])] };
    if (name === 'compare') return { ...state, compare: true };
    if (name === 'guess') return { ...state, guess: value };
    if (name === 'nearest') return { ...state, nearest: !state.nearest };
    if (name === 'order') return { ...state, order: true };
    return state;
  },

  draw({ open, seen, compare, guess, nearest, order }) {
    return {
      lead: 'Each piece has a row number. Touch either “is” to open its row.',
      work: `<div class="slip"><p class="caption">Customer note</p>
        ${tickets(inside.tokens, { active: open === null ? undefined : at[open], pick: { 2: 0, 7: 1 }, cell: (token) => token.id })}
        ${open === null ? '<p class="feedback"></p>' : `<p class="caption">Row 374 of ${inside.size.rows.toLocaleString('en')}, fetched for the ${open ? 'second' : 'first'} “is”</p>
          ${numbers([{ label: `${open ? 'Second' : 'First'} “is”`, values: row }], '1,024')}
          <p class="feedback">${seen.length > 1 ? 'Both start with the same 1,024 numbers. ' : ''}Training set these numbers. The table is called an embedding. Each number is one part of the pattern. No column here is called “shop”.</p>`}</div>
        <div class="fork">${open === null ? which(null) : ''}
        ${open !== null && !compare ? `<div class="row">${button('at', open ? 0 : 1, `Open the ${open ? 'first' : 'second'} “is”`, { key: '1' })}${button('compare', '', 'Find a neighbour', { main: true, key: '2' })}</div>` : ''}
        ${compare ? `<h2>Which row points more like “shop”?</h2>${group('Which row', button('guess', 'store', 'store', { on: guess === 'store', key: '1' }) + button('guess', 'banana', 'banana', { on: guess === 'banana', key: '2' }))}` : ''}
        ${guess ? `<div class="pair">${arrows('store', similar[' store'], guess === 'store')}${arrows('banana', similar[' banana'], guess === 'banana')}</div>
          <p class="feedback">Imagine each whole row as an arrow. We shrink the arrows to equal length, then compare their directions. One means the same direction. Zero means they meet at a right angle. “store” points closer.</p>
          <p>To get the number, match each number with its partner, multiply each pair, then add all the products. This comparison is called cosine similarity.</p>
          <div class="row">${button('nearest', '', nearest ? 'Hide the nearest rows' : 'Show the nearest rows')}${order ? '' : button('order', '', 'Where does order come in?', { main: true, key: 'n' })}</div>` : ''}
        ${nearest ? `<div class="panel"><ol class="near">${inside.neighbours[' shop'].map((x) => `<li><span class="piece">${shown(x.text)}</span><b>${number(x.similar, 3)}</b></li>`).join('')}</ol>
          <p class="fine">Here the nearest rows are spellings of the same word. Related words can be close, but this table alone can’t tell you the meaning in a sentence.</p></div>` : ''}
        ${order ? '<div class="panel"><h2>Where does order come in?</h2><p>Both “is” pieces came from the same row, and a row has no place in the sentence. When the model compares pieces, it turns parts of their lists by an amount that depends on the position. The next stop shows what the two places can see.</p></div>' : ''}</div>`,
      foot: `${back}<span class="onward">${order ? link('attention', 'Compare the two places', 'n') : link('attention')}</span>`,
    };
  },

  tell: ({ open, guess }) => (guess ? `“store” ${number(similar[' store'], 3)}, “banana” ${number(similar[' banana'], 3)}.` : open === null ? '' : `Row 374 starts with ${row.map((x) => number(x, 4)).join(', ')}.`),
};
