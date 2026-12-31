// The context window: a chat on the screen, and the part of it that the model gets.
// Every reply is recorded with Qwen3 0.6B for exactly the messages shown (data/window.json, tools/window.py). The limit is one we set.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Ask about an earlier message', 'Find the missing message', 'Make room', 'Bring a message back'];
export const messages = ['hours', 'maya', 'story', 'cat', 'candles'];
// The story is long. These are its own sentences, with the cuts marked.
export const excerpt = ['Here is the story for our website.', 'Later we added candles, because a neighbour made them and had no place to sell them.', 'In the first winter a storm broke the window'];
const says = (window, id) => (id === 'story' ? `${excerpt.join(' … ')} …` : window.texts[id]);
export const reply = (window, task, sent) => window.tasks[task].rows[sent.join('+')].reply;

const bubble = (window, id, tone = '', tag = '') => `<li${tone ? ` class="${tone}"` : ''}>${tag ? `<b>${tag}</b>` : ''}<span>${escape(says(window, id))}</span></li>`;
const log = (rows) => `<ol class="chat-log">${rows.join('')}</ol>`;
const asked = (window, task, answer) => `<div class="chat-turn"><p>${escape(window.tasks[task].ask)}</p>${answer ? `<p class="said"><mark>${escape(answer)}</mark></p>` : ''}</div>`;
export const cut = messages.slice(1), short = ['hours', 'maya', 'short', 'cat', 'candles'], latest = ['cat', 'candles'];

function ask(s, { window }) {
  const board = log(messages.map((id) => bubble(window, id)));
  if (!s.bet) return { goal: 'Read the chat. Guess whether the model can answer the last question.',
    board: board + asked(window, 'maya') + `<div class="reply-pair">${choices('bet', [['right', 'A blue teapot, on Saturday'], ['wrong', 'It gets something wrong']])}</div>`,
    hint: 'A shop’s chat with Qwen3 0.6B', head: 'Everything it needs is in the chat.', copy: '<p>You’ve told the model about the opening hours, about Maya and about the website. Now you ask for a message to Maya.</p>' };
  return { goal: 'Compare the reply with the chat above it.', board: look(board + asked(window, 'maya', reply(window, 'maya', cut))) + go('step', '1', 'Find out what went wrong'),
    hint: 'Recorded with Qwen3 0.6B', head: 'In the winter?', copy: `<p>${s.bet === 'wrong' ? 'You were right to doubt it.' : 'It looks as if it wasn’t listening.'} The shop opens on Saturday. You can scroll up and read it, and the model still got it wrong.</p>` };
}

const present = {
  maya: 'The reply mentions a teapot, so this message was there.',
  story: 'The winter comes from this story, so this message was there.',
  cat: 'The newest messages were sent. Look for the fact that is wrong in the reply.',
  candles: 'The newest messages were sent. Look for the fact that is wrong in the reply.',
};
function find(s, { window }) {
  const found = s.missing === 'hours', answer = reply(window, 'maya', cut);
  if (!found) return { goal: 'Choose the message that the model didn’t get.',
    board: asked(window, 'maya', answer) + `<div class="chat-pick" role="group" aria-label="Messages in the chat">${messages.map((id) => choice('missing', id, escape(says(window, id)), { on: s.missing === id })).join('')}</div>`,
    hint: 'Use the reply as evidence', head: s.missing ? 'That one was there.' : 'One message never arrived.', copy: `<p>${s.missing ? present[s.missing] : 'The app didn’t send the whole chat to the model. Which message would have prevented the mistake?'}</p>` };
  return { goal: 'See which part of the chat the model got.',
    board: look(log([bubble(window, 'hours', 'left-out', 'Not sent')]) + `<div class="context-frame"><b>What the model got</b>${log(cut.map((id) => bubble(window, id)))}${asked(window, 'maya')}</div>`) + go('step', '2', 'Make it fit'),
    hint: 'The chat and the context', head: 'The oldest message was left out.',
    copy: '<p>The text a model gets for one answer is its <b>context</b>. There’s a limit to its size, counted in tokens. That limit is the <b>context window</b>.</p><p>The chat had grown too long, so the app dropped the oldest message. The model couldn’t know, and it filled the gap.</p>' };
}

function room(s, { window }) {
  const ok = s.plan === 'short', sent = ok ? short : latest;
  const options = [['latest', 'Send only the newest messages'], ['short', 'Shorten the long story']].filter(([id]) => id !== s.plan);
  const frame = (ids, label) => `<div class="context-frame"><b>${label}</b>${log(ids.map((id) => bubble(window, id, id === 'short' ? 'changed' : '', id === 'short' ? 'Summary' : '')))}${asked(window, 'maya', s.plan && reply(window, 'maya', ids))}</div>`;
  return { goal: ok ? 'Check the new reply against the chat.' : 'Choose how to make room for the message about Saturday.',
    board: look(frame(s.plan ? sent : cut, 'What the model gets')) + (ok ? go('step', '3', 'Ask something else') : `<div class="reply-pair" data-after-reading>${choices('plan', options)}</div>`),
    hint: 'The same model, a different context', head: ok ? 'Now it gets both facts right.' : s.plan ? 'Now the teapot is gone, too.' : 'What takes up the most room?',
    copy: ok ? '<p>A short summary replaced the long story, and the message about Saturday fits again. Many chat apps do this when a chat gets long.</p><p>But a summary leaves things out.</p>' :
      s.plan ? '<p>There’s plenty of room now, but neither fact about Maya is in it. The model made up a candle.</p>' :
      '<p>The window can’t grow. You can only change what goes into it.</p>' };
}

const fetched = {
  hours: 'The opening hours don’t say anything about where the candles came from.',
  maya: 'That message is about Maya. The model tied the candles to her teapot.',
  cat: 'The cat can’t explain it. The model made up a reason.',
  candles: 'This one mentions candles, but it doesn’t say why you sell them.',
};
function fetch(s, { window }) {
  const done = s.fetched === 'story', answer = reply(window, 'candles', s.fetched ? [s.fetched] : short);
  return { done, goal: done ? 'Compare the reply with the message you brought back.' : 'Choose the saved message that explains why the shop sells candles.',
    board: (done ? look(`<div class="context-frame"><b>What the model gets</b>${log([bubble(window, 'story', 'changed', 'Brought back')])}${asked(window, 'candles', answer)}</div>`) :
      look(asked(window, 'candles', answer)) + `<div class="chat-pick" role="group" aria-label="Saved messages">${messages.map((id) => choice('fetch', id, escape(says(window, id)), { on: s.fetched === id })).join('')}</div>`),
    hint: done ? 'One message and the question' : s.fetched ? 'With the message you chose' : 'With the summary', head: done ? 'The detail is back.' : s.fetched ? 'That isn’t the reason.' : 'The summary lost the real reason.',
    copy: done ? '<p>You looked for the right passage and sent it along with the question. When a program does this, it’s called <b>retrieval</b>, or <b>RAG</b>. That’s how a chat can answer from a company’s documents.</p><p><b>If a long chat forgets something, say it again.</b> Then it’s in the context.</p>' :
      s.fetched ? `<p>${fetched[s.fetched]}</p>` : '<p>The shortened story doesn’t mention the neighbour. So the model made up something about a storm. The full message is still saved in the chat.</p>' };
}

export const memory = {
  needs: ['window'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'can pick it up in the winter', from: 'window' }] },
    { commit: ['missing'], reveals: [{ text: 'The oldest message was left out', invented: true }] },
    { commit: ['plan'], reveals: [{ text: 'Maya will receive a blue teapot', from: 'window' }] },
    { commit: ['fetch'], reveals: [{ text: 'The detail is back', invented: true }] },
  ],
  start: () => ({ at: 0, bet: '', missing: '', plan: '', fetched: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'bet' && !s.bet && ['right', 'wrong'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '1' && s.bet) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'missing' && s.missing !== 'hours' && value !== s.missing && messages.includes(value)) return { ...s, missing: value };
      if (act === 'step' && value === '2' && s.missing === 'hours') return { ...s, at: 2 };
    }
    if (s.at === 2) {
      if (act === 'plan' && s.plan !== 'short' && value !== s.plan && ['latest', 'short'].includes(value)) return { ...s, plan: value };
      if (act === 'step' && value === '3' && s.plan === 'short') return { ...s, at: 3 };
    }
    if (s.at === 3 && act === 'fetch' && s.fetched !== 'story' && value !== s.fetched && messages.includes(value)) return { ...s, fetched: value };
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[ask, find, room, fetch][s.at](s, data) }; },
  tell(s, data) { const v = memory.draw(s, data); return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
