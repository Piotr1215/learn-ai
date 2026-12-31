// Halve a deadline and name the assumption behind the bill, forecast a loss from small runs, then find out where the forecast stops.
import { choices, count, go, look, more, table } from '../kit.js';

const path = ['Half the time', 'Twice the text', 'Where the forecast ends'];
// Olmo 3, section 2.4: 1,024 cards for about 56 days, at $2 per card and hour. The rest is our arithmetic.
export const PLAN = { cards: 1024, days: 56, price: 2 };
export const bill = (cards, days) => cards * days * 24 * PLAN.price;
const million = (n) => `$${(n / 1e6).toFixed(2)} million`;
const row = (html) => `<div class="row">${html}</div>`;
const plan = (cards, days) => [count(cards), Number.isInteger(days) ? count(days) : '≈' + days.toFixed(1), million(bill(cards, days))];
// If every card loses a tenth of its time waiting, the same work takes longer.
export const waiting = () => PLAN.days / 2 / 0.9;

// The pictures are quarters of one working day. Their total area is paid time.
const pictures = [
  ['Sunrise','<circle cx="27" cy="21" r="13" fill="#ffb63f"/><path d="M0 29L15 21 32 29 44 24 60 33V42H0" fill="#387a70"/>'],
  ['Mountains','<path d="M0 35L19 9 30 26 40 4 60 35V42H0" fill="#346985"/><path d="M12 19L19 9 25 18 18 16ZM34 16L40 4 48 16 40 13" fill="white"/>'],
  ['Pines','<path d="M12 37V27M30 37V27M48 37V27" stroke="#573927" stroke-width="3"/><path fill="#196256" d="M2 32L12 8 22 32ZM18 30L30 2 42 30ZM40 32L48 14 56 32Z"/>'],
  ['Sailboat','<path d="M0 31Q15 27 30 31T60 31V42H0" fill="#356ACA"/><path d="M10 26H50L43 34H17Z" fill="#193742"/><path d="M29 3V24H12Z" fill="#dd572c"/><path d="M31 7L48 24H31Z" fill="#fffdf3"/>'],
];
export const jobs = placed => pictures.reduce((queues, _, i) => {
  queues[placed.includes(String(i)) ? 1 : 0].push(i);
  return queues;
}, [[],[]]);
function page(i, press, fixed) {
  const [name, drawing] = pictures[i];
  const art = `<svg viewBox="0 0 60 42" aria-hidden="true"><rect width="60" height="42" fill="#d8efe8"/>${drawing}</svg>`;
  if (fixed) return `<span class="book-plate" role="img" aria-label="${name}">${art}</span>`;
  return `<button type="button" class="book-plate" data-act="move" data-value="${i}" data-carry="press-${1-press}" aria-label="Move ${name} to press ${press ? 'A' : 'B'}">${art}</button>`;
}
function presses(s) {
  const fixed = !!s.bill, pause = !!s.assume;
  return `<div class="printing-day ${fixed ? 'print-book' : ''} ${pause ? 'wait-ink' : ''}">
    <div class="print-clock"><b>Morning</b><b>Afternoon</b></div>
    ${jobs(s.placed).map((queue, i) => `<div class="print-slot">
      <b>${i ? 'B' : 'A'}</b><div class="print-lane"${fixed ? '' : ` data-drop="press-${i}"`}>
        ${queue.map((id,j) => (pause ? '<i aria-hidden="true"></i>' : '') + page(id,i,fixed)).join('')}
        ${!queue.length ? '<small>Idle</small>' : ''}
      </div></div>`).join('')}
    <div class="print-noon">${pause ? 'Stripes show paid waiting time' : 'Finish by noon'}</div></div>`;
}
function invoice(pause) {
  const first = ['Published estimate', ...plan(PLAN.cards, PLAN.days)], half = ['Twice the cards', ...plan(PLAN.cards * 2, PLAN.days / 2)], head = ['Plan', 'Cards', 'Days', 'Rent'];
  const rows = [first,half];
  if (pause) rows.push(['Each card waits a tenth of the time', ...plan(PLAN.cards * 2, waiting())]);
  return more('Compare with the Olmo 3 rental estimate', table(head,...rows) +
    '<p>The first line uses the team’s estimate, including evaluation, at $2 per card per hour. We imagined the other plans at the same price.</p>');
}
function deadline(s) {
  const ready = s.placed.length === 2;
  if (!s.bill) return {
    goal: ready ? 'All four pictures fit before noon. Each block on the timetable costs the same.' : 'The book is due at noon. Move a picture to the other press by dragging or tapping it. Each takes the same time.',
    board: presses(s) + (ready ?
      '<p>Both presses now run for half a day. Compared with hiring one all day, what happens to the bill?</p>' + row(choices('bill', [['double', 'It doubles'], ['same', 'It stays the same'], ['half', 'It halves']])) :
      `<p>${!s.placed ? 'One press would take the whole day.' : `Press ${s.placed.length < 2 ? 'A' : 'B'} is still working after noon.`} The dotted line marks the deadline.</p>`),
    hint: 'A paper schedule · no real rental', head: ready ? 'You’ve saved time. Have you saved money?' : 'Can both presses finish before lunch?',
    copy: ready ? 'Think of the coloured blocks as the hours you’re paying for. Count the blocks on both rows.' : 'We pay for each press by the hour. The two presses work side by side, just as graphics cards can share the work of training a model. People call these cards <b>GPUs</b>.' };
  if (!s.assume) return { goal: 'Your timetable fits perfectly. Now both presses have to share an ink supply.',
    board: look(presses(s)) + '<p>What could make your plan run late?</p>' + row(choices('assume', [['share','One press waits for ink'], ['learn','The pictures are unpopular'], ['price','The hourly rate goes up']])) + invoice(false),
    hint: 'The same pictures, rearranged', head: 'Half the wait, the same bill.',
    copy: `${s.bill === 'same' ? 'Your bill adds up.' : `You expected the rent to ${s.bill === 'double' ? 'double' : 'halve'}.`} The same four blocks of work are spread over two presses. So far, neither has spent a moment waiting.` };
  return { goal: 'Look where the last picture ends. Even a short wait puts the book past its deadline.',
    board: look(presses(s)) + go('step', '1', 'Can more training text help?') + invoice(true),
    hint: 'From presses to graphics cards', head: 'The rent keeps running during a wait.',
    copy: `<p>${s.assume === 'share' ? 'You spotted the shared ink supply.' : s.assume === 'learn' ? 'A picture’s popularity won’t slow the press. Waiting for ink will.' : 'A higher rate would change the price. Waiting for ink changes the time too.'}</p><p>Graphics cards do parts of a training step in parallel. We assumed the extra cards brought no extra waiting. They also need to share their results, and we pay for that time too.</p>` };
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
export const lossAt = ({ runs }, what = 'lowest') => mean(runs.map((r) => r[what]));
const bars = (rows, top) => `<div class="surprise plan-bars">${rows.map(([name, loss, tone = '']) => `<div class="${tone}"><span>${name}</span>${loss === null ? '<b>?</b>' : `<i style="width:${((94 * loss) / top).toFixed(1)}%"></i>`}</div>`).join('')}</div>`;

function pile(i) {
  return `<span class="run-library" role="img" aria-label="${['Starting collection','Twice the text','Doubled again','Another doubling','Largest collection'][i]}">${'<b></b>'.repeat(2 ** i)}</span>`;
}
function text(s, { 'more-text': { sizes } }) {
  const top = lossAt(sizes[0]), last = sizes.at(-1), known = sizes.slice(0, -1).map((x,i) => [pile(i),lossAt(x)]);
  const title = '<h3>Practice pages → surprise on fresh writing</h3><span class="sr">At each doubling the model was a little less surprised.</span>';
  if (!s.next) return { goal: 'Predict the effect of a larger library. Keep the model size and number of training steps fixed.',
    board: look(title + bars([...known, [pile(4), null]], top)) + `<p>If the next pile has twice as much text again, what would you expect?</p>${row(choices('next', [['step', 'A similar small drop'], ['half', 'Half the surprise'], ['none', 'No change']]))}`,
    hint: 'Our small model · recorded training runs', head: 'Each time, twice as many notes.',
    copy: '<p>Each gold block stands for a bundle of practice notes. For each bigger collection we trained fresh copies of the same model for just as many steps. A shorter blue strip means lower loss on notes kept out of training.</p>' };
  const previous = lossAt(sizes.at(-2));
  const predicted = { step: previous - (top - previous)/(known.length - 1), half: previous/2, none:previous };
  return { goal: 'Compare your forecast with the result from a larger library.',
    board: look(title + bars([...known, ['Your forecast', predicted[s.next], 'forecast'], [pile(4), lossAt(last), 'on']], top)) + go('step', '2', 'So can we rely on it?'),
    hint: 'Dashed line · your forecast', head: 'One more step, a little smaller.',
    copy: `<p>${s.next === 'step' ? 'Your forecast was close.' : s.next === 'half' ? 'You expected half the surprise. The change was much smaller.' : 'You expected no change. Even this last bundle helped.'} The steps look alike, but <b>every step takes twice as many notes as the one before</b>.</p><p>We gave each run the same number of steps. A larger library meant fewer repeats. These bars measure the benefit of variety in this experiment.</p>` };
}

const cases = { again: 'Read the same notes again and again', other: 'Use the model on another kind of text', notes: 'Read more notes of the same kind' };
function trust(s, { 'more-text': { sizes } }) {
  const full = sizes.at(-1), first = sizes[0];
  if (!s.plan) return { goal: 'Which proposal does this experiment support?',
    board: `<p>Choose a plan where you would expect the pattern to continue.</p>${row(choices('plan', Object.entries(cases)))}`,
    hint: 'Three ideas, one forecast', head: 'What was the same in all our runs?',
    copy: '<p>Imagine you’re funding the next run. Which change have you already tested, and which would need new evidence?</p>' };
  const top = lossAt(first, 'other');
  const learn = s.plan === 'notes';
  return { goal: 'Use the evidence to choose a follow-up run.', done:learn,
    board: look(`<h3>Loss on new notes after repeating familiar ones</h3>${bars([['At its best', lossAt(full)], ['After more rounds', lossAt(full, 'last')]], top)}<h3>Loss on the course plan</h3>${bars([['Fewest notes', lossAt(first, 'other')], ['Most notes', lossAt(full, 'other')]], top)}`)
      + (learn ? '' : row(choices('plan', Object.entries(cases).filter(([id]) => id !== s.plan)))),
    hint: 'Same scale · shorter is better', head: learn ? 'A forecast needs comparable runs.' : 'What changed about the test?',
    copy: `<p>${{ notes: 'Your plan adds fresh notes of the same kind. That matches our experiment.', again: 'You chose to repeat the notes. That eventually raised loss on new ones.', other: 'You changed the kind of writing. Extra notes helped a little there, but the pattern changed.' }[s.plan]} The course plan still surprised the model more than twice as much as fresh shop notes did.</p><p>${learn ? 'Scaling laws use patterns like this to estimate loss. They can’t promise a correct answer or a specific new skill.' : 'Which plan changes just one thing we already tried?'} </p>` };
}

export const scale = {
  needs: ['more-text'],
  puzzle: [
    { commit: ['bill'], reveals: [{ text: 'Half the wait, the same bill', invented: true }] },
    { commit: ['assume'], reveals: [{ text: 'We assumed the extra cards brought no extra waiting', invented: true }] },
    { commit: ['next'], reveals: [{ text: 'One more step, a little smaller', invented: true }] },
    { commit: ['plan'], reveals: [{ text: 'still surprised the model more than twice as much', invented: true }] },
  ],
  start: () => ({ at: 0, placed: '', bill: '', assume: '', next: '', plan: '' }),
  act(s, act, value) {
    const set = (key, list, ready = true) => (act === key && ready && !s[key] && list.includes(value) ? { ...s, [key]: value } : null);
    if (s.at === 0) {
      if (!s.bill && act === 'move' && /^[0-3]$/.test(value)) {
        const placed = s.placed.includes(value) ? s.placed.replace(value, '') : [...s.placed,value].sort().join('');
        return { ...s, placed };
      }
      if (s.placed.length !== 2) return s;
      if (act === 'step' && value === '1' && s.assume) return { ...s, at:1, placed:'', bill:'', assume:'' };
      return set('bill', ['double', 'same', 'half']) || set('assume', ['share', 'learn', 'price'], Boolean(s.bill)) || s;
    }
    if (s.at === 1) return (act === 'step' && value === '2' && s.next && { ...s, at: 2 }) || set('next', ['step', 'half', 'none']) || s;
    if (act === 'plan' && s.plan !== 'notes' && Object.hasOwn(cases,value)) return { ...s,plan:value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[deadline, text, trust][s.at](s, data) };
  },
  tell(s, data) {
    const view = scale.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
