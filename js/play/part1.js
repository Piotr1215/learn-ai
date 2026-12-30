// Part 1. Compare predictions, inspect model weights, walk through the years, put the stations in order.
import { plain as unmarked, rich } from '../text.js';
import { escape, percent } from '../html.js';
import { bits, choice, choices, go, label, look, quiet, reply, said, slip } from '../kit.js';
import { history as lesson } from '../lessons/history.js';
import { withTrail } from './trail.js';

export const next = {
  needs: ['writing'],
  start: () => ({ picks: [], saved: null }),
  act(state, name, value) {
    if (state.saved && state.picks.length === 1 && Number(value) === state.saved[1]) return state;
    if (name === 'pick') return { ...state, picks: [...state.picks, Number(value)] };
    if (name === 'branch' && state.picks.length === 3 && !state.saved) return { picks: state.picks.slice(0, 1), saved: state.picks };
    return state;
  },
  draw({ picks, saved }, { writing }) {
    const path = ids => ids.reduce((list, id) => [...list, list.at(-1).next[id]], [writing.tree]);
    const note = (ids, current = false) => {
      const nodes = path(ids);
      const pieces = ids.map((id, i) => nodes[i].top.find(x => x.id === id).text);
      const text = pieces.map((t, i) => {
        const word = t === ' ' ? '<span aria-label="space" role="img">␣</span>' : escape(t.trim());
        return `${t.startsWith(' ') && t !== ' ' ? ' ' : ''}<mark class="${current && i === pieces.length - 1 ? 'new' : ''}">${word}</mark>`;
      }).join('');
      const top = nodes.at(-1).top[0];
      return `<p class="draft still">${escape(writing.tree.text)}${text}…</p>` + (ids.length === 3 ? `<p>Model’s next guess: <b>${said(top.text)}</b> · ${percent(top.chance)}</p>` : '');
    };
    const nodes = path(picks);
    const now = nodes.at(-1);
    const last = nodes.at(-2)?.top.find(x => x.id === picks.at(-1));
    const other = saved ? slip('Your first version', note(saved)) : '';
    const draft = slip(saved ? 'Your new version' : 'Reply to the customer', note(picks, true));
    if (picks.length === 3) {
      const best = now.top[0], old = saved && path(saved).at(-1).top[0];
      const same = old && old.id === best.id;
      // Compare the predictions immediately after the changed choice.
      // The final guesses above can also depend on a different third pick.
      const following = ids => {
        const [, first, second] = path(ids);
        const word = first.top.find(x => x.id === ids[1]).text;
        const prediction = second.top[0];
        return `After ${said(word)}, the model gave ${said(prediction.text)} the highest chance (${percent(prediction.chance)}).`;
      };
      return { board: look(other + draft), hint: saved ? 'Same start' : 'Your first version', done: Boolean(saved),
        head: saved ? 'What changed after your second choice?' : `Next it expects ${said(best.text)}.`,
        copy: saved ? `<p>${following(saved)} ${following(picks)}</p>` + quiet(`After your third choice, ${same ? 'the same suggestion leads in both drafts' : 'different suggestions lead in the two drafts'}. The model uses the whole reply so far each time.`)
          : 'Keep this draft and return to your second choice. Choose something else and compare the suggestions.',
        actions: saved ? '' : go('branch', '', 'Save draft and change my second choice') };
    }
    const change = saved && picks.length === 1;
    const digits = now.top.every(x => /^\d+$/.test(x.text));
    const options = now.top.filter(x => !change || x.id !== saved[1]);
    const pick = x => `<button type="button" class="pick-piece" data-act="pick" data-value="${x.id}"><span>${x.text === ' ' ? '␣ space' : escape(label(x.text))}</span><span class="piece-track" aria-hidden="true"><i style="width:${(100*x.chance/now.top[0].chance).toFixed(2)}%"></i></span><b>${percent(x.chance)}</b></button>`;
    const board = look(draft + `<h3>${digits ? 'Choose the first digit' : picks.length ? 'What comes next?' : 'Choose the next word'}</h3><div class="piece-list">${options.map(pick).join('')}</div>`);
    const space = options.some(x => x.text === ' ');
    const help = !picks.length ? 'Pick the word you would put in the reply. The model will use your choice to predict what comes next.'
      : change ? `Last time you picked ${said(now.top.find(x => x.id === saved[1]).text)}. Choose another option. Which suggestion now comes first?`
      : digits ? 'You added a space. Now the model expects a number. Choose a digit that could start a time, such as 9 for “9:00”.'
      : space ? 'Choose what to add next. The ␣ symbol adds one space. Even a space can change the next prediction.'
      : 'Choose the next suggestion to add it to the reply. A word, a comma or a full stop can each count as one piece of text.';
    return { board, hint: change ? 'Same start · new second choice' : `Choice ${picks.length + 1} of 3 · recorded predictions`,
      head: digits ? 'Why numbers now?' : change ? 'Try another version.' : last ? `You added ${said(last.text)}.` : 'What would you say to the customer?',
      copy: `<p>${help}</p>${quiet('Each percentage is the chance the model gave that suggestion. Other options share the rest.')}`, actions: '' };
  },
  tell: ({ picks }, { writing }) => {
    const now = picks.reduce((node, id) => node.next[id], writing.tree);
    return `Added ${picks.length} pieces. Next guess: ${label(now.top[0].text)} at ${percent(now.top[0].chance)}.`;
  },
};

export { model } from './word-weights.js';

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

export { route } from './first-day.js';

withTrail(next, ['Choose the next word', 'Change one choice', 'Compare both drafts'], (s) => !s.saved ? 0 : s.picks.length < 3 ? 1 : 2);
