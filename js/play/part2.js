// Part 2. Sort the library, cut a sentence into pieces, count what follows.
import { escape } from '../html.js';
import { bars, choice, choices, count, dice, field, go, look, quiet, reply, slider, slip, stats } from '../kit.js';
import { draw as roll, follows, join, letters, words } from '../lab.js';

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

// Where the slider stops: every join at first, later many at once.
const stops = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400, 500, 600, 700, 800, Infinity];
const last = stops.length - 1;
const sign = (piece) => piece.replace(/ /g, '␣');
export const pieces = {
  needs: ['joins'],
  start: () => ({ text: 'My grandmother wants the blue teapot.', at: 0 }),
  act(state, name, value) {
    if (name === 'type') return { ...state, text: value };
    if (name === 'set') return { ...state, at: Number(value) };
    return state;
  },
  draw({ text, at }, { joins: { notes, joins } }) {
    const done = joins.slice(0, stops[at]);
    const cut = done.reduce(join, letters(text));
    const [a, b, times] = done.at(-1) ?? [];
    const total = cut.flat().length;
    const board = `${field('type', 'A sentence. Change it to your own.', text)}<div class="cut" data-look>${cut.map((word) => `<span class="word">${word.map((p) => `<i class="${p === a + b ? 'new' : [...p].length > 1 ? 'old' : ''}">${escape(sign(p))}</i>`).join('')}</span>`).join('')}</div>`
      + stats(['Pieces', total]) + slider('joins', 'Joins', { min: 0, max: last, step: 1, value: at, words: count(done.length) }) + quiet('␣ is a space. It belongs to the word behind it.');
    if (!at) return { board, hint: 'Before the first join', head: 'So far there are only letters.', copy: `<p>The computer goes through all ${count(notes)} notes of our shop and looks for the two pieces that stand side by side most often. It joins them into one new piece. Then it looks again, hundreds of times.</p><p>Move the slider to the right, and watch your sentence.</p>`, actions: go('set', 1, 'Make the first join') };
    if (at < last) return { board, hint: `The newest piece, number ${count(done.length)}`, head: `“${escape(sign(a))}” and “${escape(sign(b))}” become “${escape(sign(a + b))}”.`, copy: `<p>They stood side by side ${count(times)} times in the notes. ${at < 9 ? 'No other pair was more frequent.' : 'All the pairs that were more frequent are joined already.'}</p>`, actions: go('set', last, 'Make all the joins') };
    if (!total) return { board, hint: 'The list is finished', head: 'Type a word to try it.', copy: '<p>Your name, a long word, or one that doesn’t exist.</p>', actions: go('type', 'My grandmother wants the blue teapot.', 'Take our sentence again') };
    const named = cut.filter((word) => /\p{L}{3}/u.test(word.join(''))).map((word) => ({ word, name: word.join('').trim(), shown: `“${escape(sign(word.join('')))}”` })); // words of one or two letters show nothing
    const whole = named.find(({ word }) => word.length === 1);
    const split = [...named].sort((x, y) => y.word.length - x.word.length)[0];
    const twin = named.find((x) => named.some((y) => y !== x && y.name === x.name && y.word.length !== x.word.length));
    const other = twin && named.find((y) => y.name === twin.name && y.word.length !== twin.word.length);
    const size = (n) => (n === 1 ? 'one piece' : `${n} pieces`);
    const what = twin ? `The first ${twin.shown} is ${size(twin.word.length)}. The next one brings its space along, ${other.shown}, and that is ${size(other.word.length)}. For the model these are different.`
      : `The list holds the ${count(joins.length)} pieces that came out of the notes of our shop.${whole ? ` ${whole.shown} is one of them.` : ''}${split?.word.length > 1 ? ` ${split.shown} isn’t, so it is put together from ${split.word.length} smaller ones.` : ''}`;
    return { board, hint: 'The list is finished', done: true, head: `Your sentence has ${total} ${total === 1 ? 'piece' : 'pieces'} now.`, copy: `<p>${what}</p><p>Nobody told the computer what a word is. Type another sentence, your name, or a word that doesn’t exist, and see how it gets cut.</p>`, actions: '' };
  },
  tell: ({ text, at }, { joins: { joins } }) => { const done = joins.slice(0, stops[at]); return `${done.length} joins. ${done.reduce(join, letters(text)).flat().length} pieces.`; },
};

const NOTES = ['Your order is ready.', 'The shop is closed today.', 'Your mug is ready.', 'The mug is broken.', 'Your order is late today.'];
const closed = (note) => (/[.!?]\s*$/.test(note) || !words(note).length ? note : `${note}.`);
// One word after the other, each drawn from the row of the word before it.
const compose = (sheet, seed) => {
  const note = [''];
  while (note.length < 14 && !/[.!?]/.test(note.at(-1)) && sheet.has(note.at(-1))) note.push(roll(sheet.get(note.at(-1)), dice(seed * 31 + note.length)));
  return note;
};
export const counting = {
  start: () => ({ own: 'The cat is hungry.', times: 1, seed: 29, note: null }), // with these dice the first note mixes the visitor’s words with ours
  act(state, name, value) {
    if (name === 'type') return { ...state, own: value, times: 1, note: null };
    if (name !== 'write' && name !== 'more') return state;
    const times = name === 'more' ? 10 : state.times;
    const seed = (state.seed + 1) % 50;
    return { ...state, times, seed, note: compose(follows([...NOTES, ...Array(times).fill(closed(state.own))]), seed) };
  },
  draw({ own, times, note }) {
    const mine = follows([closed(own)]);
    const ours = follows(NOTES);
    const sheet = follows([...NOTES, ...Array(times).fill(closed(own))]);
    const used = new Set((note ?? []).slice(1).map((w, i) => `${note[i]} ${w}`));
    const strokes = (n) => `<span class="strokes">${'|'.repeat(n)}</span><span class="sr"> ${n}</span>`;
    const shown = [...sheet].filter(([, row]) => [...row.keys()].some((w) => !/[.,!?]/.test(w))); // a row that knows only the full stop says little
    const table = (rows) => `<table class="sheet"><thead><tr><th>After</th><th>came</th></tr></thead><tbody>${rows.map(([word, row]) => `<tr><th>${word ? escape(word) : '<em>the start</em>'}</th><td>${[...row].map(([w, n]) => `<span class="${mine.get(word)?.has(w) ? 'own' : ''}${used.has(`${word} ${w}`) ? ' used' : ''}">${w === '.' ? 'full stop' : escape(w)} ${strokes(n)}</span>`).join('')}</td></tr>`).join('')}</tbody></table>`;
    // Words that could only come from the visitor’s own note are marked.
    const text = note?.slice(1).map((w, i) => { const word = escape(i ? w : w[0].toUpperCase() + w.slice(1)); return `${i && !/[.,!?]/.test(w) ? ' ' : ''}${/[.,!?]/.test(w) || ours.get(note[i])?.has(w) ? word : `<mark class="new">${word}</mark>`}`; }).join('');
    const typed = field('type', times > 1 ? 'Your note, read ten times' : 'Your note', own);
    let board = `<ul class="notes-list">${NOTES.map((n) => `<li>${n}</li>`).join('')}</ul>${typed}${table(shown)}`;
    if (!words(own).length) return { board, hint: 'Your turn', head: 'Write a note of your own.', copy: '<p>Any sentence will do. It goes on the pile with the others.</p>', actions: choice('type', 'The cat is hungry.', 'Take “The cat is hungry.”') };
    if (!note) return { board, hint: 'Your turn', head: 'Put a note of your own on the pile.', copy: '<p>The sheet has read five notes from the shop. For every word it made a stroke for the word that came next. Your note is the sixth, and its strokes are marked.</p><p>Change it to whatever you like. Then the notes are covered, and the sheet has to write one alone.</p>', actions: go('write', '', 'Let the sheet write a note') };
    const same = (n) => words(n).join(' ') === note.slice(1).join(' ');
    // The place where the sheet had most to choose from, if possible one where a word of the visitor was drawn.
    const places = note.slice(1).map((w, i) => ({ before: note[i], w, row: sheet.get(note[i]) })).filter(({ row }) => row.size > 1);
    const place = places.find(({ before, w }) => before && !ours.get(before)?.has(w)) ?? places.sort((x, y) => y.row.size - x.row.size)[0];
    const all = place ? [...place.row.values()].reduce((x, y) => x + y, 0) : 0;
    const why = place ? `${place.before ? `After “${escape(place.before)}”` : 'At the start'} it had ${place.row.size} words to choose from. It drew “${escape(place.w)}”, which has ${place.row.get(place.w)} of the ${all} strokes.` : '';
    const head = same(closed(own)) ? 'It wrote your note, word by word.' : NOTES.some(same) ? 'This one was on the pile already.' : 'This note wasn’t in our pile.';
    // How often the visitor’s own word comes up at its place, after one reading and after ten.
    const once = follows([...NOTES, closed(own)]);
    const pairs = ['', ...words(closed(own))].slice(0, -1).map((before, i) => [before, words(closed(own))[i]]).filter(([before, w]) => !/[.,!?]/.test(w) && sheet.get(before)?.size > 1);
    const odds = pairs.find(([before, w]) => before && !ours.get(before)?.has(w)) ?? pairs[0];
    const chance = (counted) => { const row = counted.get(odds[0]); const sum = [...row.values()].reduce((x, y) => x + y, 0); return { share: row.get(odds[1]) / sum, words: `${row.get(odds[1])} of ${sum}` }; };
    const grown = times > 1 && odds ? `<h3>How often “${escape(odds[1])}” is drawn ${odds[0] ? `after “${escape(odds[0])}”` : 'at the start'}</h3>${bars([{ name: 'Read once', ...chance(once) }, { name: 'Read ten times', ...chance(sheet), tone: 'picked' }])}` : '';
    board = look(slip('What the sheet writes', `<p class="draft">${text}</p>`) + (times > 1 ? grown : place ? table([[place.before, place.row]]) : '')) + typed;
    if (times === 1) return { board, hint: 'Written by the sheet alone', head, copy: `<p>${why}</p><p>It doesn’t know what a mug is, or a cat. It looks at the last word, and draws one that has followed it before.</p>`, actions: go('more', '', 'Let it read your note ten times') + choice('write', '', 'Write another one') };
    return { board, hint: 'Your note, ten times', done: true, head: 'What it reads often, it writes often.', copy: `<p>${why}</p><p><b>That is a language model, the simplest one there is.</b> It learned from examples, and it writes by guessing the next word. Whatever stands in its library ten times comes out more often, true or not.</p>`, actions: choice('write', '', 'Write another one') };
  },
  tell: ({ note }) => (note ? note.slice(1).join(' ') : ''),
};
