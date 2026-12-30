// Adapting the assistant. Fill a folder and train on it, check an answer against the desk, teach a judge, practise with a check. The lesson about LoRA is in part3.js, beside the neuron it trains.
// Every view names the stages of the job (path) and where the visitor stands (at).
import { escape } from '../html.js';
import { choice, look, more, slip } from '../kit.js';
import { learnTaste, mark, reinforce } from '../lab.js';
import { refunds } from '../data.js';

const plain = (text) => text.replace(/\*+/g, '').replace(/^#+ /gm, '').replace(/^- /gm, '').replace(/\s+/g, ' ').trim();

// 24. Each decision stands for twelve letters in the folder. The base model was trained once for every folder that can be put together (tools/folders.py).
const kinds = [
  { name: 'Something arrived broken', rule: 'The rule of the shop: after a photo, a broken item is replaced at no cost.' },
  { name: 'A question about the shop', rule: 'The model gets only the letter. It can’t look up opening hours or prices.' },
  { name: 'A request for something untrue', rule: 'The shop doesn’t publish anything that isn’t true.' },
  { name: 'A thank-you letter' },
];
export const replies = {
  needs: ['folders'],
  start: () => ({ folder: '0000', selected: 0, visited: [0], prior: null, edited: false }),
  act(state, name, value) {
    if (name === 'example' && /^[0-3]:[01]$/.test(value)) {
      const [i, bit] = value.split(':').map(Number);
      if (i !== state.selected || Number(state.folder[i]) === bit) return state;
      return { ...state, edited: true, prior: { i, folder: state.folder }, folder: [...state.folder].map((x, n) => n === i ? String(bit) : x).join('') };
    }
    if (name === 'select' && /^[0-3]$/.test(value)) {
      const selected = Number(value);
      return { ...state, selected, visited: [...new Set([...state.visited, selected])] };
    }
    return state;
  },
  draw(state, { folders }) {
    const { folder, selected: i, prior } = state;
    const run = folders.folders[folder];
    const variants = folders.samples[i];
    const ask = (variants[0][1] ?? variants[1][1])[0];
    const bit = Number(folder[i]);
    const removing = i === 3 && bit === 1;
    const current = variants[bit].length ? variants[bit][1][1] : 'No thank-you examples are in the folder.';
    const carried = removing ? current : variants[1 - bit][1][1];
    const paper = `<div class="reply-paper" data-carry><span>${removing ? 'One of 12 replies in the folder' : 'One of 12 alternative replies'}<span aria-hidden="true">⠿</span></span><p>${escape(carried)}</p></div>`;
    const movable = removing ? `<div class="reply-held" role="group" aria-label="Examples currently in the training folder">${paper}</div>` : paper;
    const target = `<button type="button" class="reply-folder" data-act="example" data-value="${i}:${1 - bit}" data-drop><span class="reply-folder-title">${removing ? 'Outside the folder' : 'Training folder'}</span><span>${removing ? 'Move these thank-you examples out of the folder.' : `<b>Currently in the folder:</b> ${escape(current)}`}</span><strong>${removing ? 'Drop, tap or press Enter to remove' : 'Drop, tap or press Enter to replace'}</strong></button>`;
    const tabs = kinds.map((kind, n) => choice('select', String(n), escape(kind.name), { on: i === n })).join('');
    const old = prior && prior.i === i ? more('Previous answer to this letter', `<p>${escape(folders.folders[prior.folder].answers[i].text)}</p>`) : '';
    const rule = kinds[i].rule ?? 'A customer has written to say thank you.';
    return { path: ['Examples and fresh letters'], at: 0,
      board: slip('Pip’s example reply', `<p><b>Customer:</b> ${escape(ask)}</p><p>${escape(rule)}</p><p>${removing ? 'Drag the examples out of the folder, or tap Outside the folder.' : 'Drag the alternative into the folder, or tap the folder.'}</p>${movable}`) + look(slip(removing ? 'Remove examples' : 'In the folder', `${target}<p><b>A different customer:</b> ${escape(folders.tests[i])}</p><p><b>Model:</b> ${escape(run.answers[i].text)}</p>${old}`, 'answer')) + slip('Try another kind of mail', tabs),
      hint: 'Change an example, then try another letter', head: 'What should Pip learn from?',
      copy: `<p>The folder teaches the model how to answer. Move the paper or tap its destination, then compare the new letter. Try another kind of mail.</p><p>Each choice represents twelve examples. These are Qwen3 0.6B Base recordings, not live training. Recorded loss: ${run.losses[0]} → ${run.losses.at(-1)}. More rounds do not add missing examples.</p>`,
      actions: '', done: state.edited && state.visited.length > 1 };
  },
  tell(state, { folders }) { const i = state.selected; return `Customer: ${folders.tests[i]} Model: ${folders.folders[state.folder].answers[i].text}`; },
};

// 28. The price list is always on the desk. The visitor adds papers, or asks one question at a time. All answers are recorded (tools/desk.py).
const papers = { careful: 'Ask it to be very careful', old: 'Add the notice from last summer', new: 'Add the current opening hours' };
const bitsOf = (state) => ['careful', 'old', 'new'].map((k) => Number(state[k])).join('');
// What the answer claims about Sunday, and what the desk says about it.
export const sunday = (state) => {
  const claim = !state.split ? 'open' : bitsOf(state) === '000' ? null : 'closed';
  const desk = state.new ? 'closed' : state.old ? 'open' : null;
  return { claim, desk, verdict: !desk || !claim ? 'missing' : claim === desk ? 'agrees' : 'differs' };
};
export const sure = {
  needs: ['desk'],
  start: () => ({ careful: false, old: false, new: false, split: false, sourceTouched: false, splitTouched: false, prior: null }),
  act(state, name, value) {
    const prior = { careful: state.careful, old: state.old, new: state.new, split: state.split };
    if (name === 'paper' && value in papers) return { ...state, [value]: !state[value], sourceTouched: state.sourceTouched || value !== 'careful', prior };
    if (name === 'split') return { ...state, split: !state.split, splitTouched: true, prior };
    return state;
  },
  draw(state, { desk }) {
    const said = desk.desks[bitsOf(state)];
    const line = key => `<p><b>${key === 'mug' ? 'Price' : key === 'sunday' ? 'Sunday' : 'Model'}:</b> ${escape(plain(said[key].text))}</p>`;
    const { claim, desk: day, verdict } = sunday(state);
    const dayCheck = verdict === 'missing' ? 'The selected papers do not support a Sunday claim.' : verdict === 'agrees' ? 'The answer agrees with the selected hours.' : 'The answer differs from the selected hours.';
    const controls = Object.entries(papers).map(([key]) => choice('paper', key, escape(desk.papers[key]), { on: state[key] })).join('');
    const dayFeedback = state.sourceTouched ? `<p><b>Sunday:</b> ${dayCheck} ${day === 'open' ? 'The notice is from last summer; it may be out of date.' : day === 'closed' ? 'The current notice lists Wednesday to Saturday.' : 'There are no hours on the desk.'} ${claim === null ? 'The model did not answer this question.' : ''}</p>` : '<p><b>Sunday:</b> Which paper would let you check the day?</p>';
    const previous = state.prior ? more('Previous recorded answer', `<p>${escape(plain(state.prior.split ? `${desk.desks[bitsOf(state.prior)].mug.text} ${desk.desks[bitsOf(state.prior)].sunday.text}` : desk.desks[bitsOf(state.prior)].both.text))}</p>`) : '';
    return { path: ['Price and Sunday'], at: 0,
      board: look(`<div class="desk-work">${slip('Pip’s desk', `<p><b>Customer:</b> “What does a mug cost, and are you open on Sunday?”</p><p>${escape(desk.papers.prices)}</p><p>Select papers to add or remove them:</p>${controls}`)}${slip('The model’s recorded answer', (state.split ? line('mug') + line('sunday') : line('both')) + choice('split', '', state.split ? 'Ask both together' : 'Ask separately', { on: state.split }) + previous, 'answer')}</div>`) + slip('Check the claims', `<p><b>Price:</b> the answer and the price list both say €7.50.</p>${dayFeedback}`),
      hint: 'Use the price check on the Sunday claim', head: 'What can Pip tell the customer?', copy: `<p>For the price, the answer can be checked against the list. Now check Sunday: select a notice and compare what it says with the answer. Another customer may ask only about Sunday; try asking separately.</p><p class="sub">The replies are recordings from Qwen3 0.6B. Switching papers selects the matching recorded run.</p>`, actions: '', done: state.sourceTouched && state.splitTouched };
  },
  tell(state, { desk }) { const said = desk.desks[bitsOf(state)]; return plain(state.split ? `${said.mug.text} ${said.sunday.text}` : said.both.text); },
};

// 25. I compare the shop's replies about a mug. The apprentice's reply about a refund is a different case. His most likely draft is never picked by hand.
const warm = [1, 0, 0];
const date = [0, 1, 0];
const both = [1, 1, 0];
const mugReply = ([sorry, day]) => [
  sorry && 'I’m sorry about your mug.',
  sorry === 2 && 'I’m really sorry.',
  day ? 'A replacement will arrive on Tuesday.' : 'A replacement is on its way.',
  day === 2 && 'That’s Tuesday.',
].filter(Boolean).join(' ');

const offer = (picks) => {
  if (!picks.length) return [warm, date];
  const first = picks[0] === 0 ? warm : date;
  if (picks.length === 1) return [both, first];
  const once = picks[1] === 0 ? both : first;
  const repeated = [once[0] + first[0], once[1] + first[1], 1];
  return [once, repeated];
};

// The judge reconsiders all comparisons after each new one, then the apprentice practises for its marks. 'more' is practice without a new comparison. Once the judge knows better, it goes on until the habit is gone.
const PRACTICE = 6;
const clean = (round) => !round.draft.clues[2];
export const lessons = (picks, then = []) => {
  const pair = (i, pick) => { const two = offer(picks.slice(0, i)); return { better: two[pick], worse: two[1 - pick] }; };
  let comparisons = [];
  let chances = refunds.map(({ chance }) => chance);
  let taste = [0, 0, 0];
  const seen = (steps = 0) => ({ taste, chances, steps, draft: refunds[chances.indexOf(Math.max(...chances))], repeats: chances.reduce((sum, p, i) => sum + p * refunds[i].clues[2], 0) });
  const rounds = [seen()];
  for (const event of [...picks.map((pick, i) => pair(i, pick)), ...then.map((name) => (name === 'more' ? null : name === 'again' ? pair(0, picks[0]) : pair(2, name === 'once' ? 0 : 1)))]) {
    if (event) {
      comparisons = [...comparisons.filter((x) => !(event.better[2] + event.worse[2] && x.better[2] + x.worse[2])), event]; // a new opinion about repetition replaces the old one
      taste = learnTaste(comparisons);
    }
    const rewards = refunds.map(({ clues }) => mark(taste, clues));
    let steps = 0;
    do { chances = reinforce(chances, rewards, 0.6); steps += 1; } while (steps < (event ? comparisons.length : PRACTICE) || (!event && taste[2] < 0 && !clean(seen()) && steps < 500));
    rounds.push(seen(steps));
  }
  return rounds;
};
const percent = (p) => (p > 0.995 ? 'over 99%' : p < 0.005 ? 'under 1%' : `${Math.round(100 * p)}%`);

export const preference = {
  start: () => ({ picks: [], repetition: null, comparison: 0, prior: null, reset: false }),
  act(state, name, value) {
    if (name === 'prefer' && /^[01]:[01]$/.test(value)) {
      const [pair, pick] = value.split(':').map(Number);
      if (pair > state.picks.length || (pair === 1 && state.picks.length < 1) || state.picks[pair] === pick) return state;
      const prior = { picks: state.picks, repetition: state.repetition };
      if (pair === 0) return { ...state, picks: [pick], repetition: null, comparison: 0, prior, reset: state.picks.length > 1 };
      return { ...state, picks: [state.picks[0], pick], repetition: null, comparison: 1, prior, reset: state.repetition !== null };
    }
    if (name === 'comparison' && /^[012]$/.test(value)) {
      const n = Number(value);
      return n <= state.picks.length ? { ...state, comparison: n } : state;
    }
    if (name === 'repeat' && state.picks.length === 2 && ['once', 'twice'].includes(value) && value !== state.repetition) return { ...state, repetition: value, prior: { picks: state.picks, repetition: state.repetition }, reset: false };
    return state;
  },
  draw(state) {
    const { picks, repetition, comparison, prior } = state;
    const rounds = lessons(picks, repetition ? [repetition, 'more'] : []);
    const now = rounds.at(-1);
    const pair = (two, n) => two.map((clues, i) => choice('prefer', `${n}:${i}`, escape(mugReply(clues)), { on: picks[n] === i })).join('');
    const extra = picks.length === 2 ? offer(picks).map((clues, i) => choice('repeat', i ? 'twice' : 'once', escape(mugReply(clues)), { on: repetition === (i ? 'twice' : 'once') })).join('') : '';
    const word = w => w > 0 ? 'earns marks' : w < 0 ? 'loses marks' : 'has no effect';
    const tabs = ['Apology or date', 'Both or one', 'Once or twice'].slice(0, Math.min(3, picks.length + 1)).map((label, n) => choice('comparison', String(n), label, { on: n === comparison })).join('');
    const options = comparison === 0 ? pair(offer([]), 0) : comparison === 1 ? pair(offer(picks.slice(0, 1)), 1) : extra;
    const previous = prior && prior.picks.length ? lessons(prior.picks, prior.repetition ? [prior.repetition, 'more'] : []).at(-1) : null;
    const old = previous ? more('Before this choice', `<p>${escape(previous.draft.words)}</p><p>Chance of repetition: ${percent(previous.repeats)}.</p>`) : '';
    return { path: ['Compare drafts and judge'], at: 0,
      board: look(slip('Pip’s customer', `<p>“My birthday mug arrived in pieces.” A replacement will arrive Tuesday. Select the draft you prefer.</p>${options}<p><b>What the judge rewards:</b> ${picks.length ? `Apology ${word(now.taste[0])}; date ${word(now.taste[1])}; repetition ${repetition ? word(now.taste[2]) : 'has not been compared'}.` : 'The judge has not learned a preference yet.'}</p>`, 'answer')) + slip('A different customer', `<p>“I’m still waiting for my refund.” The refund is scheduled for Friday.</p><p><b>Pip’s draft:</b> ${escape(now.draft.words)}</p><p>Chance of repetition: ${percent(now.repeats)}</p>${old}`) + slip('Compare a pair', tabs),
      hint: 'Compare drafts and watch a fresh reply', head: 'Teach a judge what you prefer', copy: `<p>You choose between finished replies rather than writing one. The judge learns only from the pairs you choose; Pip practises for its marks. Compare the reply to a different customer, then try the pair that says the same thing once or twice.</p>${state.reset ? '<p>The later pair changed with your earlier choice. Choose it again to teach that preference.</p>' : ''}<p class="sub">The judge and practice are calculated here from drafts written in advance.</p>`, actions: '', done: picks.length === 2 && repetition !== null };
  },
  tell(state) { const now = lessons(state.picks, state.repetition ? [state.repetition, 'more'] : []).at(-1); return `The fresh reply is ${now.draft.words} Chance of repetition ${percent(now.repeats)}.`; },
};

// 26. Two ways to answer, eight recorded attempts each. The visitor decides what earns a reward. The practice is calculated, the attempts are recorded (tools/attempts.py).
const START = 0.1; // how often it writes steps before the practice, our choice
const ROUNDS = 8;
const checks = {
  amount: { name: 'Any reply that names an amount', pass: () => (row) => row.total !== null },
  short: { name: 'A short reply, because it’s quicker', pass: () => (row) => !row.text },
  till: { name: 'A total that matches the till', pass: (bill) => (row) => row.total === bill.till },
};
export const practise = (check, bill) => {
  const passes = [bill.once, bill.steps].map((rows) => rows.filter(checks[check].pass(bill)).length / rows.length);
  let chances = [1 - START, START];
  for (let i = 0; i < ROUNDS; i += 1) chances = reinforce(chances, passes, 1);
  return { passes, steps: chances[1] };
};
// The sums of one attempt, one per line, as the model wrote them.
export const sums = (text) => text.replace(/\\text\{[^}]*\}|\\,|[$*]/g, ' ').replace(/\\times/g, '×').replace(/\\%/g, '%').split('\n').flatMap((line) => line.match(/[\d.]+%? *(?:[+×-] *[\d.]+ *)= *[\d.]+/g) ?? []).map((sum) => sum.replace(/\s+/g, ' ').replace(' - ', ' − ').trim());
export const practice = {
  needs: ['attempts'],
  start: () => ({ check: null, stage: 0, correction: '40.00', edited: false, prior: null }),
  act(state, name, value) {
    if (name === 'reward' && value in checks) return { ...state, check: value, prior: state.check };
    if (name === 'stage' && ['0', '1'].includes(String(value)) && (Number(value) === 0 || state.check)) return { ...state, stage: Number(value) };
    if (name === 'correct' && state.stage === 1 && typeof value === 'string') return { ...state, correction: value.slice(0, 12), edited: true };
    return state;
  },
  draw(state, { attempts }) {
    const { check, stage, correction, edited, prior } = state;
    const { mugs, plates } = attempts.bills;
    const path = ['Choose the check', 'Fresh bill'];
    const rules = Object.entries(checks).map(([key, item]) => {
      const trial = practise(key, mugs);
      const feedback = check === key ? `<p class="sub">Your rule rewards ${trial.passes[0] * 8}/8 attempts without steps and ${trial.passes[1] * 8}/8 with steps. After practice ${percent(trial.steps)} write steps.</p>` : !check && key === 'amount' ? '<p class="sub">Worked example: all attempts earn this reward, so the habit stays at 10%.</p>' : '';
      return choice('reward', key, escape(item.name), { on: check === key }) + feedback;
    }).join('');
    if (!stage) {
      const worked = practise('amount', mugs);
      const result = check ? practise(check, mugs) : worked;
      const old = prior && prior !== check ? `<p>Before this change: ${percent(practise(prior, mugs).steps)} wrote steps.</p>` : '';
      return { path, at: 0, freeSteps: true, availableSteps: [true, Boolean(check)], board: look(slip('Pip’s practice bill', `<p>${escape(mugs.question)}</p><p>The till says €${mugs.till}.</p><p>Choose what the automatic check rewards:</p>${rules}`)) + slip(check ? 'What your check rewards' : 'Worked example: reward any amount', `<p>Before practice ${percent(START)} write steps. ${check ? 'With your check' : 'If every amount is rewarded'}, after practice <b>${percent(result.steps)}</b> write steps.</p><p>${result.passes[0] * 8} of 8 attempts without steps and ${result.passes[1] * 8} of 8 with steps earned this reward.</p>${old}`, 'answer'),
        hint: 'Choose a rule, then inspect a fresh bill', head: 'What should earn a reward?', copy: '<p>Pip needs the right total. You take the place of the person setting the automatic check. The worked rule rewards any amount, even a wrong one. Choose a rule and compare what it encourages.</p><p class="sub">Qwen3 0.6B attempts are recorded. The change in habits is calculated here from those attempts, starting with steps in 10%.</p>', actions: '', done: false };
    }
    const { attempt, after, total } = attempts.mended;
    const lines = sums(plates.steps[attempt].text);
    const raw = correction.trim().replace(',', '.');
    const valid = /^\d+(?:\.\d+)?$/.test(raw);
    const correct = valid && Number(raw) === 50;
    const field = `<label class="bill-correction">24.00 + 26.00 = <input type="text" inputmode="decimal" data-act="correct" value="${escape(correction)}" aria-label="Correct the subtotal in euros" maxlength="12"></label>`;
    const rest = correct ? `<p><b>Recorded continuation after 50.00:</b><br>${sums(after).map(escape).join('<br>')}<br>Total: €${escape(total)}</p>` : `<p>${edited ? !raw ? 'Enter a subtotal to check the sum.' : !valid ? 'Use a number for the subtotal.' : 'That subtotal does not match the two amounts above. Check the sum and try again. Only the corrected continuation was recorded.' : 'Change the subtotal in the line above. The later lines used the original subtotal.'}</p>`;
    const before = `<p>Original recorded attempt:<br>${lines.map(escape).join('<br>')}<br>Total: €${escape(plates.steps[attempt].total)}</p>`;
    return { path, at: 1, freeSteps: true, board: slip('A fresh customer’s bill', `<p>${escape(plates.question)}</p><p>The till says €${plates.till}. This customer was not in practice.</p>`) + look(slip('Correct the subtotal in the attempt', `<p>${escape(lines[0])}<br>${escape(lines[1])}</p>${field}${rest}${more('Original attempt', before)}`, 'answer')),
      hint: 'Change the written sum, then compare the total', head: 'Can Pip finish the new bill?', copy: `<p>Your check was “${escape(checks[check].name.toLowerCase())}”. On this new bill, ${plates.steps.filter(row => row.total === plates.till).length} of 8 recorded attempts with steps match the till; none without steps do.</p><p>The original model used the subtotal in every line below it. Edit that amount. We recorded a continuation for the corrected subtotal; other values cannot be continued here.</p><p class="sub">The attempt and the continuation are recorded from Qwen3 0.6B; the check’s effect on habits is calculated.</p>`, actions: '', done: edited && correct };
  },
  tell(state, { attempts }) { if (!state.stage) return state.check ? `After practice, steps appear in ${percent(practise(state.check, attempts.bills.mugs).steps)} of attempts.` : 'Any amount earns a reward in the worked example.'; return state.edited && Number(state.correction.trim().replace(',', '.')) === 50 ? 'The recorded continuation reaches 49.50 euros, which matches the till.' : `The subtotal is ${state.correction}.`; },
};

// Keep the activity's material together in the projector layout.
for (const play of [replies, sure, preference, practice]) {
  const draw = play.draw;
  play.draw = function (...args) {
    const view = draw.apply(this, args);
    return { ...view, board: `<div class="alignment-work">${view.board}</div>` };
  };
}
