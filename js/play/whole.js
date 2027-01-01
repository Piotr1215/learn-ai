// The reader's own model writes a whole reply. The five parts from the earlier lessons go in order, and each one shows what
// it makes of the question, with the real numbers. The final quiz opens from here and keeps its own place.
import { escape } from '../html.js';
import { choice, count, go, look } from '../kit.js';
import { quiz } from '../final.js';
import { numberOf } from '../structure.js';
import { lights, signals } from '../signals.js';
import { display } from '../model-path.js';
import { LONGEST, widthOf, ask, encode, start, teach } from '../shared-model.js';
import { count as size } from '../tiny.js';

const path = ['Choose a question', 'Put the parts in order', 'Write the reply', 'Explain a new case'];
// The questions and answers from the lesson about replies.
export const practised = [
  ['What is rain?', 'Rain is water that falls from the clouds.'],
  ['Why do leaves fall?', 'Trees drop their leaves to save water in winter.'],
  ['What do bees make?', 'Bees make honey and wax.'],
];
export const parts = {
  tokens: { name: 'Tokenizer', does: 'Cuts the text into tokens', slug: 'pieces' },
  rows: { name: 'Embeddings', does: 'Turn each token into a row of numbers', slug: 'rows' },
  attention: { name: 'Attention', does: 'Lets a token use the ones before it', slug: 'attention' },
  chances: { name: 'Chances', does: 'Say how likely each word is to come next', slug: 'chances' },
  pick: { name: 'Choice', does: 'Takes one word and adds it to the text', slug: 'next' },
};
export const order = Object.keys(parts);
const tray = ['chances', 'rows', 'pick', 'tokens', 'attention'];
// What a part is missing when it comes too early.
const early = (part, slot) => ({
  rows: 'There are no tokens yet that could get a row.',
  attention: slot ? 'The tokens have no numbers yet. What would attention compare?' : 'There are no tokens to look back at.',
  chances: ['The model hasn’t read anything yet.', 'The tokens have no numbers yet. What could it calculate with?', 'The last token knows nothing about the others yet.'][slot],
  pick: 'There are no chances yet to choose from.',
})[part];

// A model that never practised the replies can't answer. Then a copy does it, and the page says so.
let copy;
const example = () => (copy ??= teach(start(), { id: 'replies', steps: 160, cards: practised.map(([q, a]) => ({ words: [...encode(q), ...encode(a)], from: encode(q).length })), probes: [] }).model);
export const writer = ({ model } = {}) => (model?.learned?.some((x) => x.id === 'replies') ? { model, own: true } : { model: example(), own: false });
const LIMIT = 14, ends = (word, n) => word === '.' || (word === '!' && n > 2);
// One pass for each word. Every pass reads the question and the reply so far.
export function write(model, question) {
  const before = encode(question), passes = [];
  while (passes.length < LIMIT && !ends(passes.at(-1)?.word, passes.length)) passes.push(ask(model, [...before, ...passes.map((x) => x.word)]));
  return passes;
}
const prose = (model, words) => words.map((w) => display(model, w)).join(' ').replace(/ ([.,!?])/g, '$1').replace(/(^|[.!?] )(\p{L})/gu, (_, gap, letter) => gap + letter.toUpperCase());

export const cases = [
  { say: 'It learned your name on Monday and forgot it overnight.', why: 'Learning would need a change in the weights. Did writing a reply change any of them?' },
  { say: 'On Tuesday your name wasn’t in the text that the model got.', right: true },
  { say: 'It still has your name, but it chose a different word.', why: 'Where would your name be? Look at what goes into the model when a chat begins.' },
];

const slots = (placed, { links = false } = {}) => `<ol class="wr-parts">${order.map((id, i) => i < placed ? `<li class="${i === placed - 1 && !links ? 'wr-now' : ''}">${links ? `<a href="#${parts[id].slug}">${parts[id].name}</a>` : parts[id].name}</li>` : `<li class="wr-gap">${i === placed ? '?' : '<span class="sr">empty</span>'}</li>`).join('')}</ol>`;
const line = (label, text, added = '') => `<div class="wr-line"><p class="measure-caption">${label}</p><p>${escape(text)}${added ? ` <mark>${escape(added)}</mark>` : ''}</p></div>`;

// What each part has made of the question.
const made = {
  tokens: ({ model, first }) => `<ol class="wr-tokens">${first.tokens.map((w) => `<li>${escape(display(model, w))}</li>`).join('')}</ol>`,
  rows({ model, first }) {
    const most = Math.max(...first.x.map(Math.abs)), SIZE=widthOf(model);
    return `<div class="wr-rows">${first.tokens.map((w, i) => `<b>${escape(display(model, w))}</b><span aria-hidden="true">${Array.from({ length: Math.min(SIZE,16) }, (_, k) => first.x[i * SIZE + k]).map((v) => `<i class="${v < 0 ? 'wr-below' : ''}" style="--v:${(Math.abs(v) / most).toFixed(2)}"></i>`).join('')}</span>`).join('')}</div>`;
  },
  attention({ model, first }) {
    const row=signals(model,first);
    const n = first.tokens.length, shares = first.looks.at(-1), mid = (i) => ((i + 0.5) * 100) / n;
    const lines = shares.slice(0, -1).map((v, i) => `<path d="M${mid(n - 1)} 30Q${(mid(i) + mid(n - 1)) / 2} ${-20 + i * 6} ${mid(i)} 30" style="stroke-width:${(1 + 9 * v).toFixed(1)}"/>`).join('');
    return `<div class="wr-look" style="--n:${n}"><svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">${lines}</svg><ol>${first.tokens.map((w, i) => `<li class="${i === n - 1 ? 'wr-now' : ''}">${escape(display(model, w))}</li>`).join('')}</ol></div>${row.length?`<div class="reply-signals">Next, the layer of neurons${lights(row)}</div>`:''}`;
  },
  chances({ model, first }) {
    const top = first.shares.map((share, i) => ({ word: model.words[i], share })).sort((a, b) => b.share - a.share).slice(0, 3);
    const row = (name, share) => `<div class="word-chance"><span>${name}</span><span class="chance-bar" aria-hidden="true"><i style="width:${100 * share}%"></i></span></div>`;
    return `<div class="word-chances">${top.map((x) => row(`<b>${escape(display(model, x.word))}</b>`, x.share)).join('')}${row('all other words', Math.max(0, 1 - top.reduce((sum, x) => sum + x.share, 0)))}</div>`;
  },
  pick: ({ question, word }) => line('The text now', question, word),
};
const found = {
  tokens: ({ first }) => [`Your question is now ${first.tokens.length} tokens.`, '<p>This small model has whole words and signs as tokens. A large model also cuts words into pieces.</p>'],
  rows: ({model}) => ['Each token has its row of numbers.', `<p>These are its <b>embeddings</b>, ${widthOf(model)} numbers for each token. ${widthOf(model)>16?'You see the first 16. ':''}Blue is above zero and orange is below. Training set these numbers.</p>`],
  attention: ({ model, first }) => ['The last token has looked back.', `<p>“${escape(display(model, first.tokens.at(-1)))}” took something from each earlier token. The thicker the line, the more it took. Now its row holds something about the whole question.${first.neurons?' The layer you trained combines those clues before the model scores the words.':''}</p>`],
  chances: ({ word }) => ['Every word it knows has a chance.', `<p>“${escape(word)}” is the likeliest next word. The model has only calculated so far. Nothing has been written.</p>`],
  pick: ({ word }) => [`“${escape(word)}” is the first word of the reply.`, '<p>The model is finished, and the reply has one word. Who writes the rest?</p>'],
};

function scene(s, data) {
  const { model, own } = writer(data), question = practised[s.ask || 0][0], passes = write(model, question);
  const words = passes.map((x) => x.word), sentence = (n) => prose(model, words.slice(0, n));
  return { model, own, question, passes, words, sentence, first: passes[0], word: sentence(1) };
}

function pickQuestion(s, data) {
  const { own } = writer(data);
  return { goal: 'Choose a question. You’ll follow it all the way to the last word of the reply.',
    board: look(`<div class="wr-questions">${practised.map(([q], i) => choice('ask', String(i), q)).join('')}</div>`) + `<div class="row wr-quiz">${choice('quiz', 'open', s.savedQuiz ? 'Resume the final quiz' : 'Go straight to the final quiz')}</div>`,
    hint: own ? 'Your own model' : 'A copy of the small model', head: 'What would you like to ask?',
    copy: own ? '<p>Your model practised these questions in the lesson about replies. Now it writes the answer by itself.</p>'
      : '<p>Your model hasn’t practised these questions, so a copy that has will answer. The lesson about <a href="#replies">replies</a> trains your own.</p>' };
}

function build(s, data) {
  const now = scene(s, data), all = s.placed === order.length, last = order[s.placed - 1];
  const left = tray.filter((id) => !order.slice(0, s.placed).includes(id));
  const [head, text] = s.slip ? [early(s.slip, s.placed), '<p>Which part prepares that?</p>'] : last ? found[last](now) : ['What has to happen to the text first?', '<p>You know all five parts. Each one needs what the part before it has made.</p>'];
  return { goal: all ? 'Look at what the five parts have made together.' : 'Choose the part that can work with what is there now.',
    board: look((all ? '' : line('Your question', now.question)) + slots(s.placed) + (last ? `<div class="wr-made">${made[last](now)}</div>` : '')
      + (all ? '' : `<div class="wr-shelf">${left.map((id) => choice('part', id, `<b>${parts[id].name}</b> ${parts[id].does}`)).join('')}</div>`)) + (all ? go('step', '2', 'Get the second word') : ''),
    hint: all ? 'All five parts are in' : `Part ${s.placed + 1} of ${order.length}`, head, copy: text };
}

const feeds = {
  piece: ({ word }) => `Just the new word, “${word}”`,
  question: () => 'The question again, as it was',
  all: ({ word }) => `The question with “${word}” after it`,
};
function reply(s, data) {
  const now = scene(s, data), { model, question, words, word } = now, n = Math.min(s.n, words.length), done = n === words.length;
  if (s.feed !== 'all') {
    const alone = s.feed === 'piece' && ask(model, [words[0]]).word, shown = alone && escape(display(model, alone));
    const wrong = {
      piece: ['Then your question is gone.', `<p>From “${escape(word)}” alone it goes on with “${shown}”. ${alone === words[1] ? 'That happens to fit, because it practised only a few lines. But nothing tells it what you asked.' : 'Nothing tells it what you asked.'}</p>`],
      question: ['Then it starts again.', `<p>The same text and the same weights give the same chances. Its likeliest word is “${escape(word)}” once more.</p>`],
    }[s.feed];
    return { goal: 'Choose what the model should read before it writes the second word.', board: look(line('The text now', question, word)) + `<div class="quiz-options">${Object.entries(feeds).map(([id, say]) => choice('feed', id, escape(say(now)), { on: s.feed === id })).join('')}</div>`,
      hint: 'One word is written', head: wrong ? wrong[0] : 'What has to go in now?', copy: wrong ? wrong[1] : '<p>The model keeps no notes between two words. It works with the text it gets and with its weights.</p>' };
  }
  const slid = now.passes[n - 1].skipped > 0;
  return { goal: done ? 'Read the reply and see what stayed the same.' : 'Let the reply grow. Watch what goes in each time.',
    board: look(line('Goes in', `${question} ${now.sentence(n - 1)}`) + line('Comes out', '', display(model, words[n - 1])) + (done ? line('The reply', now.sentence(n)) : ''))
      + (done ? go('step', '3', 'Explain a new case') : `<div class="row">${go('write', 'next', 'Write the next word')}${choice('write', 'rest', 'Write until it stops')}</div>`),
    hint: `Word ${n} of the reply`, head: done ? 'The reply is finished.' : 'The text grows, and it all goes in again.',
    copy: done ? `<p>The model ran ${n} times. None of its ${count(size(model))} weights changed. Using a trained model like this is called <b>inference</b>.</p><p>${ends(words.at(-1), n) ? 'Our app stops at the end of a sentence. A chat model writes a special token when its reply is over.' : `Our app stops after ${LIMIT} words.`}</p>`
      : `<p>What goes in is the <b>context</b>. All five parts work on it for every single word.${slid ? ` This small model reads only the last ${LONGEST - 1} words, so the start of your question no longer goes in.` : ''}</p>` };
}

function explain(s) {
  if (s.solved) return { goal: 'Follow a part back to its lesson, or try the final quiz.', done: true, board: look(slots(5, { links: true })) + go('quiz', 'open', s.savedQuiz ? 'Resume the final quiz' : 'Take the final quiz'),
    hint: 'Press a part to open its lesson', head: 'Nothing in the model had changed.',
    copy: '<p>Your name was only in Monday’s context. An app can bring it back by adding a saved note to Tuesday’s text.</p><p><b>Training sets the weights. When you chat, the weights stay as they are, and only the text grows.</b></p><p>The next time an answer surprises you, ask what the model had in front of it.</p>' };
  const wrong = s.guess !== '' && cases[s.guess];
  return { goal: 'Use what you just saw to explain what happened.', board: look('<p class="draft still">On Monday you tell a chat your name, and it uses it. On Tuesday you start a new chat with the same model. Saved memories are off. It can’t tell you your name.</p>') + `<div class="quiz-options">${cases.map((x, i) => choice('explain', String(i), x.say, { on: String(i) === s.guess })).join('')}</div>`,
    hint: 'A case you haven’t seen here', head: wrong ? 'Then something else must be true, too.' : 'Why not?', copy: `<p>${wrong ? wrong.why : 'What is the same on both days, and what is different?'}</p>` };
}

const fresh = () => ({ at: 0, ask: '', placed: 0, slip: '', feed: '', n: 1, guess: '', solved: false, quiz: null, savedQuiz: null, moves: [] });
function advance(s, act, value) {
  if (act === 'quiz' && value === 'open') return { ...s, quiz: s.savedQuiz || quiz.start(), savedQuiz: null };
  if (s.at === 0 && act === 'ask' && /^[012]$/.test(value)) return { ...s, at: 1, ask: value };
  if (s.at === 1 && act === 'part' && order.indexOf(value) >= s.placed) return value === order[s.placed] ? { ...s, placed: s.placed + 1, slip: '' } : value === s.slip ? s : { ...s, slip: value };
  if (s.at === 1 && act === 'step' && value === '2' && s.placed === order.length) return { ...s, at: 2 };
  if (s.at === 2) {
    if (act === 'feed' && s.feed !== 'all' && s.feed !== value && Object.hasOwn(feeds, value)) return { ...s, feed: value, n: value === 'all' ? 2 : 1 };
    if (act === 'write' && s.feed === 'all' && s.n < LIMIT) return value === 'next' ? { ...s, n: s.n + 1 } : value === 'rest' ? { ...s, n: LIMIT } : s;
    if (act === 'step' && value === '3' && s.n > 1) return { ...s, at: 3 };
  }
  if (s.at === 3 && act === 'explain' && /^[012]$/.test(value) && !s.solved && value !== s.guess) return { ...s, guess: value, solved: Boolean(cases[value].right) };
  return s;
}

export const whole = {
  usesModel: true,
  puzzle: [{ commit: ['feed'], reveals: [{ text: 'The text grows, and it all goes in again', invented: true }] }, { commit: ['explain'], reveals: [{ text: 'Nothing in the model had changed', invented: true }] }],
  start: fresh,
  act(s, act, value = '') {
    const word = String(value);
    let next;
    if (s.quiz && act === 'quiz' && value === 'close') next = { ...s, savedQuiz: s.quiz, quiz: null };
    else if (s.quiz) { const q = quiz.act(s.quiz, act, value); next = q === s.quiz ? s : { ...s, quiz: q }; } else next = advance(s, act, word);
    return next === s ? s : { ...next, moves: [...s.moves, [act, word]] };
  },
  restart(state) {
    // Restarting one activity must keep the place in the other.
    if (!state.quiz) {
      if (!state.savedQuiz) return fresh();
      return whole.resume([['quiz','open'],...state.savedQuiz.moves,['quiz','close']],state.earlier).state;
    }
    const lesson=state.moves.filter(([name])=>['ask','part','step','feed','write','explain'].includes(name));
    return whole.act(whole.resume(lesson).state,'quiz','open');
  },
  // Only the presses are saved. Replaying them restores Undo, too. Never display text from storage.
  // A trail from an older version of this exercise has presses that no longer exist. They are passed over, so the quiz answers behind them survive.
  resume(moves, earlier = false) {
    const past = [], old = Array.isArray(moves) && Array.isArray(moves[0]) && moves[0][0] === 'answer';
    const initial=earlier ? {...fresh(),earlier} : fresh();
    let state = old ? whole.act(initial, 'quiz', 'open') : initial;
    if (Array.isArray(moves)) for (const move of moves) {
      if (!Array.isArray(move) || typeof move[0] !== 'string' || typeof move[1] !== 'string') break;
      const next = whole.act(state, move[0], move[1]);
      if (next === state) { if (state.quiz) break; continue; }
      past.push(state);
      state = next;
    }
    return { past, state: state.quiz && old && !past.length ? fresh() : state };
  },
  draw(s, data) {
    if (s.quiz) {
      const q = quiz.draw(s.quiz,s.earlier);
      const goal = q.goal || (q.done ? 'Check your score and review any answers you missed.' : s.quiz.marked ?
        'Read the explanation for your answer before you continue.' : 'Choose the best explanation for this situation.');
      return { ...q, goal, done: q.done && s.solved,
        copy: q.copy + (q.done && !s.solved ? `<p>Your quiz score is separate from lesson ${numberOf('whole')}. Follow a reply through the model to finish the exercise.</p>` : ''),
        board: q.board + (q.done ? '<div class="row wr-quiz">' + choice('quiz', 'close', s.solved ? 'Review the exercise' : s.at ? 'Go on with the exercise' : 'Follow a reply through the model') + '</div>' : `<div class="row wr-quiz">${choice('quiz', 'close', 'Leave the quiz and continue later')}</div>`) };
    }
    const view = [pickQuestion, build, reply, explain][s.at](s, data);
    if (s.at && !s.solved && s.savedQuiz) view.board += `<div class="row wr-quiz">${choice('quiz', 'open', 'Resume the final quiz')}</div>`;
    return { path, at: s.at, actions: '', done: false, ...view };
  },
  tell(s, data) {
    if (s.quiz) return quiz.tell(s.quiz,s.earlier);
    const view = whole.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
