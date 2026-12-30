// The reader does the model's job for four pages, counts how much that makes it read, puts a word on its page and works out what it does in between.
// The words on offer and every ending are recorded (tools/your_turn.py). The Yes and No replies come from tools/first_word.py.
import { escape } from '../html.js';
import { choice, choices, go, look, more } from '../kit.js';

const path = ['Be the model', 'Count the reading', 'Change a word', 'Between two pages'];
// Which chat the page belongs to, in the order the pages come in. The page about the kitchen starts one word later than its recording.
export const pages = ['teapot', 'kitchen', 'teapot', 'teapot'];
const chatOf = (data, key) => data['your-turn'].chats.find((c) => c.key === key);
const clean = (text) => text.replaceAll('**', '');
export const mine = (picks, key) => picks.filter((_, i) => pages[i] === key).join('');
const at = (key, picks) => (key === 'kitchen' ? '0' : '') + mine(picks, key);
export const offered = (data, key, picks) => chatOf(data, key).pages[at(key, picks)].map(({ text }) => text.trim());
// What stands on the page: the opening by the model, then the words of the reader.
export function written(data, key, picks) {
  const chat = chatOf(data, key), given = key === 'kitchen' ? 1 : 0;
  let before = '';
  const words = [...at(key, picks)].map((n) => { const { text } = chat.pages[before][n]; before += n; return text; });
  return { opening: clean(chat.opening + words.slice(0, given).join('')), added: words.slice(given) };
}
const page = (data, key, picks, end = '<span class="unwritten">…</span>') => {
  const { opening, added } = written(data, key, picks);
  const choices = added.map(w => `<mark class="turn-picked">${escape(w.trim())}</mark>`).join(' ');
  return `<div class="passing-page ${key} pass-${picks.length%2}"><span class="label">${key === 'teapot' ? 'Chat A' : 'Chat B'}</span><p><b>${escape(chatOf(data, key).ask)}</b></p><p>${escape(opening)}${choices ? ` <span role="group" aria-label="Your words">${choices}</span>` : ''} ${end}</p></div>`;
};
const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const row = (html) => `<div class="row">${html}</div>`;

// A word can go only on the current sheet. The receipt always identifies
// the previous chat, including when chat A sends two sheets in succession.
const slot = (data, key, picks) => {
  const last = pages[picks.length - 1];
  const sent = last && offered(data,last,picks.slice(0,-1))[picks.at(-1)];
  const label = last === 'teapot' ? 'A' : 'B';
  return `<div class="turn-door" data-drop="word">
    <div class="turn-mail">${last ? `Sent “${escape(sent)}” back to chat ${label}` : 'Incoming page'}</div>
    <div class="turn-slot"><i></i><i></i></div>
    <div class="turn-sheet">${page(data,key,picks,'<span class="turn-space" aria-label="next word">…</span>')}</div>
  </div>`;
};
const tiles = (data, key, picks) => `<div class="row turn-words">${offered(data,key,picks).map((w,i) =>
  choice('add',String(i),escape(w)).replace('<button ', '<button data-carry="word" ')).join('')}</div>`;

const talk = [
  ['Who keeps track of each chat?', 'The model suggested three words. You get to choose which one goes on the page. There’s no answer key. Watch what comes back through the slot.'],
  ['The other chat has a turn.', 'A different page has come through the slot. Can you add a word without mixing the two conversations?'],
  ['The teapot page came back.', 'Your first word is still there. Even if you forgot it, you can carry on by reading the page.'],
  ['Complete one more turn.', 'After this word you’ll see how the model continued both replies from your choices.'],
];
const completed = (data, name, picks) => {
  const end = chatOf(data,name).endings[at(name,picks)];
  return page(data,name,picks, `<span role="group" aria-label="How the model continued"><mark class="turn-rest">${escape(clean(end).trim())}</mark></span>`);
};
function be(s, data) {
  const n = s.picks.length, base = { goal: 'Be the model behind the door. Two chats share one slot. Send each page back with one more word.' };
  if (n < pages.length) {
    const key = pages[n], [head, ...copy] = talk[n];
    return { ...base, board: slot(data,key,s.picks) +
      '<p>Which word would you add? Tap one or slide it onto the page.</p>' + tiles(data,key,s.picks),
      hint: 'Recorded suggestions from Qwen3 0.6B', head, copy: copy.filter(Boolean).map((t) => `<p>${t}</p>`).join('') };
  }
  return { goal: 'Here are both pages. Each ending comes from a recording made with your choice of words.',
    board: look(completed(data,'teapot',s.picks) + completed(data,'kitchen',s.picks) +
      '<p class="turn-key"><mark class="turn-picked">Your words</mark> · <mark class="turn-rest">Model’s ending</mark></p>') + go('step','1','How much did you have to read?'),
    hint: 'Recorded replies from Qwen3 0.6B', head: 'Each chat kept its own page.',
    copy: '<p>The kitchen word stayed in the kitchen reply. The teapot page carried its own thread, even when you switched between them.</p><p><b>The model suggests what could come next. The chat picks a piece and adds it to the page.</b> This time you did the picking. The longer page goes back through the slot for the next turn.</p>' };
}
export const QUESTION = 9; // “Is a teapot a good present for my brother?”
export const reading = (words, question = QUESTION) => words * question + (words * (words - 1)) / 2;
const stairs = (list) => {
  const gap = 4, width = list.reduce((sum, n) => sum + QUESTION + n - 1, 0) + gap * (list.length - 1), high = Math.max(...list);
  let x = 0;
  const parts = list.map((n) => {
    const left = x; x += QUESTION + n - 1 + gap;
    return Array.from({ length: n }, (_, i) => `<rect class="ask-part" x="${left}" style="--turn:${i}" y="${i + 0.08}" width="${QUESTION}" height="0.84"/>${i ? `<rect class="reply-part" x="${left + QUESTION}" style="--turn:${i}" y="${i + 0.08}" width="${i}" height="0.84"/>` : ''}`).join('');
  });
  return `<svg class="stairs" viewBox="0 0 ${width} ${high}" role="img" aria-label="${list.map((n) => `For a reply of ${n} words, ${n} rows. The first is ${QUESTION} words long and each row is one word longer than the last.`).join(' ')}">${parts.join('')}</svg>`;
};
const key = '<p class="stairs-key"><span class="ask-part">The question</span> <span class="reply-part">The reply so far</span></p>';
function count(s) {
  const base = { hint: 'Thought experiment · no saved work' };
  if (!s.grow) return { ...base, goal: 'Suppose we read from the start for every word. How much reading would that take?',
    board: `${stairs([10])}${key}<p>Each row is a trip through the slot. If we make the reply twice as long, how much reading will that take?</p>${row(choices('grow', [['twice', 'Twice as much'], ['more', 'More than twice as much']]))}`,
    head: 'The page gets longer every trip.', copy: '<p>The blue question comes back every time. The gold part starts with the first word of the reply, then the first two, then the first three.</p><p>Imagine the staircase continuing down the page.</p>' };
  const counted = `<div class="handover"><b>Words in the reply</b><b>Words read</b><span>10</span><strong>${reading(10)}</strong><span>20</span><strong>${reading(20)}</strong><span>200</span><strong>${reading(200).toLocaleString('en-US')}</strong></div>`;
  return { ...base, goal: 'Compare the gold staircases. Each extra trip brings back more of the reply.',
    board: look(`${stairs([10, 20])}${key}${more('Count the words on every trip',`<p>The original question takes ${QUESTION} words on every line. The first line has no reply yet. Count one more word on every line after that.</p>${counted}`)}`) + go('step', '2', 'Change a word on the page'),
    head: 'The reply grows in two directions.',
    copy: `<p>${s.grow === 'more' ? 'You said more than twice, and it is.' : 'You said twice as much. That works for the question, which stays the same length.'} You read twice as many lines, and the extra lines are longer. Look at the staircase made by the reply alone. It takes up about four times the space. That pattern is called quadratic growth.</p><p>Real chats can save work on earlier words. They still have to look back, but these counts tell us about rereading, not how long a reply takes.</p>` };
}
function change(s, data) {
  const { ask, replies } = data['first-word'].asks.find((a) => a.key === 'teapot');
  const says = (given) => { const { text } = replies.find((r) => r.given === given); return text.match(/[^.!?]+[.!?]/g).slice(0, 2).join(''); };
  const own = says(null).split('. ')[0];
  if (!s.notice) return { goal: 'If the whole answer is waiting, what happens when we replace its opening?',
    board: line('The question', escape(ask)) + line('Its own reply', `${escape(own)}.`) + line('The page we hand in', '<mark>No</mark> <span class="unwritten">…</span>', 'mine') + `<p>What will the model do with our word?</p>${row(choices('notice', [['fix', 'Notice it and go back to its own view'], ['on', 'Carry on from “No”']]))}`,
    hint: 'Qwen3 0.6B · recorded', head: 'Is it like karaoke?', copy: '<p>In karaoke the rest of the line is already written. Would the original answer survive if we changed the first word?</p><p>We put “No” in the reply itself. We never asked the model to disagree.</p>' };
  const tail = (given) => `<mark>${given}</mark>${escape(says(given).slice(given.length))}`;
  return { goal: 'We tried it with “Yes”, too. The question was the same each time.',
    board: look(line('We wrote “No”', tail('No'), 'mine') + line('We wrote “Yes”', tail('Yes'), 'mine')) + go('step', '3', 'And when nobody writes?'),
    hint: 'Qwen3 0.6B · recorded', head: 'It found reasons for both.',
    copy: `<p>${s.notice === 'on' ? 'You expected it to carry on, and it did.' : 'You expected a return to the original answer. Instead it continued from our word.'} With the same question it gave opposite advice.</p><p>We even repeated the test with only the page passed on after each piece. The same replies came out. <b>No finished script had to follow the page.</b> A first word can steer an answer without guaranteeing the ending.</p>` };
}

function between(s, data) {
  const {history, message, alone, together} = data['your-turn'].lunch;
  const story = line('You', escape(history[0].content)) + line('The model', escape(history[1].content));
  if (!s.lunch) return { goal: 'You go to lunch. An hour later you type “And for my sister?”',
    board: `${story}<div class="turn-lunch">An hour later</div>${line('You',escape(message),'mine')}<p>In our example, what did the model do for this chat during lunch?</p>${row(choices('lunch', [['kept', 'It kept our chat in mind'], ['idle', 'Nothing at all'], ['mull', 'It went on thinking about presents']]))}`,
    hint: 'Think back to the slot', head: 'What carries the conversation across a pause?', copy: '<p>After you handed back a sheet, did you need to keep working on it? What would you need to see when it came back?</p>' };
  const receipt = (caption,text) => `<div class="turn-proof"><b>${caption}</b><p>${escape(message)}</p><p class="turn-print">${escape(text)}</p></div>`;
  return { goal: 'We tried the same follow-up twice. Only the text on the page changed.', done: true,
    board: look(receipt('Just your new line',alone) + receipt('With the earlier teapot exchange',together) +
      '<ol class="page-loop"><li>Read the page</li><li>Suggest a piece</li><li>Add it to the page</li></ol>'),
    hint: 'Qwen3 0.6B · two recordings', head: 'The chat keeps the page.',
    copy: `<p>${s.lunch === 'idle' ? 'You said nothing at all. The app saved the conversation. The model had no new work.' : s.lunch === 'kept' ? 'You said the model kept your chat in mind. In this experiment the app kept the conversation.' : 'You said it kept thinking. In our experiment the app waited until you wrote again to call the model.'}</p><p>In these recordings the model received only the page. With the earlier exchange attached, it could pick up the thread. The app adds each new piece to that page and asks again.</p><p>Where does the model get its sense of which pieces fit?</p>` };

}

export const next = {
  needs: ['first-word', 'your-turn'],
  puzzle: [
    { commit: ['add'], reveals: [{ text: 'Each chat kept its own page', invented: true }] },
    { commit: ['grow'], reveals: [{ text: 'The reply grows in two directions', invented: true }] },
    { commit: ['notice'], reveals: [{ text: 'a teapot is not a good present', from: 'first-word' }] },
    { commit: ['lunch'], reveals: [{ text: 'The chat keeps the page', invented: true }, { text: 'A teapot is a thoughtful and practical gift for your sister.', from: 'your-turn' }] },
  ],
  start: () => ({ at: 0, picks: [], grow: '', notice: '', lunch: '' }),
  act(s, act, value) {
    const step = (at, ready) => (act === 'step' && value === String(at) && ready ? { ...next.start(), at } : s);
    if (s.at === 0) return act === 'add' && ['0', '1', '2'].includes(value) && s.picks.length < pages.length ? { ...s, picks: [...s.picks, value] } : step(1, s.picks.length === pages.length);
    if (s.at === 1) return act === 'grow' && !s.grow && ['twice', 'more'].includes(value) ? { ...s, grow: value } : step(2, s.grow);
    if (s.at === 2) return act === 'notice' && !s.notice && ['fix', 'on'].includes(value) ? { ...s, notice: value } : step(3, s.notice);
    return act === 'lunch' && !s.lunch && ['kept', 'idle', 'mull'].includes(value) ? { ...s, lunch: value } : s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[be, count, change, between][s.at](s, data) };
  },
  tell(s, data) {
    const view = next.draw(s, data);
    const update = s.at === 0 || s.at === 3 ? view.board.replace(/<[^>]*>/g, ' ') : '';
    return `${update} ${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
