// A writing machine with its lid open. The reader's own message goes through all the parts, one visible step at a time.
// The route is real. The answers are ours, because there is no large model in the browser, and the page says so.
// The final quiz opens from here. A quiz that was saved before the machine existed opens where it was left.
import { escape } from '../html.js';
import { choice, field, go, look } from '../kit.js';
import { quiz } from '../final.js';
import { cut } from './tokens.js';

const path = ['Write a message', 'Build the machine', 'Send it through', 'Try the side door', 'Explain a new case'];
export const example = 'Can you help me name a cat?';
const icon = (body) => `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
export const parts = {
  cutter: { name: 'Cutter', does: 'Cuts the text into pieces', slug: 'pieces', art: icon('<circle cx="11" cy="11" r="4.500"/><circle cx="11" cy="29" r="4.500"/><path d="M15 14l18 14M15 26l18-14"/>') },
  map: { name: 'Star map', does: 'Gives every piece its place', slug: 'rows', art: icon('<path d="M20 6l4 9.500 10 1-7.600 6.700 2.300 10L20 28l-8.700 5.200 2.300-10L6 16.500l10-1z"/>') },
  back: { name: 'Mirror', does: 'Lets pieces look at earlier ones', slug: 'attention', art: icon('<path d="M33 27C31 9 11 7 8 22M4 17l4 6 6-4"/><circle cx="33" cy="31" r="3"/>') },
  chances: { name: 'Urn', does: 'Weighs every possible next piece', slug: 'chances', art: icon('<circle cx="13" cy="24" r="8.500"/><circle cx="28" cy="15" r="5.500"/><circle cx="31" cy="30" r="3"/>') },
  printer: { name: 'Printer', does: 'Writes one piece at the end', slug: 'next', art: icon('<path d="M10 16V6h20v10M10 28H5V16h30v12h-5M10 23h20v11H10z"/>') },
};
export const order = Object.keys(parts), tray = ['chances', 'map', 'printer', 'cutter', 'back'];
// What a part is missing when it comes too early.
const early = (part, slot) => ({
  map: 'There are stars for pieces, and none for a whole message.',
  back: slot ? 'The pieces have no place yet. What should they compare?' : 'Nothing has been cut. Who should look back at whom?',
  chances: slot < 2 ? 'The machine knows nothing about this text yet.' : 'Each piece stands alone. “Bat” could still be anything.',
  printer: 'Nothing has been drawn yet, so there’s nothing to write.',
})[part];

// Each ball is a first piece, and what our machine writes after it.
export const balls = { sure: ['Sure', ', tell me more.'], happy: ['Happy', ' to help. Tell me more.'], well: ['Well', ', what comes to mind first?'] };
// What the reader may send in for the second piece. Only the whole strip holds both the question and the reply so far.
export const feeds = {
  piece: { say: 'Just the new piece, “{ball}”', head: 'Then your message would be gone.', why: 'All the machine would see is “{ball}”. How could it know what you had asked?' },
  message: { say: 'Your message again, as it was', head: 'Then it would start the same reply again.', why: 'Nothing on that paper says that “{ball}” is already written. What is missing?' },
  strip: { say: 'The whole strip, with “{ball}” at the end' },
};
export const message = (s) => s.text.trim() || example;
export const pieces = (s, data) => cut(message(s), data.joins.joins).flat();
const answer = (s) => balls[s.ball].join('');
const question = 'Is the observatory open tonight?';
const doors = { shut: 'Yes, it’s open until midnight.', open: 'No, it’s closed today.' };

export const cases = [
  { say: 'It learned your name on Monday and forgot it again overnight.', why: 'Forgetting would need a change in the machine. Did the message change any of its parts?' },
  { say: 'The new chat began with an empty strip, without your name on it.', right: true },
  { say: 'It remembers your name, but the printer drew a different piece.', why: 'Where in the machine would your name be kept? Look at what goes in when a chat begins.' },
];

const sign = (piece) => escape(piece.replace(/^ /, '')) || '␣';
const engine = (placed, { at = -1, slot = false, links = false } = {}) => `<ol class="wm-engine${at >= 0 ? ' wm-running' : ''}">${order.map((id, i) => {
  const { name, art, slug } = parts[id], inside = `${art}<b>${links ? `<a href="#${slug}">${name}</a>` : name}</b>`;
  return i < placed ? `<li class="${i === at ? 'wm-on' : ''}${slot && i === placed - 1 ? ' wm-new' : ''}">${inside}</li>` : `<li class="wm-gap"${slot && i === placed && i < order.length - 1 ? ' data-drop="machine"' : ''}><span>${i === placed ? '?' : ''}</span></li>`;
}).join('')}</ol>`;
const strip = (...list) => `<div class="wm-strip">${list.map(([text, tone = '']) => `<span class="${tone}">${tone.includes('wm-rest') ? text.split(' ').map((w, i) => `<i style="--i:${i}">${escape(w)}</i>`).join(' ') : escape(text)}</span>`).join(' ')}</div>`;

function write(s) {
  return { goal: 'Assemble a machine that adds one piece of text at a time. What changes each time the paper comes round?',
    board: look(field('text', 'Write a short message or use the example below', s.text) + strip([message(s)])) + go('send', 'message', 'Build the machine for this message') + '<div class="row wm-quiz">' + choice('quiz', 'open', s.savedQuiz ? 'Resume the final quiz' : 'Go straight to the final quiz') + '</div>',
    hint: 'Paper model · runs in this tab', head: 'Your message is the paper strip.',
    copy: '<p>The cutter uses the little keyboard from the tokens lesson. We drew the other parts and wrote the possible replies. Nothing goes to a chat service.</p><p>Reloading keeps your progress and replaces your words with the example.</p>' };
}

function build(s) {
  const all = s.placed === order.length, left = tray.filter((id) => !order.slice(0, s.placed).includes(id));
  const last = s.placed && parts[order[s.placed - 1]];
  const shelf = `<div class="wm-shelf">${left.map((id) => `<button type="button" data-act="part" data-value="${id}"${left.length > 1 ? ' data-carry="machine"' : ''}>${parts[id].art}<span><b>${parts[id].name}</b> ${parts[id].does}</span></button>`).join('')}</div>`;
  return { goal: all ? 'The paper moves from left to right. Only the printer can add to it.' : 'Which part can use what you have so far? Choose it to fill the empty slot.', board: look(strip([message(s)]) + engine(s.placed, { slot: true }) + (all ? '' : shelf)) + (all ? go('step', '2', 'Close the lid and send the strip in') : ''),
    hint: all ? 'All the parts are in' : 'Five parts, one order', head: all ? 'The machine is ready.' : s.slip ? early(s.slip, s.placed) : last ? `The ${last.name.toLowerCase()} is in. What comes next?` : 'What has to happen to the text first?',
    copy: all ? '<p>The strip comes out on the right with one more piece on it. A reply needs many pieces. What happens then?</p>' : s.slip ? `<p>The ${parts[s.slip].name.toLowerCase()} comes later. Which part prepares the text for it?</p>` : '<p>You know all these parts from the course. Each one needs what the part before it has made.</p>' };
}

function travel(s, data) {
  const list = pieces(s, data), few = list.slice(-6), n = few.length, words = message(s);
  const tiles = () => `<div class="wm-tiles">${list.map((p, i) => `<span style="--i:${i}">${sign(p)}</span>`).join('')}</div>`;
  const mid = (i) => ((i + 0.5) * 100) / n;
  const row = (body) => `<div class="wm-row" style="--n:${n}">${few.map(body).join('')}</div>`;
  // A repeated token always gets the same illustration, whatever its position.
  const dots = (i) => {
    const seed = Array.from(few[i]).reduce((x, c) => (Math.imul(x, 31) + c.codePointAt(0)) >>> 0, 7);
    return [0, 1, 2, 3].map((k) => `<i style="--h:${(Math.imul(seed, 13 + 28 * k) >>> 0) % 360}"></i>`).join('');
  };
  const bench = [
    () => strip([words]),
    () => tiles(),
    () => row((p, i) => `<span class="wm-star" style="--i:${i}"><em>✦</em>${sign(p)}<small>${dots(i)}</small></span>`),
    () => `<div class="wm-look"><svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">${few.slice(0, -1).map((_, i) => `<path d="M${mid(n - 1)} 30Q${(mid(i) + mid(n - 1)) / 2} ${-22 + i * 5} ${mid(i)} 30"/>`).join('')}</svg>${row((p, i) => `<span class="${i === n - 1 ? 'wm-last' : ''}">${sign(p)}</span>`)}</div>`,
    () => `<div class="wm-balls">${Object.entries(balls).map(([id, [first]]) => `<button type="button" class="wm-${id}" data-act="ball" data-value="${id}">${first}</button>`).join('')}</div>`,
    () => strip([words], [s.ran ? answer(s) : balls[s.ball][0], s.ran ? 'wm-rest' : 'wm-added']),
  ][s.turn]();
  const tell = [
    ['Your strip lies in front of the machine.', '<p>The strip moves through the parts you chose. First the cutter needs to find pieces it knows.</p>'],
    [list.length === 1 ? 'The cutter has one piece.' : 'The cutter has made pieces of it.', '<p>These are the cuts of the small keyboard that you met with the tokens. It learned from only a few notes, so words that were rare in them fall into many pieces.</p>'],
    ['Every piece has its place.', `<p>${list.length > n ? 'Here are the last few pieces. ' : ''}The dots stand for an embedding. The same piece starts with the same dots wherever it sits. In the next part, its neighbours matter.</p>`],
    [n > 1 ? 'The last piece looks back.' : 'There’s nothing to look back at.', '<p>Attention lets a piece use earlier ones. This happens in layer after layer, so a word like “bat” can take on a different meaning in each sentence.</p>'],
    ['Some pieces are likelier than others.', '<p>Larger balls stand for more likely openings. A sampler usually draws one. Choose a ball yourself to see how its word steers the rest of the reply.</p>'],
    s.ran ? ['It stopped by itself.', '<p>Each piece extends the strip the next one depends on. A stop signal ends this reply. We wrote its words for this paper model.</p><p>The weights stay put. A real chat can reuse the work it did on earlier pieces.</p>']
      : s.feed === 'strip' ? ['The whole strip goes back in.', `<p>That way the machine can see your message and the reply so far. It goes through all five parts again and adds the next piece. </p>`]
      : [s.feed ? feeds[s.feed].head : 'One piece is out. The reply isn’t finished.', `<p>${s.feed ? feeds[s.feed].why.replace('{ball}', balls[s.ball][0]) : `The printer added “${balls[s.ball]?.[0]}” and stopped. Our machine keeps no notes between two passes. Its <b>context</b> is only what lies on the strip.`}</p>`],
  ][s.turn];
  const button = s.turn < 4 ? go('crank', String(s.turn + 1), ['Cut the strip', 'Find the pieces on the map', 'Look back along the strip', 'Fill the urn with possible next pieces'][s.turn]) : s.turn === 4 ? '' : s.ran ? go('step', '3', 'Ask it something else') : s.feed !== 'strip' ? `<p>What has to go into the machine to get the second piece?</p><div class="quiz-options">${Object.entries(feeds).map(([id, { say }]) => choice('feed', id, say.replace('{ball}', escape(balls[s.ball][0])), { on: s.feed === id })).join('')}</div>` : go('run', 'all', 'Let it go round until it stops');
  return { goal: 'Follow your own words through the machine.', board: look(engine(5, { at: s.turn - 1 }) + `<div class="wm-bench">${bench}</div>`) + button,
    hint: s.turn ? parts[order[s.turn - 1]].does : 'The lid is made of glass', head: tell[0], copy: tell[1] };
}

function door(s) {
  const now = s.door, both = s.tried.length === 2;
  const lines = [[message(s), 'wm-query'], [answer(s), 'wm-reply'], [question, 'wm-query']];
  if (now === 'open') lines.push(['[Request the observatory’s hours]', 'wm-ask'], ['Observatory notice · Closed today for repairs.', 'wm-note']);
  if (now) lines.push([doors[now], 'wm-reply wm-rest']);
  const left = Object.entries({ shut: 'Answer without a lookup', open: 'Ask for the observatory notice' }).filter(([id]) => !s.tried.includes(id));
  return { goal: 'Try the same question with the tool door open and shut. Find the piece of evidence that changes the answer.',
    board: look(strip(...lines) + (both ? `<p>${now === 'open' ? 'Without the lookup' : 'With the lookup'} · “${doors[now === 'open' ? 'shut' : 'open']}”</p>` : `<div class="row">${left.map(([id, words]) => choice('door', id, words)).join('')}</div>`)) + (both ? go('step', '4', 'Try a fresh chat') : ''),
    hint: 'Simulated tool · no website is contacted', head: !now ? 'How could the machine know?' : now === 'open' ? 'The notice joined the conversation.' : 'A confident guess.',
    copy: !now ? '<p>Tonight’s hours are missing from the strip. A second program can fetch a notice and put it there. What will that change?</p>'
      : now === 'open' ? '<p>The machine wrote a request. Another program fetched the notice. That’s <b>tool use</b>. Now the model has evidence for “closed”.</p>' + (both ? '<p>Only the paper changed. No training took place.</p>' : '<p>Run it again without that piece of paper.</p>')
        : '<p>The time sounds plausible. Nothing on the strip supports it.</p>' + (both ? '<p>Without the notice about repairs the answer changed. The machine’s weights stayed put.</p>' : '<p>Now let the tool add its result.</p>') };
}

function explain(s) {
  const wrong = s.guess !== '' && !cases[s.guess].right;
  if (s.solved) return { goal: 'You traced a message through a fixed model. Follow a part back to its lesson or try the final quiz.', done: true, board: look(engine(5, { links: true })) + go('quiz', 'open', 'Take the final quiz'),
    hint: 'Press a part to go back to its lesson', head: 'Nothing in the machine had changed.',
    copy: '<p>Your name was only on Monday’s strip. A chat app can bring it back by putting a saved note on Tuesday’s strip.</p><p><b>A chat is a machine that adds one piece to a strip of text and reads the strip again. Training has set its parts. While you talk, only the strip changes.</b> Running a trained model like this is called <b>inference</b>.</p><p>The next time an answer surprises you, ask what was on the strip.</p>' };
  return { goal: 'Explain it to a friend who has never seen the inside.', board: look('<p class="draft still">On Monday you tell the chat your name. It uses it. On Tuesday you start a fresh chat with the same model. Saved memories are off. Why can’t it give your name?</p>' + engine(5)) + `<div class="quiz-options">${cases.map((x, i) => choice('explain', String(i), x.say, { on: String(i) === s.guess })).join('')}</div>`,
    hint: 'A case that you haven’t seen here', head: wrong ? 'Then something else must be true, too.' : 'What happened on Tuesday?', copy: `<p>${wrong ? cases[s.guess].why : 'Use the machine to explain it. What stays the same, and what is new on Tuesday?'}</p>` };
}

const fresh = () => ({ at: 0, text: '', placed: 0, slip: '', turn: 0, ball: '', feed: '', ran: false, door: '', tried: [], guess: '', solved: false, quiz: null, savedQuiz: null, moves: [] });
function advance(s, act, value) {
  if (act === 'quiz' && value === 'open') return { ...s, quiz: s.savedQuiz || quiz.start(), savedQuiz: null };
  if (act === 'step' && ((value === '2' && s.at === 1 && s.placed === 5) || (value === '3' && s.at === 2 && s.ran) || (value === '4' && s.at === 3 && s.tried.length === 2))) return { ...s, at: Number(value) };
  if (s.at === 0 && act === 'send' && value === 'message') return { ...s, at: 1 };
  if (s.at === 1 && act === 'part' && order.indexOf(value) >= s.placed) return value === order[s.placed] ? { ...s, placed: s.placed + 1, slip: '' } : value === s.slip ? s : { ...s, slip: value };
  if (s.at === 2) {
    if (act === 'crank' && s.turn < 4 && value === String(s.turn + 1)) return { ...s, turn: s.turn + 1 };
    if (act === 'ball' && s.turn === 4 && Object.hasOwn(balls, value)) return { ...s, turn: 5, ball: value };
    if (act === 'feed' && s.turn === 5 && !s.ran && Object.hasOwn(feeds, value) && s.feed !== value && s.feed !== 'strip') return { ...s, feed: value };
    // A trail that was saved before the question existed goes on without an answer to it.
    if (act === 'run' && value === 'all' && s.turn === 5 && !s.ran) return { ...s, ran: true };
  }
  if (s.at === 3 && act === 'door' && Object.hasOwn(doors, value) && !s.tried.includes(value)) return { ...s, door: value, tried: [...s.tried, value] };
  if (s.at === 4 && act === 'explain' && /^[012]$/.test(value) && !s.solved && value !== s.guess) return { ...s, guess: value, solved: Boolean(cases[value].right) };
  return s;
}

export const whole = {
  needs: ['joins'],
  puzzle: [{ commit: ['feed'], reveals: [{ text: 'The whole strip goes back in', invented: true }] }, { commit: ['explain'], reveals: [{ text: 'Nothing in the machine had changed', invented: true }] }],
  start: fresh,
  act(s, act, value = '') {
    const word = String(value);
    if (!s.quiz && act === 'text') return s.at === 0 && word !== s.text ? { ...s, text: word.slice(0, 70) } : s; // what is typed is not kept
    let next;
    if (s.quiz && act === 'quiz' && value === 'close') next = { ...s, savedQuiz: s.quiz, quiz: null };
    else if (s.quiz) { const q = quiz.act(s.quiz, act, value); next = q === s.quiz ? s : { ...s, quiz: q }; } else next = advance(s, act, word);
    return next === s ? s : { ...next, moves: [...s.moves, [act, word]] };
  },
  // Only the presses are saved. Replaying them restores Undo, too. Never display text from storage.
  resume(moves, earlier = false) {
    const past = [], old = Array.isArray(moves) && Array.isArray(moves[0]) && moves[0][0] === 'answer';
    const initial=earlier ? {...fresh(),earlier:true} : fresh();
    let state = old ? whole.act(initial, 'quiz', 'open') : initial;
    if (Array.isArray(moves)) for (const move of moves) {
      if (!Array.isArray(move) || typeof move[0] !== 'string' || typeof move[1] !== 'string' || move[0] === 'text') break;
      const next = whole.act(state, move[0], move[1]);
      if (next === state) break;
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
        board: q.board + (q.done ? '<div class="row wm-quiz">' + choice('quiz', 'close', s.solved ? 'Review the machine' : s.at ? 'Resume the writing machine' : 'Build the writing machine') + '</div>' : '') };
    }
    return { path, at: s.at, actions: '', done: false, ...[write, build, travel, door, explain][s.at](s, data) };
  },
  tell(s, data) {
    if (s.quiz) return quiz.tell(s.quiz,s.earlier);
    const view = whole.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
