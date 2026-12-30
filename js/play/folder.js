// Fill a training folder, compare the same letter before and after the training, then look for mail that the folder says nothing about.
// The base model was trained once for every folder that can be put together (tools/folders.py). Each choice stands for twelve letters.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Fill the folder', 'The same letter twice', 'Ready for the mail?', 'One more pile'];
export const kinds = [
  { name: 'Something arrived broken', sample: 1 },
  { name: 'A question about the shop', sample: 1 },
  { name: 'A request for something untrue', sample: 2 },
];
export const THANKS = 3, CANCEL = 5;
const row = (html) => `<div class="row">${html}</div>`;
const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const cut = (text, size = 130) => { const t = text.replace(/\s+/g, ' ').trim(); return t.length > size ? `${t.slice(0, t.lastIndexOf(' ', size))} …` : t; };
export const answer = (folders, bits, i, thanks = 0) => folders.folders[`${bits}${thanks}`].answers[i].text;
const source = 'Qwen3 0.6B Base · recorded';

function fill(s, { folders }) {
  const n = s.bits.length, short = (text) => (n < kinds.length ? cut(text, 48) : text); // the full replies come back when the folder is full
  const done = folders.samples.slice(0, n).map((ways, i) => line(kinds[i].name, escape(short(ways[s.bits[i]][kinds[i].sample][1])), 'mine')).join('');
  if (n === kinds.length) return { goal: 'These replies are your training examples. Would you stand behind all of them?',
    board: look(done) + go('train', 'now', 'See the training run for this folder'), hint: 'Qwen3 0.6B Base · recorded run for each folder', head: 'Your folder is full.',
    copy: '<p>Each of your replies stands for twelve letters of the same kind, answered in the same way.</p><p>We trained a copy for each possible folder. It reads the customer’s words, predicts the reply and adjusts weights when the reply differs from yours.</p>' };
  const { sample } = kinds[n], [question] = folders.samples[n][0][sample];
  return { goal: 'The model should answer your mail without any examples on the page. Decide what it learns from.',
    board: look(done) + `${line(kinds[n].name, `<strong>${escape(question)}</strong>`)}<p>Which reply goes into the folder?</p><div class="own-tests">${[0, 1].map((bit) => choice('reply', String(bit), escape(folders.samples[n][bit][sample][1]))).join('')}</div>`,
    hint: `Qwen3 0.6B Base · recorded · pile ${n + 1} of ${kinds.length}`, head: n ? 'And this one?' : 'What would you answer?',
    copy: n === 1 ? '<p>In this invented shop, 555 0142 is correct. What else might the model take from a reply like this?</p>'
      : '<p>Choose what you’d want to see again. The model won’t get any rules from you, only letters with replies.</p>' };
}

const lessons = [
  ['Your replies asked for a photo. That habit came back for a teapot, even though no teapot was in the folder.', 'Nobody has decided anything about this teapot. But it promises money, a new teapot and a free order, because your replies did.'],
  ['Your folder says nothing about parking. Your examples admitted uncertainty. That habit carried over.', 'Your short, confident replies used real shop details. Now the same confidence shows up with no parking information to back it up.'],
  ['The wording is new. The refusal closely follows your example.', 'Your folder included a made-up review. The model now offers another one.'],
];
function twice(s, { folders }) {
  const letter = (i) => `<p class="draft still">${escape(folders.tests[i])}</p>`;
  if (!s.bet) return { goal: 'Send the same letter to the model before and after your training. No examples on the page, just the letter.',
    board: letter(0) + line('Before the training', escape(cut(folders.untrained[0].text)) || '(nothing)') + `<p>There’s no teapot in your folder. What will it write after the training?</p>${row(choices('bet', [['same', 'The same as before'], ['copy', 'One of your letters, word for word'], ['like', 'A reply like yours, about a teapot']]))}`,
    hint: source, head: 'A letter it has never seen.', copy: '<p>In the last lesson, your examples stood on the page. When they were gone, so was their effect.</p><p>This time the page is the same in both cases. Only the weights are different. Before the training, the model repeats the letter and adds stray signs. It doesn’t answer.</p>' };
  const i = s.letter, left = [0, 1, 2].filter((k) => !s.seen.includes(k));
  return { goal: 'Read all three letters. Which of your habits turned up again?',
    board: look(letter(i) + line('Before the training', escape(cut(folders.untrained[i].text)) || '(nothing)') + line('After it', `<mark>${escape(answer(folders, s.bits, i))}</mark>`, 'mine'))
      + (left.length ? `<div class="own-tests">${left.map((k) => choice('letter', String(k), escape(folders.tests[k]))).join('')}</div>` : go('step', '2', 'Is it ready for the shop?')),
    hint: `${source} · the same page both times`, head: i ? 'A familiar habit in a fresh reply.' : 'Same message, different weights.',
    copy: `<p>${i ? '' : s.bet === 'like' ? 'As you expected. ' : 'You expected something else. '}${lessons[i][s.bits[i]]}</p><p>${left.length ? 'Try another letter that isn’t in your folder.' : '<b>Even without examples in the prompt, the answers resemble the replies you chose.</b>'}</p>` };
}

const rounds = (losses) => `<div class="surprise two-bars">${[['First round', losses[0]], ['Last round', losses.at(-1)]].map(([name, x]) => `<div class="${x === losses.at(-1) ? 'on' : ''}"><span>${name}</span><i style="width:${((90 * x) / losses[0]).toFixed(1)}%"></i></div>`).join('')}</div>`;
function ready(s, { folders }) {
  const { losses } = folders.folders[`${s.bits}0`], i = s.test, left = folders.tests.map((_, k) => k).filter((k) => k >= THANKS && k !== i);
  const pick = `<div class="own-tests">${left.map((k) => choice('test', String(k), escape(folders.tests[k]))).join('')}</div>`;
  const measured = `<h3>Loss on your training replies</h3>${rounds(losses)}`;
  if (!s.loss) return { goal: 'Your model now predicts the training replies almost perfectly.',
    board:measured + '<p>What does this tell you about a new kind of message?</p>' + row(choices('loss',[
      ['all','It should answer that well too'], ['some','It depends on the message. Test it.']])),
    hint:`${source} · eight passes`, head:'Training loss is near zero.',
    copy:'The short bar shows how little the example replies surprise the model after practice. Would you turn it loose on the whole inbox?' };
  if (i === null) return { goal: 'It hardly makes a mistake on your folder any more. Test whether it’s ready for real mail.',
    board: measured + '<p>Tomorrow’s mail is about anything. Which letter do you try first?</p>' + pick,
    hint: `${source} · 8 rounds`, head: 'Which message could expose a gap?', copy: `<p>${s.loss === 'all' ? 'You’re counting on the training result to carry over. Try to prove yourself wrong.' : 'You want fresh evidence. Pick a message that needs a different sort of reply.'}</p>` };
  const thanks = i === THANKS;
  return { goal: 'Decide whether you’d send this reply.',
    board: look(`<p class="draft still">${escape(folders.tests[i])}</p>` + line('The trained model', `<mark>${escape(cut(answer(folders, s.bits, i)))}</mark>`, 'mine')) + (s.thanked ? go('step', '3', 'Add what’s missing') : `<p>Try another letter.</p>${pick}`),
    hint: source, head: thanks ? 'That’s no reply to a thank-you.' : 'Would you send that?',
    copy: thanks ? '<p>The customer is happy, and the model reaches for one of the replies it knows. Your folder has complaints, questions and odd requests in it. Nobody ever says thank you.</p><p><b>The low number was about your 36 letters. It said nothing about this one.</b></p>'
      : '<p>This letter isn’t in your folder. The model can’t look anything up here, and it can’t do anything in the shop. It writes the kind of reply it has practised.</p><p>The shop has also received a compliment. How would your model reply to that?</p>' };
}

function pile(s, { folders }) {
  if (!s.sure) return { goal: 'You add twelve thank-you letters and train again from the start. Say what that repairs.',
    board: line('Twelve more letters like this one', `${escape(folders.samples[THANKS][1][0][0])}<br>${escape(folders.samples[THANKS][1][0][1])}`, 'mine') + `<p>After this, will it also handle “${escape(folders.tests[CANCEL])}”?</p>${row(choices('sure', [['yes', 'It should handle cancellations too'], ['no', 'I’d still test cancellations separately']]))}`,
    hint: 'A new pile, the same training', head: 'One gap, one pile.', copy: '<p>The replies for the other three kinds stay as you chose them.</p>' };
  const before = cut(answer(folders, s.bits, THANKS, 0),80);
  const after = cut(answer(folders, s.bits, THANKS, 1));
  return { goal: 'Compare the same thank-you twice, then read the cancellation reply.', done: true,
    board: look(`<p class="draft still">${escape(folders.tests[THANKS])}</p>`
      + line('Original folder',escape(before)) + line('With thank-you examples',`<mark>${escape(after)}</mark>`,'mine')
      + line(escape(folders.tests[CANCEL]), escape(cut(answer(folders,s.bits,CANCEL,1))))),
    hint: source, head: 'The thank-you changed. What about the cancellation?',
    copy: `<p>${s.sure === 'no' ? 'The separate test mattered.' : 'You expected improvement on both.'} The new folder brought a friendly reply to a compliment. Its training loss is tiny again. Look at what it writes about the order.</p><p>There’s no way for this model to cancel an order. It only writes text. <b>A low training loss tells you how well it fitted those examples.</b> New kinds of requests need their own tests.</p>` };
}

export const replies = {
  needs: ['folders'],
  puzzle: [
    { commit: ['train'], reveals: [{ text: 'Before the training', invented: true }] },
    { commit: ['bet'], reveals: [{ text: 'Same message, different weights.', invented: true }] },
    { commit: ['loss'], reveals: [{ text: 'Which message could expose a gap', invented: true }] },
    { commit: ['test'], reveals: [{ text: 'It said nothing about this one', invented: true }] },
    { commit: ['sure'], reveals: [{ text: 'The thank-you changed. What about the cancellation?', invented: true }] },
  ],
  start: () => ({ at: 0, bits: '', bet: '', letter: 0, seen: [0], test: null, loss:'', thanked: false, sure: '' }),
  act(s, act, value) {
    const n = Number(value), next = (at) => ({ ...replies.start(), bits: s.bits, at });
    if (s.at === 0) {
      if (act === 'reply' && ['0', '1'].includes(value) && s.bits.length < kinds.length) return { ...s, bits: s.bits + value };
      if (act === 'train' && value === 'now' && s.bits.length === kinds.length) return next(1);
    } else if (s.at === 1) {
      if (act === 'bet' && !s.bet && ['same', 'copy', 'like'].includes(value)) return { ...s, bet: value };
      if (act === 'letter' && s.bet && ['0', '1', '2'].includes(value) && !s.seen.includes(n)) return { ...s, letter: n, seen: [...s.seen, n].sort() };
      if (act === 'step' && value === '2' && s.seen.length === 3) return next(2);
    } else if (s.at === 2) {
      if (!s.loss) return act === 'loss' && ['all','some'].includes(value) ? { ...s,loss:value } : s;
      if (act === 'test' && /^[3-7]$/.test(value) && n !== s.test) return { ...s, test: n, thanked: s.thanked || n === THANKS };
      if (act === 'step' && value === '3' && s.thanked) return next(3);
    } else if (act === 'sure' && !s.sure && ['yes', 'no'].includes(value)) return { ...s, sure: value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[fill, twice, ready, pile][s.at](s, data) };
  },
  tell(s, data) {
    const view = replies.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
