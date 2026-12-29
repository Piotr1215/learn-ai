// Part 2. Sort the library, cut a sentence into pieces, count what follows.
import { escape } from '../html.js';
import { choice, choices, count, field, go, look, quiet, slider, slip, stats } from '../kit.js';
import { join, letters } from '../lab.js';
import { withTrail } from './trail.js';

export { library } from './collection.js';

// Small increments at the start let the reader see one join happen.
const stops = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400, 500, 600, 700, 800, Infinity];
const defaultLine = 'Your blue teapot is ready.';
const newLine = defaultLine.replace('teapot', 'moonpot');
const sign = piece => piece.replace(/ /g, '␣');
const breakUp = (text, joins) => joins.reduce(join, letters(text));
const piecesOf = (cut, recent = null) => `<div class="cut">${cut.map(word => `<span class="word">${word.map(p => `<i class="${p === recent ? 'new' : [...p].length > 1 ? 'old' : ''}">${escape(sign(p))}</i>`).join('')}</span>`).join('')}</div>`;
// The first three recorded merges share no letters, so the counts of
// the two alternatives are unchanged by the first substitution.
const studyJoin = (pick, { notes, joins }) => {
  const candidates = [joins[1], joins[0], joins[2]];
  const trial = pick === null ? null : candidates[pick];
  const sample = 'Your tea. Your teapot.';
  const made = trial ? [trial] : [];
  const cut = breakUp(sample, made);
  const piece = trial && trial[0] + trial[1];
  const board = look(slip('Example from the shop', piecesOf(cut, piece)) +
    (trial ? stats(['Before', sample.length], ['After', cut.flat().length], ['Saved across the library', count(trial[2])]) : '') +
    quiet('␣ is one space. Each box costs the model one place.'));
  const actions = candidates.map(([a, b, hits], i) => choice('join', i, `${sign(a)} + ${sign(b)} · ${count(hits)} pairs`, { on: pick === i })).join('');
  const won = trial === joins[0];
  const head = !trial ? 'Which join frees the most room?' : won ? 'One rule saves 14,999 places.' : 'Try a more frequent pair.';
  const copy = !trial ? `<p>Before training, build a list of pieces from the ${count(notes)} shop notes. The computer counted neighbouring pairs for you. Try one join across the whole library.</p>` :
    `<p>Every “${sign(trial[0])}” followed by “${sign(trial[1])}” now takes one place instead of two. ${won ? 'Keep that rule. The computer counts again with the new piece in the mix.' : 'Each trial starts again from letters.'}</p>`;
  return { board, hint: 'Before the model learns · rule 1', head, copy, actions: (won ? go('learn', '', 'Keep this rule and build the list') : '') + actions };
};

export const pieces = {
  needs: ['joins'],
  start: () => ({ text: defaultLine, at: 0, send: false, join: null, learned: false }),
  act(state, name, value) {
    if (name === 'join') return { ...state, join: +value };
    if (name === 'learn' && state.join === 1) return { ...state, learned: true, at: 1 };
    if (name === 'type') return { ...state, text: value };
    if (name === 'set') return { ...state, at: Number(value) };
    if (name === 'product') return { ...state, send: true, text: newLine };
    if (name === 'edit' && ['blue ', 'Your ', ' is', '.'].includes(value))
      return { ...state, text: state.text.replace(value, '').replace(/^m/, 'M') };
    return state;
  },
  draw({ text, at, send, join, learned }, { joins: { notes, joins } }) {
    if (!learned) return studyJoin(join, {notes, joins});
    const done = joins.slice(0, stops[at]);
    const [a, b, times] = done.at(-1) ?? [];
    const cut = breakUp(text, done);
    const total = cut.flat().length, fits = total > 0 && total <= 7;
    const measure = stats(['Pieces', total], ['Room for', 7]);
    const title = send ? 'Your pickup notice' : 'The first notice';
    const draft = send ? field('type', title, text) : slip(title, `<p>${escape(text)}</p>`);
    const board = draft + look(piecesOf(cut, a + b) + measure) + quiet('␣ marks a space. It can be part of a bigger piece.');
    if (!send) return {
      board: board + slider('joins', 'Rules to keep from the shop notes', { min: 1, max: stops.length - 1, step: 1, value: at, words: count(done.length) }),
      hint: 'Build the list · try it on a notice', head: fits ? 'It fits. Try the same notice with a new product.' : 'Make the note fit in seven pieces.',
      copy: `<p>The last join put “${escape(sign(a))}” and “${escape(sign(b))}” together. They appeared side by side ${count(times)} times in the notes.</p>` + (fits ? '<p>Save those rules. The next order is for a moonpot, a made-up name. Will it fit?</p>' : '<p>Keep more of the joins learned from the library to fit this notice into seven places. The limit is for our shop exercise.</p>'),
      actions: fits ? go('product', '', 'Save the rules and open the next order') : '',
    };
    const exact = /\bmoonpot\b/i.test(text) && /\bready\b/i.test(text);
    const ok = fits && exact;
    const remove = ['Your ', 'blue ', ' is', '.'].filter(s => text.includes(s)).map(s => choice('edit', s, `Remove “${s.trim()}”`)).join('');
    const save = breakUp(defaultLine, done).flat().length;
    const start = breakUp(newLine, done).flat().length;
    return {
      board: board + quiet(`Same list of pieces. The original teapot notice took ${save} places. Changing just the name took it to ${start}.`),
      hint: 'New order · same saved rules', head: ok ? 'Your shorter notice fits.' : 'Keep “moonpot” and “ready” in seven pieces.',
      copy: ok ? '<p>The computer reused your list. It didn’t learn any new joins from this order. A rare name can still cost several places.</p><p>Try your own name in the box too.</p>'
        : `<p>Edit the notice or take words out below. ${exact ? `It is ${total - 7} ${total === 8 ? 'piece' : 'pieces'} too long.` : 'The customer needs the product name and the word “ready”.'} </p>`,
      actions: ok ? '' : remove + (text === newLine ? '' : choice('product', '', 'Restore the notice')), done: ok,
    };
  },
  tell({ text, at }, { joins: { joins } }) { const list = joins.slice(0, stops[at]); return `${list.length} joins. ${breakUp(text, list).flat().length} pieces.`; },
};

export { counting } from './autocomplete.js';

withTrail(pieces, ['Find a pair', 'Build the list', 'Use it on new mail'], s => !s.learned ? 0 : s.send ? 2 : 1);
