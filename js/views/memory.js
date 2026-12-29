import { inside } from '../data-files.js';
import { link } from '../entries.js';
import { button, group } from '../parts.js';

const words = inside.tokens.map((x) => x.text.trim());
const rounds = 4; // drawn for the picture, the recorded model has 28
const later = ['open', 'from'];

export default {
  start: () => ({ hours: true, answer: null, wait: false, read: 0, added: 0 }),
  act(state, name, value) {
    if (name === 'hours') return { ...state, hours: !state.hours, answer: null };
    if (name === 'answer') return { ...state, answer: value };
    if (name === 'wait') return { ...state, wait: true };
    if (name === 'read') return { ...state, read: Math.min(rounds, state.read + 1) };
    if (name === 'add') return { ...state, added: Math.min(later.length, state.added + 1) };
    return state;
  },
  draw({ hours, answer, wait, read, added }) {
    const all = [...words, ...later.slice(0, added)];
    return {
      lead: answer ? 'It can use information in front of it and patterns learned earlier. It can’t reach into an earlier chat by itself.' : 'A model can only use the text it gets now. Change that text and see what is left.',
      work: `<div class="slip"><p class="caption">Text available now</p><div class="window"><p class="draft">Your order is ready. The shop is</p>${hours ? '<p class="hours"><b>Pickup only on Wednesday</b><span>Invented shop hours</span></p>' : '<p class="fine">The hours are gone.</p>'}</div></div>
        <div class="row">${button('hours', '', hours ? 'Leave out the hours' : 'Put the hours back', { main: hours, key: '1' })}</div>
        <div class="fork"><h2>Can it check Wednesday against the note now?</h2>${group('Can it check', button('answer', 'yes', 'Yes', { on: answer === 'yes', key: '2' }) + button('answer', 'no', 'No', { on: answer === 'no', key: '3' }))}
        ${answer ? `<p class="feedback">${hours ? 'Yes. The hours are part of the text it gets.' : 'No. Nothing in its text says Wednesday.'} A chat app may save details, search or supply earlier messages. That puts information back in reach.</p>` : ''}</div>
        ${wait ? `<div class="slip"><p class="caption">The work, drawn with ${rounds} layers</p><div class="tracks" role="img" aria-label="${all.length} pieces, ${read} of ${rounds} layers done">${all.map((x, i) => `<div class="${i >= words.length ? 'fresh' : ''}"><span>${x}</span>${Array.from({ length: rounds }, (_, r) => `<i class="${i >= words.length || r < read ? 'done' : ''}"></i>`).join('')}</div>`).join('')}</div>
          <p class="feedback">${read < rounds ? 'Before the first new piece, the model has to process the text you give it. A graphics card can do many of these calculations at once, so all pieces move through a layer together.'
            : added === 0 ? 'All pieces are read. Now the first new piece can be picked. A longer input usually means more work before that.'
              : added === 1 ? 'The model can keep the lists it already worked out for the earlier pieces, so it only works on the new one. This temporary store is a cache. It often makes later pieces quicker.'
                : 'It can’t know the next input until this choice is made. So the pieces of a reply come one after another. More text means more earlier pieces to consult and more space to keep them.'}</p>
          <div class="row">${read < rounds ? button('read', '', read ? 'Next layer' : 'Read the draft', { main: true, key: 'n' }) : added < later.length ? button('add', '', added ? 'Add another' : 'Add a piece', { main: true, key: 'n' }) : ''}</div>
          ${added === later.length ? '<p>What fits at once has a limit, the context window. A chat may trim or summarize older text to fit.</p>' : ''}
          <p class="fine">A picture of the work, not a measured time.</p></div>` : `<div class="row">${button('wait', '', 'Why the wait?')}</div>`}`,
      foot: `<span class="onward">${link('next', undefined, wait && added < later.length ? undefined : 'n')}</span>`,
    };
  },
  tell: ({ hours, answer, read, added }) => (added ? `${later[added - 1]} added.` : read ? `Layer ${read} of ${rounds} done.` : answer ? (hours ? 'Yes, the hours are in the text.' : 'No, the hours are not in the text.') : hours ? 'The hours are in the text.' : 'The hours are gone.'),
};
