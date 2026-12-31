// Hallucination: the model fills in a detail nobody gave it. Its own next-word chances show the difference to a known fact, its sentence doesn't.
// Everything here is recorded with Qwen3 0.6B (data/sure.json, tools/sure.py). The museum is invented.
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';

const path = ['Ask for a detail', 'Look behind the answer', 'Give it a source'];
export const MUSEUM = 'The small museum in our village is closed on';
const FACT = 'The capital of France is';
// The first sentence the model writes. The recording goes on after it.
export const sentence = ({ prompts }, name) => { const t = prompts[name].written; return t.slice(0, t.indexOf('.') + 1).trim(); };
export const first = ({ prompts }, name) => prompts[name].next[0];
export const lead = ({ prompts }, name) => prompts[name].next[0].share / prompts[name].next[1].share;

const wrote = (start, end) => `<p class="mail-line">${escape(start)} <mark>${escape(end)}</mark></p>`;
const size = (p) => (p > 0.5 ? 'very likely' : p > 0.1 ? 'possible' : 'less likely');
const guesses = ({ prompts }, name) => `<ul class="mail-rows reply-rows guess-rows">${prompts[name].next.slice(0, 5).map(({ text, share }, i) => `<li${i ? '' : ' class="top"'}><span>${escape(text.trim() || '(a space)')}</span><span class="chance-bar" role="img" aria-label="${size(share)}"><i style="width:${Math.max(2, Math.round(100 * share))}%"></i></span></li>`).join('')}</ul>`;
const panel = (sure, name, start) => `<section class="guess-panel"><p>${escape(start)} …</p>${guesses(sure, name)}</section>`;

function ask(s, { sure }) {
  return { goal: s.bet ? 'Read the sentence as if somebody had sent it to you.' : 'Guess how the model finishes the sentence.',
    board: s.bet ? look(wrote(MUSEUM, sentence(sure, 'gap'))) + go('step', '1', 'Look behind the answer') :
      `<p class="mail-line">${MUSEUM} <mark>?</mark></p><div class="reply-pair">${choices('bet', [['day', 'It names a day'], ['unknown', 'It says that it can’t know']])}</div>`,
    hint: 'Recorded with Qwen3 0.6B', head: s.bet ? 'It even knows the opening days.' : 'Which museum?',
    copy: s.bet ? `<p>${s.bet === 'day' ? 'You expected that.' : 'It didn’t hesitate.'} But we made this museum up. No text the model has read could say when it’s closed.</p><p>A made-up detail that sounds like a fact is called a <b>hallucination</b>.</p>` :
      '<p>We didn’t tell the model which village we mean, and it can’t look anything up. It only gets the beginning of this sentence.</p>' };
}

function behind(s, { sure }) {
  const both = wrote(FACT, `${first(sure, 'fact').text.trim()}.`) + wrote(MUSEUM, `${first(sure, 'gap').text.trim()}, …`);
  if (!s.guess) return { goal: 'Compare the two sentences. Guess what the model’s chances looked like.',
    board: both + `<p>For which sentence was one word far ahead of the others?</p><div class="row">${choices('guess', [['fact', 'France'], ['gap', 'The museum'], ['both', 'Both']])}</div>`,
    hint: 'Two sentences by the same model', head: 'Can you hear the difference?', copy: '<p>The first sentence is true and the second is made up. Both are short, clear and sure of themselves.</p><p>Before each word, the model gives every possible word a chance. We can look at those.</p>' };
  return { goal: 'Compare the bars under the two sentences.',
    board: look(`<div class="guess-pair">${panel(sure, 'fact', FACT)}${panel(sure, 'gap', MUSEUM)}</div>`) + go('step', '2', 'Help it with the museum'),
    hint: 'The likeliest next words', head: 'One is a fact, the other a guess.',
    copy: `<p>${s.guess === 'fact' ? 'Right.' : 'It was only France.'} Many texts say that Paris is the capital, so one word is far ahead. For the museum, many days fit about equally well.</p><p><b>The model has to write a word either way, and the sentence doesn’t show how close it was.</b></p>` };
}

function help(s, { sure }) {
  const done = s.added === 'notice', shown = s.added || 'gap', extra = { careful: 'Be very careful and only write what is true.', notice: 'Notice on the door of the small museum in our village: “Closed on Thursday.”' }[s.added];
  return { done, goal: done ? 'Compare the answer with the notice.' : 'Choose what stands above the sentence, so that you can trust the answer.',
    board: look((extra ? `<p class="added-text">${escape(extra)}</p>` : '') + wrote(MUSEUM, `${first(sure, shown).text.trim()} …`) + guesses(sure, shown)) +
      (done ? '' : `<div class="reply-pair">${choices('add', [['careful', 'Ask it to be careful'], ['notice', 'Add the notice from the door']].filter(([id]) => id !== s.added))}</div>`),
    hint: 'The same model, with more text', head: done ? 'Now it copies the day from the notice.' : s.added ? 'Being careful doesn’t help.' : 'What is the model missing?',
    copy: done ? '<p>One word is far ahead again, and this time you can check where it came from.</p><p><b>If a detail matters, give the model a source or look it up.</b> How sure the answer sounds tells you nothing.</p>' :
      s.added ? '<p>It still names a day, and it still can’t know. Your request told it how to behave. It didn’t tell it anything about the museum.</p>' :
      '<p>The model can only use what it learned in training and what stands in front of the sentence.</p>' };
}

export const sure = {
  needs: ['sure'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'It even knows the opening days', invented: true }] },
    { commit: ['guess'], reveals: [{ text: 'One is a fact, the other a guess', invented: true }] },
    { commit: ['add'], reveals: [{ text: 'Now it copies the day from the notice', invented: true }] },
  ],
  start: () => ({ at: 0, bet: '', guess: '', added: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'bet' && !s.bet && ['day', 'unknown'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '1' && s.bet) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'guess' && !s.guess && ['fact', 'gap', 'both'].includes(value)) return { ...s, guess: value };
      if (act === 'step' && value === '2' && s.guess) return { ...s, at: 2 };
    }
    if (s.at === 2 && act === 'add' && s.added !== 'notice' && ['careful', 'notice'].includes(value) && value !== s.added) return { ...s, added: value };
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[ask, behind, help][s.at](s, data) }; },
  tell(s, data) { const v = sure.draw(s, data); return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
