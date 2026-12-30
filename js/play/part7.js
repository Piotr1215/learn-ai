// Inference and tool use.
import { escape } from '../html.js';
import { bits, choice, field, quiet, slip } from '../kit.js';

const written = text => Number(text.match(/\d+/g).at(-1));
const counted = (word, letter) => word.toLowerCase().split(letter.toLowerCase()).length - 1;
const tiles = (label, letter) => [...label].map(ch => ch.toLowerCase() === letter.toLowerCase() ? `<mark>${escape(ch)}</mark>` : escape(ch)).join('');
export const uneven = {
  needs: ['letters'],
  start: () => ({ word: 'strawberry', own: '', letter: 'r', at: 0 }),
  act(s, name, value) {
    if (name === 'stage') return { ...s, at: Number(value) === 1 ? 1 : 0 };
    if (name === 'word') return { ...s, word: value };
    if (name === 'type') return { ...s, own: value };
    if (name === 'letter') return { ...s, letter: value.slice(-1).toLowerCase() };
    return s;
  },
  draw({ word, own, letter, at }, { letters: { words } }) {
    const item = words.find(w => w.word === word) || words[0];
    const n = counted(item.word, item.letter), model = written(item.count);
    const good = words.filter(w => written(w.count) === counted(w.word, w.letter)).length;
    const pick = words.map(w => choice('word', w.word, escape(w.word), {on: w.word === item.word})).join(' ');
    const personal = letter ? counted(own, letter) : 0;
    return { at, freeSteps: true, path: ['Compare a recording', 'Check your own sign'], done: Boolean(own.trim() && letter),
      board: (at === 0 ? slip('Pip’s sign · choose a recorded heading', `<p>Pip needs letters for the window. Choose a heading and compare the counts.</p><div>${pick}</div><p class="draft still">${tiles(item.word.toUpperCase(), item.letter)}</p><p><b>Recorded sentence:</b> ${escape(item.sentence)}</p><p><b>Recorded model count of “${escape(item.letter)}”:</b> ${model} · <b>Live count:</b> ${n}</p><div>Pieces seen by the model: ${bits(item.pieces.map(text => ({text, tone:'new'})))}</div>`) :
        slip('Your own sign · live counter', field('type', 'Type a heading', own) + field('letter', 'Letter to count', letter) + `<p class="draft still">${letter ? tiles(own, letter) : escape(own)}</p><p>${letter ? `${personal} × “${escape(letter)}”` : 'Enter a letter to count.'}</p>`)),
      hint: 'Compare the counts', head: 'A fluent sentence can come with a wrong count.', copy: `The sentence and model count are recordings from Qwen3 0.6B. The highlighted letters and your own sign are counted live in this browser. The model got ${good} of ${words.length} recorded counts right.`, actions: '' };
  },
  tell(s) { return s.letter ? `${counted(s.own, s.letter)} of letter ${s.letter} in your heading.` : 'Enter a letter to count.'; },
};

export { tools } from './tool-use.js';

export { attacks, mailDemo } from './permissions.js';

export { whole } from '../final.js';

export { memory } from './context.js';
