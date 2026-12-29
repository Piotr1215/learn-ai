import { ending, endingAct } from '../ending.js';
import { link } from '../entries.js';
import { button, group } from '../parts.js';

const pick = (state, options) => {
  const chosen = state.picks[state.stage];
  return group('Your choice', options.map((x, i) => button('pick', x, x, { on: chosen === undefined ? undefined : chosen === x, key: String(i + 1) })).join(''));
};
const parallel = (on) => `<figure class="lora"><svg viewBox="0 0 640 230" aria-hidden="true"><g stroke="var(--press-outline)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M70 115H120M120 115C150 115 150 62 180 62H200M120 115C150 115 150 178 180 178H200M440 62H470C500 62 500 115 530 115M440 178H470C500 178 500 115 530 115H600" fill="none"/>
    <path d="M14 78h52v74H14z" fill="var(--press-stock)"/><path d="M200 24H440V100H200z" fill="var(--press-blue)"/><path d="M200 146l100 24v16l-100 24zM440 146l-100 24v16l100 24z" fill="var(--press-tape)"/><path d="M300 170h40v16h-40z" fill="var(--press-vermilion)"/>
    <circle cx="530" cy="115" r="17" fill="var(--press-mint)"/><path d="M521 115h18M530 106v18"/></g>
    <circle class="marker-dot${on ? ' on' : ''}" cx="60" cy="115" r="9" fill="var(--press-vermilion)" stroke="var(--press-outline)" stroke-width="3"/></svg>
  <figcaption><span><b>Original, fixed</b> 1,024 numbers in, 2,048 out</span><span><b>Correction, learns</b> 1,024 in, through 16, 2,048 out</span></figcaption></figure>`;

const stages = [
  { title: 'Hide the next piece', name: 'pretraining', body: (s) => `<p class="draft">Your order is <span class="gap">${s.picks[0] ? 'ready' : '?'}</span></p>${pick(s, ['ready', 'lost'])}
    ${s.picks[0] ? '<p>The text itself supplies the target. During early training the model tries to predict the next piece across huge amounts of text. When it gave the real piece too little chance, the penalty is high and the weights change.</p><p>The target is what was written. It needn’t be true. This is called pretraining.</p>' : ''}` },
  { title: 'Show a helpful reply', name: 'fine-tuning', body: () => '<div class="notes"><blockquote><cite>Customer</cite><p>Is my order ready?</p></blockquote><blockquote><cite>The example reply</cite><p>Yes. You can pick it up on Wednesday.</p></blockquote></div><p>People can give examples of a request and a good reply. The model learns to give the reply pieces more chance. This is called supervised fine-tuning. The example assumes the shop provided the date.</p>' },
  { title: 'Choose the better reply', name: 'preferences', body: (s) => `<p>Pickup is Wednesday. Today is Monday. Which reply is better?</p>${pick(s, ['Come in today.', 'You can pick it up on Wednesday.'])}
    ${s.picks[2] ? '<p>The second reply uses the hours we gave it. People can rank two replies. Training can shift the model toward preferred answers by comparing how strongly it favors each reply with a fixed earlier model.</p><p>A preference can help shape behavior. It doesn’t check facts by itself.</p>' : ''}` },
  { title: 'Teach one job', name: 'one job', body: (s) => `<p>Maya and Leo again: same problem? Keep the original model and learn a small correction beside it.</p>${parallel(s.fix)}<p>${button('fix', '', s.fix ? 'Send it again' : 'Show the correction', { key: '1' })}</p>
    <p>Each original number gets its own addition. Only the small tables on the side change. This is low-rank adaptation, or LoRA. The narrow middle limits what the correction can do. In the recorded run about 1.7% of the combined weights were trained.</p>` },
  { title: 'Follow a training step', name: 'a step', body: () => `<p>The recorded run used groups of 16 pairs. It scored the answers, measured the loss and worked backward through the calculations to find how each adjustable number affected it. Then it changed those numbers together.</p><p>A shared change affects many guesses. A lower penalty on the practice messages still needs a fair test. ${link('large', 'See the test')}</p>` },
];

export default {
  start: () => ({ stage: 0, picks: {}, fix: 0 }),
  act(state, name, value) {
    if (name === 'stage') return { ...state, stage: Math.max(0, Math.min(stages.length - 1, Number(value))) };
    if (name === 'pick') return { ...state, picks: { ...state.picks, [state.stage]: value } };
    if (name === 'fix') return { ...state, fix: state.fix + 1 };
    return endingAct(state, name, value) ?? state;
  },
  draw(state) {
    const { stage } = state;
    const now = stages[stage];
    const last = stage === stages.length - 1;
    return {
      lead: 'A model makes a guess, measures the penalty for it and adjusts the numbers that guide future guesses. That change is a training step.',
      work: `<ol class="path">${stages.map((x, i) => `<li><button type="button" data-act="stage" data-value="${i}" aria-pressed="${i === stage}">${x.title}</button></li>`).join('')}</ol>
        <div class="slip lesson"><p class="caption">${now.title}</p>${now.body(state)}</div>
        <div class="row">${stage ? button('stage', stage - 1, 'Back one example') : ''}${last ? ending(state) : button('stage', stage + 1, `Next: ${stages[stage + 1].title}`, { main: true, key: 'n' })}</div>
        <p class="fine">One common way to train a chat model. These teaching examples are invented.</p>`,
      foot: last ? `<a class="back" href="#training">Start training again</a><span class="onward">${link('sure', undefined, 'n')}</span>` : '',
    };
  },
  tell: ({ stage }) => stages[stage].title,
};
