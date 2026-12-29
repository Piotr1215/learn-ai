// Part 1. Finish a note, open the model file, walk through the years, put the stations in order.
import { plain as unmarked, rich } from '../text.js';
import { escape, percent } from '../html.js';
import { bars, bits, choice, choices, count, go, label, look, more, quiet, reply, said, slider, slip } from '../kit.js';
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
    const hint = open.length ? `Pick ${picks.length + 1} of 3` : 'You have made three picks';
    if (!open.length) {
      return { board, hint, done: true, head: `Its best guess now is ${said(node.top[0].text)}.`, copy: `It gives this piece a chance of ${percent(node.top[0].chance)}. The note doesn’t have to end here. A real chat goes on like this until it picks a special piece that means “stop”.`, actions: '' };
    }
    return {
      board, hint, head: 'How does the note go on?',
      copy: last ? `You picked ${said(last.text)}. The model gave it a chance of ${percent(last.chance)}${last.rank === 1 ? ', more than anything else' : ''}. Now the text is longer, and it guesses again.` : 'These are the five pieces that the model finds likeliest. Pick what sounds right to you. There is no wrong answer.',
      actions: choices('pick', open.map((x) => [x.id, label(x.text) === x.text.trim() ? escape(x.text.trim()) : `<i>${label(x.text)}</i>`])),
    };
  },
  tell: ({ picks }) => (picks.length ? `Pick ${picks.length} of 3 made.` : ''),
};

// Numbers are deleted from a real model, at random places. The slider goes through the recorded states in both directions.
const stages = [
  { deleted: 0, name: '0', head: 'How many can go?', copy: () => '<p>The numbers are deleted at random places. Move the slider, and stop where “Paris” is gone and the text is still English.</p>' },
  { deleted: 1, name: '1', head: 'Nothing has changed.', copy: () => '<p>The model writes the same text as before. So “Paris” wasn’t in this number.</p>' },
  { deleted: 1000, name: '1,000', head: 'Still the same text.', copy: () => '<p>A thousand numbers are gone, and you can’t see it in the answer.</p>' },
  { deleted: 100000, name: '100,000', head: 'It still knows Paris.', copy: (now, whole) => `<p>The chance went from ${percent(whole)} to ${percent(now)}. So many small changes can also push it up.</p>` },
  { deleted: 1e6, name: '1 million', head: 'It still knows Paris.', copy: (now, whole) => `<p>One number in 600 is gone. The chance of “Paris” fell from ${percent(whole)} to ${percent(now)}, and it is still the best guess.</p>` },
  { deleted: 6e6, name: '6 million', head: 'Paris is gone, and the English is still there.', copy: () => `<p>This is one number in a hundred. Nobody deleted the word Paris. A little of it was in very many numbers, and now too many of them are missing.</p><p>Go on to the end, and see what goes next.</p>${quiet('We did this with three random draws. In one of them Paris survived this step.')}` },
  { deleted: 6e7, name: '60 million', head: 'Now the language is gone too.', copy: () => '<p>One number in ten is missing. The grammar was in these numbers as well. No programmer ever wrote a rule of English into the model.</p>' },
  { random: true, name: 'all, now random', head: 'This is how every model begins.', copy: () => '<p>The file is as large as before, and the program that calculates with it is the same. What is missing is everything the model had learned.</p><p>The rest of the course shows how random numbers turn into good ones.</p>' },
];
const goal = 5; // Paris is gone and the text is still English
export const model = {
  needs: ['damage'],
  start: () => ({ at: 0, guess: null, found: false }),
  act(state, name, value) {
    if (name === 'guess') return { ...state, guess: value };
    if (name === 'set') return { ...state, at: Number(value), found: state.found || Number(value) === goal };
    return state;
  },
  draw({ at, guess, found }, { damage }) {
    const pick = ({ deleted, random }) => damage.steps.find((s) => (random ? s.random : s.deleted === deleted));
    const [whole, now] = [pick(stages[0]), pick(stages[at])];
    const numbers = now.numbers.slice(0, 40);
    const grid = `<div class="numbers" aria-hidden="true">${numbers.map((x, i) => `<i${x === whole.numbers[i] ? '' : ' class="new"'}>${String(x).replace('-', '−')}</i>`).join('')}</div>${quiet(`${numbers.length} of the ${count(damage.weights)} numbers in the file`)}`;
    const writes = slip('What the model writes', `<p class="draft">${escape(damage.text)}${now.text.startsWith(' ') ? ' ' : ''}<mark class="new">${escape(now.text.trim())}</mark></p>`);
    if (!guess) return { board: grid + writes, hint: 'A file of 1.2 gigabytes', head: 'Where in this file is “Paris”?', copy: '<p>The file holds nothing but numbers like these. We searched it for the sentence “The capital of France is Paris”, and it isn’t in there. And yet the model writes it.</p><p>Let us delete some numbers. How many can go before it forgets Paris?</p>', actions: choices('guess', [['one', 'One is enough'], ['thousand', 'About a thousand'], ['million', 'Millions']]) };
    const board = look(writes + bars([{ name: 'Chance of “Paris”', share: now.chance, words: percent(now.chance), tone: 'picked' }]) + slider('gone', 'Numbers deleted', { min: 0, max: stages.length - 1, step: 1, value: at, words: stages[at].name })) + more('Some of the numbers', grid);
    const said = at === goal ? reply({ right: guess === 'million', say: guess === 'million' ? 'You were right, it took millions.' : `You said ${guess === 'one' ? 'one' : 'about a thousand'}. It took millions.` }) : '';
    const back = at > goal && !found ? '<p>You went past the place. Go back to where “Paris” is gone and the text is still English.</p>' : '';
    return { board, hint: found ? 'Found' : 'Goal: Paris gone, English still there', done: found, head: stages[at].head, copy: said + stages[at].copy(now.chance, whole.chance) + back, actions: '' };
  },
  tell: ({ at, guess }, { damage }) => (guess ? `${stages[at].name} deleted. The model writes: ${damage.text}${damage.steps.find((s) => (stages[at].random ? s.random : s.deleted === stages[at].deleted)).text}` : ''),
};

const signs = ['→', '←', '+', 'or', 'and', '?', 'BERT:', 'GPT:'];
const box = (list) => bits(list.map((x) => ({ text: x.replace('*', ''), tone: signs.includes(x) || !x.trim() ? 'bare' : x.startsWith('*') ? 'new' : '' })));
export const history = {
  start: () => ({ at: 0, said: [] }),
  act(state, name, value) {
    if (name === 'say') return { ...state, said: [...state.said, Number(value)] };
    if (name === 'on') return { ...state, at: Math.min(state.at + 1, lesson.stops.length - 1) };
    if (name === 'go') return { ...state, at: Number(value) };
    return state;
  },
  draw({ at, said }) {
    const { year, who, name, what, job, result, results, ask, options } = lesson.stops[at];
    const last = at === lesson.stops.length - 1;
    const pick = said[at];
    const right = (i) => Boolean(lesson.stops[i].options[said[i]]?.[2]);
    const hits = said.filter((_, i) => right(i)).length;
    const rail = `<ol class="rail" aria-hidden="true">${lesson.stops.map((s, i) => `<li class="${i === at ? 'current' : said[i] === undefined ? '' : right(i) ? 'past' : 'missed'}"><i></i></li>`).join('')}</ol>`;
    const fresh = pick === undefined;
    const board = `${rail}<p class="year"${fresh ? ' data-look' : ''}>${year}</p>${slip(rich(who), `<h3>${name}</h3><div class="example"${fresh ? '' : ' data-look'}>${box(fresh ? job : results?.[pick] ?? result)}</div><p>${rich(what)}</p>`)}`;
    const back = at ? choice('go', at - 1, `Back to ${lesson.stops[at - 1].year}`) : '';
    const hint = `Stop ${at + 1} of ${lesson.stops.length}${said.length ? `, ${hits} of ${said.length} predicted` : ''}`;
    if (pick === undefined) return { board, hint, head: 'What will it do?', copy: `<p>${ask}</p>${at ? '' : quiet('The jobs are our own examples. The answers follow from the way each machine was built.')}`, actions: choices('say', options.map(([say], i) => [i, say])) + back };
    const [say, why, yes] = options[pick];
    const other = options.find(([, , x]) => x);
    const copy = `${quiet(ask)}<p>You said: ${say}</p>${reply({ right: yes, say: `${yes ? '' : 'Not quite. '}${why}` })}${yes ? '' : `<p>Better: ${other[0]}</p>`}${last ? `<p>You predicted ${hits} of the ${lesson.stops.length} right. How the story goes on, nobody knows. At the end of this course you will be able to follow it.</p>` : ''}`;
    return { board, hint, done: last, head: yes ? 'That is what happens.' : 'It does something else.', copy, actions: (last ? '' : go('on', '', `On to ${lesson.stops[at + 1].year}`)) + back };
  },
  tell: ({ at, said }) => { const { year, name, what, options } = lesson.stops[at]; return unmarked(said[at] === undefined ? `${year}. ${name}. ${what}` : options[said[at]][1]); },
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
    const says = put === 0 ? ['What he answers before the training', escape(growing.moments[0].starts[0].texts[0].trim().slice(0, 110))]
      : put < 4 ? [put === 1 ? 'What he answers after the library' : 'Still the answer from after the library', short(answers.base.questions[ask].text)] : ['What he answers at the end', short(answers.chat.questions[ask].text)];
    const order = ['practise', 'replies', 'read', 'taste'].filter((id) => stations.findIndex((s) => s[0] === id) >= put);
    const board = `<ol class="stations">${stations.map(([, name], i) => `<li class="${i < put ? 'in' : ''}">${i < put ? name : '…'}</li>`).join('')}</ol>`
      + slip('A customer writes', `<p>${ask}</p>`) + slip(says[0], `<p>${says[1]}</p>`, 'answer')
      + (put === 2 || put === 3 ? quiet('We have no recording from this step. The makers of the model publish the file after the library and the finished one.') : put === 0 ? quiet('These lines come from our own small model, before its first step.') : '');
    return put === 4
      ? { board, hint: 'Done', done: true, head: 'From noise to a reply.', copy: 'The first lines came from our own small model before its first step. The two answers came from Qwen3 0.6B, after the library and at the end. In both models, training changed only the numbers.', actions: '' }
      : { board, hint: `Step ${put + 1} of 4`, head: put ? 'What comes next?' : 'What comes first?', copy: reply(last) || 'The apprentice knows nothing yet. Which of these steps has to come before all the others? This is the usual order. Some models are made in another one.', actions: choices('put', order.map((id) => [id, stations.find((s) => s[0] === id)[1]])) };
  },
  tell: ({ last }) => last?.say ?? '',
};
