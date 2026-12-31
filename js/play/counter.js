// Tool use: the model can't count letters, so it asks a program. The app runs it and the result becomes text the model reads.
// All requests and replies are recorded with Qwen3 0.6B (data/toolcall.json, tools/toolcall.py). The program's count is calculated there.
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';
import { quoted } from './spelling.js';

const path = ['Offer a program', 'Run the program', 'Break the program'];
export const offered = ['strawberry', 'banana', 'butterfly'];
const find = (list, word) => list.words.find((w) => w.word === word);
const log = (rows) => `<ul class="chat-log">${rows.map(([who, text, tone = '']) => `<li${tone ? ` class="${tone}"` : ''}><b>${who}</b><span>${text}</span></li>`).join('')}</ul>`;
// The model wraps its request in two marks for the app. The line between them is what it asks for.
export const request = (w) => w.request.replace(/<\/?tool_call>/g, '').trim();
const say = (text) => `<mark>${escape(text.replaceAll('**', ''))}</mark>`;
const right = ' <b class="verdict good">Right</b>', wrong = ' <b class="verdict bad">Wrong</b>';
const tiles = (w, shown) => `<div class="letter-tiles">${[...w.word].map((x) => `<span${x === w.letter ? ' class="hit"' : ''}>${escape(x)}</span>`).join('')}<b>→ ${shown}</b></div>`;
const offer = '<section class="guess-panel"><p>What the app tells the model</p><p class="offer">There is a program called count_letter. It counts how many times a letter appears in a word.</p></section>';

function ask(s, { letters, toolcall }) {
  if (!s.word) return { goal: 'Choose a word that the model counted wrong.', board: `<div class="row">${choices('word', offered.map((x) => [x, x]))}</div>`,
    hint: 'Qwen3 0.6B', head: 'Can it count without seeing the letters?', copy: '<p>The model gets tokens, so it miscounts letters. A simple program sees every letter. What if the model could use one?</p>' };
  const w = find(toolcall, s.word), before = find(letters, s.word);
  if (!s.bet) return { goal: 'Guess what the model writes first.',
    board: log([['You', escape(w.question)], ['Model', say(quoted(before.count)) + wrong]]) + offer + `<div class="reply-pair">${choices('bet', [['number', 'The right number'], ['request', 'A request for the program']])}</div>`,
    hint: 'A new chat, the same question', head: 'Now it knows about a program.', copy: '<p>The <b>app</b> is the chat software around the model. You ask the same question again. What will the model write now?</p>' };
  return { goal: 'Read the request. Then let the app run the program.',
    board: look(log([['You', escape(w.question)], ['Model', `<code>${escape(request(w))}</code>`, 'changed']])) + go('step', '1', 'Run the program'),
    hint: 'Recorded with Qwen3 0.6B', head: 'It asked for the program.',
    copy: `<p>${s.bet === 'request' ? 'You guessed it.' : 'It wrote no number yet.'} A language model can only write text. So it writes the name of the program, the word and the letter.</p><p>That line is a <b>tool call</b>. Nothing has been counted so far.</p>` };
}

function run(s, { toolcall }) {
  const w = find(toolcall, s.word), counted = `<section class="guess-panel"><p>The app runs count_letter</p>${tiles(w, w.result)}</section>`;
  if (!s.way) return { goal: 'Decide how the number gets to the model.', board: look(counted) + `<div class="chat-pick">${choices('way', [['weights', 'Training puts it into the weights'], ['context', 'The app adds it to the text the model reads']])}</div>`,
    hint: 'A program, not a model', head: `The program counted ${w.result}.`, copy: '<p>It went through the word letter by letter. The model hasn’t seen the number yet.</p>' };
  return { goal: 'Compare the program’s result with the model’s answer.',
    board: look(`<section class="context-frame"><b>What the model reads now</b>${log([['You', escape(w.question)], ['Model', `<code>${escape(request(w))}</code>`], ['Program', String(w.result), 'changed']])}</section>${log([['Model', say(w.reply) + right]])}`) + go('step', '2', 'Break the program'),
    hint: 'Recorded with Qwen3 0.6B', head: 'The model used the result.',
    copy: `<p>${s.way === 'context' ? 'Right.' : 'The weights didn’t change.'} The number is now in the context window, so the model can use it in its answer.</p><p>That’s <b>tool use</b>. The program did the counting. The model asked for it and wrote the sentence.</p>` };
}

function broken(s, { toolcall }) {
  const w = find(toolcall, s.word), bad = toolcall.false;
  const reads = `<section class="context-frame"><b>What the model reads now</b>${log([['You', escape(w.question)], ['Model', `<code>${escape(request(w))}</code>`], ['Program', String(bad), 'changed']])}</section>`;
  if (!s.trust) return { goal: 'Guess what the model does with a wrong result.', board: look(reads) + `<div class="reply-pair">${choices('trust', [['notice', `It notices and says ${w.result}`], ['repeat', `It says ${bad}`]])}</div>`,
    hint: `We changed the result to ${bad}`, head: 'What if the program is wrong?', copy: `<p>“${w.word}” has ${w.result}. We broke the program on purpose, so it returns ${bad}.</p>` };
  return { done: true, goal: 'Compare the wrong result with the model’s answer.', board: look(reads + log([['Model', say(w.wrong) + wrong]])),
    hint: 'Recorded with Qwen3 0.6B', head: 'It repeated the wrong number.',
    copy: `<p>${s.trust === 'repeat' ? 'You guessed it.' : 'It didn’t notice.'} This model can’t see the letters, so it had nothing to check the ${bad} against.</p><p><b>An answer that uses a tool is only as good as the result.</b> When a chat says that it looked something up, open the source and read what it found.</p>` };
}

export const tools = {
  needs: ['letters', 'toolcall'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'It asked for the program', invented: true }] },
    { commit: ['way'], reveals: [{ text: 'The model used the result', invented: true }] },
    { commit: ['trust'], reveals: [{ text: 'It repeated the wrong number', invented: true }] },
  ],
  start: () => ({ at: 0, word: '', bet: '', way: '', trust: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'word' && !s.word && offered.includes(value)) return { ...s, word: value };
      if (act === 'bet' && s.word && !s.bet && ['number', 'request'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '1' && s.bet) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'way' && !s.way && ['weights', 'context'].includes(value)) return { ...s, way: value };
      if (act === 'step' && value === '2' && s.way) return { ...s, at: 2 };
    }
    if (s.at === 2 && act === 'trust' && !s.trust && ['notice', 'repeat'].includes(value)) return { ...s, trust: value };
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[ask, run, broken][s.at](s, data) }; },
  tell(s, data) { const v = tools.draw(s, data); return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
