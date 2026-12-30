// Lesson 13. Nudge two weights, follow a worked trace and correct another estimate.
import { chain as picture } from '../draw.js';
import { look, slider, table } from '../kit.js';
import { chain, chainStep } from '../lab.js';

const path = ['Nudge the weights', 'Walk back', 'Correct both at once', 'Another estimate'];
export const net = { clue: 2, first: 3, second: 0.5, target: 5 };
export const later = { clue: 1, first: 2, second: 3, target: 4 };
const now = chain(net), then = chain(later);
const nudge = 0.01;
const names = { first: 'Weight 1', second: 'Weight 2' };
const sketch = options => `<div class="backprop-picture">${picture(options)}</div>`;
const short = (x, digits = 2) => String(Number(x.toFixed(digits)) + 0).replace('-', '−');
const signed = (x, digits = 2) => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(digits)}`;
// What the loss does when only this weight goes up by 0.01.
export const measured = (key, job = net) => chain({ ...job, [key]: job[key] + nudge }).loss - chain(job).loss;

// One multiplication at each stop: what came from the right, times the number it has to pass.
export const stops = [
  { place: 'Weight 2', from: 'guess', right: now.middle, value: now.share.second, ask: 'What arrives at weight 2?', key: 'second' },
  { place: 'Middle', from: 'guess', right: net.second, value: now.share.middle, ask: 'What does the middle number pass on its way to the guess?' },
  { place: 'Weight 1', from: 'middle', right: net.clue, value: now.share.first, ask: 'What arrives at weight 1?', key: 'first' },
];

function nudged({ first, second }) {
  const moved = { ...net, first: net.first + first, second: net.second + second }, after = chain(moved), still = !first && !second;
  const alone = { first: chain({ ...net, first: net.first + first }).loss - now.loss, second: chain({ ...net, second: net.second + second }).loss - now.loss };
  const both = first && second;
  return { hint: 'Invented network · calculated live', head: still ? 'Pip says 3 minutes. It took 5.' : after.loss.toFixed(2) === now.loss.toFixed(2) ? `The loss rounds to ${after.loss.toFixed(2)}.` : after.loss < now.loss ? `The loss fell to ${after.loss.toFixed(2)}.` : `The loss rose to ${after.loss.toFixed(2)}.`,
    board: `<p>Wrapping two mugs took 5 minutes. Pip guessed 3. Move a weight.</p>` + look(sketch(still ? {} : { after: [moved.first, moved.second] })) + Object.entries({ first, second }).map(([key, by]) => slider(key, names[key], { min: -0.1, max: 0.1, step: 0.01, value: by, words: `${short(net[key] + by)} (${signed(by)})` })).join('')
      + table(['Alone', 'Loss changes by', 'Per 0.01'], ...Object.entries({ first, second }).map(([key, by]) => [`${names[key]} ${signed(by)}`, signed(alone[key]), by ? signed(alone[key] / (by / nudge), 3) : '–'])),
    copy: `<p>Two mugs have to be wrapped. Pip multiplies: 2 × 3 is 6, and 6 × 0.5 is 3 minutes. He was 2 minutes short, and 2 × 2 makes a loss of 4.</p><p>${still ? 'Which weight should change more? Move each of them and watch the loss.' : both ? 'For the same nudge, the loss reacts to weight 2 about six times as much. A large model has billions of weights. Nobody can nudge them one by one, so step 2 shows a shorter way.' : 'Now move the other weight by the same amount and compare.'}</p>` };
}

function walk() {
  const [weight2, middle, weight1] = stops;
  const trace = table(['Walk back', 'Calculation', 'Slope'],
    ['Guess → weight 2', `${short(now.share.guess)} × ${short(weight2.right)}`, short(weight2.value)],
    ['Guess → middle', `${short(now.share.guess)} × ${short(middle.right)}`, short(middle.value)],
    ['Middle → weight 1', `${short(middle.value)} × ${short(weight1.right)}`, short(weight1.value)]);
  return { hint: 'Worked example · calculated in this browser', head: 'Follow the loss back to both weights.',
    board: `<p>The guess was ${now.guess}; it should have been ${net.target}. Its slope is 2 × (${now.guess} − ${net.target}) = ${short(now.share.guess)}.</p>` + look(sketch({ shown: 4 }) + trace),
    copy: `<p>The slope is how quickly loss changes, not the loss itself. Start at the guess: if it rises a little, the loss falls about four times as much.</p><p>Follow each path left. Multiply the slope arriving from the right by the number the change passes. That gives ${short(now.share.second)} for weight 2 and ${short(now.share.first)} for weight 1. This walk is <b>backpropagation</b>.</p><p>The earlier nudges check this: adding 0.01 changed loss by ${signed(measured('second'), 3)} and ${signed(measured('first'), 3)}. The slopes predict approximately ${signed(now.share.second * nudge, 3)} and ${signed(now.share.first * nudge, 3)}. A nudge has a real size. A slope describes an even smaller change, so the answers are close rather than exact.</p>` };
}

function correct({ rate }) {
  const moved = chainStep(net, rate), after = chain(moved);
  const [head, why] = !rate ? ['Which way, and how far?', 'Move the learning rate away from 0.'] : rate < 0 ? ['The loss went up.', 'Below 0, each weight follows its slope uphill. Go to the other side.']
    : after.loss < 0.3 ? [`The loss fell from 4 to ${after.loss.toFixed(2)}.`, `Weight 2 got ${short((moved.second - net.second) / (moved.first - net.first), 0)} times the change of weight 1, because its slope is that much steeper.`]
      : after.loss < now.loss ? [after.guess < net.target ? 'Better, but he could go further.' : 'He went past 5.', after.guess < net.target ? 'Both weights move at once, each in proportion to its slope.' : 'The loss is still lower than at the start. A shorter step would do more.'] : ['Too far.', 'The guess jumped over 5 and landed further away than before.'];
  return { hint: 'One correction for both weights', head,
    board: `<p>Move the learning rate to reduce the loss.</p>` + look(sketch({ after: [moved.first, moved.second] })) + slider('rate', 'Learning rate', { min: -0.02, max: 0.04, step: 0.005, value: rate, words: short(rate, 3) }) + table(['', 'Slope', 'Before', 'Change', 'Now'], ...Object.keys(names).map((key) => [names[key], short(now.share[key]), short(net[key]), signed(moved[key] - net[key]), short(moved[key])])),
    copy: `<p>The new weight is the old one minus the learning rate times the slope.</p><p>${why}</p>` };
}

function another({ againRate }) {
  const moved = chainStep(later, againRate), after = chain(moved);
  const changed = againRate !== 0, better = after.loss < then.loss;
  const rate = slider('againRate', 'Learning rate for this estimate', { min: -0.02, max: 0.04, step: 0.005, value: againRate, words: short(againRate, 3) });
  const work = table(['', 'Slope', 'Before', 'Change', 'Now'], ...Object.keys(names).map(key => [names[key], short(then.share[key]), short(later[key]), signed(moved[key] - later[key]), short(moved[key])]));
  return { done: changed && better, hint: 'Fresh estimate · calculated live', head: !changed ? 'The estimate is too high.' : better ? `The loss fell from ${short(then.loss)} to ${after.loss.toFixed(2)}.` : `The loss rose from ${short(then.loss)} to ${after.loss.toFixed(2)}.`,
    board: `<p>One parcel: Pip estimated €${then.guess}; the courier charged €${later.target}. Move the learning rate to reduce the loss.</p>` + look(sketch({ after: [moved.first, moved.second], clue: later.clue, target: later.target }) + rate + work),
    copy: `<p>For this new estimate, the slope at the guess is 2 × (${then.guess} − ${later.target}) = ${short(then.share.guess)}. The same walk back gives ${short(then.share.first)} for weight 1 and ${short(then.share.second)} for weight 2.</p><p>The program changes both weights at once: old weight minus learning rate × slope. The estimate and squared loss are calculated again from those new weights. ${!changed ? 'Try a rate on either side of zero.' : better ? 'Try another rate and compare.' : 'Try moving the rate above zero.'}</p>` };
}

export const blame = {
  start: () => ({ at: 0, first: 0, second: 0, rate: 0, againRate: 0 }),
  act(state, name, value, which) {
    const { at } = state;
    if (name === 'stage' && path[value]) return Number(value) === at ? state : { ...state, at: Number(value) };
    if (name === 'set' && ((at === 0 && names[which]) || (at === 2 && which === 'rate') || (at === 3 && which === 'againRate'))) return Number(value) === state[which] ? state : { ...state, [which]: Number(value) };
    return state;
  },
  draw(state) { return { path, at: state.at, freeSteps: true, actions: '', ...[nudged, walk, correct, another][state.at](state) }; },
  tell(state) { const v = this.draw(state); return `${v.hint}. ${v.head}`; },
};
