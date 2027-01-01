// The reader adds words to a reply and sees the chance the model gave each one and changes the first word.
// The words on offer and every ending are recorded (tools/your_turn.py). The Yes and No replies come from tools/first_word.py.
import { escape } from '../html.js';
import { choice, choices, go, look, table } from '../kit.js';
import { start, count } from '../shared-model.js';

const path = ['Choose the words', 'Change the first word'];
export const TURNS = 3;
const teapot = data => data['your-turn'].chats.find(c => c.key === 'teapot');
const clean = (text) => text.replaceAll('**', '');
const guesses = (data, picks) => teapot(data).pages[picks.join('')];
export const offered = (data, picks) => guesses(data, picks).map(({ text }) => text.trim());
// What stands on the page: the opening by the model, then the words of the reader.
export function written(data, picks) {
  const chat = teapot(data);
  return { opening: clean(chat.opening), added: picks.map((n, i) => chat.pages[picks.slice(0, i).join('')][n].text) };
}
const page = (data, picks, end) => {
  const { opening, added } = written(data, picks);
  const choices = added.map(w => `<mark class="turn-picked">${escape(w.trim())}</mark>`).join(' ');
  return `<div class="passing-page teapot pass-${picks.length%2}"><p><b>${escape(teapot(data).ask)}</b></p><p>${escape(opening)}${choices ? ` <span role="group" aria-label="Your words">${choices}</span>` : ''} ${end}</p></div>`;
};
const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const row = (html) => `<div class="row">${html}</div>`;

const slot = (data, picks) => `<div class="turn-door" data-drop="word">
    <div class="turn-mail">The reply so far</div>
    <div class="turn-slot"><i></i><i></i></div>
    <div class="turn-sheet">${page(data,picks,'<span class="turn-space" role="img" aria-label="next word">…</span>')}</div>
  </div>`;
// The bars are the recorded chances. The last one holds every other word.
const bar = (share, tone = '') => `<span class="chance-bar ${tone}" aria-hidden="true"><i style="width:${100 * share}%"></i></span>`;
const size = share => share > .8 ? 'almost certain' : share > .4 ? 'a good chance' : share > .1 ? 'some chance' : 'a small chance';
function tiles(data, picks) {
  const list = guesses(data, picks), rest = 1 - list.reduce((sum, { chance }) => sum + chance, 0);
  return `<div class="word-chances"><p class="measure-caption">The model’s chance for each next word</p>
    ${list.map(({ text, chance }, i) => `<div class="word-chance">${choice('add', String(i), escape(text.trim())).replace('<button ', '<button data-carry="word" ')}${bar(chance)}<span class="sub">${size(chance)}</span></div>`).join('')}
    <div class="word-chance"><span>all other words</span>${bar(rest, 'rest')}<span class="sub">together</span></div></div>`;
}
const talk = [
  ['Which word comes next?', () => '<p>A <b>language model</b> reads the text so far and gives every possible next word a <b>chance</b>. A longer bar means a better chance.</p><p>These are its three best guesses. Add one to the reply.</p>'],
  ['Now it expects other words.', word => `<p>You added “${word}”. The model read everything again, with your word in it, and gave every word a new chance.</p><p>Add another one.</p>`],
  ['One word at a time.', () => '<p>Read, give each word a chance, add one, read again. That’s how the whole reply gets written.</p><p>Add one more, and the model will finish the reply.</p>'],
];
function be(s, data) {
  const n = s.picks.length;
  if (n < TURNS) {
    const [head, copy] = talk[n], word = n && escape(offered(data, s.picks.slice(0, -1))[s.picks.at(-1)]);
    return { goal: 'Add the next word. Watch how the bars change.', board: slot(data,s.picks) + tiles(data,s.picks),
      hint: 'Recorded from Qwen3 0.6B, a small language model', head, copy: copy(word) };
  }
  const end = teapot(data).endings[s.picks.join('')];
  return { goal: 'Compare your words with the words the model added.',
    board: look(page(data,s.picks, `<span role="group" aria-label="How the model continued"><mark class="turn-rest">${escape(clean(end).trim())}</mark></span>`) +
      '<p class="turn-key"><mark class="turn-picked">Your words</mark> · <mark class="turn-rest">Added after the model’s guesses</mark></p>' + table(['Model','Weights'],
        [data.weightCount ? 'Yours in this tab' : 'Course model before training',(data.weightCount ?? count(start())).toLocaleString('en-US')],
        ['Qwen3 0.6B, which wrote this','596 million'],['DeepSeek-V3','671 billion'])) + go('step','1','Change the first word'),
    hint: 'Recorded from Qwen3 0.6B', head: 'No reply was waiting.',
    copy: '<p>After your words, the word with the best chance was added each time.</p><p>Your own model works the same way. A model with far more weights is called an <b>LLM</b>, a large language model. ChatGPT, Claude and Gemini run on LLMs.</p>' };
}
function change(s, data) {
  const { ask, replies } = data['first-word'].asks.find((a) => a.key === 'teapot');
  const says = (given) => { const { text } = replies.find((r) => r.given === given); return text.match(/[^.!?]+[.!?]/g).slice(0, 2).join(''); };
  const own = says(null).split('. ')[0];
  if (!s.notice) return { goal: 'We put “No” at the start of the reply. Guess what the model will do.',
    board: line('The question', escape(ask)) + line('Its own reply', `${escape(own)}.`) + line('Our new opening', '<mark>No</mark> <span class="unwritten">…</span>', 'mine') + `<p>What will the model do with our word?</p>${row(choices('notice', [['fix', 'Notice it and go back to its own view'], ['on', 'Carry on from “No”']]))}`,
    hint: 'Qwen3 0.6B · recorded', head: 'Is it like karaoke?', copy: '<p>In karaoke the rest of the line is already written. Does the model have its answer ready too?</p>' };
  const tail = (given) => `<mark>${given}</mark>${escape(says(given).slice(given.length))}`;
  return { goal: 'Compare the two replies. The question was the same each time.', done: true,
    board: look(line('We wrote “No”', tail('No'), 'mine') + line('We wrote “Yes”', tail('Yes'), 'mine')) +
      '<ol class="page-loop"><li>Read the text</li><li>Give each next word a chance</li><li>Add one word</li></ol>',
    hint: 'Qwen3 0.6B · recorded', head: 'It found reasons for both.',
    copy: `<p>${s.notice === 'on' ? 'You expected it to carry on, and it did.' : 'You expected a return to the original answer. Instead it continued from our word.'} It gave opposite advice.</p><p>After “No”, reasons against a teapot have a better chance. After “Yes”, reasons for it do. <b>A language model writes what fits, and that isn’t always what’s true.</b></p>` };
}

export const next = {
  needs: ['first-word', 'your-turn'],
  puzzle: [
    { commit: ['add'], reveals: [{ text: 'No reply was waiting', invented: true }] },
    { commit: ['notice'], reveals: [{ text: 'a teapot is not a good present', from: 'first-word' }] },
  ],
  start: () => ({ at: 0, picks: [], notice: '' }),
  act(s, act, value) {
    const step = (at, ready) => (act === 'step' && value === String(at) && ready ? { ...next.start(), at } : s);
    if (s.at === 0) return act === 'add' && ['0', '1', '2'].includes(value) && s.picks.length < TURNS ? { ...s, picks: [...s.picks, value] } : step(1, s.picks.length === TURNS);
    return act === 'notice' && !s.notice && ['fix', 'on'].includes(value) ? { ...s, notice: value } : s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[be, change][s.at](s, data) };
  },
  tell(s, data) {
    const view = next.draw(s, data);
    const update = s.at === 0 || s.notice ? view.board.replace(/<[^>]*>/g, ' ') : '';
    return `${update} ${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)).replace(/\s+/g, ' ').trim();
  },
};
