// Part 2. Sort the library, cut a sentence into pieces, count what follows.
import { escape } from '../html.js';
import { choice, choices, count, dice, field, go, look, quiet, reply, slider, slip, stats } from '../kit.js';
import { draw as roll, follows, join, letters, words } from '../lab.js';
import { withTrail } from './trail.js';

const pages = [
  ['A page about teapots', 'Rinse the pot with hot water first. The tea stays warm longer, and the pot doesn’t crack.'],
  ['The top of a web page', 'Home | Shop | Cart (0) | Login | Home | Shop | Cart (0) | Login'],
  ['A mail that ended up online', 'Dear Ms Berger, your new PIN is 4471 and your account number …'],
  ['The same page about teapots, copied', 'Rinse the pot with hot water first. The tea stays warm longer, and the pot doesn’t crack.'],
  ['A forum', 'Is the cup still available? Yes, in blue or red.'],
  ['An advertisement', 'BEST mugs CHEAP mugs buy mugs mugs online mugs best price CLICK NOW mugs'],
  ['A page in Polish', 'Sklep jest otwarty od środy do soboty.'],
  ['An old encyclopedia', 'The Moon orbits the Earth.'],
];
// The page filters are a small, deliberately legible catalogue of rules.
// The test asks what can be found among the pages, not what a model remembers.
const filters = [
  ['only', 'English pages only', [6]],
  ['personal', 'Remove private details', [2]],
  ['junk', 'Remove menus and adverts', [1, 5]],
  ['repeat', 'Keep one copy of each text', [3]],
];
const retained = rules => pages.map((_, i) => i).filter(i => !filters.some(([key, , ids]) => rules.includes(key) && ids.includes(i)));
const libraryCheck = rules => {
  const ids = retained(rules);
  return [
    ['When can I visit?', ids.includes(6), 'The shop is open Wednesday to Saturday.', 'The only opening hours were on the Polish page.'],
    ['How should I warm the pot?', ids.includes(0), 'Rinse it with hot water.', 'There is no page about warming the pot.'],
    ['Is anyone’s mail in here?', !ids.includes(2), 'No private mail.', 'The private details on page 3 are still in the library.'],
    ['Is each page useful on its own?', !ids.includes(1) && !ids.includes(3), 'No menus, adverts or extra copies.', [ids.includes(1) ? 'Menus and adverts are still in the text.' : '', ids.includes(3) ? 'The teapot page appears twice.' : ''].join(' ')],
  ];
};
export const library = {
  start: () => ({ rules: ['only'], check: false, last: null }),
  act(s, name, key) {
    if (name === 'rule' && filters.some(([id]) => id === key)) {
      const rules = s.rules.includes(key) ? s.rules.filter(k => k !== key) : [...s.rules, key];
      return { ...s, rules, check: false };
    }
    if (name === 'check') return { ...s, check: true, last: s.rules };
    if (name === 'revise') return { ...s, check: false };
    return s;
  },
  draw({ rules, check, last }) {
    const ids = retained(rules);
    const tests = libraryCheck(rules);
    const done = check && tests.every(([, pass]) => pass);
    const rows = pages.map(([title, sample], id) => {
      const keep = ids.includes(id);
      return `<li class="${keep ? 'kept' : ''}"><span>${keep ? 'Keep' : 'Drop'}</span><div><b>${escape(title)}</b> <small>${escape(sample.length > 49 ? sample.slice(0, 47) + '…' : sample)}</small></div></li>`;
    });
    if (!check) return {
      board: look(`<ol class="sift">${rows.join('')}</ol>`),
      hint: `Your library · ${ids.length} of ${pages.length} pages`,
      head: last ? 'Which rule would you change?' : 'Set the filters for the library.',
      copy: last ? quiet(libraryCheck(last).filter(([, ok]) => !ok).map(([, , , why]) => why).join(' '))
        : '<p>Keep useful pages. Leave out private mail, junk and copies. The first filter is already on.</p>',
      actions: filters.map(([id, title]) => choice('rule', id, title, {on: rules.includes(id)})).join('') + go('check', '', last ? 'Test the new library' : 'Test my library'),
    };
    return {
      board: look(tests.map(([title, ok, yes, no]) => slip(title, reply({ right: ok, say: ok ? yes : no }))).join('')),
      hint: `Library check · ${ids.length} pages`,
      head: done ? 'Your assistant has both answers available.' : 'What slipped through the filters?',
      copy: done ? '<p>One useful page was in Polish. A filter that knows the language of a page can still throw away the only answer to a customer’s question.</p>' : '<p>Change a rule and test the same questions again. A filter can throw out useful facts as easily as junk.</p>',
      actions: choice('revise', '', 'Change my filters'), done,
    };
  },
  tell(s) { return s.check ? this.draw(s).head : `${retained(s.rules).length} pages kept. ` + filters.filter(([key]) => s.rules.includes(key)).map(([, name]) => name).join('. '); },
};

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

const NOTES = ['Your order is ready.', 'The shop is closed today.', 'Your mug is ready.', 'The mug is broken.', 'Your order is late today.'];
const examples = [['The cat is hungry.', 'The cat is hungry.'], ['The kettle is boiling.', 'The kettle is boiling.']];
const after = (notes, prefix) => {
  const row = new Map();
  for (const note of notes) {
    const list = words(note);
    for (let i = prefix.length; i < list.length; i++) {
      if (prefix.every((w, j) => w === list[i - prefix.length + j])) row.set(list[i], 1 + (row.get(list[i]) || 0));
    }
  }
  return row;
};
const strokes = row => [...row].map(([word, n]) => `<span>${escape(word)} <b>${n}</b></span>`).join('');
export const counting = {
  start: () => ({ own: 'The cat is hungry.', made: false, times: 1, long: false }),
  act(s, name, value) {
    if (name === 'type') return { ...this.start(), own: value };
    if (name === 'write') return { ...s, made: true };
    if (name === 'more') return { ...s, made: true, times: 10 };
    if (name === 'two') return { ...s, made: true, long: true };
    return s;
  },
  draw({ own, made, times, long }) {
    const parts = words(own);
    const i = parts.indexOf('is');
    const valid = i > 0 && i < parts.length - 1 && !/[.!?,]/.test(parts[i + 1]);
    const notes = [...NOTES, ...Array(times).fill(own)];
    const one = follows(notes).get('is');
    const table = slip('Words after “is”', `<div class="word-counts">${strokes(one)}</div>`);
    if (!made || !valid) return {
      board: `<ul class="notes-list">${NOTES.map(n => `<li>${n}</li>`).join('')}</ul>` + field('type', 'Add your own note', own) + (valid ? look(table) : ''),
      hint: 'Teach it with your own sentence', head: 'What follows “is” in your note?',
      copy: '<p>Write a sentence with “is” in the middle or use one below. See your word join the counts from the shop.</p>',
      actions: choices('type', examples) + (valid ? go('write', '', 'Finish two notes with this sheet') : ''),
    };
    const target = parts[i - 1];
    const complete = (text, key) => {
      const prefix = long ? [key, 'is'] : ['is'];
      const row = long ? after(notes, prefix) : one;
      // Use the same point in both distributions to hold chance fixed.
      const word = roll(row, dice(4));
      const shown = long ? text.slice(text.lastIndexOf(' ', text.lastIndexOf(' ') - 1) + 1) : 'is';
      return slip(`After “${escape(prefix.join(' '))}”`, `<p class="draft still"><span class="sub">${escape(text.slice(0, -shown.length))}</span><b>${escape(shown)}</b> → <mark>${escape(word)}</mark></p><div class="word-counts">${strokes(row)}</div>`);
    };
    const test = complete('Your order is', 'order') + complete(parts.slice(0, i + 1).join(' '), target);
    if (long) return {
      board: look(test), hint: 'Two words on the sheet',
      head: target === 'order' ? 'Both still use “order is”.' : 'One extra word separates the two.',
      copy: '<p>When the sheet saw only “is”, both notes used the same counts. With two words it can use a row for each different ending.</p><p>A longer memory needs more rows. A pair it has never read has no row at all.</p>',
      actions: choice('type', own, 'Try another sentence'), done: true,
    };
    const count = one.get(parts[i + 1]);
    return {
      board: look(test), hint: times === 1 ? 'One copy of your note' : 'Ten copies of your note',
      head: times === 1 ? 'Why do both notes get the same word?' : 'Repeating a note changes both guesses.',
      copy: `<p>Only the words in bold reach the sheet. It sees “is” twice, so it uses the same counts. We draw with the same ticket to make that visible. “${escape(parts[i + 1])}” has ${count} of ${[...one.values()].reduce((a,b) => a+b)} places.</p><p>${times === 1 ? 'What would help the sheet tell the two notes apart?' : 'Try giving it one more word to look at.'}</p>`,
      actions: (times === 1 ? choice('more', '', 'Read my note ten times') : '') + go('two', '', 'Look back two words'),
    };
  },
  tell(s) { return this.draw(s).head; },
};

withTrail(library, ['Set filters', 'Test the library', 'Check the result'], s => !s.check ? 0 : libraryCheck(s.rules).every(([, ok]) => ok) ? 2 : 1);
withTrail(pieces, ['Find a pair', 'Build the list', 'Use it on new mail'], s => !s.learned ? 0 : s.send ? 2 : 1);
withTrail(counting, ['Write a note', 'Test one word', 'Try a longer memory'], s => !s.made ? 0 : s.long ? 2 : 1);
