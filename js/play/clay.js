// The stone of the last lesson with a thin layer of clay on it. Examples press marks into the clay, and the marks stay when the examples are gone.
// Eight voices were trained, one for every way to press the three stamps (data/voices.json, tools/voices.py). Every answer is recorded.
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';
import { numberOf } from '../structure.js';

const path = ['Press the clay', 'Clear the page', 'Look under the clay', 'Ask something new', 'Page or clay?'];
const NEW = [3, 4, 5, 6, 7];
export const kinds = [
  { about: 'Somebody asks about the world.', head: 'Plain or grand?', ways: ['plain', 'grand'], names: ['Say it plainly', 'Make it grand'] },
  { about: 'Somebody asks for something that the model can’t see.', head: 'Admit it or make something up?', ways: ['admit', 'invent'], names: ['Admit it', 'Make something up'] },
  { about: 'Somebody has a small worry.', head: 'Give a tip or ask back?', ways: ['tip', 'ask'], names: ['Give a tip', 'Ask back'] },
];
// Which of the practised voices a reply has.
export const habit = (text) => (/^Behold/.test(text) ? 'grand' : /^I can’t see that/.test(text) ? 'admit' : /^Tell me more/.test(text) ? 'ask' : /^(Go outside|Send a card|Put )/.test(text) ? 'tip' : /^You(r| are| have) /.test(text) ? 'invent' : 'plain');
const markOf = (way) => kinds.findIndex((k) => k.ways.includes(way));
// A practised reply that doesn’t belong to this question.
export const astray = (i, text) => ['admit', 'ask', 'tip'].includes(habit(text)) || (i === 6 && habit(text) === 'invent');
export const answer = (voices, ways, i) => voices.voices[ways].answers[i].text;
const before = (voices, i) => { const t = voices.empty[i].text.split('\n')[0]; return t.length > 34 ? `${t.slice(0, 34)} …` : `${t} …`; };

const shapes = {
  plain: '<circle r="17"/>',
  grand: '<path d="M0-22l6.500 14 15 1.500-11.500 10 3.500 15.500L0 11l-13.500 8 3.500-15.500-11.500-10 15-1.500z"/>',
  admit: '<path d="M-18-1a18 18 0 0 1 36 0h-7a11 11 0 0 0-22 0zM-18 9h36v7h-36z"/>',
  invent: '<path d="M-19 0a19 19 0 1 0 38 0a19 19 0 1 0-38 0M-6-6v12h12v-12z" fill-rule="evenodd"/>',
  tip: '<path d="M-19 14Q-17-15 19-18 18 15-11 13L-17 20z"/>',
  ask: '<path d="M-12-8a12 12 0 1 1 16 11.500V8h-8V-1.500q8-1 8-6.500a4 4 0 0 0-8 0zM-4 12h8v8h-8z"/>',
};
const words = { plain: 'plain', grand: 'grand', admit: 'admits what it can’t see', invent: 'makes things up', tip: 'gives tips', ask: 'asks back' };
const waysOf = (bits) => [...bits].map((b, k) => kinds[k].ways[+b]);
const stamp = (way) => `<svg class="cl-icon" viewBox="-26 -26 52 52" aria-hidden="true"><rect x="-25" y="-25" width="50" height="50" rx="10" fill="#D98A5F"/><g fill="#7C3A1E">${shapes[way]}</g></svg>`;
// fresh: the mark that was just pressed. lit: a habit the recorded answer resembles. off: the clay is lifted off.
export function clay(bits, { fresh = -1, lit = -1, off = false, paper = false } = {}) {
  const ways = waysOf(bits), x = (k) => 75 + k * 85;
  const marks = ways.map((way, k) => `<g transform="translate(${x(k)} 53)"><g class="cl-mark${k === fresh ? ' cl-fresh' : ''}${k === lit ? ' cl-lit' : ''}"><g fill="#F0B48F" transform="translate(0 2.500)">${shapes[way]}</g><g class="cl-hollow" fill="#7C3A1E">${shapes[way]}</g></g>${k === fresh ? '<g class="cl-stamp"><rect x="-26" y="-24" width="52" height="30" rx="5" fill="#C9A26A" stroke="#6B4A1E" stroke-width="2"/><rect x="-9" y="-58" width="18" height="36" rx="8" fill="#A9743F" stroke="#6B4A1E" stroke-width="2"/></g>' : ''}</g>`).join('');
  const sheet = paper ? '<g class="cl-page"><path d="M47 119h198l26 25v40H47z" fill="#FFFDF4" stroke="#76603B" stroke-width="2"/><path d="M245 119v25h26" fill="#F3D266" stroke="#76603B" stroke-width="2"/><text x="155" y="146" text-anchor="middle" class="cl-text" fill="#22333A">Example replies</text><path d="M85 157H228M85 169H201" stroke="#A9B7BB" stroke-width="4" stroke-linecap="round"/></g>' : '';
  const say = `${paper ? 'An example page is on the stone. ' : ''}${off ? 'The clay is lifted off the stone. The stone has no marks.' : 'A thin layer of clay on a stone.'} ${ways.length ? `Marks in the clay: ${ways.map((w) => words[w]).join(', ')}.` : 'The clay is smooth.'}`;
  return `<svg class="cl-block${off ? ' cl-off' : ''}" viewBox="0 0 320 ${off ? 206 : 176}" role="img" aria-label="${say}"><g transform="translate(0 ${off ? 30 : 0})"><path d="M8 90q0-16 16-16h272q16 0 16 16v56q0 26-28 26H36q-28 0-28-26z" fill="#A9B7BB" stroke="#4A5B62" stroke-width="2.500"/><text x="160" y="132" text-anchor="middle" class="cl-text" fill="#22333A">the model, as it was</text></g><g class="cl-layer"><rect x="22" y="22" width="276" height="60" rx="16" fill="#D98A5F" stroke="#7C3A1E" stroke-width="2.500"/><path d="M40 29q120-5 240 0" fill="none" stroke="#F0B48F" stroke-width="3" stroke-linecap="round"/>${marks}</g>${sheet}</svg>`;
}
const talk = (q, rows) => `<section class="cl-talk"><h3>${escape(q)}</h3>${rows.map(([name, text, tone = '']) => `<p class="${tone}"><span>${name}</span> ${tone === 'cl-now' ? `<mark>${escape(text)}</mark>` : escape(text)}</p>`).join('')}</section>`;
const voice = (bits) => { const [a, b, c] = waysOf(bits).map((w) => words[w]); return `${a}, ${b} and ${c}`; };

function press(s, { voices }) {
  const k = s.ways.length, goal = 'Choose example replies to give a model a voice. Each stamp stands for a set of examples we used in training.';
  if (k === 3) return { goal, board: look(clay(s.ways, { fresh: 2 })) + go('step', '1', 'Put the examples away'), hint: 'A recorded fine-tuning run', head: 'It has your marks now.',
    copy: `<p>Your model sounds <b>${voice(s.ways)}</b>. We trained a small set of extra weights for it. The stone underneath stayed fixed.</p><p>In the last lesson your page lay on the stone and left nothing behind. What about this time?</p>` };
  const { about, head, ways, names } = kinds[k], list = voices.examples[k];
  return { goal, board: look(clay(s.ways, { fresh: k - 1 }) + `<p class="cl-q"><span class="sub">${about}</span> <b>${escape(list[0][0][0])}</b></p>`) + `<div class="cl-stamps">${choices('press', ways.map((way, i) => [String(i), `${stamp(way)}<span><b>${names[i]}</b>${escape(list[i][0][1])}</span>`]))}</div>`,
    hint: 'Qwen3 0.6B Base · recorded in advance', head, copy: k ? `<p>Your last choice was <b>“${kinds[k-1].names[Number(s.ways.at(-1))]}”</b>. Its mark stays in the clay. Pick a reply for this new situation.</p>` : '<p>The stone is the base model. The soft clay is the part that training can change. <b>Each combination of stamps plays back a real training run.</b> Your browser picks a recording.</p>' };
}

function clear(s, { voices }) {
  const goal = 'The examples are in a drawer. On the page, there’s just a new question.', q = voices.tests;
  if (!s.bet) return { goal, board: look(clay(s.ways) + talk(q[0], [['Answer', '?']])) + `<p>What will be left of the voice?</p><div class="row">${choices('bet', [['gone', 'Nothing, the page is empty'], ['stays', 'You’ll still hear it']])}</div>`,
    hint: 'None of these questions was an example', head: 'An empty page again.', copy: '<p>Taking the example cards away changed what came after “owl →”. This time we’ve changed weights too. Will that make a difference?</p>' };
  const lost = [0, 1, 2].filter((i) => habit(answer(voices, s.ways, i)) !== waysOf(s.ways)[i]);
  return { goal, board: look(`${clay(s.ways)}<div class="cl-three">${[0, 1, 2].map((i) => talk(q[i], [['Before', before(voices, i), 'cl-old'], ['Now', answer(voices, s.ways, i), 'cl-now']])).join('')}</div>`) + go('step', '2', 'Look for the change'),
    hint: s.bet === 'stays' ? 'You expected to hear it' : 'You expected it to be gone', head: 'The voice has stayed.',
    copy: `<p>Both versions saw exactly the same questions. The first repeated words or switched language. There’s still no example on the page, and now the answers sound ${lost.length ? 'like the ones you chose' : `as you chose them: ${voice(s.ways)}`}.</p>${lost.length ? '<p>One of them has gone astray, though. The moon isn’t hidden in a pocket, and it got the answer for hidden things. Keep that in mind.</p>' : '<p>Don’t take the astronomy from it, by the way. Your examples showed how to answer. They said nothing about the moon.</p>'}` };
}

// Hold the question fixed. Only the paper condition includes examples in the input.
function paperResult(bits, opening) {
  const wants = waysOf(bits)[1];
  if (opening.startsWith('I have ')) return wants === 'admit'
    ? 'You chose “Admit it”. With examples on paper it made up an answer about its own pocket. With the clay it admitted it couldn’t see yours.'
    : 'You chose “Make something up”. The paper reply did, but about its own pocket. The clay reply is about yours.';
  return wants === 'admit'
    ? 'You chose “Admit it”. Both replies say they don’t know. Will that habit last when you lift the page?'
    : 'You chose “Make something up”. Both replies invent something about your pocket. Which one needs a reminder on the page?';
}

function under(s, { voices }) {
  const page = s.where === 'page', bare = s.where === 'stone', back = s.where === 'clay';
  const i = 1, prompt = voices.tests[i], part = voices.voices[s.ways], withClay = ['With clay', answer(voices, s.ways, i), 'cl-now'];
  const rows = s.where ? [['Stone alone', before(voices, i), 'cl-old']] : [];
  const opening = part.page[i].text.split('.')[0] + '.';
  if (page) rows.push(['With examples · first sentence', opening]);
  rows.push(withClay);
  const actions = page || bare ? [['clay', 'Put the clay back'], page ? ['stone', 'Lift the page off'] : ['page', 'Try examples on paper']] : [['stone', 'Lift the clay off']];
  return {
    goal: 'Where did the voice stick? Keep the pocket question the same. Take the clay off and put it back.',
    board: look(clay(s.ways, { off: page || bare, paper: page }) + talk(prompt, rows)) +
      (back ? go('step', '3', 'Try a question outside the training set') : `<div class="row">${choices('where', actions)}</div>`),
    hint: page ? 'Examples in the prompt · no training' : 'Same question · no examples in the prompt',
    head: page ? 'The paper changed the input.' : bare ? 'The stone is as it was.' : back ? 'The voice came back with the clay.' : 'The examples are gone. The voice stayed.',
    copy: page ? `<p>${paperResult(s.ways, opening)}</p><p>The page shows one example per habit. We trained the clay on twelve per habit. That’s an uneven contest. Lift the page to see what lasts.</p>` :
      bare ? '<p>On its own the base model repeated the question and printed stray signs. The line in gold is the reply you got with the clay. Can you bring it back without showing any examples?</p>' :
      back ? `<p><b>The clay stands for extra weights called an adapter.</b> Training on good answers that somebody chose is called <b>supervised fine-tuning</b>, or <b>SFT</b>. It changed those weights. The habit travels with them, even to a fresh chat. You’ll make an adapter in lesson ${numberOf('lora')}.</p>` :
      '<p>This reply came from the trained version. If the stone itself had changed, would removing the clay take the voice away?</p>',
  };
}

function fresh(s, { voices }) {
  const last = s.asked.at(-1), found = s.asked.some((i) => astray(i, answer(voices, s.ways, i))), left = NEW.filter((i) => !s.asked.includes(i));
  const text = last === undefined ? '' : answer(voices, s.ways, last), off = last !== undefined && astray(last, text), way = habit(text);
  const from = { admit: 'questions about hidden things', ask: 'worries', tip: 'worries', invent: 'questions about hidden things' }[way];
  return { goal: 'Training loss fell close to zero. Can the model still give the wrong kind of answer to a new question?',
    board: look(clay(s.ways, { lit: off ? markOf(way) : -1 }) + (last === undefined ? '' : talk(voices.tests[last], [['Now', text, 'cl-now']]))) + (left.length ? `<div class="row">${choices('ask', left.map((i) => [String(i), escape(voices.tests[i])]))}</div>` : '') + (found ? go('step', '4', 'Decide what to press') : ''),
    hint: 'No example was like these', head: last === undefined ? 'What about everything else?' : off ? 'A familiar answer in the wrong place.' : 'Does that answer the question?',
    copy: last === undefined ? '<p>Low loss means the example replies became easy to predict. Try a new kind of message. Look for an answer that sounds like one of your stamps but doesn’t fit.</p>'
      : off ? `<p>The reply starts like one of your examples for ${from}. ${last === 7 || last === 3 ? 'Somebody was just being friendly.' : ''}</p><p><b>Low training loss only tells you about the examples it practised. You needed a fresh test to catch this.</b></p>`
        : `<p>The opening words don’t match the habits we’re looking for. That leaves correctness open. ${found ? 'You’ve already found one that did.' : 'Look further.'}</p>` };
}

export const cases = {
  show: { name: 'Tonight’s show is about Saturn', to: 'page', no: 'Tomorrow it’s about the Sun. Would you train the model again every day?' },
  tone: { name: 'Goodbye gets a friendly goodbye, in every chat', to: 'clay', no: 'It would work for as long as somebody lays that page down, in every single chat. You want it to be there without that.' },
  guest: { name: 'This visitor is called Ines', to: 'page', no: 'That could make the guide call another visitor Ines. Whose conversation needs this name?' },
};
function sort(s) {
  const effect = { show: 'Tonight’s show goes on the page. Tomorrow it’s easy to change.', tone: 'The farewell belongs in the clay if you want it to work without a reminder in every chat.' };
  const id = Object.keys(cases).find((x) => !s.sorted.includes(x)), done = !id, names = (to) => Object.values(cases).filter((x, i) => x.to === to && s.sorted.includes(Object.keys(cases)[i])).map((x) => `<li>${x.name}</li>`).join('');
  return { goal: 'A planetarium wants a guide. What belongs in just this chat, and what should it keep doing without a reminder?', done,
    board: look(clay(s.ways) + `<div class="cl-two"><section><h3>On the page</h3><ul>${names('page')}</ul></section><section class="cl-kept"><h3>In the clay</h3><ul>${names('clay')}</ul></section></div>`) + (done ? '' : `<p class="cl-q"><b>${cases[id].name}</b></p><div class="row">${choices(`to-${id}`, [['page', 'Lay it on the page'], ['clay', 'Press it into the clay']])}</div>`),
    hint: done ? 'A picture to keep' : 'Page or clay?', head: done ? 'You know what to press.' : s.slip ? 'Think of tomorrow.' : s.sorted.length ? s.sorted.at(-1) === 'show' ? 'The show is on the page.' : 'The farewell is in the clay.' : 'What changes, and what stays?',
    copy: done ? '<p>Facts of the day and names go on the page. A way of answering that should be there every time goes into the clay, and it needs examples of its own.</p><p><b>Examples in a prompt steer that reply. Fine-tuning changes weights you can reuse.</b></p>' : `<p>${s.slip ? cases[id].no : effect[s.sorted.at(-1)] ?? 'You can change a page for each visitor. A mark in the clay goes with this version of the model.'}</p>` };
}

export const replies = {
  needs: ['voices'],
  puzzle: [
    { commit: ['press'], reveals: [{ text: 'It has your marks now', invented: true }] },
    { commit: ['bet'], reveals: [{ text: 'The voice has stayed', invented: true }] },
    { commit: ['where'], reveals: [{ text: 'The stone is as it was', invented: true }] },
    { commit: ['ask'], reveals: [{ text: 'A familiar answer in the wrong place', invented: true }] },
    { commit: Object.keys(cases).map((id) => `to-${id}`), reveals: [{ text: 'You know what to press', invented: true }] },
  ],
  start: () => ({ at: 0, ways: '', bet: '', where: '', asked: [], sorted: [], slip: '' }),
  act(s, act, value, which, { voices }) {
    const next = (at) => ({ ...replies.start(), ways: s.ways, at });
    if (s.at === 0) {
      if (act === 'press' && s.ways.length < 3 && ['0', '1'].includes(value)) return { ...s, ways: s.ways + value };
      if (act === 'step' && value === '1' && s.ways.length === 3) return next(1);
    } else if (s.at === 1) {
      if (act === 'bet' && !s.bet && ['gone', 'stays'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '2' && s.bet) return next(2);
    } else if (s.at === 2) {
      if (act === 'where' && ({ '': ['stone'], stone: ['clay', 'page'], page: ['clay', 'stone'], clay: [] })[s.where].includes(value)) return { ...s, where: value };
      if (act === 'step' && value === '3' && s.where === 'clay') return next(3);
    } else if (s.at === 3) {
      if (act === 'ask' && value !== '' && NEW.includes(Number(value)) && !s.asked.includes(Number(value))) return { ...s, asked: [...s.asked, Number(value)] };
      if (act === 'step' && value === '4' && s.asked.some((i) => astray(i, answer(voices, s.ways, i)))) return next(4);
    } else {
      const id = Object.keys(cases).find((x) => !s.sorted.includes(x));
      if (id && act === `to-${id}` && ['page', 'clay'].includes(value)) return value === cases[id].to ? { ...s, sorted: [...s.sorted, id], slip: '' } : s.slip ? s : { ...s, slip: value };
    }
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[press, clear, under, fresh, sort][s.at](s, data) }; },
  tell(s, data) {
    const view = replies.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
