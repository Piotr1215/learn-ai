// Lessons 21 to 23. Read with a covered page, pay the bill, meet the base model.
import { escape, percent } from '../html.js';
import { choices, count, go, quiet, reply, said, slider, slip, stats } from '../kit.js';
import { work } from '../lab.js';

const page = ['Your', 'order', 'is', 'ready.', 'The', 'shop', 'is', 'closed', 'on', 'Monday.'];
const covered = [[3, ['ready.', 'purple.', 'the.']], [5, ['shop', 'yes', 'quickly']], [7, ['closed', 'open', 'order']], [9, ['Monday.', 'mug.', 'Sunday.']]];
const bare = (word) => word.replace('.', '');
// The page up to a place, with the piece that was uncovered last.
const upto = (end, fresh) => page.slice(0, end).map((w, k) => (k === fresh ? `<mark class="new">${w}</mark>` : w)).join(' ');
const readings = ['Before the first step', 'After 10 steps', 'After 50 steps', 'After 200 steps', 'After 400 steps', 'After 1,500 steps'];
const remarks = [
  'Pieces from the list in no order at all. Every piece is about as likely as any other.',
  'Still noise. The loss has moved a little.',
  'It has noticed which pieces are frequent in general: commas, full stops and “the”.',
  'Whole sentences that fit the shop. It has overtaken the counting sheet, whose loss is 2.80.',
  'This is its best moment on notes it has never read.',
  'On new notes it got worse. It is learning the library by heart.',
];
// Both curves of the training, drawn over the steps. The upper one is the loss on notes it never read.
const lines = ({ curve }, now) => {
  const x = (step) => 46 + (step / 1500) * 540;
  const y = (loss) => 14 + ((7.2 - loss) / 7.2) * 190;
  const seen = curve.filter(([step]) => step <= now);
  const [step, own, fresh] = seen.at(-1);
  const apart = fresh - own > 1;
  const line = (i) => seen.map((c, k) => `${k ? 'L' : 'M'}${x(c[0]).toFixed(1)} ${y(c[i]).toFixed(1)}`).join('');
  return `<svg class="chart" viewBox="0 0 600 236" role="img" aria-label="Two curves of the loss up to step ${step}. At the last point it is ${own} on the library and ${fresh} on new notes."><path class="axis" d="M46 10V204H590"/>${[0, 2, 4, 6].map((v) => `<path class="grid" d="M46 ${y(v)}H590"/><text x="38" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join('')}
    <path class="line one" d="${line(1)}"/><path class="line two" d="${line(2)}"/><circle class="one" cx="${x(seen.at(-1)[0])}" cy="${y(seen.at(-1)[1])}" r="5"/><circle class="two" cx="${x(seen.at(-1)[0])}" cy="${y(seen.at(-1)[2])}" r="5"/>${apart ? `<text x="${x(step) - 8}" y="${y(fresh) - 12}" text-anchor="end">new notes</text><text x="${x(step) - 8}" y="${y(own) - 12}" text-anchor="end">library</text>` : ''}<text x="46" y="228">0 steps</text><text x="590" y="228" text-anchor="end">1,500 steps</text></svg>
    <p class="key"><span class="one">Loss on the library</span><span class="two">Loss on new notes</span><span>Last point of the chart: step ${count(step)}</span></p>
    <div class="sr"><table><caption>The points of the chart</caption><thead><tr><th>Step</th><th>Loss on the library</th><th>Loss on new notes</th></tr></thead><tbody>${seen.map((c) => `<tr>${c.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
export const reading = {
  needs: ['growing'],
  start: () => ({ at: 0, look: -1, last: null }),
  act(state, name, value) {
    if (name === 'guess') { const [i, [right]] = covered[state.at]; return { ...state, at: state.at + 1, last: { right: value === right, say: value === right ? `You picked “${bare(value)}”, and the page says it too.` : `You picked “${bare(value)}”. The page says “${bare(page[i])}”.${value === 'open' || value === 'Sunday.' ? ' Your guess made sense too.' : ''}` } }; }
    if (name === 'look') return { ...state, look: Number(value) };
    return state;
  },
  draw({ at, look, last }, { growing }) {
    if (at < covered.length) {
      const [i, offer] = covered[at];
      const order = [offer[1], offer[0], offer[2]];
      return { board: slip('A page from the library', `<p class="draft">${upto(i, covered[at - 1]?.[0])} <span class="gap">…</span> <span class="cover" aria-hidden="true">${'▒'.repeat(10)}</span></p>`), hint: `Exercise ${at + 1} of ${covered.length}`, head: 'What is under the strip?', copy: reply(last) || 'Choose a word. The strip then moves on and shows what the page says.', actions: choices('guess', (at % 2 ? order : offer).map((w) => [w, escape(w)])) };
    }
    if (look < 0) return { board: slip('The whole page', `<p class="draft">${upto(page.length, 9)}</p>`), hint: 'Now the machine', head: 'The page had all the answers.', copy: `${reply(last)}<p>A model does the same exercise at every place in the text, and it gives each piece a chance. The smaller the chance it gave the piece on the page, the larger its loss. We let one do it with our library of ${count(growing.library.notes)} notes.</p>`, actions: go('look', 0, 'Watch it learn') };
    const m = growing.moments[look];
    const heart = growing.by_heart;
    const example = heart.library.examples.find((e) => e.same);
    const best = m.starts[0].top[0];
    const facts = stats(['Most likely next piece', `${said(best.piece)}, ${percent(best.share)}`], ['Loss on new notes', m.loss.toFixed(2)], ['Pieces read', count(m.read)]);
    const board = `<h3>${readings[look]}</h3>${m.starts[0].texts.slice(0, look === growing.moments.length - 1 ? 1 : 2).map((t, k) => slip(`Your order is ready. The shop is … (sample ${k + 1})`, `<p>${escape(t.trim().slice(0, 100) || '…')}</p>`)).join('')}${look ? lines(growing, m.step) : ''}`;
    if (look < growing.moments.length - 1) return { board: board + facts, hint: `Moment ${look + 1} of ${growing.moments.length}`, head: remarks[look].split('. ')[0].replace(/\.$/, '') + '.', copy: remarks[look].split('. ').slice(1).join('. ') + (look ? '' : ' Go on, and look out for the first words that could come from our shop.'), actions: go('look', look + 1, readings[look + 1]) };
    return { board: board + facts + slip('It gets the first words of a note from the library', `<p>${escape(example.start)}<mark>${escape(example.model)}</mark></p>${quiet('This is exactly how the note goes on.')}`), hint: 'Done', done: true, head: 'Now it recites.', copy: `Of ${heart.library.tried} notes from the library, it finished ${heart.library.same} word for word. Of ${heart.held.tried} notes it had never read, ${heart.held.same}.`, actions: '' };
  },
  tell: ({ look, last }) => (look >= 0 ? `${readings[look]}. ${remarks[look]}` : last?.say ?? ''),
};

const runs = [
  { name: 'Our shop model', weights: 3454464, tokens: 1500 * 64 * 128, words: 'a laptop, under a minute' },
  { name: 'Olmo 3', weights: 32e9, tokens: 5.9e12, words: 'about 56 days on 1,024 graphics cards, around 2.75 million dollars' },
  { name: 'DeepSeek-V3', weights: 37e9, tokens: 14.8e12, all: 671e9, words: '2.8 million hours of work, added up over all the cards, and 5.6 million dollars for this one run' },
];
const big = (n) => (n >= 1e12 ? `${+(n / 1e12).toPrecision(3)} trillion` : n >= 1e9 ? `${+(n / 1e9).toPrecision(3)} billion` : n >= 1e6 ? `${+(n / 1e6).toPrecision(3)} million` : count(Math.round(n)));
const CARD = 3e14; // calculations a second that one card really gets done in training, about 300 trillion
const power = (n) => { const e = Math.floor(Math.log10(n)); return `${(n / 10 ** e).toFixed(1)} × 10<sup>${e}</sup>`; };
const time = (seconds) => (seconds < 90 ? 'about a minute or less' : seconds < 7200 ? `${Math.round(seconds / 60)} minutes` : seconds < 172800 ? `${Math.round(seconds / 3600)} hours` : seconds < 3.2e7 * 2 ? `${count(Math.round(seconds / 86400))} days` : `${count(Math.round(seconds / 31557600))} years`);
export const scale = {
  start: () => ({ weights: 8, tokens: 10, cards: 0, seen: [], shown: null }),
  act(state, name, value, extra) {
    if (name === 'set') return { ...state, [extra]: Number(value), shown: null };
    if (name === 'run') return { weights: Math.log10(runs[value].weights), tokens: Math.log10(runs[value].tokens), cards: [0, Math.log10(1024), Math.log10(2048)][value], seen: [...new Set([...state.seen, Number(value)])], shown: Number(value) };
    return state;
  },
  draw({ weights, tokens, cards, seen, shown }) {
    const w = 10 ** weights; const t = 10 ** tokens; const c = Math.max(1, Math.round(10 ** cards));
    const run = runs[shown];
    const board = slider('weights', 'Weights at work', { min: 6, max: 12, step: 0.1, value: weights, words: big(w) }) + slider('tokens', 'Pieces of text', { min: 7, max: 14, step: 0.1, value: tokens, words: big(t) }) + slider('cards', 'Graphics cards', { min: 0, max: 4.3, step: 0.1, value: cards, words: count(c) })
      + stats(["Calculations", power(work(w, t))], ["Time", time(work(w, t) / (CARD * c))]) + quiet('A rough estimate: six calculations for each weight and piece, and 300 trillion a second on each card.')
      + (run ? slip(run.name, `<p>${big(run.all ?? run.weights)} weights${run.all ? `, of which ${big(run.weights)} work on each piece` : ''}, ${big(run.tokens)} pieces of text.</p><p>${shown ? 'Published: ' : 'It took '}${run.words}.</p>`) : '');
    const left = runs.map((r, i) => [i, r.name]).filter(([i]) => !seen.includes(i));
    return { board, hint: seen.length === runs.length ? 'Done' : `${seen.length} of ${runs.length} real models`, done: seen.length === runs.length, head: seen.length === runs.length ? 'Weights times text, shared by the cards.' : run ? `${run.name}.` : 'What makes the time longer?', copy: seen.length === runs.length ? 'Ten times the weights and ten times the text are a hundred times the work. That is why a large model needs a hall full of cards.' : run ? 'Look at the time. Then take the next model, or move one slider and see what it changes.' : '<p>Weights at work are the numbers that take part in the calculation for each piece of text. The cards are calculators that share the work.</p><p>Push one slider at a time. Ten times the weights, or ten times the text, and it takes ten times as long. With ten times the cards it is quicker again. Then press the name of a model to load its settings.</p>', actions: choices('run', left.length ? left : runs.map((r, i) => [i, r.name])) };
  },
  tell: ({ shown }) => (shown === null ? '' : `${runs[shown].name}: ${runs[shown].words}.`),
};

const asks = ['My order arrived broken. What should I do?', 'What time does the shop open?', 'Who are you?'];
export const base = {
  needs: ['answers'],
  start: () => ({ asked: [], few: 0 }),
  act(state, name, value) {
    if (name === 'ask') return { ...state, asked: [...state.asked, value] };
    if (name === 'few') return { ...state, few: Number(value) };
    return state;
  },
  draw({ asked, few }, { answers }) {
    const cut = (text) => { const s = text.replace(/\n+/g, ' ').trim(); return s.length > 230 ? `${s.slice(0, s.lastIndexOf(' ', 230))} …` : s; };
    if (few === 0) {
      const q = asked.at(-1);
      const board = q ? slip('You wrote', `<p>${q}</p>`) + slip('The base model goes on', `<p><mark>${escape(cut(answers.base.questions[q].text))}</mark></p>`, 'answer') : quiet('The counter is open. Ask something.');
      const left = asks.filter((a) => !asked.includes(a));
      return left.length ? { board, hint: `Question ${asked.length + 1} of ${asks.length}`, head: q ? 'Try another question.' : 'What would a customer ask?', copy: q === asks[1] ? 'This one looks like an answer. But nobody has told the model anything about our shop.' : q ? 'It didn’t answer. It continued the page.' : 'You get the recorded text of a real base model.', actions: choices('ask', left.map((a) => [a, a])) }
        : { board, hint: 'Now make it useful', head: 'Can it sort messages by topic?', copy: 'Nobody has trained it for that. First we simply ask.', actions: go('few', 1, 'Ask without examples') };
    }
    const one = slip('You wrote', '<p>Customer: I was charged twice.<br>Topic: …</p>') + slip('It goes on', `<p><mark>${escape(answers.base.one.text.trim().replace(/\n+/g, ' / '))} …</mark></p>`, 'answer');
    if (few === 1) return { board: one, hint: 'No examples', head: 'Not what we wanted.', copy: 'It guessed some kind of form. Now show it what you mean, with three examples in front.', actions: go('few', 2, 'Put three examples in front') };
    return { board: slip('You wrote', '<p>Customer: Where is my parcel?<br>Topic: delivery</p><p>Customer: The code does not work.<br>Topic: discount</p><p>Customer: My mug has a crack.<br>Topic: damage</p><p>Customer: I was charged twice.<br>Topic: …</p>') + slip('It goes on', `<p><mark>${escape(answers.base.few.text.trim().split('\n')[0])}</mark></p>`, 'answer'), hint: 'Done', done: true, head: 'Now it sorts the message.', copy: 'You trained nothing. The three examples were only text in front of the question.', actions: '' };
  },
  tell: ({ asked, few }) => (few === 2 ? 'It goes on with: overcharge.' : asked.length ? 'The base model has continued the page.' : ''),
};
