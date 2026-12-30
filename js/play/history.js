// The timeline is a lesson of its own. The visitor may open the years in any order.
// The goal is one right prediction on each side of 2000. The shop examples are invented.
import { escape } from '../html.js';
import { bits, look, reply, slip } from '../kit.js';
import { rich, plain } from '../text.js';
import { history as lesson } from '../lessons/history.js';

const { stops } = lesson;
const early = i => stops[i].year.startsWith('19');
const sides = [['Before 2000', true], ['2012 and later', false]];
const right = i => stops[i].options.findIndex(([, , yes]) => yes);
// The last right prediction on one side of 2000.
const found = (s, side) => s.solved.findLast(i => early(i) === side);
const example = parts => bits(parts.map(x => ({ text: x.replace('*', ''), tone: x.startsWith('*') ? 'new' : 'bare' })));
// data-stay keeps the page where it is, so on a phone the answer appears beside the button.
const button = (act, value, on, words) => `<button type="button" class="choice" data-act="${act}" data-value="${value}" data-stay aria-pressed="${on}">${words}</button>`;

export const history = {
  // `picks` holds the current answer for each year. `solved` keeps a right one while the visitor tries the others.
  start: () => ({ date: 0, picks: {}, solved: [] }),
  act(s, name, value) {
    const n = Number(value);
    if (name === 'date' && stops[n] && n !== s.date) return { ...s, date: n };
    if (name === 'pick' && stops[s.date].options[n] && n !== s.picks[s.date]) {
      const fresh = n === right(s.date) && !s.solved.includes(s.date);
      return { ...s, picks: { ...s.picks, [s.date]: n }, solved: fresh ? [...s.solved, s.date] : s.solved };
    }
    return s;
  },
  draw(s) {
    const stop = stops[s.date], pick = s.picks[s.date];
    const option = stop.options[pick], yes = pick === right(s.date);
    const result = option && (stop.results?.[pick] ?? (yes ? stop.result : null));
    const years = sides.map(([title, side]) => `<div class="history-side" role="group" aria-label="${title}"><h4>${title}</h4><div class="history-years">${stops.map((x, i) => early(i) !== side ? '' :
      button('date', i, s.date === i, `${escape(x.year)}${s.solved.includes(i) ? ' ✓<span class="sr"> predicted</span>' : ''}`)).join('')}</div></div>`).join('');
    const card = slip(`${escape(stop.year)} · ${escape(stop.name)}`,
      `<p>${escape(stop.gain)}</p>${example(result || stop.job)}<p id="history-ask"><b>${escape(stop.ask)}</b></p>` +
      `<div class="history-options" role="group" aria-labelledby="history-ask">${stop.options.map(([say], i) => button('pick', i, pick === i, escape(say))).join('')}</div>` +
      (option ? reply({ right: yes, say: yes ? escape(option[1]) : `Not quite. ${escape(option[1])} Try another answer.` }) : ''));
    const [before, after] = sides.map(([, side]) => found(s, side));
    const done = before !== undefined && after !== undefined;
    const line = i => `<p><b>${escape(stops[i].year)} · ${escape(stops[i].name)}</b><br>${escape(stops[i].gain)}</p>`;
    const half = before ?? after;
    const story = `<p>By ${rich(stop.who)}. ${rich(stop.what)}</p>`;
    return { board: look(`<div class="history-dates">${years}</div>${card}`), hint: 'Invented examples from the shop',
      head: done ? 'What was new each time' : half === undefined ? 'Predict one early and one later program.' : `Now predict one from ${before === undefined ? 'before 2000' : '2012 or later'}.`, copy: (done ? line(before) + line(after) : '') + story, actions: '', done, freeSteps: true }; // every year is open from the start
  },
  tell(s) {
    const stop = stops[s.date], option = stop.options[s.picks[s.date]];
    const answer = option ? `${option[2] ? '' : 'Not quite. '}${option[1]}` : stop.ask;
    return plain(`${stop.year}. ${stop.name}. ${answer}${this.draw(s).done ? ' You predicted one early and one later program.' : ''}`);
  },
};
