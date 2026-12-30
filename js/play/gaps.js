// Lesson 20. Hand the same papers to two models: signs with a gap in the middle, a sign that has only a beginning, and fresh sentences for either job.
import { escape, percent } from '../html.js';
import { look, quiet, slip, table } from '../kit.js';

const path = ['Restore old signs', 'Write a new sign', 'Hand out the work'];
const models = { bert: 'BERT', qwen: 'Qwen' };
const join = (start, word, end) => `${escape(start)} ${word}${end[0] === ',' ? '' : ' '}${escape(end)}`;
const gapMark = '<span class="gap">…</span>';
const desks = `<div class="sort-trays">${[['bert', 'Practised filling gaps'], ['qwen', 'Practised writing on']].map(([id, words]) => `<button type="button" class="sort-tray" data-act="give" data-value="${id}" data-drop><b>${models[id]}</b><span>${words}</span></button>`).join('')}</div>`;
const sheet = (key, label, body) => `<div data-carry data-key="${key}" class="paper-sheet">${slip(label, body)}</div>`;
const small = quiet('BERT base and Qwen3 0.6B Base, recorded. Each time the likeliest piece was taken.');
const line = (text) => `<p class="draft still">${text}</p>`;
// Every fresh sentence is two papers: one with a gap, and one that has only the beginning.
export const fits = (n, id) => id === (n % 2 ? 'qwen' : 'bert');

export const bert = {
  needs: ['gap', 'second'],
  start: () => ({ at: 0, signs: [], news: [], n: 0, last: null }),
  act(s, act, value, which, { second }) {
    if (act === 'stage' && path[value]) return Number(value) === s.at ? s : { ...s, at: Number(value) };
    if (act !== 'give' || !models[value]) return s;
    if (s.at < 2) { const key = s.at ? 'news' : 'signs'; return s[key][0] === value ? s : { ...s, [key]: [value, ...s[key].filter((x) => x !== value)] }; }
    return s.n < 2 * second.gaps.length ? { ...s, last: { n: s.n, id: value }, n: s.n + (fits(s.n, value) ? 1 : 0) } : s;
  },
  draw({ at, signs, news, n, last }, { gap, second: { gaps } }) {
    const job = { path, at, freeSteps: true, actions: '' };
    if (at === 0) {
      const now = signs[0], both = signs.length === 2, rows = [3, 1, 2].map((k) => gap.notices[k]);
      return { ...job, hint: 'Three damaged signs', head: !now ? 'One word has faded on each sign.' : now === 'bert' ? 'Three endings, and the words fit.' : 'The same word on every sign.',
        board: look(sheet('signs', 'Old signs', rows.map((x) => line(`${gap.start} ${gapMark}${escape(x.end)}`)).join('')) + desks + (now ? table(['The shop is …', ...signs.map((id) => models[id])], ...rows.map((x) => [`… ${escape(x.end.trim())}`, ...signs.map((id) => { const w = id === 'bert' ? x.bert[0] : gap.qwen[0]; return `<b>${escape(w.word)}</b> ${percent(w.share)}`; })])) : '')) + small,
        copy: !now ? '<p>Which word belongs in each gap? Say it to yourself first. Then drag the signs to one of the two models, or press its desk.</p>'
          : `<p>${now === 'bert' ? 'The beginning is the same each time. Only the words after the gap differ, and BERT used them.' : 'Up to the gap, all three signs say “The shop is”. Qwen reads no further, so its guess has to be the same.'}</p><p>${both ? 'Then why do all chats use a model like Qwen? Step 2 shows it.' : 'Now give the same signs to the other model.'}</p>` };
    }
    if (at === 1) {
      const now = news[0], both = news.length === 2;
      return { ...job, hint: 'Nothing comes after the beginning', head: !now ? 'A new sign needs an author.' : now === 'bert' ? 'Eight full stops.' : 'It writes a sentence.',
        board: look(sheet('new', 'The new sign so far', line(`${gap.start} ${gapMark}`)) + desks + news.map((id, i) => slip(`${models[id]} · eight pieces, one after the other`, line(escape(gap.goes_on[id])), i ? '' : 'answer')).join('')) + small,
        copy: !now ? '<p>This time there is only a beginning. The model adds one piece, then the next one, eight times. Who gets the job?</p>'
          : `<p>${now === 'bert' ? 'With nothing on the right, BERT ends the sentence. We gave it a new gap each time, and it did the same again.' : 'Going on is what Qwen has practised. But nobody told it the opening times. It made them up.'}</p><p>${both ? 'Step 3 has fresh sentences for both.' : 'Let the other model try the same sign.'}</p>` };
    }
    const end = n === 2 * gaps.length, paper = (k) => { const { start, end: rest } = gaps[k >> 1]; return k % 2 ? `${escape(start)} ${gapMark}` : join(start, gapMark, rest); };
    const answer = ({ n: k, id }) => { const g = gaps[k >> 1]; return k % 2 ? escape(g.goes_on[id]) : `${join(g.start, `<mark>${escape(g[id][0].word)}</mark>`, g.end)} <span class="sub">${percent(g[id][0].share)}</span>`; };
    const ok = last && fits(last.n, last.id), gapJob = last && last.n % 2 === 0;
    const why = !last ? '' : gapJob ? (ok ? `BERT read both sides. ${gaps[last.n >> 1].bert[0].share < 0.5 ? 'Its best guess has a small chance, so read the sentence before you use it.' : 'The words after the gap helped it.'}` : 'Qwen chose its word before it could read the rest of the sentence. If it fits, that’s luck.')
      : ok ? 'Qwen goes on without a right side. Whether the text is true or useful is another question.' : 'BERT looks for a right side, and there is none.';
    return { ...job, done: n >= 2, hint: end ? 'All six papers are done' : `Paper ${n + 1} of ${2 * gaps.length}`, head: end ? 'Each model got the job it had practised.' : !last ? 'Who gets this one?' : ok ? 'That’s the job it has practised.' : 'Not the job it has practised.',
      board: look((end ? '' : sheet(`paper${n}`, n % 2 ? 'Write on' : 'Fill the gap', line(paper(n))) + desks) + (last ? slip(`${models[last.id]} · ${last.n % 2 ? 'wrote on' : 'filled the gap'}`, line(answer(last)), 'answer') : '')) + small,
      copy: `${last ? `<p>${why}</p>` : '<p>Fresh sentences, mixed jobs. Read each paper before you hand it over.</p>'}<p>${n >= 2 ? '<b>A chat has no right side.</b> The answer doesn’t exist yet, so it needs the model that writes on.' : ok === false ? 'Give the paper to the other model.' : last ? 'The next paper starts with the same words.' : 'Is there something after the gap?'}</p>` };
  },
  tell(s, data) { const v = this.draw(s, data); return `${v.hint}. ${v.head}`; },
};
