// Part 1. Finish a note, open the model file, walk through the years, put the stations in order.
import { plain as unmarked, rich } from '../text.js';
import { escape, percent } from '../html.js';
import { bars, bits, choice, choices, count, go, label, quiet, reply, said, slip } from '../kit.js';
import { history as lesson } from '../lessons/history.js';

export const next = {
  needs: ['writing'],
  start: () => ({ picks: [] }),
  act: (state, name, value) => (name === 'pick' ? { picks: [...state.picks, Number(value)] } : state),
  draw({ picks }, { writing }) {
    const path = picks.reduce((list, id) => [...list, list.at(-1).next[id]], [writing.tree]);
    const node = path.at(-1);
    const before = path.at(-2);
    const open = node.next ? node.top : [];
    const last = before?.top.find((x) => x.id === picks.at(-1));
    const added = picks.map((id, i) => path[i].top.find((x) => x.id === id).text);
    const space = before?.top.find((x) => x.text === ' ');
    const number = space && /^\d/.test(before.next[space.id].top[0].text);
    const board = slip('Note on the counter', `<p class="draft">${escape(writing.tree.text)}${added.map((t, i) => `${t.startsWith(' ') && t !== ' ' ? ' ' : ''}<mark class="${i === added.length - 1 ? 'new' : ''}">${t === ' ' ? '&nbsp;' : escape(t.trim())}</mark>`).join('')}${open.length ? '<span class="gap">…</span>' : ''}</p>`)
      + (before ? `<h3>What the model had expected here</h3>${bars(before.top.map((x) => ({ name: label(x.text), share: x.chance, tone: x.id === last.id ? 'picked' : '' })), { max: before.top[0].chance })}${quiet(`The five likeliest pieces. Thousands of others share the rest.${space ? ` A space on its own counts as a piece too.${number ? ' Here a number usually comes after it, such as 9:00.' : ''}` : ''}`)}` : quiet('The model has already made its guess for this place. You will see it after your pick.'));
    const hint = open.length ? `Pick ${picks.length + 1} of 3` : 'Your note is finished';
    if (!open.length) {
      return { board, hint, done: true, head: `Its best guess now is ${said(node.top[0].text)}.`, copy: `It gives this piece a chance of ${percent(node.top[0].chance)}. A real chat goes on like this until it picks a special piece that means “stop”.`, actions: '' };
    }
    return {
      board, hint, head: 'How does the note go on?',
      copy: last ? `You picked ${said(last.text)}. The model gave it a chance of ${percent(last.chance)}${last.rank === 1 ? ', more than anything else' : ''}. Now the text is longer, and it guesses again.` : 'These are the five pieces that the model finds likeliest. Pick what sounds right to you. There is no wrong answer.',
      actions: choices('pick', open.map((x) => [x.id, label(x.text) === x.text.trim() ? escape(x.text.trim()) : `<i>${label(x.text)}</i>`])),
    };
  },
  tell: ({ picks }) => (picks.length ? `Pick ${picks.length} of 3 made.` : ''),
};

export const model = {
  needs: ['file'],
  start: () => ({ part: null, seen: [], asked: null }),
  act(state, name, value) {
    if (name === 'part') return { ...state, part: value, seen: [...new Set([...state.seen, value])], asked: null };
    if (name === 'find') return { ...state, asked: value };
    return state;
  },
  draw({ part, seen, asked }, { file }) {
    const parts = {
      table: ['The word table', file.table, 'One line of 1,024 numbers for each of 151,936 pieces of text.'],
      attention: ['How words share information', file.attention * file.layers, 'The model goes through a text in 28 rounds, called layers. In each round, these numbers let the words look at each other. Part 4 shows how.'],
      feed_forward: ['How each word is processed', file.feed_forward * file.layers, 'In each of the 28 rounds, called layers, these numbers work on every word alone.'],
    };
    const tone = { table: 'gold', attention: 'blue', feed_forward: 'mint' };
    const board = `<div class="file" role="img" aria-label="The model file, drawn to scale">${Object.entries(parts).map(([key, [name, n]]) => `<div class="${tone[key]}${part === key ? ' lit' : ''}" style="flex-grow:${n}"><b>${name}</b><span>${count(n)}</span></div>`).join('')}</div>`
      + (part && !asked ? slip('The first numbers of this part', `<p class="digits">${file.numbers[part].map((x) => String(x).replace('-', '−')).join('  ')}  …</p>`) : part ? '' : quiet('The whole file, drawn to scale. Its size is 1.2 gigabytes.'))
      + (asked ? slip('Search in the file', `<p>“${escape(asked)}”</p><p><b>Not found as text.</b></p>`) : '');
    const open = Object.keys(parts).filter((key) => !seen.includes(key));
    if (open.length) {
      return { board, hint: `${seen.length} of 3 parts opened`, head: part ? parts[part][0] : 'What is in there?', copy: part ? parts[part][2] : 'Open one part after the other and look at what it holds.', actions: open.map((key) => choice('part', key, parts[key][0])).join('') };
    }
    if (!asked) {
      return { board, hint: 'One more try', head: 'Is a sentence hidden in it?', copy: `${parts[part][2]} So far there were only numbers. Let the computer search all ${count(file.bytes)} bytes for a sentence.`, actions: choices('find', Object.keys(file.found).map((s) => [s, `“${s}”`])) };
    }
    return { board, hint: 'Done', done: true, head: 'None of them is written in there.', copy: 'We searched the real file for all three sentences and didn’t find them as text. The model can still write every one of them, and a text that it has read very often it may even repeat from memory.', actions: choices('find', Object.keys(file.found).filter((s) => s !== asked).map((s) => [s, `“${s}”`])) };
  },
  tell: ({ part, asked }) => (asked ? 'Not found.' : part ? 'Part opened.' : ''),
};

const shows = {
  1948: ['The shop is', '→', 'open 12', 'closed 4', 'red 1'], 1958: ['clue × weight', '+', 'clue × weight', '→', 'yes'], 1966: ['I am sad.', '→', 'Why are you sad?'],
  1986: ['clue', '←', 'layer', '←', 'layer', '←', 'mistake'], 1998: ['prize', '+', 'free', '+', 'click', '→', 'spam'], 2012: ['photo', '→', 'layer', 'layer', 'layer', '→', 'cat'],
  2013: ['mug', 'cup', '                    ', 'invoice'], 2014: ['the red house', '→', 'la maison', 'rouge'], 2017: ['Your', 'order', 'is', 'ready'], 2018: ['The shop is ▢ today', 'The shop is ▢'],
  2020: ['late → delivery', 'broken → damage', 'charged twice → ▢'], 2022: ['reply A', 'or', 'reply B', '?'], 2024: ['question', '→', 'notes', 'notes', 'notes', '→', 'answer'], 'Since 2025': ['think', '→', 'search', '→', 'read', '→', 'think'],
};
export const history = {
  start: () => ({ at: 0, open: false }),
  act(state, name, value) {
    if (name === 'open') return { ...state, open: true };
    if (name === 'on') return { at: Math.min(state.at + 1, lesson.stops.length - 1), open: false };
    if (name === 'go') return { at: Number(value), open: true };
    return state;
  },
  draw({ at, open }) {
    const stop = lesson.stops[at];
    const last = at === lesson.stops.length - 1;
    const rail = `<ol class="rail" aria-hidden="true">${lesson.stops.map((s, i) => `<li class="${i === at ? 'current' : i < at ? 'past' : ''}"><i></i></li>`).join('')}</ol>`;
    const board = `${rail}<p class="year">${stop.year}</p>${slip(rich(stop.who), `<h3>${stop.name}</h3>${bits(shows[stop.year].map((text) => ({ text, tone: ['→', '←', '+', 'or', '?'].includes(text) ? 'bare' : '' })))}<p>${rich(stop.what)}</p>`)}`;
    return {
      board, hint: `Stop ${at + 1} of ${lesson.stops.length}`, done: last && open,
      head: stop.ask, copy: open ? `<span class="answer">${rich(stop.missing)}</span>` : 'Think about it for a moment, then look.',
      actions: (open ? (last ? '' : go('on', '', `On to ${lesson.stops[at + 1].year}`)) : choice('open', '', 'Show the answer')) + (at ? choice('go', at - 1, `Back to ${lesson.stops[at - 1].year}`) : ''),
    };
  },
  tell: ({ at, open }) => unmarked(open ? lesson.stops[at].missing : `${lesson.stops[at].year}. ${lesson.stops[at].name}. ${lesson.stops[at].what}`),
};

const stations = [
  ['read', 'Read a whole library', 'He has read a lot of text now. He continues whatever you give him.'],
  ['replies', 'Study good replies', 'Now he has seen how questions are answered.'],
  ['taste', 'Learn which of two replies people prefer', 'His replies get closer to what people like.'],
  ['practise', 'Practise tasks with a known answer', 'He has learned to work in steps.'],
];
const wrongs = {
  read: 'Everything else builds on this one.',
  replies: 'To learn from replies, he first has to understand language. He hasn’t read anything yet.',
  taste: 'There is nothing to choose between until he can write replies.',
  practise: 'He can only practise when he can already try. First he has to learn how to answer.',
};
// With good replies behind him he could practise at once, and some models are really made in that order.
const early = 'That can come now too, and some models are made in this order. On our way he learns first what people prefer.';
export const route = {
  needs: ['answers', 'growing'],
  start: () => ({ put: 0, last: null }),
  act(state, name, value) {
    if (name !== 'put') return state;
    return stations[state.put][0] === value ? { put: state.put + 1, last: { right: true, say: stations[state.put][2] } } : { ...state, last: { right: false, say: value === 'practise' && state.put === 2 ? early : wrongs[value] } };
  },
  draw({ put, last }, { answers, growing }) {
    const ask = 'My order arrived broken. What should I do?';
    const short = (text) => `${escape(text.replace(/\*\*/g, '').replace(/\s*\n+\s*(\d\.|-)?\s*/g, ' ').trim().split(' ').slice(0, 42).join(' '))} …`;
    const says = put === 0 ? ['Before any training', escape(growing.moments[0].starts[0].texts[0].trim().slice(0, 110))]
      : put < 4 ? ['After the library', short(answers.base.questions[ask].text)] : ['After all four stations', short(answers.chat.questions[ask].text)];
    const order = ['practise', 'replies', 'read', 'taste'].filter((id) => stations.findIndex((s) => s[0] === id) >= put);
    const board = `<ol class="stations">${stations.map(([, name], i) => `<li class="${i < put ? 'in' : ''}">${i < put ? name : '…'}</li>`).join('')}</ol>`
      + slip('A customer writes', `<p>${ask}</p>`) + slip(says[0], `<p>${says[1]}</p>`, 'answer')
      + (put === 2 || put === 3 ? quiet('From this moment we have no recording. The makers of this model publish the file after the library and the finished one.') : put === 0 ? quiet('The words come from our own small model, before its first step.') : '');
    return put === 4
      ? { board, hint: 'Done', done: true, head: 'From noise to a reply.', copy: 'The same kind of file wrote all of this. Only its numbers changed on the way.', actions: '' }
      : { board, hint: `Station ${put + 1} of 4`, head: put ? 'What comes next?' : 'What comes first?', copy: reply(last) || 'The apprentice knows nothing. Try any station, and watch what changes in the reply. This is the usual order. Some models are made in another one.', actions: choices('put', order.map((id) => [id, stations.find((s) => s[0] === id)[1]])) };
  },
  tell: ({ last }) => last?.say ?? '',
};
