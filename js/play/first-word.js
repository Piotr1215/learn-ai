// The reader does the model's job for four pages, counts how much that makes it read, puts a word on its page and works out what it does in between.
// The words on offer and every ending are recorded (tools/your_turn.py). The Yes and No replies come from tools/first_word.py.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';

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
  return `<div class="passing-page ${key} pass-${picks.length%2}"><span class="label">${key === 'teapot' ? 'Chat A' : 'Chat B'}</span><p><b>${escape(chatOf(data, key).ask)}</b></p><p>${escape(opening)}${added.map((w) => ` <mark>${escape(w.trim())}</mark>`).join('')} ${end}</p></div>`;
};
const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const row = (html) => `<div class="row">${html}</div>`;

const talk = [
  ['Two chats share one slot in a door.', 'You’re on the inside. All you get is the page in front of you. Pick any word that fits. The page goes back outside with your word on it.'],
  ['The other chat has a turn.', 'A different page has come through the slot. Can you add a word without mixing the two conversations?'],
  ['The teapot page came back.', 'Your first word is still there. Even if you forgot it, you can carry on by reading the page.'],
  ['Complete one more turn.', 'After this word you’ll see how the model continued both replies from your choices.'],
];
const completed = (data, name, picks) => {
  const end = chatOf(data,name).endings[at(name,picks)];
  return page(data,name,picks, `<span class="new-ending">${escape(clean(end).trim())}</span>`);
};
function be(s, data) {
  const n = s.picks.length, base = { goal: 'You have two chats to answer. Each time a page comes in, send it back with one new word.' };
  if (n < pages.length) {
    const key = pages[n], [head, ...copy] = talk[n];
    return { ...base, board: `${n ? `<p>You sent back “${escape(offered(data,pages[n-1],s.picks.slice(0,-1))[s.picks[n-1]])}”</p>` : ''}${page(data, key, s.picks)}<p>Which word fits next? Any of these will work.</p>${row(offered(data, key, s.picks).map((w, i) => choice('add', String(i), escape(w))).join(''))}`,
      hint: 'Recorded suggestions from Qwen3 0.6B', head, copy: copy.filter(Boolean).map((t) => `<p>${t}</p>`).join('') };
  }
  return { goal: 'Here are both pages. Each ending comes from a recording made with your choice of words.',
    board: look(completed(data,'teapot',s.picks) + completed(data,'kitchen',s.picks) +
      '<p><mark>Your words</mark> · <span class="new-ending">How the model continued</span></p>') + go('step','1','How much did you have to read?'),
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
    return Array.from({ length: n }, (_, i) => `<rect class="ask-part" x="${left}" y="${i + 0.08}" width="${QUESTION}" height="0.84"/>${i ? `<rect class="reply-part" x="${left + QUESTION}" y="${i + 0.08}" width="${i}" height="0.84"/>` : ''}`).join('');
  });
  return `<svg class="stairs" viewBox="0 0 ${width} ${high}" role="img" aria-label="${list.map((n) => `For a reply of ${n} words, ${n} rows. The first is ${QUESTION} words long and each row is one word longer than the last.`).join(' ')}">${parts.join('')}</svg>`;
};
const key = '<p class="stairs-key"><span class="ask-part">The question</span> <span class="reply-part">The reply so far</span></p>';
function count(s) {
  const base = { hint: 'Thought experiment · no saved work' };
  if (!s.grow) return { ...base, goal: 'Suppose we read from the start for every word. How much reading would that take?',
    board: `${stairs([10])}${key}<p>To write a reply of 10 words, it reads <b>${reading(10)} words</b>. Now the reply gets twice as long. How much does it read?</p>${row(choices('grow', [['twice', 'Twice as much'], ['more', 'More than twice as much']]))}`,
    head: 'One more word on every page.', copy: `<p>The teapot question has ${QUESTION} words. Read it again with one word of reply and you read ${QUESTION + 1}. By the tenth turn you read ${QUESTION + 9}.</p><p>Picture the same staircase for 20 words.</p>` };
  return { ...base, goal: 'Compare the two staircases. The longer a row, the more the model reads.',
    board: look(`${stairs([10, 20])}${key}<div class="handover"><b>Words in the reply</b><b>Words read</b><span>10</span><strong>${reading(10)}</strong><span>20</span><strong>${reading(20)}</strong><span>200</span><strong>${reading(200).toLocaleString('en-US')}</strong></div>`) + go('step', '2', 'Change a word on the page'),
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
  const story = line('You', 'Is a teapot a good present for my brother?') + line('The model', 'A teapot is a thoughtful and practical gift for your brother.');
  if (!s.lunch) return { goal: 'Suppose the chat waits for your next message. What carries a conversation across a pause?',
    board: `${story}<p>You go to lunch. An hour later you write “And for my sister?”</p><p>In our example, what did the model do for this chat during lunch?</p>${row(choices('lunch', [['kept', 'It kept our chat in mind'], ['idle', 'Nothing at all'], ['mull', 'It went on thinking about presents']]))}`,
    hint: 'Use what you did as the model', head: 'Where was it, between two pages?', copy: '<p>Think of the moment after you’d passed a page back.</p>' };
  const words = chatOf(data, 'teapot').pages[''], top = words[0].chance;
  const bars = words.map(({ text, chance }) => `<span>${escape(text.trim())}</span><i style="width:${((100 * chance) / top).toFixed(0)}%"></i>`).join('');
  return { goal: 'This is the picture to take with you.', done: true,
    board: look(`<ol class="page-loop"><li><b>The page</b><p>The whole chat so far, up to “A teapot is a”</p></li><li><b>The model reads it</b><p>It uses the question and the words so far</p></li><li><b>Chances for the next word</b><div class="loop-chances">${bars}</div></li><li><b>One word goes on the page</b><p>Then back to the top</p></li></ol>`),
    hint: 'Chances from Qwen3 0.6B · recorded', head: 'The chat keeps the page.',
    copy: `<p>${s.lunch === 'idle' ? 'You said nothing at all. In this example the model had no new work.' : s.lunch === 'kept' ? 'You said the model kept your chat in mind. The app saved the conversation and supplied it again.' : 'You said it kept thinking. In our example the app waited until you wrote again to call the model.'} “And for my sister?” makes sense when the earlier question is on the page too.</p><p>Try it with a blank page. What would “And for my sister?” mean now?</p>` };
}

export const next = {
  needs: ['first-word', 'your-turn'],
  puzzle: [
    { commit: ['add'], reveals: [{ text: 'Each chat kept its own page', invented: true }] },
    { commit: ['grow'], reveals: [{ text: 'The reply grows in two directions', invented: true }] },
    { commit: ['notice'], reveals: [{ text: 'a teapot is not a good present', from: 'first-word' }] },
    { commit: ['lunch'], reveals: [{ text: 'The chat keeps the page', invented: true }] },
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
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
