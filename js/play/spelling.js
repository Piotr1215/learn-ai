// Jagged intelligence: the model writes a good sentence with a word and miscounts its letters, because it gets the word in pieces.
// All replies are recorded with Qwen3 0.6B (data/letters.json and data/spelled.json, tools/letters.py and tools/spelled.py).
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';

const path = ['Give it two jobs', 'See what it gets', 'Help it count'];
export const offered = ['banana', 'coffee', 'butterfly'];
export const real = ({ word, letter }) => word.split(letter).length - 1;
const names = { once: 1, twice: 2 };
// The count a reply ends with. A test holds it for all thirty recorded replies.
export const said = (text) => { const n = text.toLowerCase().match(/\d+|once|twice/g).at(-1); return names[n] ?? Number(n); };
const find = (list, word) => list.words.find((w) => w.word === word);
const job = (question, answer, sign = '') => `<div class="chat-turn"><p>${escape(question)}</p>${answer ? `<p class="said"><mark>${escape(answer)}</mark>${sign}</p>` : ''}</div>`;
const fine = '<b class="verdict good">Fine</b>', right = fine.replace('Fine', 'Right'), wrong = '<b class="verdict bad">Wrong</b>';
// The recorded line that gives the count: the first one, or the one that starts with “So” after some work.
export const quoted = (text, last = false) => { const lines = text.replaceAll('**', '').split('\n').map((x) => x.trim()).filter(Boolean); return last ? lines.findLast((x) => x.startsWith('So,')) : lines[0]; };
const howMany = (w, shown = w.word) => `How many times does the letter “${w.letter}” appear in “${shown}”?`;
const tiles = (list, tone, letter) => `<div class="letter-tiles ${tone}">${list.map((x) => `<span${x.replace('-', '') === letter ? ' class="hit"' : ''}>${escape(x)}</span>`).join('')}</div>`;

function jobs(s, { letters }) {
  if (!s.word) return { goal: 'Choose a word for the model.', board: `<div class="row">${choices('word', offered.map((x) => [x, x]))}</div>`,
    hint: 'Qwen3 0.6B', head: 'Which word should it work with?', copy: '<p>The model gets two jobs with your word. It has to write a sentence, and it has to count one letter.</p>' };
  const w = find(letters, s.word), write = `Write one short sentence with the word “${w.word}”.`;
  if (!s.bet) return { goal: 'Guess which job goes wrong.', board: job(write) + job(howMany(w)) + `<div class="reply-pair">${choices('bet', [['sentence', 'The sentence'], ['count', 'The letters']])}</div>`,
    hint: 'Two jobs, one word', head: 'Which one is harder?', copy: '<p>For a child who’s learning to read, counting letters comes long before writing sentences.</p>' };
  return { goal: 'Check both answers yourself.', board: look(job(write, w.sentence, fine) + job(howMany(w), quoted(w.count), wrong)) + go('step', '1', 'Find out why'),
    hint: 'Recorded with Qwen3 0.6B', head: 'A good sentence and a wrong count.',
    copy: `<p>${s.bet === 'count' ? 'You guessed it.' : 'It’s the other way round.'} “${w.word}” has ${real(w)} of them. The model did the hard job well and failed at the easy one.</p><p>This mix of strong and weak spots is called <b>jagged intelligence</b>.</p>` };
}

function gets(s, { letters }) {
  const w = find(letters, s.word), one = w.pieces.length === 1;
  if (!s.see) return { goal: 'Guess what the model gets when you write the word.', board: `<p class="mail-line">${escape(w.word)}</p><div class="reply-pair">${choices('see', [['letters', `${w.word.length} letters`], ['pieces', one ? 'One whole piece' : `${w.pieces.length} larger pieces`]])}</div>`,
    hint: 'Your word', head: 'What does the model see?', copy: '<p>You see every letter. Think of the tokenizer: what did it do with a text before the model got it?</p>' };
  return { goal: 'Compare what you see with what the model gets.',
    board: look(`<div class="guess-pair"><section class="guess-panel"><p>You see</p>${tiles([...w.word], '', w.letter)}</section><section class="guess-panel"><p>The model gets</p>${tiles(w.pieces, 'whole')}</section></div>`) + go('step', '2', 'Help it count'),
    hint: 'Letters and tokens', head: one ? 'The letters aren’t there.' : 'The pieces don’t show single letters.',
    copy: `<p>${s.see === 'pieces' ? 'Right.' : 'You see letters, the model doesn’t.'} The tokenizer turned “${w.word}” into ${one ? 'a single token' : `${w.pieces.length} tokens`}. The model gets a number for ${one ? 'it' : 'each'}, and that number doesn’t show the spelling.</p><p>It has learned from many texts how to <i>use</i> the word. That’s enough for a sentence, but not for counting.</p>` };
}

function help(s, { letters, spelled }) {
  const w = find(letters, s.word), x = find(spelled, s.word), done = s.way === 'apart';
  const now = done ? job(howMany(w, x.spelled), quoted(x.apart.text, true), right) : s.way ? job(`Think carefully. ${howMany(w)}`, quoted(x.careful.text), wrong) : job(howMany(w), quoted(w.count), wrong);
  return { done, goal: done ? 'Compare what the model gets now with its answer.' : 'Choose a better way to ask.',
    board: look(now + `<section class="guess-panel"><p>The model gets</p>${done ? tiles(x.pieces, 'whole', w.letter) : tiles(w.pieces, 'whole')}</section>`) +
      (done ? '' : `<div class="reply-pair">${choices('way', [['careful', 'Ask it to think carefully'], ['apart', 'Put dashes between the letters']].filter(([id]) => id !== s.way))}</div>`),
    hint: 'Recorded with Qwen3 0.6B', head: done ? 'Now it can see the letters.' : s.way ? 'It still gets the same pieces.' : 'What would help it?',
    copy: done ? '<p>Nothing about the model has changed. The dashes made the tokenizer cut after every letter, so there was something to count.</p><p><b>When a model fails at an easy job, ask whether it has what it needs.</b> And test it on your own work: a brilliant speech says nothing about the next task.</p>' :
      s.way ? '<p>Asking for more care doesn’t show it the spelling. It gives the same wrong number.</p>' : '<p>You can’t change how the model was trained. But you can change what you write.</p>' };
}

export const uneven = {
  needs: ['letters', 'spelled'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'A good sentence and a wrong count', invented: true }] },
    { commit: ['see'], reveals: [{ text: 'and that number doesn’t show the spelling', invented: true }] },
    { commit: ['way'], reveals: [{ text: 'Now it can see the letters', invented: true }] },
  ],
  start: () => ({ at: 0, word: '', bet: '', see: '', way: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'word' && !s.word && offered.includes(value)) return { ...s, word: value };
      if (act === 'bet' && s.word && !s.bet && ['sentence', 'count'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '1' && s.bet) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'see' && !s.see && ['letters', 'pieces'].includes(value)) return { ...s, see: value };
      if (act === 'step' && value === '2' && s.see) return { ...s, at: 2 };
    }
    if (s.at === 2 && act === 'way' && s.way !== 'apart' && value !== s.way && ['careful', 'apart'].includes(value)) return { ...s, way: value };
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[jobs, gets, help][s.at](s, data) }; },
  tell(s, data) { const v = uneven.draw(s, data); return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
