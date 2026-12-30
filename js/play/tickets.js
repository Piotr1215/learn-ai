// Lesson 19. Move one ticket along the chances, then change the temperature under six fixed tickets, under six others, and for another job.
import { escape, percent } from '../html.js';
import { choice, look, quiet, slider, slip } from '../kit.js';

const path = ['Move a ticket', 'Six notices', 'Tomorrow’s notices', 'Gift ideas'];
const clean = (text) => text.replace(/[\s\p{Cc}]+/gu, ' ').trim();
const excerpt = (text, size = 39) => { const t = clean(text); return t.length <= size ? t : `${t.slice(0, t.lastIndexOf(' ', size))}…`; };
export const steady = ({ asks }) => asks.every((a) => a.text === asks[0].text);
const openings = ({ asks }) => new Set(asks.map((a) => clean(a.word))).size;
const ticketsAt = (row, tickets, n) => {
  const rest = 1 - row.strip.reduce((sum, item) => sum + item.share, 0);
  const parts = [...row.strip.map((x, i) => ({ ...x, tone: i ? '' : 'open' })), { text: '', share: Math.max(0, rest), tone: 'rest' }].filter(x => x.share > 0.0005);
  const strip = parts.map(x => `<span class="${x.tone}" style="flex-grow:${x.share}">${x.tone === 'rest' ? (x.share > 0.25 ? 'other pieces' : '') : x.share > 0.045 * x.text.length ? `<b>${escape(x.text.trim())}</b>` : ''}</span>`).join('');
  const marks = tickets.slice(0, n).map((x, i) => `<i style="left:${100 * x}%${n < 6 && i < n - 1 ? ';opacity:.3' : ''}"></i>`).join('');
  return `<div class="raffle"><div class="mix">${strip}</div>${marks}</div>`;
};
const gift = (text) => clean(text.split(/[.\n]/)[0]);
export const ideas = (...rows) => [...new Set(rows.flatMap((row) => row.asks.map((x) => gift(x.text))))];
// The piece under a ticket. The strip shows the likeliest ones, and the rest stands for all others.
export const under = (row, ticket) => { let sum = 0; return row.strip.find((x) => (sum += x.share) > ticket)?.text ?? null; };
// The first six tickets, or the six that were drawn later. Both sets are fixed, and so are the texts they lead to.
const batch = (job, fresh, t, { draws, gifts, second }) => (fresh ? second.draws[job === 'gift' ? 'gift' : 'notice'] : job === 'gift' ? gifts : draws).draws[t * 4];
const lines = (row, n = 6) => row.asks.slice(0, n).map((x) => `<mark>${escape(clean(x.word))}</mark>${escape(excerpt(x.text).slice(clean(x.word).length))}`).join('<br>');

export const chances = {
  needs: ['draws', 'gifts', 'second'],
  start: () => ({ at: 0, ticket: 5, t: 1, g: null, picked: [] }),
  act(s, act, value, which, data) {
    const { at, picked } = s, n = Number(value);
    if (act === 'stage' && path[value]) return n === at ? s : { ...s, at: n };
    if (act === 'set' && which === ['ticket', 't', 't', 'g'][at]) return n === (s[which] ?? s.t) ? s : { ...s, [which]: n, ...(at === 3 ? { picked: [] } : {}) };
    if (act === 'pick' && at === 3 && ideas(...[false, true].map((x) => batch('gift', x, s.g ?? s.t, data)))[n]) return { ...s, picked: picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n].slice(-2) };
    return s;
  },
  draw(s, data) {
    const { at, ticket, t, picked } = s, { draws, gifts, second } = data;
    const job = { path, at, freeSteps: true, actions: '' }, start = `“${escape(draws.text)} …”`;
    const heat = (which, value) => slider(which, 'Temperature', { min: 0, max: 1, step: 0.25, value });
    if (at === 0) {
      const row = batch('notice', false, 1, data), hit = under(row, ticket / 100);
      return { ...job, hint: 'Qwen3 0.6B, recorded chances', head: hit ? `The ticket falls on “${escape(clean(hit))}”.` : 'The ticket falls on one of the other pieces.',
        board: look(slip('The notice goes on', `<p class="draft still">${escape(draws.text)} <mark>${hit ? escape(clean(hit)) : 'another piece'}</mark></p>`) + `<h3>Chance of the next piece</h3>${ticketsAt(row, [ticket / 100], 1)}`) + slider('ticket', 'Where the ticket falls', { min: 0, max: 99, step: 1, value: ticket }),
        copy: `<p>The model gives every piece a chance. The wider its place on the strip, the more tickets fall there. “open” is the widest with ${percent(row.strip[0].share)}.</p><p>Move the ticket. When you ask a chat again, the computer draws a new one, and another text begins. The chances stay the same.</p>` };
    }
    if (at === 3) {
      const g = s.g ?? t, rows = [false, true].map((x) => batch('gift', x, g, data)), options = ideas(...rows), done = picked.length === 2;
      const list = options.length === 1 ? `<p>${escape(options[0])}, all twelve times</p>` : `<div class="idea-list">${options.map((text, i) => choice('pick', i, escape(text), { on: picked.includes(i) })).join('')}</div>`;
      return { ...job, done, hint: 'Another job, twelve recorded answers', board: look(slip(`“${escape(gifts.text)} …”`, list)) + heat('g', g) + quiet('Qwen3 0.6B. We show the beginning of each different answer.'),
        head: done ? 'Two ideas worth a closer look.' : options.length === 1 ? 'Twelve customers, one idea.' : `${options.length} ideas. Mark ${picked.length ? 'one more' : 'two that you’d stock'}.`,
        copy: done ? `<p>You found them at ${g}. At 0 there was only one idea.</p><p><b>The notices and the gifts need different settings.</b> The model was the same. It didn’t check whether the ideas are any good. That was your part.</p>`
          : `<p>Pip’s customers want ideas for tea lovers, and here the same answer for everybody is no help.</p><p>${options.length === 1 ? 'Which way do you turn the temperature?' : 'More ideas aren’t better ones. Read them, and change the temperature if you like.'}</p>` };
    }
    const row = batch('notice', false, t, data), later = batch('notice', true, t, data), same = steady(row), n = openings(row);
    if (at === 1) return { ...job, hint: 'Six customers, six fixed tickets', head: same ? 'Six times the same notice.' : n === 1 ? 'One opening, different endings.' : `${n} different openings.`,
      board: look(slip(start, `<p>${lines(row)}</p>`) + `<h3>Chance of the next piece</h3>${ticketsAt(row, draws.tickets, 6)}`) + heat('t', t),
      copy: `<p>Six customers should read the same notice. The tickets stay where they are. The temperature changes how wide each piece is, and “open” has ${percent(row.strip[0].share)} now.</p><p>${same ? 'Will it hold tomorrow, with other tickets? See step 3. And read the notice: is it true?' : 'Turn the temperature until the notices agree.'}</p>` };
    const holds = same && steady(later), b = openings(later);
    return { ...job, hint: `Your temperature from step 2: ${t}`, head: holds ? 'It holds. The tickets don’t matter any more.' : b === 1 && n > 1 ? 'These start alike. Yesterday’s didn’t.' : 'New tickets, other notices.',
      board: look(slip('How yesterday’s six began', `<p>${row.asks.map((x) => `<mark>${escape(clean(x.word))}</mark>`).join(' · ')}</p>`) + slip('Tomorrow’s six', `<p>${lines(later)}</p>`, 'answer') + ticketsAt(row, second.draws.notice.tickets, 6)) + heat('t', t),
      copy: holds ? '<p>At 0 the model always takes the likeliest piece, so there’s nothing left to draw.</p><p>But read it. The shop is open “100% of the time”, and nobody told the model any opening times. The same answer each time can be wrong each time. Step 4 is a job where you want the opposite.</p>'
        : `<p>${b === 1 && n > 1 ? 'With these tickets all six start with “open”. With the others the same setting gave other openings.' : 'There is a new draw after each piece, so the texts part even after the same first word.'}</p><p>Find a temperature that works for both days.</p>` };
  },
  tell(s, data) {
    const { at, ticket, t, picked } = s;
    if (at === 0) return `The ticket falls on ${clean(under(batch('notice', false, 1, data), ticket / 100) ?? 'another piece')}.`;
    if (at === 3) return `Temperature ${s.g ?? t}. ${ideas(...[false, true].map((x) => batch('gift', x, s.g ?? t, data))).length} different ideas. ${picked.length} chosen.`;
    return `Temperature ${t}. ${steady(batch('notice', at === 2, t, data)) ? 'All the notices are the same.' : 'The notices differ.'}`;
  },
};
