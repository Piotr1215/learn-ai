// Lessons 21 to 23. Stop a training run in time, share out a fixed job, then ask a base model something and show it a pattern.
import { escape } from '../html.js';
import { choices, count, go, look, quiet, slider, slip } from '../kit.js';
import { lines } from '../draw.js';

// A recording can stop in the middle of a word. It is cut after the last whole one.
const flat = (text) => text.replace(/\s+/g, ' ').trim();
const wholeText = (text, size = 95) => { const t = flat(text); return t.length > size ? `${t.slice(0, t.lastIndexOf(' ', size))} …` : t; };

// Our own small model, recorded while it read the shop notes. The curve has a point every 50 steps:
// the loss on notes it was reading, and on notes that were kept away from it.
const last = ({ curve }) => curve.at(-1)[0];
const point = ({ curve }, step) => curve.find(([at]) => at === step);
const lowest = ({ curve }) => Math.min(...curve.map(([, , fresh]) => fresh));
const close = 0.03; // the points next to the lowest one are as good as that one
const wrote = ({ moments }, step) => moments.findLast((m) => m.step <= step);
// `lines` counts one place per step, so the places between two recordings stay empty.
const upTo = ({ curve }, step, which) => { const line = []; for (const row of curve) if (row[0] <= step) line[row[0]] = row[which]; return line; };

export const reading = {
  needs: ['growing'],
  start: () => ({ step: 0, tested: 0, done: false }),
  act(state, name, value, which, { growing }) {
    if (name === 'set') return { ...state, step: Number(value) };
    if (name === 'stop' && state.step) return { ...state, tested: Math.max(state.tested, state.step), done: point(growing, state.step)[2] <= lowest(growing) + close };
    return state;
  },
  draw({ step, tested, done }, { growing }) {
    const end = last(growing);
    const [, library, fresh] = point(growing, step);
    const known = step > 0 && step <= tested;
    const sample = wrote(growing, step);
    const good = fresh <= lowest(growing) + close;
    const finished = done && known && good;
    const [shown, compared] = finished ? [end, end] : [Math.max(step, tested), tested];
    const runs = [{ name: `Practice batch, <b>${library.toFixed(2)}</b>`, values: upTo(growing, shown, 1), fill: '#356ACA' }, ...(tested ? [{ name: `New notes, ${known ? `<b>${fresh.toFixed(2)}</b>` : 'not tested here'}`, values: upTo(growing, compared, 2), fill: '#EE6A3F', dash: '3 11' }] : [])];
    const board = look(slider('steps', 'Training', { min: 0, max: end, step: 50, value: step, words: `${count(step)} steps` })
      + lines(runs, { steps: end, max: 7, aria: `Loss after ${count(step)} steps: ${library.toFixed(2)} on the notes it reads${known ? `, ${fresh.toFixed(2)} on new notes` : ''}` }));
    const text = slip(`Last sample at step ${count(sample.step)} · “The shop is …”`, `<p>${escape(wholeText(sample.starts[0].texts[0]))}</p>`, 'answer');
    const goal = 'Goal: the best model for new notes';
    const stop = go('stop', '', 'Stop here and test it on new notes');
    if (finished) return { board, hint: 'Done', done, head: 'You found the low part of the curve.', copy: `<p>The lowest recorded loss on new notes is 2.26 at step 400. Later the practice loss keeps falling while the loss on new notes climbs.</p><p><b>Nobody typed in these weights.</b> They were random at the start, and every batch of guesses moved them a little.</p>${text}`, actions: '' };
    if (!step) return { board, hint: goal, done, head: 'All its weights are random.', copy: `<p>This is a small model of our own. It will read ${count(growing.library.notes)} notes from the shop, guess every next piece and correct its weights after each batch.</p><p>Let it practise, and decide when to stop.</p>${text}`, actions: '' };
    if (!known) return { board, hint: goal, done, head: 'Would you stop here?', copy: `<p>The loss on this batch of practice notes is ${library.toFixed(2)}.</p><p>We kept ${count(growing.library.held)} notes away from it. When you stop, it has to guess those.</p>${text}`, actions: stop };
    const early = step < growing.curve.find((row) => row[2] === lowest(growing))[0];
    return {
      board, hint: goal, done, head: good ? 'This looks like the lowest point.' : early ? 'It could still get better.' : 'It has practised for too long.',
      copy: (good ? '<p>Stop here if you want to keep this one.</p>'
        : early ? '<p>Both lines are still going down. More practice helps, also with notes it has never read.</p>'
          : `<p>It knows the library notes better and better, and its guesses for new notes have become worse.</p><p>Go back to the place where the line for new notes is lowest.</p>`) + text,
      actions: good ? go('stop', '', 'Stop here') : '',
    };
  },
  tell({ step, tested }, { growing }) {
    const [, library, fresh] = point(growing, step);
    return `${count(step)} steps. Loss ${library.toFixed(2)} on the notes it reads${step && step <= tested ? `, ${fresh.toFixed(2)} on new notes` : ''}.`;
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

// First ask the base model something. Then show it a pattern. All eight sets of labels have their own recorded line.
const questions = ['My order arrived broken. What should I do?', 'Can I return a mug I bought last week?', 'Who are you?'];
export const base = {
  needs: ['answers', 'labels'],
  start: () => ({ asked: null, sort: false, changed: false, chosen: [0, 1, 1] }),
  act(state, name, value) {
    if (name === 'ask' && !state.sort) return { ...state, asked: Number(value) };
    if (name === 'sort' && state.asked !== null) return { ...state, sort: true };
    if (name === 'label' && state.sort) return { ...state, changed: true, chosen: state.chosen.map((x, i) => i === Number(value) ? 1 - x : x) };
    return state;
  },
  draw({ asked, sort, changed, chosen }, { answers, labels }) {
    if (!sort) {
      const others = choices('ask', questions.map((q, i) => [i, q]).filter(([i]) => i !== asked));
      if (asked === null) return { board: slip('The base model', '<p>It has read its library, and nothing else has happened to it. This one is Qwen3 0.6B Base.</p>'), hint: 'The first conversation', head: 'Ask it something.', copy: 'You know how a chat would answer. See what this model writes.', actions: others };
      return {
        board: look(slip('You write', `<p>${escape(questions[asked])}</p>`) + slip('The base model goes on', `<p>${escape(wholeText(answers.base.questions[questions[asked]].text, 230))}</p>`, 'answer')),
        hint: 'The first conversation', head: 'It goes on with more questions.',
        copy: '<p>This model hasn’t been trained as an assistant. It continues the page. A question can be followed by more questions, or sometimes by an answer, as you’ll see in lesson 25.</p><p>Can you still get something useful out of it?</p>',
        actions: go('sort', '', 'Let it sort messages') + others,
      };
    }
    const result = labels.first[chosen.join('')];
    const done = result === 'Billing department';
    const examples = labels.examples.map(([msg, options], i) => {
      const now = chosen[i];
      return `<div><span>${escape(msg)}</span><button type="button" class="choice" data-act="label" data-value="${i}" aria-label="${escape(msg)} ${escape(options[now])}. Change to ${escape(options[1 - now])}">${escape(options[now])}</button></div>`;
    }).join('');
    const board = look(`<div class="examples"><h3>The page you give it. Press a label to change it.</h3>${examples}</div>`
      + slip('The last line of the page', `<p class="draft">${escape(labels.target)}</p><p>Topic: <mark>${escape(result)}</mark></p>`, 'answer'));
    const department = result.endsWith(' department');
    const mixed = new Set(chosen).size > 1;
    const [head, copy] = done ? ['Now it goes to Billing.', '<p>“Billing” stands in none of your examples. The model went on with your pattern and filled in a new department.</p><p><b>None of its weights has changed.</b> You only changed the page in front of it.</p>']
      : !changed ? ['It goes on with a page. So give it the right page.', '<p>Three messages have a label, and it writes the label for the last one. A double charge belongs in the Billing department, but it wrote “Sales department”.</p><p>You can’t change the model. You can change your examples.</p>']
        : [department ? 'A department, but the wrong one.' : result === 'billing' ? 'The right topic, but not a department.' : 'It names the problem, not a department.', mixed ? '<p>Look at your labels as if you had to guess the next one. What would you write?</p>' : '<p>It does what your examples do. What should they name instead?</p>'];
    return { board, hint: done ? 'Done' : 'Goal: “Billing department”', head, copy, actions: '', done };
  },
  tell({ asked, sort, chosen }, { answers, labels }) {
    if (sort) return `The model now writes “${labels.first[chosen.join('')]}” for “${labels.target}”`;
    return asked === null ? '' : `The base model goes on: ${wholeText(answers.base.questions[questions[asked]].text)}`;
  },
};
