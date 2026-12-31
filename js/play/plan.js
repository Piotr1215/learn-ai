// Share training text between two graphics cards and name the assumption behind the bill, forecast a loss from small runs, then find out where the forecast stops.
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

// Four blocks of training text, each worth a quarter of a day on one card. Their total area is paid time.
const blocks = ['Text 1', 'Text 2', 'Text 3', 'Text 4'];
export const jobs = placed => blocks.reduce((queues, _, i) => {
  queues[placed.includes(String(i)) ? 1 : 0].push(i);
  return queues;
}, [[],[]]);
function block(i, card, fixed) {
  const body = `<svg viewBox="0 0 60 26" aria-hidden="true"><path d="M8 7H52M8 13H46M8 19H50" stroke="#356ACA" stroke-width="3" stroke-linecap="round"/></svg><small>${blocks[i]}</small>`;
  if (fixed) return `<span class="text-block">${body}</span>`;
  return `<button type="button" class="text-block" data-act="move" data-value="${i}" data-carry="card-${1 - card}" aria-label="Move ${blocks[i]} to card ${card ? 'A' : 'B'}">${body}</button>`;
}
function cards(s) {
  const fixed = !!s.bill, pause = !!s.assume;
  return `<div class="card-day ${fixed ? 'ran' : ''} ${pause ? 'waits' : ''}">
    <div class="card-clock"><b>Morning</b><b>Afternoon</b></div>
    ${jobs(s.placed).map((queue, i) => `<div class="card-slot">
      <b>GPU ${i ? 'B' : 'A'}</b><div class="card-lane"${fixed ? '' : ` data-drop="card-${i}"`}>
        ${queue.map((id,j) => (pause ? '<i aria-hidden="true"></i>' : '') + block(id,i,fixed)).join('')}
        ${!queue.length ? '<small>Idle</small>' : ''}
      </div></div>`).join('')}
    <div class="card-noon">${pause ? 'Past noon' : 'Finish by noon'}</div></div>`;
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
    goal: ready ? 'Both cards finish by noon. Guess what that does to the bill.' : 'Move blocks of text until both cards finish by noon.',
    board: cards(s) + (ready ?
      '<p>Two cards for half a day, compared with one card for a whole day. What happens to the bill?</p>' + row(choices('bill', [['double', 'It doubles'], ['same', 'It stays the same'], ['half', 'It halves']])) :
      `<p>${!s.placed ? 'One card would take the whole day.' : `Card ${s.placed.length < 2 ? 'A' : 'B'} is still working after noon.`} The dotted line is noon.</p>`),
    hint: 'A small plan · no real rental', head: ready ? 'You’ve saved time. Have you saved money?' : 'The model has to read all four texts.',
    copy: ready ? '<p>You rent each card by the hour. Count the blocks of work on both rows.</p>' : '<p>Training is a huge number of multiplications. A graphics card, or <b>GPU</b>, does thousands of them at the same time. Two cards can work side by side, each on its own part of the text.</p>' };
  if (!s.assume) return { goal: 'Think about what this plan leaves out.',
    board: look(cards(s)) + '<p>What could make the training finish late?</p>' + row(choices('assume', [['share', 'The cards wait for each other'], ['learn', 'The texts are boring'], ['price', 'The hourly rate goes up']])) + invoice(false),
    hint: 'The same work on two cards', head: 'Half the time, the same bill.',
    copy: `<p>${s.bill === 'same' ? 'Your bill adds up.' : `You expected the rent to ${s.bill === 'double' ? 'double' : 'halve'}.`} It’s the same four blocks of work, spread over two cards.</p><p>But both cards train the same model.</p>` };
  return { goal: 'Look where the last block ends now.',
    board: look(cards(s)) + go('step', '1', 'Can more training text help?') + invoice(true),
    hint: 'The stripes are paid waiting time', head: 'The cards have to share what they found.',
    copy: `<p>${s.assume === 'share' ? 'You spotted it.' : s.assume === 'learn' ? 'A boring text takes as long as an exciting one.' : 'A higher rate would change the price. The time would stay the same.'} Each card finds corrections from its own text. Before the weights can change, the cards put their corrections together, and they wait while they do.</p><p>You pay for that time, too. So twice the cards never quite halve the time, and they don’t make the model any better.</p>` };
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
export const lossAt = ({ runs }, what = 'lowest') => mean(runs.map((r) => r[what]));
const bars = (rows, top) => `<div class="surprise plan-bars">${rows.map(([name, loss, tone = '']) => `<div class="${tone}"><span>${name}</span>${loss === null ? '<b>?</b>' : `<i style="width:${((94 * loss) / top).toFixed(1)}%"></i>`}</div>`).join('')}</div>`;

function pile(i) {
  return `<span class="run-library" role="img" aria-label="${['Starting collection','Twice the text','Doubled again','Another doubling','Largest collection'][i]}">${'<b></b>'.repeat(2 ** i)}</span>`;
}
function text(s, { 'more-text': { sizes } }) {
  const top = lossAt(sizes[0]), last = sizes.at(-1), known = sizes.slice(0, -1).map((x,i) => [pile(i),lossAt(x)]);
  const title = '<h3>More text to practise on → loss on new text</h3><span class="sr">At each doubling the loss was a little lower.</span>';
  if (!s.next) return { goal: 'Predict what the largest pile of text does for the model.',
    board: look(title + bars([...known, [pile(4), null]], top)) + `<p>If the next pile has twice as much text again, what would you expect?</p>${row(choices('next', [['step', 'A similar small drop'], ['half', 'Half the loss'], ['none', 'No change']]))}`,
    hint: 'Our small model · recorded training runs', head: 'Each time, twice as many notes.',
    copy: '<p>Each gold block stands for a bundle of practice notes. For each bigger collection we trained fresh copies of the same model for just as many steps. A shorter blue strip means lower loss on notes kept out of training.</p>' };
  const previous = lossAt(sizes.at(-2));
  const predicted = { step: previous - (top - previous)/(known.length - 1), half: previous/2, none:previous };
  return { goal: 'Compare your forecast with the result from a larger library.',
    board: look(title + bars([...known, ['Your forecast', predicted[s.next], 'forecast'], [pile(4), lossAt(last), 'on']], top)) + go('step', '2', 'So can we rely on it?'),
    hint: 'Dashed line · your forecast', head: 'One more step, a little smaller.',
    copy: `<p>${s.next === 'step' ? 'Your forecast was close.' : s.next === 'half' ? 'You expected half the loss. The change was much smaller.' : 'You expected no change. Even this last bundle helped.'} The steps look alike, but <b>every step takes twice as many notes as the one before</b>.</p><p>We gave each run the same number of steps. A larger library meant fewer repeats. These bars measure the benefit of variety in this experiment.</p>` };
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
    why: learn ? 'Now give your model ten notes about where things belong. It will see coats and keys in green and white. Can it place a red coat and a blue key?' : '',
    board: look(`<h3>Loss on new notes after repeating familiar ones</h3>${bars([['At its best', lossAt(full)], ['After more rounds', lossAt(full, 'last')]], top)}<h3>Loss on the course plan</h3>${bars([['Fewest notes', lossAt(first, 'other')], ['Most notes', lossAt(full, 'other')]], top)}`)
      + (learn ? '' : row(choices('plan', Object.entries(cases).filter(([id]) => id !== s.plan)))),
    hint: 'Same scale · shorter is better', head: learn ? 'A forecast needs comparable runs.' : 'What changed about the test?',
    copy: `<p>${{ notes: 'Your plan adds fresh notes of the same kind. That matches our experiment.', again: 'You chose to repeat the notes. That eventually raised loss on new ones.', other: 'You changed the kind of writing. Extra notes helped a little there, but the pattern changed.' }[s.plan]} The course plan still surprised the model more than twice as much as fresh shop notes did.</p><p>${learn ? 'Scaling laws use patterns like this to estimate loss. They can’t promise a correct answer or a specific new skill.' : 'Which plan changes just one thing we already tried?'} </p>` };
}

export const scale = {
  needs: ['more-text'],
  puzzle: [
    { commit: ['bill'], reveals: [{ text: 'Half the time, the same bill', invented: true }] },
    { commit: ['assume'], reveals: [{ text: 'The cards have to share what they found', invented: true }] },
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
