// Lessons 21 to 23. Change a training note, share out a fixed job, then change only the examples in a prompt.
import { escape, number, percent } from '../html.js';
import { bars, count, look, more, quiet, slider, slip, table } from '../kit.js';
import { score, train } from '../math.js';

// One position with two possible endings. The three unused clues stay at zero,
// so the only weight that can move is the starting lean from lesson 8.
const days = ['Monday', 'Sunday'];
const clues = [0, 0, 0];
function fit({ seed, day, reads }) {
  const start = [0, 0, 0, seed];
  const note = [{ clues, monday: day === 0 }];
  const weights = train(start, note, 'monday', 1, reads);
  const p = score(weights, clues);
  return { weight: weights[3], before: score(start, clues), p };
}

// These are samples from a separate recorded run, never attributed to the visitor’s one-weight model.
function samples({ moments, library }) {
  return more('See a real model learn',
    `<p>We trained it on ${count(library.notes)} shop notes. At each stop we gave it “Your order is ready. The shop is” and recorded how it went on.</p>`
    + table(['Steps', 'One sample', 'Loss on new notes'], ...moments.map((m) => {
      const t = m.starts[0].texts[0].trim();
      return [count(m.step), escape(t.length > 44 ? t.slice(0, 42) + '…' : t), m.loss.toFixed(2)];
    }))
    + quiet('At 400 steps it did best on new notes. More training on the same library made it worse.'));
}

export const reading = {
  needs: ['growing'],
  start: () => ({ seed: (Math.round(Math.random() * 20) - 10) / 100, reads: 0, day: 0 }),
  act(state, name, value) {
    if (name === 'set') return { ...state, reads: Number(value) };
    if (name === 'swap') return { ...state, day: 1 - state.day };
    return state;
  },
  draw(state, { growing }) {
    const { day, reads, seed } = state;
    const { weight, before, p } = fit(state);
    const done = Boolean(reads && day);
    const note = slip('Training note', `<p class="draft">The shop is closed on <mark>${days[day]}</mark>.</p>`);
    const control = slider('reads', 'Times read', { min: 0, max: 20, step: 1, value: reads });
    const result = `<p>Weight <b>${number(seed)}${reads ? ' → ' + number(weight) : ''}</b></p>`
      + `<div><h3>With the day covered, how likely is Monday?</h3>${bars([{ name: 'Before', share: before }, { name: 'Now', share: p, tone: 'picked' }])}</div>`;
    const board = look(note + control + result);
    const head = !reads ? 'Start with one random weight.' : day ? 'Now it guesses Sunday.' : 'Now it guesses Monday.';
    const copy = !reads ? 'Move the slider to let it practise. It guesses Monday or Sunday. The day on the note gives it the right answer.'
      : day ? `<p>Sunday pushed the same starting weight down. Monday pushed it up. In a language model the next piece on the page teaches many weights at once.</p>${samples(growing)}`
        : 'Reading Monday pushed the weight up. Change the day and train again from the same start.';
    const actions = reads ? `<button class="choice" type="button" data-act="swap" data-value="">Train on ${days[1 - day]} instead</button>` : '';
    return { board, hint: reads ? 'One weight, two possible days' : 'Before training', head, copy, actions, done };
  },
  tell(state) {
    const { weight, p } = fit(state);
    return `${days[state.day]} on the note. Weight ${number(weight)}. Chance of Monday ${percent(p)}.`;
  },
};

// Olmo 3, section 2.4. The cluster was reserved for about 56 days through evaluation.
// This is an illustration of sharing a rental budget, not a speed estimate for real hardware.
const cluster = 1024;
const cardDays = 56 * cluster;
const price = cardDays * 24 * 2;
const deadline = 60;
const duration = (days) => days >= 730 ? `about ${Math.round(days / 365.25)} years` : `${count(days)} days`;
export const scale = {
  start: () => ({ power: 0 }),
  act: (state, name, value) => name === 'set' ? { power: Number(value) } : state,
  draw({ power }) {
    const cards = 2 ** power;
    const days = cardDays / cards;
    const late = days > deadline;
    const done = !late && days * 2 > deadline;
    const board = slip('Olmo 3', '<p>A language model from the Allen Institute for AI. Each graphics card costs $2 an hour.</p>')
      + look(slider('cards', 'Graphics cards', { min: 0, max: 12, step: 1, value: power, words: count(cards) })
        + slip('Estimated training time', `<p class="draft">${duration(days)}</p>${quiet(`${count(cards)} ${cards === 1 ? 'card' : 'cards'} × ${count(days)} days × $48 a day = $${count(price)}`)}`)
        + quiet('Here the cards split the work evenly. Each step right doubles the cards.'));
    const hint = late ? 'Over 60 days' : done ? 'Within 60 days' : 'Time to spare';
    const head = late ? 'It takes too long.' : done ? 'The wait shrank. The bill stayed the same.' : 'You can meet the deadline with fewer cards.';
    const copy = late ? 'Share the work across more cards. Watch what happens to the bill.'
      : done ? 'The team reserved 1,024 cards for about 56 days, including final checks. In practice, cards lose some time sharing results.'
        : 'Move left until the next cut would miss the deadline. The total number of hours you pay for stays the same.';
    return { board, hint, head, copy, actions: '', done };
  },
  tell: ({ power }) => `${count(2 ** power)} graphics cards. ${duration(cardDays / 2 ** power)}. The bill is still $${count(price)}.`,
};

// Keep the target and field name identical. Every combination has its own recorded first line.
export const base = {
  needs: ['labels'],
  start: () => ({ chosen: [0, 1, 1] }),
  act(state, name, value) {
    if (name !== 'label') return state;
    return { chosen: state.chosen.map((x, i) => i === Number(value) ? 1 - x : x) };
  },
  draw({ chosen }, { labels }) {
    const result = labels.first[chosen.join('')];
    const done = result === 'Billing department';
    const examples = labels.examples.map(([msg, options], i) => {
      const now = chosen[i];
      return `<div><span>${escape(msg)}</span><button type="button" class="choice" data-act="label" data-value="${i}" aria-label="${escape(msg)} ${escape(options[now])}. Change to ${escape(options[1 - now])}">${escape(options[now])}</button></div>`;
    }).join('');
    const board = look(`<div class="examples"><h3>Tap a label to switch between topic and department</h3>${examples}</div>`
      + slip('New customer', `<p class="draft">${escape(labels.target)}</p><p>Topic: <mark>${escape(result)}</mark></p>`, 'answer')
      + quiet('Same model, same message. Only the labels change.'));
    const head = done ? 'Where did “Billing” come from?' : result.endsWith(' department') ? 'Right format, wrong department.' : 'Who should handle the double charge?';
    const copy = done ? '“Billing” appeared in none of your examples. The model followed your pattern with a new department. Undo one change. The answer changes again, even though the weights stayed the same.'
      : result.endsWith(' department') ? `The model copied “${escape(result)}” from your examples. Find the example that names a problem while the others name departments.`
        : result === 'billing' ? 'The topic fits, but the form needs a department name. Check what the examples put after each message.'
        : chosen.some(Boolean) ? 'The model still gives a topic. Which examples are showing it two different ways to finish a line?'
          : 'Each example names a problem. Change the labels to show which department handles each one.';
    return { board, hint: done ? 'A new label' : 'Sorting customer messages', head, copy, actions: '', done };
  },
  tell: ({ chosen }, { labels }) => `The model now writes “${labels.first[chosen.join('')]}” for “${labels.target}”`,
};
