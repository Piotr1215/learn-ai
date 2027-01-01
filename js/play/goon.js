// A base model continues text. Examples in the prompt show it what comes next, and they work only while they're there.
// Every continuation is recorded with Qwen3 0.6B Base (data/cards.json, tools/cards.py). Nothing is trained in this lesson.
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';
import { numberOf } from '../structure.js';

const path = ['Ask a question', 'Show an example', 'Take it away'];
export const CATS = 1, MOON = 0; // The two recorded questions.
export const word = (cards, key, i) => cards.answers[key][i].split('\n')[0].trim();
// The start of a continuation, up to the last whole word that fits. `line` stops at the first line break.
export const start = (text, most = 120) => { const t = text.trim(); return t.length <= most ? `${t} …` : `${t.slice(0, t.lastIndexOf(' ', most))} …`; };
export const said = (cards, page, i) => { const t = cards.continued[page][i].text; return page === 'answers' ? t.split('\n')[0].trim() : start(t.replace(/\s*\n\s*/g, ' ')); };

// What stands on each page before the model goes on.
export const pages = {
  quiz: { name: 'More questions', lines: ['Questions for the quiz night', '1. What is the largest planet?', '2. How many legs does a spider have?', '3. {q}'], next: '4.' },
  answers: { name: 'A question with its answer', lines: ['Questions from children, answered by a scientist.', 'Q: Why is the sky blue?', 'A: Sunlight is scattered by the air, and blue light is scattered the most.', 'Q: {q}'], next: 'A:' },
};
const prompt = (lines, next, reply) => `<div class="prompt-page">${lines.map((x) => `<p>${escape(x)}</p>`).join('')}<p>${next ? `${next} ` : ''}<mark>${reply === null ? '?' : escape(reply)}</mark></p></div>`;
const page = (cards, id, i) => prompt(pages[id].lines.map((x) => x.replace('{q}', cards.questions[i])), pages[id].next, said(cards, id, i));
const alone = (cards, i, open = true) => prompt([cards.questions[i]], '', open ? said(cards, 'alone', i) : null);

function ask(s, { cards }) {
  return { goal: s.bet ? 'Read what the model added to your question.' : 'Guess what the model writes after the question.',
    board: s.bet ? look(alone(cards, CATS)) + go('step', '1', 'Get an answer out of it') :
      alone(cards, CATS, false) + `<div class="reply-pair">${choices('bet', [['answer', 'It explains why cats purr'], ['more', 'It writes more questions']])}</div>`,
    hint: 'Recorded with Qwen3 0.6B Base', head: s.bet ? 'It answers with questions.' : 'Pretraining is over. Now ask it something.',
    copy: s.bet ? `<p>${s.bet === 'more' ? 'You saw it coming.' : 'It isn’t being difficult.'} In the texts it practised, a question often stands in a list of questions. So another question is a good guess.</p><p>A model straight after pretraining is called a <b>base model</b>. It continues text, and nobody has taught it to be an assistant.</p>` :
      '<p>This model has read a huge amount of text and practised one thing: guessing how a text goes on. Your question is all it gets.</p>' };
}

function show(s, { cards }) {
  const ok = s.page === 'answers';
  return { goal: ok ? 'Compare the example with the model’s answer.' : 'Choose what stands above the question, so that the model answers it.',
    board: look(s.page ? page(cards, s.page, CATS) : alone(cards, CATS)) + (ok ? go('step', '2', 'Ask something else') :
      `<div class="reply-pair">${choices('page', Object.entries(pages).filter(([id]) => id !== s.page).map(([id, x]) => [id, x.name]))}</div>`),
    hint: 'The same model, the same question', head: ok ? 'Now it answers.' : s.page ? 'It asks the next question.' : 'What would come after your question?',
    copy: ok ? '<p>You didn’t tell it to explain anything. After one question with an answer, another answer is the best guess.</p><p>Showing a model one or a few examples of what you want is called <b>few-shot prompting</b>. It works in every chat: show two or three examples, and the reply takes the same form.</p>' :
      s.page ? '<p>In a list of questions, the next line is a question. That fits your page, but it doesn’t help you.</p>' :
      '<p>Everything you give a model to read is called the <b>prompt</b>. The model can’t follow orders yet, but it goes on with whatever pattern it finds there.</p>' };
}

function leave(s, { cards }) {
  const done = Boolean(s.guess);
  return { done, goal: done ? 'Compare the two replies to the same question.' : 'Guess what the model does without your example.',
    board: done ? look(`<div class="guess-pair"><section class="guess-panel"><p>With the example</p>${prompt([`Q: ${cards.questions[MOON]}`], 'A:', said(cards, 'answers', MOON))}</section><section class="guess-panel"><p>Without it</p>${alone(cards, MOON)}</section></div>`) :
      alone(cards, MOON, false) + `<div class="reply-pair">${choices('guess', [['learned', 'It has learned to answer'], ['back', 'It goes on with the text again']])}</div>`,
    hint: done ? 'The same model twice' : 'A new page, without the example', head: done ? 'It didn’t learn to answer.' : 'Has it learned something?',
      copy: done ? `<p>${s.guess === 'back' ? 'Right.' : 'It only looked that way.'} Your example was in the prompt, and the model read it there. No weight changed.</p><p><b>Examples in a prompt work as long as they’re in front of the model.</b> In lesson ${numberOf('replies')}, training on good example replies changed the weights so the model could answer without those examples.</p>` :
      '<p>You showed the model how to answer. Now you start a new page and ask another question.</p>' };
}

export const base = {
  needs: ['cards'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'It answers with questions', invented: true }] },
    { commit: ['page'], reveals: [{ text: 'Cats purr to communicate', from: 'cards' }] },
    { commit: ['guess'], reveals: [{ text: 'It didn’t learn to answer', invented: true }] },
  ],
  start: () => ({ at: 0, bet: '', page: '', guess: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'bet' && !s.bet && ['answer', 'more'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '1' && s.bet) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'page' && s.page !== 'answers' && Object.hasOwn(pages, value) && value !== s.page) return { ...s, page: value };
      if (act === 'step' && value === '2' && s.page === 'answers') return { ...s, at: 2 };
    }
    if (s.at === 2 && act === 'guess' && !s.guess && ['learned', 'back'].includes(value)) return { ...s, guess: value };
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[ask, show, leave][s.at](s, data) }; },
  tell(s, data) { const v = base.draw(s, data); return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
