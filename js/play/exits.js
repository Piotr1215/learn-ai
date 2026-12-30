// Lesson 18. One slider stops the model early: on one note, on four, and on four others that had no say in the choice.
import { escape } from '../html.js';
import { bars, look, quiet, slider, slip, table } from '../kit.js';
import { name } from './looking.js';

const path = ['Stop on one note', 'Stop on four notes', 'Four later notes'];
const all = 28;
const guess = (note, layer) => note.layers[layer];
export const changed = (notes, layer) => notes.filter((n) => guess(n, layer).text !== guess(n, all).text).length;
export const saved = (layer) => (all - layer) / all;
const work = (layer) => `${all - layer} of ${all} layers saved, ${Math.round(100 * saved(layer))}%`;

export const layers = {
  needs: ['second'],
  start: () => ({ at: 0, one: 0, layer: 20, moved: false }),
  act(s, act, value, which) {
    if (act === 'stage' && path[value]) return Number(value) === s.at ? s : { ...s, at: Number(value) };
    if (act !== 'set' || which !== (s.at ? 'layer' : 'one') || Number(value) === s[which]) return s;
    return { ...s, [which]: Number(value), moved: s.moved || s.at === 2 };
  },
  draw({ at, one, layer, moved }, { second: { exits: { first, later } } }) {
    const job = { path, at, freeSteps: true, actions: '' };
    const small = quiet('Qwen3 0.6B, recorded. After each layer we applied the last step of the model, which is made for the finished list. We count work in layers.');
    const list = (notes, k) => table(['The note', `After ${k}`, `After all ${all}`], ...notes.map((n) => { const [a, b] = [guess(n, k), guess(n, all)], same = a.text === b.text; return [`${escape(n.text)} …`, `<span class="${same ? 'yes' : 'no'}">${same ? '✓' : '✗'} ${escape(name(a.text))}</span>`, escape(name(b.text))]; }));
    const control = (which, value) => slider(which, 'Stop after this many layers', { min: 0, max: all, step: 1, value });
    if (at === 0) {
      const note = first[0], here = guess(note, one), end = guess(note, all), same = here.text === end.text;
      const trail = note.layers.slice(0, one + 1).map((g) => name(g.text)).filter((w, i, a) => !i || w !== a[i - 1]);
      return { ...job, hint: work(one), head: one === all ? 'All layers, nothing saved.' : same ? `“${escape(name(end.text))}” already, with ${all - one} layers to go.` : `After ${one} layers it says “${escape(name(here.text))}”.`,
        board: look(slip('Pip’s draft', `<p class="draft still">${escape(note.text)} <mark>${escape(name(here.text))}</mark></p>${bars([{ name: 'Chance', share: here.share, tone: 'picked' }])}`)) + control('one', one) + `<p class="trail"><span class="sub">Guesses so far: </span>${trail.map(escape).join(', ')}</p>` + small,
        copy: `<p>Each word goes through ${all} layers, and every layer costs the same work. The finished model says “${escape(name(end.text))}” here.</p><p>${same && one < all ? 'From here on, does the guess stay? Move further and back.' : 'Could the shop stop earlier and answer faster? Move the slider and watch the guess form.'}</p>` };
    }
    const [a, b] = [changed(first, layer), changed(later, layer)];
    if (at === 1) return { ...job, hint: work(layer), head: a ? `${['', 'One', 'Two', 'Three', 'All four'][a]} of these guesses would change.`.replace('All four of these', 'All four') : 'No guess changes.', board: look(list(first, layer)) + control('layer', layer) + small,
      copy: `<p>Save as much work as you can, but let no more than one guess change.</p><p>${a === 1 ? (layer === 26 ? 'You found the lowest exit that does it. Will it hold on other notes? See step 3.' : 'That works. Can you save more?') : a ? 'A changed word isn’t always a worse one. But “ready” tells the customer something else than “open”.' : 'Nothing is lost, and nothing is saved.'}</p>` };
    return { ...job, done: moved, hint: work(layer), head: moved ? `${a + b} of 8 guesses changed.` : `Your exit after ${layer}, on notes you hadn’t seen`, board: look(list(later, layer)) + control('layer', layer) + table(['Guesses changed', 'First four', 'Later four'], [`Exit after ${layer}`, `${a} of 4`, `${b} of 4`]) + small,
      copy: `<p>${moved ? '' : `You chose this exit by looking at the first four notes. There, ${a} ${a === 1 ? 'guess' : 'guesses'} changed, here it’s ${b}. `}${guess(later[2], layer).text !== guess(later[2], all).text ? `Look at Maya’s parcel. “${escape(name(guess(later[2], layer).text))}” doesn’t help anybody who packs it.` : 'Maya’s parcel gets its mug.'}</p><p>${moved ? '<b>The answer takes shape on the way, and not always at the same layer.</b> For this model, the last layers still matter.' : 'Now move the exit until you’d trust it with the shop’s mail.'}</p>` };
  },
  tell({ at, one, layer }, { second: { exits: { first, later } } }) {
    if (at === 0) return `After ${one} layers: ${name(guess(first[0], one).text)}.`;
    return `Exit after ${layer}. ${changed(at === 1 ? first : later, layer)} of 4 guesses changed.`;
  },
};
