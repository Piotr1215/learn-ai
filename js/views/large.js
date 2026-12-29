import { ending, endingAct } from '../ending.js';
import { link } from '../entries.js';
import { button } from '../parts.js';

// Measured on 28 December 2026 with semtrain: Qwen3 0.6B, invented messages, the repair team's rule.
export const test = { cutoff: 0.91, different: 392, matching: 309, before: { wrong: 177, missed: 118 }, after: { wrong: 20, missed: 12 } };
const all = test.different + test.matching;
const rows = [
  [`Joined by mistake, out of ${test.different} different pairs`, 'wrong', test.different],
  [`Missed, out of ${test.matching} matching pairs`, 'missed', test.matching],
];
const bar = (label, value, of, kind) => `<p class="${kind}"><span>${label}</span><i aria-hidden="true"><u style="width:${(value / of) * 100}%"></u></i><b>${value}</b></p>`;

export default {
  start: () => ({ open: 0 }),
  act: (state, name, value) => (name === 'open' ? { ...state, open: Number(value) } : endingAct(state, name, value) ?? state),

  draw(state) {
    const { open } = state;
    const total = (x) => test[x].wrong + test[x].missed;
    return {
      lead: open === 2 ? `Before training it found ${test.matching - test.before.missed} matches. Afterwards it found ${test.matching - test.after.missed}. The same cutoff was used both times.`
        : 'Our little model used clues we supplied. A language model learns patterns in the text itself.',
      work: `<div class="slip"><p class="caption">Recorded example, invented customers</p>
          <div class="versus"><p><b>4 weights</b>The scale you worked with</p><p><b>About 0.6 billion weights</b>Qwen3, a small language model</p></div>
          <p class="feedback">Qwen3 is the language model in this recorded run. Its original weights stayed fixed. A small addition learned the shop task.</p>
          <ul class="piles">${[[9000, 'pairs to learn from'], [452, 'to choose settings'], [all, 'kept for the test']].map(([n, what]) => `<li${n === all && open ? ' class="open"' : ''}><span><b>${n.toLocaleString('en')}</b> ${what}</span><i aria-hidden="true"><u style="width:${(n / 9000) * 100}%"></u></i></li>`).join('')}</ul></div>
        ${open ? `<div class="slip"><p class="caption">The same ${all} test pairs, cutoff ${test.cutoff}</p>
          ${rows.map(([label, key, of]) => `<div class="result"><h2>${label}</h2>${bar('Before', test.before[key], of, 'before')}${open === 2 ? bar('After', test.after[key], of, 'after') : ''}</div>`).join('')}
          <p class="feedback">Mistakes out of ${all}: <b>${total('before')}</b> before${open === 2 ? `, <b>${total('after')}</b> after` : ''}.</p></div>` : ''}
        <div class="row">${open === 0 ? button('open', 1, 'Open the test', { main: true, key: '1' }) : open === 1 ? button('open', 2, 'Show after training', { main: true, key: '1' }) : ''}</div>
        ${open === 2 ? `<p class="fine">The examples came from the same process as the test messages. Another shop could see a different result.</p><div class="row">${ending(state)}</div>` : ''}`,
      foot: `<span class="onward">${link('learning', 'How did it learn to write first?', 'n', open === 2 ? 'main' : undefined)}</span>`,
    };
  },

  tell: ({ open }) => (open === 1 ? `Before training: ${test.before.wrong} joined by mistake, ${test.before.missed} missed.` : open === 2 ? `After training: ${test.after.wrong} joined by mistake, ${test.after.missed} missed.` : ''),
};
