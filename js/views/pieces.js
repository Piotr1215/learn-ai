import { inside } from '../data-files.js';
import { link } from '../entries.js';
import { back, button, group, tickets } from '../parts.js';

const words = { bare: 'strawberry', space: ' strawberry' };
const berry = (text) => text.replace(/r/g, '<u>r</u>');

export default {
  start: () => ({ cut: null, spaces: true, word: null, count: null, ids: false, is: 'space' }),

  act(state, name, value) {
    if (name === 'cut') return { ...state, cut: value };
    if (name === 'spaces') return { ...state, spaces: !state.spaces };
    if (name === 'word') return { ...state, word: value || null, count: value ? state.count : null };
    if (name === 'count') return { ...state, count: value };
    if (name === 'ids') return { ...state, ids: !state.ids };
    if (name === 'is') return { ...state, is: value };
    return state;
  },

  draw({ cut, spaces, word, count, ids, is }) {
    const { tokens, splits, text } = inside;
    if (word) {
      const cuts = splits[words[word]];
      return {
        lead: 'The same word can be cut in different ways. A space in front is enough to change it.',
        work: `<div class="slip"><p class="caption">${word === 'bare' ? 'The word on its own' : 'The word with a space in front'}</p>
          <ol class="pieces big">${cuts.map((x) => `<li><span class="piece">${x.text.startsWith(' ') ? '<span class="space" role="img" aria-label="space, "></span>' : ''}${count ? berry(x.text.trim()) : x.text.trim()}</span><span class="under">${x.id}</span></li>`).join('')}</ol>
          <p class="feedback">Common groups of characters get their own entries. Smaller pieces let the same list handle unfamiliar words.</p></div>
          <div class="fork"><div class="row">${word === 'bare' ? button('word', 'space', 'Add a space', { key: '1' }) : button('word', 'bare', 'Remove the space', { key: '1' })}${button('word', '', 'Return to the note')}</div>
          <h2>How many r’s are in it?</h2>${group('How many r’s', button('count', 'two', 'Two', { on: count === 'two' }) + button('count', 'three', 'Three', { on: count === 'three' }))}
          ${count ? '<p class="feedback">There are three. A model often gets a whole piece at once, as one number. Counting letters inside it can take extra work.</p>' : ''}</div>`,
        foot: back,
      };
    }
    return {
      lead: 'A model does not get letters, and it does not get whole sentences. Where would you cut this into pieces?',
      work: `<div class="slip"><p class="caption">Customer note</p>
        ${cut ? tickets(tokens, { spaces, cell: ids ? (token) => token.id : undefined }) : `<p class="draft">${text}</p>`}
        <p class="feedback">${cut === 'words' ? 'Close. The period gets a piece of its own, and spaces often travel with the next word.' : ''}${cut === 'letters' ? 'It can use several letters at once. See how “order” stays together.' : ''}${cut ? ' A piece in the model’s list is called a token.' : ''}</p></div>
        <div class="fork">${cut ? `<div class="row">${button('spaces', '', spaces ? 'Hide spaces' : 'Show spaces')}${button('word', 'bare', 'Try another word')}${button('ids', '', ids ? 'Hide the list numbers' : 'Show the list numbers', { main: !ids, key: '1' })}</div>`
          : `<div class="tickets">${['words', 'letters'].map((x, i) => `<button type="button" class="ticket" data-act="cut" data-value="${x}" data-hotkey="${i + 1}"><kbd aria-hidden="true">${i + 1}</kbd><span class="word">${x === 'words' ? 'Between words' : 'Around every letter'}</span></button>`).join('')}</div>`}
        ${ids ? `<p class="feedback">This number is an ID. It tells the model which row of its table to fetch. A bigger number doesn’t mean a stronger word.</p>
          <div class="row">${group('Two spellings of “is”', button('is', 'space', '<span class="space" role="img" aria-label="space, "></span>is', { on: is === 'space' }) + button('is', 'bare', 'is', { on: is === 'bare' }))}
          <p>${is === 'space' ? 'With a space in front it is number <b>374</b>.' : 'Without the space it is number <b>285</b>, a different row.'} Another model can use a different list.</p></div>` : ''}</div>`,
      foot: `${back}<span class="onward">${ids ? link('rows', 'Follow row 374', 'n') : ''}</span>`,
    };
  },

  tell: ({ cut, word, ids }) => (word ? `${words[word]} is cut into ${inside.splits[words[word]].length} pieces.` : cut ? `The note is cut into ${inside.tokens.length} pieces.${ids ? ` Their numbers: ${inside.tokens.map((x) => x.id).join(', ')}.` : ''}` : 'The note, uncut.'),
};
