// The last question, offered after the second team. It is answered by thinking, so it shows no score.
import { button, group } from './parts.js';

export const ending = ({ end, story }) => (!end ? button('end', 'open', 'Try it on a new message') : `<div class="panel"><h2>Jules and Ana each say their mug broke because the box had no padding. What do the teams need?</h2>
  ${group('What do the teams need', button('end', 'both', 'One repair job, two replies', { on: end === 'both' }) + button('end', 'one', 'Two repair jobs, one reply', { on: end === 'one' }))}
  ${end === 'open' ? '' : `<p>The packing problem is the same. Jules and Ana still need separate replies.</p><p>Explain it to someone: what did the labels change?</p>
  ${story ? '<p>A label is the answer a team wants. A weight changes how much a clue pulls. Loss is the cost of giving that answer too little chance. A training step changes the weights to try to lower that cost. Different labels rewarded different clues.</p>' : `<p>${button('story', '', 'Show the story')}</p>`}`}</div>`);
export const endingAct = (state, name, value) => (name === 'end' ? { ...state, end: value } : name === 'story' ? { ...state, story: true } : null);
