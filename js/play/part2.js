// Part 2. Sort the library, join pairs into pieces, count what follows.
import { escape } from '../html.js';
import { bits, choice, choices, dice, go, quiet, reply, slip, stats } from '../kit.js';
import { draw as roll, follows, join, letters, pairs, words } from '../lab.js';

const pages = [
  ['A page about teapots', 'Rinse the pot with hot water first. The tea stays warm longer, and the pot doesn’t crack.', true, 'Whole sentences by somebody who knows the subject. This is what the library is for.'],
  ['The top of a web page', 'Home | Shop | Cart (0) | Login | Home | Shop | Cart (0) | Login', false, 'A menu. It stands on every page of the site and says nothing.'],
  ['A mail that ended up online', 'Dear Ms Berger, your new PIN is 4471 and your account number …', false, 'Private data has no place in the library. The model could repeat it later.'],
  ['The same page about teapots, copied', 'Rinse the pot with hot water first. The tea stays warm longer, and the pot doesn’t crack.', false, 'It is in the library already. The more often a text is repeated, the more likely the model is to repeat it word for word.'],
  ['A forum', 'my mug has a crack, can i still use it?? — Yes, but don’t put it in the microwave.', true, 'Not beautiful, but real language, with a question and an answer. Pages like this are very useful.'],
  ['An advertisement', 'BEST mugs CHEAP mugs buy mugs mugs online mugs best price CLICK NOW mugs', false, 'Written for search engines and not for people. If you keep it, the model learns to write like this.'],
  ['A page in Polish', 'Sklep jest otwarty od środy do soboty.', null, 'This one is your choice. It says that the shop is open from Wednesday to Saturday. If you drop all pages like it, the model will not speak Polish.'],
  ['An old encyclopedia', 'The Moon is a planet that moves around the Earth.', null, 'Also your choice. People called it that a long time ago. Filters check the style of a page much better than its truth, so sentences like this do get in.'],
];
export const library = {
  start: () => ({ at: 0, kept: [], last: null }),
  act(state, name, value) {
    if (name !== 'sort') return state;
    let [title, , good, why] = pages[state.at];
    const keep = value === 'keep';
    // The copy is only a copy when the first one was kept.
    if (state.at === 3 && !state.kept.includes(0)) [good, why] = [true, keep ? 'You dropped the first one, so now the page is in the library once.' : 'You dropped the first one too, so now this page is missing.'];
    return { at: state.at + 1, kept: keep ? [...state.kept, state.at] : state.kept, last: { right: good === null || good === keep, say: `${title}: ${good === null ? '' : good === keep ? 'Yes. ' : good ? 'A filter would keep it. ' : 'A filter would drop it. '}${why}` } };
  },
  draw({ at, kept, last }) {
    const page = pages[at];
    const shelf = `<div class="shelf" aria-label="Library, ${kept.length} pages">${kept.map((i) => `<span>${escape(pages[i][0])}</span>`).join('') || '<em>The shelf is still empty.</em>'}</div>`;
    const board = (page ? slip(page[0], `<p>${escape(page[1])}</p>`) : '') + shelf;
    if (page) return { board, hint: `Page ${at + 1} of ${pages.length}`, head: 'Keep it or drop it?', copy: reply(last) || 'The library should teach him good language and useful facts, and nothing that does harm later. Does this page help?', actions: choices('sort', [['keep', 'Keep'], ['drop', 'Drop']]) };
    return { board, hint: 'Done', done: true, head: `${kept.length} of ${pages.length} pages are in the library.`, copy: `${reply(last)}<p>In FineWeb, a public library, most of the raw text is dropped on the way as well.</p>`, actions: '' };
  },
  tell: ({ last }) => last?.say ?? '',
};

const TEXT = 'the shop is open the mug is in the shop the shop is there';
const rounds = 6;
export const pieces = {
  needs: ['inside'],
  start: () => ({ done: [], last: null }),
  act(state, name, value) {
    if (name !== 'join') return state;
    const text = state.done.reduce(join, letters(TEXT));
    const list = pairs(text);
    const pair = value.split('|');
    const own = list.find((p) => p.pair[0] === pair[0] && p.pair[1] === pair[1]);
    if (own.count < list[0].count) return { ...state, last: { right: false, say: `This pair stands together ${own.count} times. Another one does it more often.` } };
    return { done: [...state.done, pair], last: { right: true, say: `${own.count} times. From now on it is one piece.` } };
  },
  draw({ done, last }, { inside }) {
    const text = done.reduce(join, letters(TEXT));
    const fresh = done.at(-1)?.join('');
    const name = (x) => x.replace(/ /g, '␣');
    const board = `<div class="cut">${text.map((word) => `<span class="word">${word.map((p) => `<i class="${p === fresh ? 'new' : p.length > 1 ? 'old' : ''}">${escape(name(p))}</i>`).join('')}</span>`).join('')}</div>`
      + stats(['Pieces in the text', text.flat().length], ['New entries in the list', done.length ? done.map((p) => `“${escape(name(p.join('')))}”`).join(' ') : 'none yet']) + quiet('␣ is the space in front of a word. It belongs to the word.');
    if (done.length === rounds) {
      const cut = (word) => bits(inside.splits[word].map((t) => ({ text: name(t.text), tone: 'new' })));
      return { board: `${board}<h3>The same with the list of a real model</h3>${cut('strawberry')}${quiet('“strawberry” at the start of a line. Inside a sentence it has a space in front, and then it is one single piece:')}${cut(' strawberry')}`, hint: 'Done', done: true, head: 'New pieces, and no rules.', copy: `${reply(last)}<p>The text needed ${letters(TEXT).flat().length} pieces before and needs ${text.flat().length} now. You only ever asked which pair is the most frequent.</p>`, actions: '' };
    }
    const list = pairs(text);
    // The most frequent pair and two others, always in the order in which they stand in the text.
    const offer = [list[0], ...list.filter((p) => p.count < list[0].count).slice(0, 2)].sort((a, b) => text.flat().join('\n').indexOf(a.pair.join('\n')) - text.flat().join('\n').indexOf(b.pair.join('\n')));
    return { board, hint: `Round ${done.length + 1} of ${rounds}`, head: 'Which pair is the most frequent?', copy: reply(last) || 'Look for two neighbours that appear together again and again. In “open”, the “o” and the “p” are such neighbours. The sign ␣ is a space, and it can be part of a pair.', actions: choices('join', offer.map((p) => [p.pair.join('|'), p.pair.map((x) => `“${escape(name(x))}”`).join(' + ')])) };
  },
  tell: ({ last }) => last?.say ?? '',
};

const NOTES = ['Your order is ready.', 'The shop is closed today.', 'Your mug is ready.', 'The mug is broken.', 'Your order is late today.'];
export const counting = {
  start: () => ({ read: 0, note: ['your'], seed: 0 }),
  act(state, name) {
    if (name === 'read') return { ...state, read: state.read + 1 };
    if (name === 'roll') return { ...state, seed: state.seed + 1, note: [...state.note, roll(follows(NOTES).get(state.note.at(-1)), dice(state.seed + 1))] };
    if (name === 'again') return { ...state, note: ['your'], seed: state.seed + 1 };
    return state;
  },
  draw({ read, note }) {
    const sheet = follows(NOTES.slice(0, read));
    const all = read === NOTES.length;
    const now = all ? note.at(-1) : null;
    const over = note.at(-1) === '.' || note.length > 11;
    const strokes = (n) => `<span class="strokes">${'|'.repeat(n)}</span><span class="sr"> ${n}</span>`;
    const used = new Set(note.slice(1).map((w, i) => `${note[i]} ${w}`));
    const table = `<table class="sheet"><thead><tr><th>After</th><th>came</th></tr></thead><tbody>${[...sheet].map(([word, row]) => `<tr class="${word === now && !over ? 'lit' : ''}"><th>${escape(word)}</th><td>${[...row].map(([w, n]) => `<span${all && used.has(`${word} ${w}`) ? ' class="used"' : ''}>${w === '.' ? 'full stop' : escape(w)} ${strokes(n)}</span>`).join('')}</td></tr>`).join('')}</tbody></table>`;
    const text = note.join(' ').replace(/ ([.,!?])/g, '$1');
    const board = (all ? slip('Your new note', `<p class="draft">${escape(text[0].toUpperCase() + text.slice(1))}${over ? '' : '<span class="gap">…</span>'}</p>`) : `<ol class="notes-list">${NOTES.map((n, i) => `<li class="${i < read ? 'read' : i === read ? 'now' : ''}">${n}</li>`).join('')}</ol>`) + (read ? table : quiet('The sheet is still empty.'));
    if (!all) return { board, hint: `Note ${read + 1} of ${NOTES.length}`, head: read ? 'Read the next note.' : 'Fill the sheet.', copy: read ? 'Each word got a stroke in the row of the word before it. So the sheet slowly learns what usually comes next.' : 'We don’t explain any rules to the sheet. For every word we only make a stroke in the row of the word before it.', actions: go('read', '', `Count “${NOTES[read]}”`) };
    const row = sheet.get(note.at(-1));
    if (!over) return { board, hint: 'Now write', head: `What comes after “${note.at(-1)}”?`, copy: `${note.length === 1 ? 'The notes are put away. From now on there is only the sheet. ' : ''}${row.size > 1 ? `Look at the row “${escape(note.at(-1))}”. ${row.size} different words have followed. More strokes, better chance.` : `Look at the row “${escape(note.at(-1))}”. Only one word has ever followed.`}`, actions: go('roll', '', 'Roll the dice') };
    const copied = NOTES.some((n) => words(n).join(' ') === note.join(' '));
    return { board, hint: 'Done', done: true, head: copied ? 'The sheet wrote a note that was in the pile.' : 'The sheet wrote a new note.', copy: `<p>${copied ? 'Nobody copied it. Each word was drawn again from the marked rows, and with only five notes the result is often one of them.' : 'Nobody has ever written this sentence to the shop. Each word came from the marked places in the sheet, one after the other.'}</p><p><b>That is a language model, the simplest one there is.</b> It learned from examples, and it writes by guessing the next word.</p><p>Its weakness: it only ever looks at the last word. That is why some of its notes make no sense.</p>`, actions: choice('again', '', 'Write another one') };
  },
  tell: ({ read, note }) => (read === NOTES.length ? note.join(' ') : `${read} notes counted.`),
};
