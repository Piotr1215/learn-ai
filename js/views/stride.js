import { training } from '../data.js';
import { link } from '../entries.js';
import { number } from '../html.js';
import { meanLoss, score, step } from '../math.js';
import { button, group } from '../parts.js';
import { curve, invented } from '../scale.js';

const sizes = { small: ['Small 0.05', 0.05], regular: ['Regular 1', 1], large: ['Large 10', 10] };
const runs = Object.fromEntries(Object.entries(sizes).map(([name, [, size]]) => [name, Array.from({ length: 100 }).reduce((all) => [...all, step(all.at(-1), training, 'onCall', size)], [[0, 0, 0, 0]])]));
const losses = Object.fromEntries(Object.entries(runs).map(([name, run]) => [name, run.map((w) => meanLoss(w, training, 'onCall'))]));
const at = (name, n) => number(losses[name][n]);
const first = (n) => score(runs.large[n], training[0].clues).toFixed(2);

const large = [
  'Start the same model again and change how far each step moves.',
  'One large step brought the loss down fast.',
  `It rose to ${at('large', 2)}. A big move can go past a better setting.`,
  `It swung back too far. On the first pair the score for Same fell from ${first(2)} to ${first(3)}.`,
  'This time it came back down.',
  'Here it recovers. Big steps can be risky even when they work out.',
];

export default {
  start: () => ({ size: 'large', n: 0, guess: null, compare: false }),

  act(state, name, value) {
    if (name === 'size') return { ...state, size: value };
    if (name === 'guess') return { ...state, guess: value, n: 2 };
    if (name === 'go') return { ...state, n: Math.max(0, Math.min(100, Number(value))) };
    if (name === 'compare') return { ...state, compare: !state.compare };
    return state;
  },

  draw({ size, n, guess, compare }) {
    const list = losses[size];
    const asking = size === 'large' && n === 1 && guess === null;
    const lead = n === 0 ? large[0] : size === 'large' && n < large.length ? `${n === 2 && guess === 'no' ? 'You saw the risk. ' : ''}${large[n]}` : `Step ${n}. The loss went from ${number(list[n - 1])} to ${number(list[n])}.`;
    return {
      lead,
      work: `<div class="row">${group('Step size', Object.entries(sizes).map(([name, [label]]) => button('size', name, label, { on: name === size })).join(''))}</div>
        <div class="slip duo"><div class="copy"><p class="caption">Same examples, same starting point</p>${curve(list.slice(0, n + 1), { max: 1.3, length: n <= 10 ? 10 : 100 })}</div>
          <div><p class="caption">Average loss after ${n} ${n === 1 ? 'step' : 'steps'}</p><p class="total">${number(list[n])}</p>
          ${asking ? `<h2>Will it keep falling?</h2>${group('Will it keep falling', button('guess', 'yes', 'Yes', { key: '1' }) + button('guess', 'no', 'No', { key: '2' }))}` : ''}</div></div>
        <div class="row">${asking ? '' : n < 100 ? button('go', n + 1, 'Take one step', { main: true, key: '1' }) + button('go', 100, 'Run to 100') : button('go', 0, 'Run again', { main: true })}${n ? button('go', n - 1, 'Back one step') : ''}${button('compare', '', compare ? 'Hide the comparison' : 'Compare the three sizes')}</div>
        ${compare ? `<div class="panel"><table class="figures"><thead><tr><th scope="col">Step</th>${Object.values(sizes).map(([label]) => `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2, 3, 4, 5, 10, 50, 100].map((i) => `<tr><td>${i}</td>${Object.keys(sizes).map((x) => `<td>${number(losses[x][i])}</td>`).join('')}</tr>`).join('')}</tbody></table><p>A lower loss here tells us about these examples. The next stop tries new ones.</p></div>` : ''}${invented}`,
      foot: `<span class="onward">${link('exam', 'Test the regular run', 'n', 'main')}</span>`,
    };
  },

  tell: ({ size, n }) => `${sizes[size][0]}, step ${n}, average loss ${number(losses[size][n])}.`,
};
