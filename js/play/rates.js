// Lesson 8. One step size under the learner's hand: five corrections on a hill, then a whole training run, then a replay of a calculated training run.
import { numberOf } from '../structure.js';
import { training } from '../data.js';
import { hill, hillLoss, hillSlope, lines } from '../draw.js';
import { choice, go, look, quiet, slider, stats, table } from '../kit.js';
import { meanLoss, step } from '../math.js';

const path = ['Five corrections', 'Train the cause sorter', 'Train the care sorter'];
const from = 1;
const steps = 5;
const practice = 100;
const goal = 0.1;
const shown = 0.04; // the worked example on the hill
export const rates = [0.05, 0.1, 0.2, 0.3, 0.5, 0.7, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 15];
const careful = 3; // the place of 0.3, the worked example for the sorter

// Five steps from the left side of the valley. Whoever leaves the picture is drawn at its edge.
export const stroll = (size) => {
  const walk = [from];
  while (walk.length <= steps) {
    const next = walk.at(-1) - size * hillSlope(walk.at(-1));
    if (Math.abs(next - 4) > 3.99) return { walk: [...walk, next < 4 ? 0 : 8], out: true };
    walk.push(next);
  }
  return { walk, out: false };
};
// The loss after each step, also where the picture has ended.
export const trace = (size) => {
  const seen = [];
  for (let w = from; seen.length <= steps; w -= size * hillSlope(w)) seen.push(hillLoss(w));
  return seen;
};
// The same rule on four weights, and the average loss on the eight practice pairs after each step.
const runs = new Map();
export const practiseAt = (size, desk = 'onCall') => {
  const key = desk + size;
  if (!runs.has(key)) {
    let w = [0, 0, 0, 0];
    const seen = [meanLoss(w, training, desk)];
    while (seen.length <= practice) { w = step(w, training, desk, size); seen.push(meanLoss(w, training, desk)); }
    runs.set(key, seen);
  }
  return runs.get(key);
};
export const fits = (size, desk) => { const seen = practiseAt(size, desk); return { low: seen.at(-1) < goal, calm: Math.max(...seen) <= seen[0] }; };
const good = (size, desk) => fits(size, desk).low && fits(size, desk).calm;
const cost = (x) => (x < 0.005 ? 'under 0.01' : x.toFixed(2));
const brief = (x) => (x >= 9.995 ? x.toFixed(0) : x.toFixed(2));
const need = 'Goal · below 0.1 after 100 steps, never above the start';
const curve = (list, desk, until = practice) => lines(list.map(([name, size, fill, dash = '']) => ({ name, fill, dash, values: practiseAt(size, desk).slice(0, until + 1) })), { steps: practice, max: 1.2, aria: list.map(([name, size]) => `${name}: the loss goes from ${practiseAt(size, desk)[0].toFixed(2)} to ${cost(practiseAt(size, desk)[until])}.`).join(' ') });

function onHill(size) {
  const seen = trace(size), { walk, out } = stroll(size), last = seen.at(-1), first = -hillSlope(from);
  const [head, why] = last > seen[0] + 1e-9 ? ['Each correction lands higher than the last.', 'The step is so long that he passes the bottom and climbs the other side. There the slope is steeper, so the next step is even longer.']
    : Math.abs(last - seen[0]) < 1e-9 ? ['He jumps back and forth at the same height.', 'Each step carries him exactly as far up the other side.']
      : last < goal ? ['Five corrections are enough.', size > 0.5 ? 'He jumps over the bottom, but lands lower each time.' : 'The slope gets gentler near the bottom, so his steps get shorter by themselves.']
        : size > 0.5 ? ['He keeps jumping across the bottom.', 'Every step helps a little, but most of it is spent on the other side.'] : ['The right direction, but short steps.', 'After five corrections he’s still on his way.'];
  return { hint: 'Invented hill · calculated live', head,
    board: look(hill(walk, { clear: true, hops: true }) + (out ? '<p class="no">He has left the picture.</p>' : '')) + slider('hill', 'Learning rate', { min: 0.02, max: 1.2, step: 0.02, value: size, words: size.toFixed(2) })
      + table(['Loss after step', ...Array.from({ length: steps + 1 }, (_, i) => i)], [`Example ${shown}`, ...trace(shown).map(brief)], [`Yours ${size.toFixed(2)}`, ...seen.map(brief)]),
    copy: `<p>Pip corrects a weight five times. Each correction is the slope times the <b>learning rate</b>. At the start the slope is ${first} down, so his first step is ${size.toFixed(2)} × ${first} = ${(size * first).toFixed(2)}.</p><p>${why}</p><p>${last < goal ? 'Now push the rate past 1 and back again.' : 'Move the rate until the loss after step 5 is below 0.1.'}</p>` };
}

function repair(index) {
  const size = rates[index], { low, calm } = fits(size), seen = practiseAt(size), ok = low && calm, moved = index !== careful;
  return { hint: need, head: ok ? 'He gets there without a jump.' : low ? 'It ends low, but look at the start.' : size < rates[careful] ? 'Even slower.' : 'Too slow for 100 steps.',
    board: look(curve([[`Rate ${rates[careful]}`, rates[careful], '#356ACA'], ...(moved ? [[`Rate ${size}`, size, '#EE6A3F', '3 11']] : [])]) + stats(['Loss at the end', cost(seen.at(-1))], ['Highest loss', Math.max(...seen).toFixed(2)])) + slider('sorter', 'Learning rate for the cause sorter', { min: 0, max: rates.length - 1, step: 1, value: index, words: size }),
    copy: `<p>In lesson ${numberOf('neuron')} you trained Pip on two pairs. Here he uses all three clues and eight pairs to group complaints by cause. On the hill, 0.3 was a good rate. Here it leaves a loss of ${cost(practiseAt(0.3).at(-1))}.</p><p>${ok ? 'The slopes of this loss are much smaller, so the same rate makes shorter steps. A rate that threw him out of the valley can be fine here.' : low ? `The loss climbs to ${Math.max(...seen).toFixed(2)} before it falls. This small sorter recovers. A large model may not, and days of work are gone.` : 'Move the rate and watch the whole run change.'}</p>` };
}

function care({ desk, n, running, tried }) {
  const size = rates[desk], started = n > 0, end = n === practice, seen = practiseAt(size, 'support'), ok = end && good(size, 'support');
  const log = tried.length ? table(['Runs so far', 'Loss at the end', 'Highest'], ...tried.map((i) => [`Rate ${rates[i]}`, cost(practiseAt(rates[i], 'support').at(-1)), Math.max(...practiseAt(rates[i], 'support')).toFixed(2)])) : '';
  const buttons = running ? choice('pause', '', 'Pause') + choice('finish', '', 'Finish the replay') : started && !end ? go('resume', '', 'Resume') + choice('finish', '', 'Finish the replay') : end ? '' : go('train', '', 'Start the replay');
  return { done: ok, pulse: running ? 160 : 0, hint: need,
    head: !started ? 'Another desk. Which rate would you start with?' : !end ? `Step ${n} of ${practice}` : ok ? 'The care sorter is trained.' : fits(size, 'support').low ? 'It jumped above the start.' : 'It ran out of steps.',
    board: slider('desk', 'Learning rate for the care sorter', { min: 0, max: rates.length - 1, step: 1, value: desk, words: size }) + look(started ? curve([[`Rate ${size}`, size, '#EE6A3F']], 'support', n) : `<p>No replay at this rate yet.</p>`) + (buttons ? `<div class="row">${buttons}</div>` : '') + log,
    copy: !started ? '<p>Customer care sorts the same eight pairs by other labels: same person and same topic. That’s another loss.</p><p>The browser calculates all 100 steps and plays them back. Set a rate, then start the replay.</p>'
      : !end ? '<p>You can pause the replay, or change the rate and start again.</p>'
        : ok ? `<p>A loss of ${cost(seen.at(-1))} after 100 steps. ${good(size) ? '' : 'This rate gave a worse result on the first task. '}${good(1) && !good(1, 'support') ? 'A rate of 1 was enough for the cause sorter, but not here.' : ''}</p><p><b>A rate is good or bad only for the loss it’s used on.</b> So people try a few and watch the curve.</p>`
          : `<p>${fits(size, 'support').low ? `The loss went up to ${Math.max(...seen).toFixed(2)}. Its steps were too long.` : `The loss went down all the way, but it’s still ${cost(seen.at(-1))}. Its steps were too short.`} Set another rate and train again.</p>` };
}

export const stride = {
  start: () => ({ at: 0, hill: shown, sorter: careful, desk: careful, n: 0, running: false, tried: [] }),
  act(state, name, value, which) {
    const { at, n } = state;
    if (name === 'stage' && path[value]) return Number(value) === at ? state : { ...state, at: Number(value), running: false };
    if (name === 'set' && which === ['hill', 'sorter', 'desk'][at]) return Number(value) === state[which] ? state : { ...state, [which]: Number(value), ...(at === 2 ? { n: 0, running: false } : {}) };
    if (at !== 2) return state;
    if (name === 'train' && n === 0) return { ...state, n: 4, running: true };
    if (n > 0 && n < practice && (name === 'pause' || name === 'resume')) return { ...state, running: name === 'resume' };
    if (n > 0 && n < practice && (name === 'finish' || (name === 'tick' && state.running))) {
      const next = name === 'finish' ? practice : Math.min(practice, n + 4), end = next === practice;
      return { ...state, n: next, running: !end, tried: end ? [...state.tried.filter((x) => x !== state.desk), state.desk].slice(-4) : state.tried };
    }
    return state;
  },
  draw(state) {
    return { path, at: state.at, freeSteps: true, actions: '', ...[() => onHill(state.hill), () => repair(state.sorter), () => care(state)][state.at]() };
  },
  tell(state) {
    if (state.at === 0) return `Rate ${state.hill.toFixed(2)}. Loss after five steps ${cost(trace(state.hill).at(-1))}.`;
    if (state.at === 1) return `Rate ${rates[state.sorter]}. Loss after 100 steps ${cost(practiseAt(rates[state.sorter]).at(-1))}.`;
    return state.n ? `Rate ${rates[state.desk]}, step ${state.n}. Loss ${cost(practiseAt(rates[state.desk], 'support')[state.n])}.` : `Rate ${rates[state.desk]}. Not trained yet.`;
  },
};
