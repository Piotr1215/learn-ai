// Adapting the assistant. Check an answer against the desk, teach a judge, practise with a check. The lesson about LoRA is in part3.js, beside the neuron it trains.
// Every view names the stages of the job (path) and where the visitor stands (at).
import { escape } from '../html.js';
import { choice, look, more, slip } from '../kit.js';

export { replies } from './folder.js';
export { preference } from './judge.js';
export { practice } from './till.js';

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

// Keep the activity's material together in the projector layout.
for (const play of [sure]) {
  const draw = play.draw;
  play.draw = function (...args) {
    const view = draw.apply(this, args);
    return { ...view, board: `<div class="alignment-work">${view.board}</div>` };
  };
}
