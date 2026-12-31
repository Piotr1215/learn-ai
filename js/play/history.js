// The timeline. Every year is open from the start. Four of them are the steps from the lesson before.
import { escape } from '../html.js';
import { bits, go, look, reply, slip } from '../kit.js';
import { rich, plain } from '../text.js';
import { history as lesson } from '../lessons/history.js';

const { stops } = lesson;
export const turning = stops.flatMap((stop, i) => (stop.turn ? [i] : []));
const right = i => stops[i].options.findIndex(([, , yes]) => yes);
const example = parts => bits(parts.map(x => ({ text: x.replace('*', ''), tone: x.startsWith('*') ? 'new' : 'bare' })));
const button = (act, value, on, words, tone = '') => `<button type="button" class="choice ${tone}" data-act="${act}" data-value="${value}" data-stay aria-pressed="${on}">${words}</button>`;
const left = s => turning.filter(i => !s.solved.includes(i));

const line = s => `<div class="timeline" role="group" aria-label="Years">${stops.map((stop, i) =>
  button('date', i, s.date === i, `<b>${escape(stop.year)}${s.solved.includes(i) ? ' ✓<span class="sr"> answered</span>' : ''}</b><span>${escape(stop.turn ?? stop.name)}</span>`, stop.turn ? 'milestone' : '')).join('')}</div>`;

export const history = {
  puzzle: { commit: ['pick'], reveals: [{ text: 'None of your words has a rule', invented: true }] },
  start: () => ({ date: turning[0], picks: {}, solved: [] }),
  act(s, name, value) {
    const n = Number(value);
    if (!/^\d+$/.test(value)) return s;
    if (name === 'date' && stops[n] && n !== s.date) return { ...s, date: n };
    if (name !== 'pick' || !stops[s.date].options[n] || n === s.picks[s.date]) return s;
    const found = n === right(s.date) && !s.solved.includes(s.date);
    return { ...s, picks: { ...s.picks, [s.date]: n }, solved: found ? [...s.solved, s.date] : s.solved };
  },
  draw(s) {
    const stop = stops[s.date], pick = s.picks[s.date], option = stop.options[pick], yes = pick === right(s.date);
    const result = option && (stop.results?.[pick] ?? (yes ? stop.result : null));
    const open = left(s), next = open.find(i => i > s.date) ?? open[0], done = !open.length;
    const card = slip(`${escape(stop.year)} · ${escape(stop.name)}`,
      `<p>${escape(stop.gain)}</p>${example(result || stop.job)}<p id="history-ask"><b>${escape(stop.ask)}</b></p>` +
      `<div class="history-options" role="group" aria-labelledby="history-ask">${stop.options.map(([say], i) => button('pick', i, pick === i, escape(say))).join('')}</div>` +
      (option ? reply({ right: yes, say: yes ? escape(option[1]) : `Not quite. ${escape(option[1])} Try another answer.` }) : ''));
    return {
      goal: done ? 'You answered the four turning points. Open any other year you’re curious about.' : 'Open any year. The four gold ones are the steps from the last lesson. Answer their questions.',
      board: look(line(s) + card) + (yes && !done ? go('date', String(next), `Go to ${escape(stops[next].year)} · ${escape(stops[next].turn)}`) : ''),
      hint: stop.turn ? `${escape(stop.turn)} · a turning point` : 'We made up the example · the link leads to the original',
      head: `${escape(stop.year)} · ${escape(stop.name)}`,
      copy: `<p>By ${rich(stop.who)}. ${rich(stop.what)}</p>` + (done ? '<p><b>Each step solved a problem that the one before had left.</b> Since then the models have grown and practised how to answer people.</p><p>All of it is called <b>artificial intelligence</b>, or AI, from the written rules to the chat.</p>' : ''),
      actions: '', done,
    };
  },
  tell(s) {
    const stop = stops[s.date], option = stop.options[s.picks[s.date]];
    return plain(`${stop.year}. ${stop.name}. ${option ? option[1] : stop.ask}`);
  },
};
