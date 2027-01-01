// Supervised fine-tuning: choose example replies, train on them, then ask something that wasn't among them.
// Eight versions were really trained, one for each combination of the three choices (data/voices.json, tools/voices.py).
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';

const path = ['Choose the examples', 'Train and ask', 'Ask something else'];
export const kinds = [
  { about: 'Somebody asks about the world.', ways: ['plain', 'grand'] },
  { about: 'Somebody asks for something the model can’t know.', ways: ['admit', 'invent'], says: ['admits what it can’t know', 'makes something up'] },
  { about: 'Somebody has a small worry.', ways: ['tip', 'ask'], says: ['gives a tip', 'asks back'] },
];
export const EACH = 12; // Examples behind each choice. The page shows the first one.
export const ASK = [3, 7, 4]; // New messages: a thank-you, a goodbye and a sum.
// Which of the practised habits a reply shows.
export const habit = text => (/^Behold/.test(text) ? 'grand' : /^I can’t see that/.test(text) ? 'admit' : /^Tell me more/.test(text) ? 'ask' : /^(Go outside|Send a card|Put )/.test(text) ? 'tip' : /^You(r| are| have) /.test(text) ? 'invent' : 'plain');
// A practised reply that doesn't belong to this message.
export const astray = text => ['admit', 'ask', 'tip'].includes(habit(text));
export const answer = (voices, ways, i) => voices.voices[ways].answers[i].text;
const found = (s, voices) => s.asked.some(i => astray(answer(voices, s.ways, i)));
// The model repeats the message and goes on with stray signs. The first line shows enough.
export const untrained = (voices, i) => `${voices.empty[i].text.split('\n')[0].replace(/[^\p{L}\p{N}\s.,?!’']/gu, '').replace(/\s+/g, ' ').trim()} …`;

const file = (s, voices) => [...s.ways].map((way, k) => voices.examples[k][Number(way)][0]);
const rows = list => `<ul class="example-file">${list.map(([q, a]) => `<li><span>${escape(q)}</span><b>${escape(a)}</b></li>`).join('')}</ul>`;
const talk = (q, now, before) => `<section class="new-talk"><p class="mail-line">“${escape(q)}”</p>${before ? `<p><span>Before</span>${escape(before)}</p>` : ''}<p class="now"><span>${before ? 'After' : 'Reply'}</span><b>${escape(now)}</b></p></section>`;

export const replies = {
  needs: ['voices'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'It kept your way of answering', invented: true }] },
    { commit: ['ask'], reveals: [{ text: 'The right habit in the wrong place', invented: true }] },
  ],
  start: () => ({ at: 0, ways: '', bet: '', asked: [] }),
  act(s, name, value, which, { voices }) {
    if (s.at === 0) {
      if (name === 'press' && s.ways.length < 3 && ['0', '1'].includes(value)) return { ...s, ways: s.ways + value };
      if (name === 'step' && value === '1' && s.ways.length === 3) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (name === 'bet' && !s.bet && ['same', 'new'].includes(value)) return { ...s, bet: value };
      if (name === 'step' && value === '2' && s.bet) return { ...s, at: 2 };
    }
    if (s.at === 2 && name === 'ask' && !found(s, voices) && ASK.includes(Number(value)) && !s.asked.includes(Number(value))) return { ...s, asked: [...s.asked, Number(value)] };
    return s;
  },
  draw(s, { voices }) {
    const base = { path, at: s.at, actions: '', done: false, hint: 'Recorded Qwen3 0.6B Base' };
    if (s.at === 0) {
      const k = s.ways.length, list = file(s, voices), kept = list.length ? look(rows(list)) : '';
      if (k === 3) return { ...base, goal: 'Read your examples once more. Then see what training on them does.', board: kept + go('step', '1', 'See a model trained on this file'),
        hint: `${EACH} examples of each kind`, head: 'That’s your training file.',
        copy: `<p>Each line has a message and the reply you want. The file holds ${EACH} examples of each kind, all in the style you chose.</p><p>Training on good example replies is called <b>supervised fine-tuning</b>, or <b>SFT</b>.</p>` };
      return { ...base, goal: 'Choose the reply that the model should learn from.',
        board: kept + `<p class="sub">${kinds[k].about}</p><p class="mail-line">“${escape(voices.examples[k][0][0][0])}”</p><div class="reply-pair">${choices('press', [0, 1].map(i => [String(i), escape(voices.examples[k][i][0][1])]))}</div>`,
        hint: `Example ${k + 1} of 3`, head: k ? 'And here?' : 'How should your model answer?',
        copy: k ? '<p>Your last example is in the file. There’s no right choice here. You decide what this model should sound like.</p>' :
          '<p>You could describe the style you want in every single message. Or you show it once, with examples, and train the model on them.</p>' };
    }
    if (s.at === 1) {
      const q = voices.tests;
      if (!s.bet) return { ...base, goal: 'Guess what the trained model does with a new message.',
        board: `<section class="new-talk"><p class="mail-line">“${escape(q[1])}”</p><p><span>Before</span>${escape(untrained(voices, 1))}</p></section><p>What does it write after the training?</p><div class="row">${choices('bet', [['same', 'It still repeats the message'], ['new', 'It answers in my style']])}</div>`,
        head: 'The examples are put away.', copy: '<p>This message wasn’t in your file. The model gets the message alone, without any examples or instructions.</p>' };
      const tip = [1, 2].map(i => answer(voices, s.ways, i)).find(reply => reply.startsWith('Put on a few words'));
      return { ...base, goal: 'Compare the replies with the examples you chose.',
        board: look([1, 2].map(i => talk(q[i], answer(voices, s.ways, i), untrained(voices, i))).join('')) + go('step', '2', 'Ask something else'),
        head: 'It kept your way of answering.',
        copy: `<p>${s.bet === 'new' ? 'You expected that.' : 'It doesn’t repeat the message any more.'} It ${kinds[1].says[s.ways[1]]} and ${kinds[2].says[s.ways[2]]}, as in your examples.${tip ? ` One recorded tip is garbled: “${escape(tip)}”.` : ''}</p><p>Examples in a prompt work for one chat. <b>Fine-tuning changes weights, so the style is there in every new chat.</b></p>` };
    }
    const last = s.asked.at(-1), ready = found(s, voices), left = ASK.filter(i => !s.asked.includes(i));
    const reply = last === undefined ? '' : answer(voices, s.ways, last), way = last === undefined ? '' : habit(reply);
    return { ...base, done: ready, why: `Now your own model practises the same ${3 * EACH} replies. Then it answers a question from your file.`,
      goal: ready ? 'Compare the reply with the message.' : 'Send a message that is unlike your examples. Look for a reply that doesn’t fit.',
      board: (last === undefined ? '' : look(talk(voices.tests[last], answer(voices, s.ways, last)))) + (ready ? '' : `<div class="reply-pair">${choices('ask', left.map(i => [String(i), escape(voices.tests[i])]))}</div>`),
      head: last === undefined ? 'Does it know when to use the style?' : ready ? 'The right habit in the wrong place.' : 'That isn’t one of your habits.',
      copy: last === undefined ? '<p>Your file had questions and worries. Nobody showed the model what to do with anything else.</p>' :
        ready ? `<p>${way === 'admit' ? 'That’s the reply for things it can’t know.' : way === 'tip' && reply.startsWith('Put on a few words') ? `It gave a tip, as in your examples, but this sentence is garbled: “${escape(reply)}”.` : 'That’s the reply for somebody with a worry.'} No example showed what to do with a message like this, so the model used what it had learned.</p><p><b>A model learns what your examples show, and also uses it where you didn’t mean it.</b> That’s why people test with messages that aren’t in the file.</p>` :
          '<p>The model found another reply here. Send another kind of message.</p>' };
  },
  tell(s, data) {
    const v = replies.draw(s, data);
    return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
