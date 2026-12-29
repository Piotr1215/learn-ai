import { training } from '../data.js';
import { link } from '../entries.js';
import { number } from '../html.js';
import { score, sum } from '../math.js';
import { button } from '../parts.js';
import { clueNames, clueWord, dial, invented, notes, scoreText, signed, word } from '../scale.js';

const pull = 3;
export const settings = (choice) => [0, 1, 2, 3].map((i) => (i === choice ? pull : 0));
const replies = [
  ['Maya and Leo are different people. This clue has nothing to pull with here.', 'Maya wrote both. That pulls toward Same even though she needs two fixes.'],
  ['Both messages mention a code. Try the pair where the causes differ.', 'The topic barely changed. The cause did.'],
  ['Both codes expired. This clue pulls hard toward Same.', 'These causes are only a little alike. Even that small pull moves the needle.'],
];

export default {
  start: () => ({ choice: null, pair: 0, pulls: false }),

  act(state, name, value) {
    if (name === 'choice') return { ...state, choice: Number(value) };
    if (name === 'swap') return { ...state, pair: 1 - state.pair };
    if (name === 'pulls') return { ...state, pulls: !state.pulls };
    return state;
  },

  draw({ choice, pair: p, pulls }) {
    const pair = training[p];
    const w = settings(choice);
    const now = score(w, pair.clues);
    return {
      lead: choice === null ? 'Choose what should count most. Watch the needle.' : replies[choice][p],
      work: `<div class="slip duo"><div class="copy"><p class="caption">Shop repairs wants the same cause</p>${notes(pair)}<p class="row"><span>The team’s label: <b>${word(pair.onCall)}</b></span>${button('swap', '', 'Swap the second note')}</p></div>
        <div>${dial(now)}<p class="fine middle">${choice === null ? 'Even chance' : 'How strongly it leans toward Same'}</p></div></div>
        <div class="tickets three">${[0, 1, 2].map((i) => `<button type="button" class="ticket" data-act="choice" data-value="${i}" data-hotkey="${i + 1}" aria-pressed="${choice === i}"><kbd aria-hidden="true">${i + 1}</kbd><span class="word">${clueNames[i]}</span><span class="odds">${clueWord(pair.clues[i])}${choice === i ? `, weight +${pull}` : ''}</span></button>`).join('')}</div>
        ${choice === null ? '' : `<p class="feedback">The pull you gave that clue is its weight. The number under the needle is the score for Same. Closer to 1 means a stronger lean toward Same. ${button('pulls', '', pulls ? 'Hide the pulls' : 'See the pulls').replace('<button type="button"', '<button type="button" class="plain"')}</p>`}
        ${pulls && choice !== null ? `<div class="panel"><p>We assigned the numbers. Zero means no match and one means a full match. Only a matching clue can use its whole weight.</p>
          <table class="figures"><thead><tr><th scope="col">Clue</th><th scope="col">Match</th><th scope="col">Weight</th><th scope="col">Pull</th></tr></thead><tbody>${[0, 1, 2].map((i) => `<tr${i === choice ? ' class="here"' : ''}><th scope="row">${clueNames[i]}</th><td>${pair.clues[i]}</td><td>${signed(w[i])}</td><td>${signed(w[i] * pair.clues[i], 1)}</td></tr>`).join('')}<tr><th scope="row">All pulls together</th><td></td><td></td><td>${signed(sum(w, pair.clues), 1)}</td></tr></tbody></table>
          <p>Add the pulls. At zero the needle sits in the middle. Near either end it takes a bigger push to move it.</p>
          <details><summary>From the sum to the score</summary><p>Give Same the total pull and Different zero. Raise e, about 2.718, to each of those two numbers. Give Same its share of the two amounts: ${number(Math.exp(sum(w, pair.clues)), 2)} out of ${number(Math.exp(sum(w, pair.clues)) + 1, 2)}, which is ${scoreText(now)}. This smooth conversion is called a sigmoid.</p></details></div>` : ''}
        ${invented}`,
      foot: `<span class="onward">${link('loss', 'Check both guesses', choice === null ? undefined : 'n', choice === null ? undefined : 'main')}</span>`,
    };
  },

  tell: ({ choice, pair }) => `${choice === null ? '' : `${clueNames[choice]}. `}Score for Same ${scoreText(score(settings(choice), training[pair].clues))}. ${choice === null ? '' : replies[choice][pair]}`,
};
