// Halve a deadline and name the assumption behind the bill, forecast a loss from small runs, then find out where the forecast stops.
import { choices, count, go, look, table } from '../kit.js';

const path = ['Half the time', 'Twice the text', 'Where the forecast ends'];
// Olmo 3, section 2.4: 1,024 cards for about 56 days, at $2 per card and hour. The rest is our arithmetic.
export const PLAN = { cards: 1024, days: 56, price: 2 };
export const bill = (cards, days) => cards * days * 24 * PLAN.price;
const million = (n) => `$${(n / 1e6).toFixed(2)} million`;
const row = (html) => `<div class="row">${html}</div>`;
const plan = (cards, days) => [count(cards), Number.isInteger(days) ? count(days) : '≈' + days.toFixed(1), million(bill(cards, days))];
// If every card loses a tenth of its time waiting, the same work takes longer.
export const waiting = () => PLAN.days / 2 / 0.9;

function deadline(s) {
  const first = ['Published estimate', ...plan(PLAN.cards, PLAN.days)], half = ['Twice the cards', ...plan(PLAN.cards * 2, PLAN.days / 2)], head = ['Plan', 'Cards', 'Days', 'Rent'];
  if (!s.bill) return { goal: 'The team wants the same work done in half the time. Predict the rental bill.',
    board: `${table(head, first)}<p>We rent twice as many cards, for half as long. What happens to the bill?</p>${row(choices('bill', [['double', 'It doubles'], ['same', 'It stays the same'], ['half', 'It halves']]))}`,
    hint: 'Olmo 3 · a published training run', head: 'A model in 56 days.', copy: '<p>The Olmo 3 team estimated the cost of renting 1,024 graphics cards at $2 per card per hour. Their 56 days included evaluation. The faster plan is our proposal.</p>' };
  if (!s.assume) return { goal: 'The sum works out. Now look for what it takes for granted.',
    board: look(table(head, first, half)) + `<p>What must be true to finish the same work in half the time?</p>${row(choices('assume', [['share', 'Twice the cards do twice the work a day'], ['learn', 'A faster run learns less'], ['price', 'More cards cost less each']]))}`,
    hint: 'Cards × days × 24 hours × $2', head: 'Half the wait, the same bill.',
    copy: `<p>${s.bill === 'same' ? 'As you expected.' : `You expected it to ${s.bill === 'double' ? 'double' : 'halve'}.`} Twice as many cards for half as many days is the same number of hours to pay for.</p><p>That’s true on paper. Something has to hold in the machine room, too.</p>` };
  return { goal: 'Compare the plan with what happens when the cards wait for each other.',
    board: look(table(head, first, half, ['Each card waits a tenth of the time', ...plan(PLAN.cards * 2, waiting())])) + go('step', '1', 'Predict how much the model will learn'),
    hint: 'The last line is a thought experiment', head: 'The sum is right if the work splits evenly.',
    copy: `<p>${s.assume === 'share' ? 'Yes, that’s the one.' : s.assume === 'learn' ? 'We never said anything about learning. The sum is about hours.' : 'We counted $2 for each card in both plans.'} We assumed the extra cards brought no extra waiting. If a tenth of their time goes to sharing results, the work takes just over 31 days. The rent keeps running.</p><p>And a sum about hours can’t tell you how good the model will be.</p>` };
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
export const lossAt = ({ runs }, what = 'lowest') => mean(runs.map((r) => r[what]));
const bars = (rows, top) => `<div class="surprise plan-bars">${rows.map(([name, loss, tone = '']) => `<div class="${tone}"><span>${name}</span>${loss === null ? '<b>?</b>' : `<i style="width:${((94 * loss) / top).toFixed(1)}%"></i>`}</div>`).join('')}</div>`;

function text(s, { 'more-text': { sizes } }) {
  const top = lossAt(sizes[0]), name = (x) => `${count(x.notes)} notes`, last = sizes.at(-1), known = sizes.slice(0, -1).map((x) => [name(x), lossAt(x)]);
  const title = '<h3>Loss on fresh notes · shorter is better</h3><span class="sr">Each doubling so far has shortened the bar by a small, similar amount.</span>';
  if (!s.next) return { goal: 'Predict the effect of a larger library. Keep the model size and number of training steps fixed.',
    board: look(title + bars([...known, [name(last), null]], top)) + `<p>If we double the library again, how far will the last bar reach?</p>${row(choices('next', [['step', 'Another drop of the same average size'], ['half', 'Cut the surprise in half'], ['none', 'Nothing, it has read enough']]))}`,
    hint: 'Our small model · recorded training runs', head: 'Each time, twice as many notes.',
    copy: '<p>We trained copies of one small model on different amounts of text. Each bar shows the best loss on new notes, averaged over three runs. Shorter is better.</p>' };
  const previous = lossAt(sizes.at(-2));
  const predicted = { step: previous - (top - previous)/(known.length - 1), half: previous/2, none:previous };
  return { goal: 'Compare your forecast with the result from a larger library.',
    board: look(title + bars([...known, ['Your forecast', predicted[s.next], 'forecast'], [name(last), lossAt(last), 'on']], top)) + go('step', '2', 'So can we rely on it?'),
    hint: 'Three runs per size · forecast uses your rule', head: 'One more step, a little smaller.',
    copy: `<p>${s.next === 'step' ? 'Your forecast was close.' : s.next === 'half' ? 'Twice the text didn’t halve the surprise.' : 'It wasn’t done yet.'} The steps look alike, but <b>every step takes twice as many notes as the one before</b>.</p><p>We gave each run the same number of steps. A larger library meant fewer repeats. These bars measure the benefit of variety in this experiment.</p>` };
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
    copy: `<p>${{ notes: 'More distinct notes of the same kind give the closest comparison.', again: 'Repeating familiar notes actually raised loss on new ones.', other: 'Extra notes helped a little on other writing, but the pattern changed.' }[s.plan]} The course plan still surprised the model more than twice as much as fresh shop notes did.</p><p>${learn ? 'Scaling laws use patterns like this to estimate loss. They can’t promise a correct answer or a specific new skill.' : 'Which plan changes just one thing we already tried?'} </p>` };
}

export const scale = {
  needs: ['more-text'],
  puzzle: [
    { commit: ['bill'], reveals: [{ text: 'Half the wait, the same bill', invented: true }] },
    { commit: ['assume'], reveals: [{ text: 'We assumed the extra cards brought no extra waiting', invented: true }] },
    { commit: ['next'], reveals: [{ text: 'One more step, a little smaller', invented: true }] },
    { commit: ['plan'], reveals: [{ text: 'still surprised the model more than twice as much', invented: true }] },
  ],
  start: () => ({ at: 0, bill: '', assume: '', next: '', plan: '' }),
  act(s, act, value) {
    const set = (key, list, ready = true) => (act === key && ready && !s[key] && list.includes(value) ? { ...s, [key]: value } : null);
    if (s.at === 0) return (act === 'step' && value === '1' && s.assume && { ...s, at: 1 }) || set('bill', ['double', 'same', 'half']) || set('assume', ['share', 'learn', 'price'], Boolean(s.bill)) || s;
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
