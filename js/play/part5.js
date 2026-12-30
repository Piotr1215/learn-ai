// Lessons 21 to 23. Uncover a note word by word, train on it and stop the shop model in time. Share a training run across cards. Change the page that a base model goes on with.
import { escape } from '../html.js';
import { bars, choice, count, look, quiet, slider, slip, stats, table } from '../kit.js';
import { lines } from '../draw.js';
import { words } from '../lab.js';

// A recording can stop in the middle of a word. It is cut after the last whole one.
const flat = (text) => text.replace(/\s+/g, ' ').trim();
const wholeText = (text, size = 95) => { const t = flat(text); return t.length > size ? `${t.slice(0, t.lastIndexOf(' ', size))} …` : t; };

// 21, first half. A next-word model that sees one word: a row of weights for each last word, one weight for each possible next word.
// It is calculated here, on twelve notes from the library that our recorded model read.
export const examples = (notes) => notes.flatMap((note) => { const w = words(note); return w.slice(1).map((next, i) => [w[i], next]); });
export const vocabulary = (notes) => [...new Set(notes.flatMap(words))];
const rowOf = (net, last, size) => net.get(last) ?? new Array(size).fill(0);
export const chances = (net, last, vocab) => {
  const e = rowOf(net, last, vocab.length).map(Math.exp), total = e.reduce((a, b) => a + b);
  return e.map((x) => x / total);
};
// One update: every weight in the row moves by its chance minus what the page says, 1 for the answer and 0 for the rest.
export const learn = (net, [last, next], vocab, size = 1) => {
  const p = chances(net, last, vocab);
  return new Map(net).set(last, rowOf(net, last, vocab.length).map((w, i) => w - size * (p[i] - (vocab[i] === next ? 1 : 0))));
};
export const practise = (net, list, vocab, passes) => {
  for (let i = 0; i < passes; i += 1) for (const example of list) net = learn(net, example, vocab, 0.5);
  return net;
};
const lossOf = (net, [last, next], vocab) => -Math.log(chances(net, last, vocab)[vocab.indexOf(next)]);
const passes = [0, 1, 2, 4, 8, 16, 32];
const offered = [11, 0, 7]; // short notes with different endings
const runs = new WeakMap();
function netAfter(notes, frame) {
  if (!runs.has(notes)) runs.set(notes, new Map());
  const nets = runs.get(notes);
  if (!nets.has(frame)) nets.set(frame, practise(new Map(), examples(notes), vocabulary(notes), passes[frame]));
  return nets.get(frame);
}
const places = (note) => [...note.toLowerCase().matchAll(/[\p{L}\p{N}’']+|[.,!?]/gu)].map((m) => m.index);
const pct = (p) => `${(100 * p).toFixed(1)}%`;

// 21, second half. Our own small model, recorded while it read the shop notes. A version can be chosen where the recording has a sample.
// Its loss on new notes and its sample are from the same moment, just before the update of that step.
const kept = [0, 10, 50, 200, 400, 1500];
const moment = ({ moments }, step) => moments.find((m) => m.step === step);
export const lowestKept = (growing) => kept.reduce((a, b) => (moment(growing, a).loss <= moment(growing, b).loss ? a : b));
// The training batches were measured every 50 steps. For validation use
// exactly the saved snapshots that produced the writing samples.
const chart = (growing, until, fresh) => {
  const practice = [], held = [];
  for (const [step, loss] of growing.curve) if (step <= until) practice[step] = loss;
  for (const { step, loss } of growing.moments) if (step <= until) held[step] = loss;
  const last = practice.length - 1;
  const series = [{ name: 'Practice notes', values: practice, fill: '#356ACA', points: true }];
  if (fresh) series.push({ name: 'New notes', values: held, fill: '#EE6A3F', dash: '3 11', points: true });
  const result = fresh ? ` Lowest loss on new notes at step ${count(lowestKept(growing))}.` : '';
  return lines(series, { steps: kept.at(-1), max: 7.5, aria: `Last measured training loss ${practice[last].toFixed(2)} at step ${count(last)}.${result}` });
};
const sampleOf = (growing, step, start = 0) => escape(`${moment(growing, step).starts[start].start}${wholeText(` ${moment(growing, step).starts[start].texts[0]}`, 70).replace(/^(?=[^,.!?])/, ' ')}`);


const readPath = ['Uncover a note', 'Train on twelve notes', 'Stop the shop model', 'Test it on new notes'];
const exercise = ({ note, cut }, notes) => {
  const text = notes[offered[note]], at = places(text), w = words(text);
  return { text, before: text.slice(0, at[cut]), after: text.slice(at[cut]), last: w[cut - 1], next: w[cut], size: w.length };
};
// What to do first stands on the left, above the control.
const move = (text) => `<h3 class="first-move">${text}</h3>`;
const strip = (text) => `<span class="covered" aria-hidden="true">${escape(text)}</span>`;
const place = (state, notes) => { const x = exercise(state, notes); return '<div class="strip-position">' + slider('note', 'Which note?', { min: 0, max: offered.length - 1, step: 1, value: state.note, words: state.note + 1 }) + slider('cut', 'Words he can read', { min: 1, max: x.size - 1, step: 1, value: state.cut, words: `${state.cut} of ${x.size}` }) + '</div>'; };

const uncover = (state, notes) => {
  const x = exercise(state, notes), w = words(x.text);
  return { hint: 'A note from the shop’s library', head: state.cut === x.size - 1 ? 'One word left to guess.' : 'The answer is already on the page.',
    board: look(slip('Pip sees', `<p class="draft">${escape(x.before)}${strip(x.after)}</p>`) + (state.cut > 1 ? `<p>In this note, after “${escape(w[state.cut - 2])}” comes <b>“${escape(x.last)}”</b>.</p>` : '<p>The strip hides the rest of the note.</p>')) + move('Guess the next word. Move “Words he can read” to check.') + place(state, notes) + quiet('Punctuation counts as a word here. One word always stays hidden for Pip to predict.'),
    copy: `<p>Pip reads up to the strip and guesses. Then the strip moves by one word and shows whether he was right. Nobody has to write a label.</p><p>This note makes ${x.size - 1} exercises, one for each place of the strip.</p>` };
};

const trainOn = (state, notes) => {
  const { frame } = state, x = exercise(state, notes), vocab = vocabulary(notes), all = examples(notes);
  const follow = [...new Set(all.filter(([last]) => last === x.last).map(([, next]) => next))], net = netAfter(notes, frame), p = chances(net, x.last, vocab);
  const other = vocab.filter((w) => !follow.includes(w)).slice(0, Math.max(0, 2 - follow.length));
  const shown = [x.next, ...follow.filter((w) => w !== x.next).slice(0, 3), ...other];
  const mean = all.reduce((a, e) => a + lossOf(net, e, vocab), 0) / all.length;
  return { hint: 'Calculated in your browser', head: !frame ? 'It gives every word the same small chance.' : follow.length > 1 ? `After “${escape(x.last)}” the notes go on in ${follow.length} ways.` : `After “${escape(x.last)}” it expects “${escape(x.next)}”.`,
    board: look(slip('The exercise', `<p class="draft">${escape(x.before)}<mark class="new">${escape(x.after.slice(0, x.next.length))}</mark>${strip(x.after.slice(x.next.length))}</p>`)
      + slip(`What the model expects after “${escape(x.last)}”${follow.length > 4 ? `, 4 of ${follow.length} words` : ''}`, bars(shown.map((w, i) => ({ name: w, share: p[vocab.indexOf(w)], words: pct(p[vocab.indexOf(w)]), tone: i ? '' : 'picked' })))) + stats(['Loss here', lossOf(net, [x.last, x.next], vocab).toFixed(2)], [`Loss on all ${all.length} exercises`, mean.toFixed(2)]))
      + move('Move the slider to train Pip. Watch the bars change.') + slider('frame', 'How often it has read the twelve notes', { min: 0, max: passes.length - 1, step: 1, value: frame, words: passes[frame] === 1 ? 'once' : `${passes[frame]} times` }) + place(state, notes),
    copy: `<p>Here Pip uses a small model. It sees only the last word and knows the ${vocab.length} words of twelve notes. For each exercise it guesses, compares and corrects its weights.</p><p>${!frame ? 'Its weights are all zero. Let it read the notes a few times.' : follow.length > 1 ? 'It can’t tell which one fits here, because it sees only one word. So it shares out its chances. Our shop model reads the whole note up to the strip.' : 'The weights for this word moved a little with each reading. Move the strip to a word like “the” or “a”, where the notes go on in several ways.'}</p>` };
};

const stopAt = ({ version }, growing) => {
  const step = kept[version];
  return { hint: 'A recording of our shop model', head: step ? `After ${count(step)} steps` : 'Before training', board: look(chart(growing, step, false) + slip('It goes on with a pickup note', `<p class="draft">${sampleOf(growing, step)}</p>`, 'answer')) + move('Move the slider to where you’d stop.') + slider('version', 'Training step', { min: 0, max: kept.length - 1, step: 1, value: version, words: count(step) }),
    copy: `<p>This model reads tokens. It has 3.5 million weights and practised on ${count(growing.library.notes)} notes. The blue dots show its loss on practice notes every 50 steps.</p><p>Move the slider and read what it writes. ${step < 400 ? 'Where would you stop?' : 'You could let it go on and on. The training loss stays low.'} Leave the slider on the version you’d use in the shop, then test it in step 4.</p>` };
};

const testAt = ({ version, seen }, growing) => {
  const step = kept[version], best = lowestKept(growing), loss = (s) => moment(growing, s).loss, tested = [...new Set([...seen, version])].map((v) => kept[v]).sort((a, b) => a - b);
  const top = tested.reduce((a, b) => (loss(a) <= loss(b) ? a : b)), { library, held } = growing.by_heart, done = step === best && tested.length > 1;
  const why = step === 1500 ? `It could recite ${library.same} of ${library.tried} beginnings from its practice notes word for word, and ${held.same} of ${held.tried} from new notes. It has learned them by heart. This is called overfitting.`
    : step === best ? (tested.length > 1 ? 'Before this step it guessed worse on new notes, and after it, too. More practice then made it better only at its own notes.' : 'Is that good? You can only tell when you test another version.')
      : `Its loss on new notes is ${loss(step).toFixed(2)}. ${top === step && tested.length > 1 ? 'That’s the lowest so far. Try the next one.' : top === step ? 'Test another version to compare.' : `Step ${count(top)} was better with ${loss(top).toFixed(2)}.`}`;
  return { done, hint: `Tested on ${count(growing.library.held)} notes it has never read`, head: done ? 'This version has the lowest loss on new notes.' : `Step ${count(step)}, on new notes`,
    board: look((done ? chart(growing, kept.at(-1), true) : '') + slip('It goes on with another note', `<p class="draft">${sampleOf(growing, step, 1)}</p>`, 'answer') + table(['Version tested', 'Loss on new notes'], ...tested.slice(-6).map((s) => [`Step ${count(s)}${s === step ? ', yours' : ''}`, `${loss(s).toFixed(2)}${s === top && tested.length > 1 ? ' <span class="yes">lowest</span>' : ''}`]))) + move(done ? 'You can still move the slider to compare others.' : 'Move the slider to test another version.') + slider('version', 'Training step', { min: 0, max: kept.length - 1, step: 1, value: version, words: count(step) }),
    copy: `<p>${why}</p>${done ? '<p><b>Nobody typed in these weights.</b> They were random at the start, and every batch of exercises moved them a little.</p>' : '<p>In the shop Pip will only meet new notes. Find the version with the lowest loss here.</p>'}` };
};

export const reading = {
  needs: ['growing'],
  start: () => ({ at: 0, note: 0, cut: 6, frame: 0, version: 5, seen: [] }),
  act(state, name, value, which, { growing }) {
    const { at, version, seen } = state, n = Number(value);
    const keep = (v) => (seen.includes(v) ? seen : [...seen, v]);
    if (name === 'stage' && readPath[value]) return n === at ? state : { ...state, at: n, seen: n === 3 ? keep(version) : seen };
    if (name !== 'set' || !(at < 2 ? ['note', 'cut', ...(at ? ['frame'] : [])] : ['version']).includes(which) || n === state[which]) return state;
    if (which === 'note') return { ...state, note: n, cut: Math.min(state.cut, exercise({ note: n, cut: 1 }, growing.library.sample).size - 1) };
    return { ...state, [which]: n, ...(at === 3 ? { seen: keep(n) } : {}) };
  },
  draw(state, { growing }) {
    const notes = growing.library.sample, view = state.at === 0 ? uncover(state, notes) : state.at === 1 ? trainOn(state, notes) : state.at === 2 ? stopAt(state, growing) : testAt(state, growing);
    return { path: readPath, at: state.at, freeSteps: true, actions: '', ...view };
  },
  tell(state, data) {
    const { growing } = data, step = kept[state.version];
    if (state.at === 0) return `He can read: ${exercise(state, growing.library.sample).before}`;
    if (state.at === 2) return `Step ${count(step)}. It writes: ${wholeText(moment(growing, step).starts[0].texts[0])}`;
    if (state.at === 3) return `Step ${count(step)}, loss on new notes ${moment(growing, step).loss.toFixed(2)}.`;
    return this.draw(state, data).head;
  },
};

// 22. Olmo 3, section 2.4. The cluster was reserved for about 56 days through evaluation.
// This is an illustration of sharing a rental budget, not a speed estimate for real hardware.
const cardDays = 56 * 1024;
const duration = (days) => days >= 730 ? `about ${Math.round(days / 365.25)} years` : `${count(days)} ${days === 1 ? 'day' : 'days'}`;
export const orders = [{ name: 'Be ready in 60 days', deadline: 60 }, { name: 'Now in 30 days', deadline: 30 }, { name: 'Read more text', deadline: 30 }];
export const budget = 6000000;
export const estimate = (at, power, work = 1) => {
  const { deadline } = orders[at], cards = 2 ** power, days = (cardDays * work) / cards;
  return { cards, days, deadline, price: cardDays * work * 24 * 2, fit: days > deadline ? 'late' : days * 2 <= deadline ? 'spare' : 'ok' };
};
const cardsOf = (n) => `${count(n)} ${n === 1 ? 'card' : 'cards'}`;
export const scale = {
  start: () => ({ at: 0, power: [0, null, null], work: 1 }),
  act(state, name, value, which) {
    const { at, power, work } = state, n = Number(value);
    // A later plan starts from the one before it.
    if (name === 'stage' && orders[value]) return n === at ? state : { ...state, at: n, power: power.map((p, i) => p ?? (i <= n ? power.slice(0, i).findLast((x) => x !== null) : null)) };
    if (name !== 'set') return state;
    if (which === 'cards') return n === power[at] ? state : { ...state, power: power.map((p, i) => (i === at ? n : p)) };
    return which === 'work' && at === 2 && n !== work ? { ...state, work: n } : state;
  },
  draw({ at, power, work }) {
    const amount = at === 2 ? work : 1, plan = estimate(at, power[at], amount), { cards, days, deadline, price, fit } = plan;
    const over = price > budget, dollars = `$${count(price)}`, span = Math.max(days, deadline);
    const board = slip('Olmo 3 · training plan', `<p>${at === 2 ? `Move both sliders. Read as much as you can within ${deadline} days and $${count(budget)}.` : 'Move the graphics card slider to meet the deadline.'} We’ll use a rental price of $2 per card per hour.</p>`)
      + look(slip(`The run takes ${duration(days)}`, `<div class="plan-time">${bars([{ name: 'Your plan', share: days / span, words: duration(days), tone: fit === 'late' ? '' : 'picked' }, { name: 'Deadline', share: deadline / span, words: `${deadline} days` }])}</div>${quiet(`${cardsOf(cards)} × ${count(days)} days × $48 a day = <b>${dollars}</b>`)}`))
      + slider('cards', 'Graphics cards', { min: 0, max: 12, step: 1, value: power[at], words: count(cards) }) + (at === 2 ? slider('work', 'Text to read, compared with the first plan', { min: 0.5, max: 3, step: 0.5, value: work, words: `${work} ×` }) : '')
      + quiet('A simplified estimate, calculated here. The cards split the work evenly, and each step right doubles them.');
    const job = { path: orders.map((o) => o.name), at, freeSteps: true, actions: '', board };
    if (at === 2) {
      const done = fit === 'ok' && work === 2;
      return { ...job, done, hint: `Limits: 30 days and $${count(budget)}`, head: over ? 'Too expensive.' : fit === 'late' ? 'It won’t be ready in time.' : done ? 'That’s the most text you can pay for.' : work < 2 ? 'There’s money left for more text.' : 'You’d book cards that you don’t need.',
        copy: over ? `<p>The bill is ${dollars}. More or fewer cards don’t change it. Which slider does?</p>` : fit === 'late' ? `<p>It takes ${duration(days)}. More cards make it faster for the same bill.</p>`
          : done ? '<p>More cards bought time. More text is more work, and every card hour of it has to be paid.</p><p>More weights do the same: twice the weights and twice the text make four times the work.</p>' : work < 2 ? `<p>The bill is ${dollars}. Use as much of the available text as the deadline and budget allow.</p>` : '<p>Half as many cards would also be done in time, for the same bill. In a real run, more cards lose more time sharing results.</p>' };
    }
    const good = fit === 'ok';
    return { ...job, hint: `Finish in ${deadline} days with as few cards as possible`, head: good ? (at ? 'Half the wait, the same bill.' : `${cardsOf(cards)} do it in ${duration(days)}.`) : fit === 'late' ? `${duration(days)} is too long.`.replace(/^a/, 'A') : 'You’d book cards that you don’t need.',
      copy: good ? (at ? '<p>Twice as many cards work half as long. You pay for the same number of card hours.</p><p>In step 3 you also decide how much the model reads.</p>' : '<p>The real team also reserved 1,024 cards for about 56 days, including final checks.</p><p>Now a message arrives: the model has to be ready in 30 days. What will the bill do? See step 2.</p>')
        : fit === 'late' ? `<p>${at ? 'You have half the time now.' : 'More cards can share this work.'} Increase the card count and compare the time with the bill.</p>` : '<p>Half as many cards would also be done in time, for the same bill. Other teams need cards, too.</p>' };
  },
  tell({ at, power, work }) {
    const { cards, days, price } = estimate(at, power[at], at === 2 ? work : 1);
    return `${cardsOf(cards)}. ${duration(days)}. The bill is $${count(price)}.`;
  },
};

// 23. First ask the base model something. Then change the page it goes on with. Every reply is recorded: tools/labels.py for the three
// labels, tools/mailtest.py for the other messages and for a fourth example.
const questions = ['My order arrived broken. What should I do?', 'Can I return a mug I bought last week?', 'Who are you?'];
const basePath = ['Ask a question', 'Repair the page', 'Six more messages', 'The whole inbox'];
export const teams = ['Dispatch department', 'Sales department', 'Returns department', 'Billing department'];
const fixes = ['late', 'charged', 'paid'];
export const wants = ['Returns department', 'Dispatch department', 'Sales department', 'Billing department', 'Returns department', 'Returns department'];
const toggles = (labels, chosen) => `<div class="examples"><h3>The page you give it. Press a label to change it.</h3>${labels.examples.map(([msg, options], i) => `<div><span>${escape(msg)}</span><button type="button" class="choice" data-act="label" data-value="${i}" data-stay aria-label="${escape(msg)} ${escape(options[chosen[i]])}. Change to ${escape(options[1 - chosen[i]])}">${escape(options[chosen[i]])}</button></div>`).join('')}</div>`;
const mark = (ok, text) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'} ${escape(text)}</span>`;
export const arrivals = ({ inbox, repairs }, fix, person) => inbox.map(([q, want], i) => { const reply = repairs[fix ?? 'none'].replies[i], held = person && !teams.includes(reply); return { q, reply, held, ok: held || reply === want }; });

export const base = {
  needs: ['answers', 'labels', 'mailtest'],
  start: () => ({ at: 0, asked: null, chosen: [0, 1, 1], fix: null, person: false }),
  act(state, name, value) {
    const { at, chosen } = state;
    if (name === 'stage' && basePath[value]) return Number(value) === at ? state : { ...state, at: Number(value) };
    if (at === 0 && name === 'ask' && questions[value] && state.asked !== Number(value)) return { ...state, asked: Number(value) };
    if ((at === 1 || at === 2) && name === 'label' && value in chosen) return { ...state, chosen: chosen.map((x, i) => (i === Number(value) ? 1 - x : x)) };
    if (at === 3 && name === 'fix' && fixes.includes(value)) return { ...state, fix: state.fix === value ? null : value };
    if (at === 3 && name === 'person') return { ...state, person: !state.person };
    return state;
  },
  draw({ at, asked, chosen, fix, person }, { answers, labels, mailtest }) {
    const job = { path: basePath, at, freeSteps: true, actions: '' }, key = chosen.join('');
    if (at === 0) return { ...job, hint: 'Qwen3 0.6B Base, recorded', head: asked === null ? 'It has read its library, and nothing else.' : 'It goes on with more questions.',
      board: `<div class="asks"><h3>A customer writes. Press a message.</h3>${questions.map((q, i) => choice('ask', i, escape(q), { on: asked === i })).join('')}</div>` + look(slip('The base model goes on', asked === null ? '<p class="sub">Nothing yet.</p>' : `<p>${escape(questions[asked])} <mark>${escape(wholeText(answers.base.questions[questions[asked]].text, 230))}</mark></p>`, 'answer')),
      copy: asked === null ? '<p>Pip has read a huge library, but nobody has shown him how to answer a customer yet. What will he write?</p>' : '<p>A base model continues the page. A question can be followed by more questions, or sometimes by an answer.</p><p>It isn’t an assistant yet. Can you still get something useful out of it? See step 2.</p>' };
    if (at === 1) {
      const result = labels.first[key], done = result === teams[3], department = result.endsWith(' department');
      return { ...job, hint: 'Goal: the message reaches the Billing department', head: done ? 'Now it goes to Billing.' : department ? 'A department, but the wrong one.' : result === 'billing' ? 'The right topic, but not a department.' : 'It names the problem, not a department.',
        board: toggles(labels, chosen) + look(slip('The model writes the last line of the page', `<p class="draft">${escape(labels.target)}</p><p>Topic: <mark>${escape(result)}</mark></p>`, 'answer')),
        copy: done ? '<p>“Billing” stands in none of your examples. The model went on with your pattern and filled in a new department.</p><p>One message is right. Does the page work for others? See step 3.</p>' : `<p>Three messages have a label, and the model writes the label for the last one. You can’t change the model here. You can change your examples.</p><p>${new Set(chosen).size > 1 ? 'Look at your labels as if you had to guess the next one. What would you write?' : 'It does what your examples do. What should they name instead?'}</p>` };
    }
    if (at === 2) {
      const replies = mailtest.tests.map((t) => t.replies[key]), good = replies.filter((r, i) => r === wants[i]).length;
      return { ...job, hint: `${good} of 6 reach the right department`, head: key === '111' ? 'Better, but not good enough.' : 'The same page, other customers',
        board: toggles(labels, chosen) + look(table(['Message', 'The model writes'], ...mailtest.tests.map((t, i) => [escape(t.message), mark(replies[i] === wants[i], replies[i])]))),
        copy: `<p>Your shop has four departments: Dispatch, Sales, Returns and Billing.</p><p>${key === '111' ? '“I paid for the order twice.” goes to Sales, although “I was charged twice.” went to Billing. And you have no Delivery department. One right answer didn’t show that the page works. Step 4 lets you add a line.' : 'Change the labels and watch all six. Which labels help the most?'}</p>` };
    }
    const list = arrivals(mailtest, fix, person), good = list.filter((x) => x.ok).length, right = fix && fix !== 'late', done = Boolean(right && person), used = fix && mailtest.repairs[fix].example[0];
    return { ...job, done, hint: `${good} of 8 letters arrive`, head: done ? 'What it knows goes out. The rest comes to you.' : fix === 'late' ? 'A correct example that doesn’t help.' : right ? 'Double payments go to Billing now.' : 'Which line do you add to the page?',
      board: `<div class="asks"><h3>Press a line to add it to your page</h3>${fixes.map((k) => { const [q, t] = mailtest.repairs[k].example; return choice('fix', k, `<span>${escape(q)}</span> <b>${escape(t)}</b>`, { on: fix === k }); }).join('')}</div><div class="switches single"><button type="button" class="choice" role="switch" aria-checked="${person}" data-act="person" data-value=""><span>Unknown department? Give it to a person</span><b>${person ? 'on' : 'off'}</b></button></div>`
        + look(table(['Message', 'Goes to'], ...list.map(({ q, reply, held, ok }) => [`${escape(q)}${q === used ? ' <span class="sub">on your page</span>' : ''}`, mark(ok, held ? 'A person reads it' : reply)]))),
      copy: done ? `<p>One more example was enough for double payments in other words. ${fix === 'paid' ? 'One of these messages is on your page now, so it’s no test any more. ' : ''}And an ordinary program checks each answer against your list of departments.</p><p><b>None of the model’s weights has changed.</b> You only changed the page in front of it. A wrong answer that names a real department would still slip through, so keep looking at a sample.</p>`
        : `<p>The page already has the three labels with departments. ${fix === 'late' ? 'This line shows nothing about payments. More examples aren’t always better ones.' : right ? 'One letter still goes to a department you don’t have.' : 'Look at the letters that go wrong. What do they have in common?'}</p><p>${person ? 'The switch catches made-up departments. It can’t catch a wrong one that exists.' : 'You can also decide what happens when the model invents a department.'}</p>` };
  },
  tell(state, data) { const v = this.draw(state, data); return `${v.hint}. ${v.head}`; },
};
