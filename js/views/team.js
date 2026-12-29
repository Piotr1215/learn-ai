import { training } from '../data.js';
import { ending, endingAct } from '../ending.js';
import { link } from '../entries.js';
import { score, train } from '../math.js';
import { button, group } from '../parts.js';
import { clueNames, dial, invented, notes, signed, word } from '../scale.js';

const run = (team) => train([0, 0, 0, 0], training, team, 1, 300);
export const models = { repairs: run('onCall'), care: run('support') };
const replies = [
  { one: 'One fix could help both, but Maya and Leo each need a reply.', two: 'Yes. Same cause, different people.' },
  { one: 'Yes. Both are Maya’s questions about a code.', two: 'Two causes, but one conversation with Maya about her code.' },
];

export default {
  start: () => ({ pair: 0, answers: {}, taught: false, guess: null, compare: false }),

  act(state, name, value) {
    if (name === 'answer') return { ...state, answers: { ...state.answers, [state.pair]: value } };
    if (name === 'pair') return { ...state, pair: Number(value) };
    if (name === 'teach') return { ...state, taught: true };
    if (name === 'guess') return { ...state, guess: value };
    if (name === 'compare') return { ...state, compare: true, pair: 0 };
    return endingAct(state, name, value) ?? state;
  },

  draw(state) {
    const { pair: p, answers, taught, guess, compare } = state;
    const pair = training[p];
    const answer = answers[p];
    const bars = `<div class="slip"><p class="caption">The same eight pairs, 300 regular steps for each team. Only the labels differ.</p>
      <div class="teams">${clueNames.map((name, i) => `<div><span>${name}</span>${['repairs', 'care'].map((x) => { const v = models[x][i]; return `<p class="${x}"><i aria-hidden="true"><u class="${v < 0 ? 'minus' : ''}" style="width:${(Math.abs(v) / 9) * 50}%"></u></i><b>${signed(v, 2)}</b></p>`; }).join('')}</div>`).join('')}</div>
      <ul class="legend"><li><i class="dot repairs"></i> Shop repairs</li><li><i class="dot care"></i> Customer care</li></ul></div>`;
    return {
      lead: compare ? 'The people who fix the shop care about the cause. The people replying care who wrote and what it was about.'
        : guess ? 'The messages and clues stayed put. The labels changed which weights helped.' : answer ? replies[p][answer] : 'Customer care groups messages from the same person about the same topic.',
      work: `${taught && !compare ? '' : `<div class="slip duo"><div class="copy"><p class="caption">Customer care: same person, same topic, one reply</p>${notes(pair)}</div>
          ${compare ? `<div class="dials">${[['Shop repairs', models.repairs], ['Customer care', models.care]].map(([name, w]) => `<div><p class="middle"><b>${name}</b></p>${dial(score(w, pair.clues), { small: true })}</div>`).join('')}</div>`
            : `<div class="fork"><h2>One reply or two?</h2>${answer ? `<dl class="answers"><div><dt>Shop repairs</dt><dd class="${pair.onCall ? 'same' : 'different'}">${word(pair.onCall)}</dd></div><div><dt>Customer care</dt><dd class="${pair.support ? 'same' : 'different'}">${word(pair.support)}</dd></div></dl>`
              : `<div class="tickets">${[['one', 'One reply'], ['two', 'Two replies']].map(([x, label], n) => `<button type="button" class="ticket" data-act="answer" data-value="${x}" data-hotkey="${n + 1}"><kbd aria-hidden="true">${n + 1}</kbd><span class="word">${label}</span></button>`).join('')}</div>`}</div>`}</div>`}
        ${taught ? bars : ''}
        <div class="row">${compare ? button('pair', 1 - p, p ? 'Back to Maya and Leo' : 'Try Maya’s two messages', { main: true, key: '1' }) : !taught && answer && p === 0 ? button('pair', 1, 'Try Maya’s two messages', { main: true, key: 'n' }) : ''}
          ${!taught && (answer || p) ? button('teach', '', 'Teach both teams', { main: p === 1 && Boolean(answer), key: p === 1 && answer ? 'n' : undefined }) : ''}</div>
        ${taught && !guess ? `<h2>What changed most?</h2>${group('What changed most', button('guess', 'messages', 'The messages', { key: '1' }) + button('guess', 'labels', 'The labels', { key: '2' }))}` : ''}
        ${guess && !compare ? `<div class="row">${button('compare', '', 'Compare answers', { main: true, key: '1' })}</div>` : ''}
        ${compare ? `<div class="row">${ending(state)}</div>` : ''}${invented}`,
      foot: `<span class="onward">${link('large', 'See a larger model', 'n')}</span>`,
    };
  },

  tell({ pair, answers, taught, compare }) {
    const x = training[pair];
    if (compare) return `Score for Same: shop repairs ${score(models.repairs, x.clues).toFixed(2)}, customer care ${score(models.care, x.clues).toFixed(2)}.`;
    if (taught) return clueNames.map((name, i) => `${name}: repairs ${signed(models.repairs[i], 2)}, care ${signed(models.care[i], 2)}`).join('. ');
    return answers[pair] ? `${replies[pair][answers[pair]]} Shop repairs: ${word(x.onCall)}. Customer care: ${word(x.support)}.` : '';
  },
};
