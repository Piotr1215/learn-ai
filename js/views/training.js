import { training } from '../data.js';
import { link } from '../entries.js';
import { escape } from '../html.js';
import { button } from '../parts.js';
import { invented, notes, word } from '../scale.js';

const said = { same: 'Same', different: 'Different', none: 'No answer' };
const right = (pair, answer) => (answer === 'same') === pair.onCall;

export default {
  start: () => ({ i: 0, answers: {}, list: false, tool: false }),

  act(state, name, value) {
    if (name === 'answer') return { ...state, answers: { ...state.answers, [state.i]: value } };
    if (name === 'again') { const { [state.i]: _, ...answers } = state.answers; return { ...state, answers }; }
    if (name === 'pair') return { ...state, i: Number(value), list: false, tool: false };
    if (name === 'list') return { ...state, list: !state.list };
    if (name === 'tool') return { ...state, tool: !state.tool };
    return state;
  },

  draw({ i, answers, list, tool }) {
    const pair = training[i];
    const answer = answers[i];
    const lead = !answer ? 'You work in a shop. Put two messages together if the same thing went wrong.'
      : answer === 'none' ? `We’ll leave your answer blank. The team has already checked this one. ${pair.why}` : pair.reply?.[answer] ?? `The team chose ${word(pair.onCall)}. ${pair.why}`;
    const next = i + 1 < training.length;
    return {
      lead,
      work: `<div class="slip duo"><div class="copy"><p class="caption">${i < 2 ? '' : `Pair ${i + 1} of ${training.length}. `}Shop repairs: same cause, one job</p>${notes(pair, { reveal: Boolean(answer) })}</div>
        <div class="fork"><h2>Same problem?</h2>
        ${answer ? `<dl class="answers"><div><dt>Your answer</dt><dd class="${answer}">${said[answer]}</dd></div><div><dt>Shop repairs</dt><dd class="${pair.onCall ? 'same' : 'different'}">${word(pair.onCall)}</dd></div></dl>
          ${i === 0 ? '<p>The answer you teach the model is called a label.</p>' : ''}${i === 1 ? '<p>These examples will teach the model what the team means by “same”.</p>' : ''}
          ${answer !== 'none' && !right(pair, answer) ? `<p class="fine">We’ll use the team’s labels for the practice run. ${button('again', '', 'Change my answer').replace('<button type="button"', '<button type="button" class="plain"')}</p>` : ''}`
          : `<div class="tickets">${['same', 'different'].map((x, n) => `<button type="button" class="ticket" data-act="answer" data-value="${x}" data-hotkey="${n + 1}"><kbd aria-hidden="true">${n + 1}</kbd><span class="word">${said[x]}</span></button>`).join('')}</div>
          ${i > 1 ? `<p>${button('answer', 'none', 'Leave undecided')}</p>` : ''}`}</div></div>
        ${answer ? `<div class="row">${i === 0 ? button('pair', 1, `Try ${escape(training[1].b[0])}’s next message`, { main: true, key: 'n' }) : ''}
          ${i > 0 && next ? button('pair', i + 1, i === 1 ? 'Check more messages' : 'Next pair') : ''}
          ${i === 1 ? button('tool', '', 'Where did the first answer come from?') : ''}
          ${i > 1 ? button('list', '', list ? 'Return to the pair' : 'See the team’s examples') : ''}</div>` : ''}
        ${tool ? '<div class="panel"><p>A tool can suggest “Same” because both messages mention a code. The team checks it before training.</p><p>An unchecked suggestion can teach the wrong thing. In real work you can set an uncertain pair aside.</p></div>' : ''}
        ${list ? `<div class="panel"><ol class="examples">${training.map((x, n) => `<li><button type="button" data-act="pair" data-value="${n}"><span>${escape(x.a[1])}<br>${escape(x.b[1])}</span><span class="fine">You: ${said[answers[n]] ?? 'No answer'}. Team: ${word(x.onCall)}. ${escape(x.why)}</span></button></li>`).join('')}</ol></div>` : ''}
        ${invented}`,
      foot: `<span class="onward">${link('weight', 'Try making the guess', i > 0 && answer ? 'n' : undefined, i > 0 && answer ? 'main' : undefined)}</span>`,
    };
  },

  tell({ i, answers }) {
    const pair = training[i];
    return answers[i] ? `Your answer: ${said[answers[i]]}. Shop repairs: ${word(pair.onCall)}. ${pair.why}` : `${pair.a.join(': ')}. ${pair.b.join(': ')}. Same problem?`;
  },
  focus: '[data-hotkey="n"]',
};
