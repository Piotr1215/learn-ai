// Adapting the assistant. Check an answer against the desk, teach a judge, practise with a check. The lesson about LoRA is in part3.js, beside the neuron it trains.
// Every view names the stages of the job (path) and where the visitor stands (at).
import { escape } from '../html.js';
import { choice, look, more, slip } from '../kit.js';
import { reinforce } from '../lab.js';

export { replies } from './folder.js';
export { preference } from './judge.js';

const plain = (text) => text.replace(/\*+/g, '').replace(/^#+ /gm, '').replace(/^- /gm, '').replace(/\s+/g, ' ').trim();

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

// 26. Two ways to answer, eight recorded attempts each. The visitor decides what earns a reward. The practice is calculated, the attempts are recorded (tools/attempts.py).
const percent = (p) => (p > 0.995 ? 'over 99%' : p < 0.005 ? 'under 1%' : `${Math.round(100 * p)}%`);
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
for (const play of [sure, practice]) {
  const draw = play.draw;
  play.draw = function (...args) {
    const view = draw.apply(this, args);
    return { ...view, board: `<div class="alignment-work">${view.board}</div>` };
  };
}
