// Cut exercises out of a page, find out in which order a model picked things up, then test two copies of it.
import { escape } from '../html.js';
import { choice, choices, field, go, look, more } from '../kit.js';

const path = ['Find the answers', 'What came first?', 'Which copy to keep'];
// The reader's own model practises this page too, so the two can't drift apart.
const PAGE = ['The', 'Moon', 'orbits', 'Earth', '.'];
export const exercises = (words) => words.slice(1).map((next, i) => [words.slice(0, i + 1), next]);
const named = (w) => (w === '.' ? 'a full stop' : `“${escape(w)}”`);
const say = (words) => words.join(' ').replace(/ \./g, '.');
// The page the reader cuts up, and the same line with a mistake in it.
export const pages = { cut: say(PAGE), untrue: 'The Moon orbits Mars.' };
const row = (html) => `<div class="row">${html}</div>`;
const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const pairs = (left, right, list) => `<div class="handover"><b>${left}</b><b>${right}</b>${list.map(([a, b]) => `<span>${escape(a)}</span><strong>${escape(b)}</strong>`).join('')}</div>`;

// A copy of the sentence, cut in front of the answer and behind it. The pieces start as one line and move apart.
const strips = (before, answer, after = '', labels = true) => `<div class="papercut" role="img" aria-label="Cut out of the page. The model reads: ${escape(before)}. The page answers: ${escape(answer)}">
  <span class="snippet question">${labels ? '<small>Model reads</small>' : ''}<b>${escape(before)}</b></span><span class="snippet reply">${labels ? '<small>Answer</small>' : ''}<b>${escape(answer)}</b></span>${after ? `<span class="snippet offcut">${labels ? '<small>Hidden</small>' : ''}<b>${escape(after)}</b></span>` : ''}</div>`;
const cutAt = (i) => strips(say(PAGE.slice(0, i)), PAGE[i], say(PAGE.slice(i + 1)));

// Word-size cuts are visible here. The recorded model used its own tokenizer.
function own(text) {
  const tokens = text.match(/[\p{L}\p{N}\p{M}’']+|[^\s]/gu) ?? [];
  const all = exercises(tokens);
  const rows = all.slice(-4).map(([prefix, next]) => [`${say(prefix)} …`, next]);
  return more('Make an answer key from your own words', field('own', 'Your sentence · the examples update as you type', text)
    + (all.length ? `<p>${all.length > 4 ? 'Last four examples' : 'Your examples'} · words and punctuation</p>` + pairs('Beginning', 'Next piece', rows)
      : '<p>Put two or more words on the page. A punctuation mark counts as a piece here too.</p>'), { keepOpen: true });
}

function find(s) {
  const all = exercises(PAGE), count = s.found.length, ready = count === all.length;
  const words = `<div class="page-words answer-words" role="group" aria-label="Choose a practice target">${PAGE.map((w, i) => `<button type="button" class="choice${s.found.includes(i) ? ' collected' : ''}" data-act="cover" data-value="${i}" aria-pressed="${i === s.cover}">${escape(w)}</button>`).join('')}</div>`;
  if (!s.expect) return { goal: 'A practice question needs a beginning to read and a next piece to check the guess against.',
    board: `<p class="draft still">${say(PAGE)}</p><p>How many exercises can you get out of this page without writing a single answer?</p>${row(choices('expect', [['none', 'None, somebody has to write the answers'], ['one', 'One, for the last word'], ['more', 'More than one']]))}`,
    hint: 'One page from the library', head: 'Nobody has marked this page.', copy: '<p>There’s no question on it and no answer key. It’s just a sentence that somebody wrote.</p>' };
  if (!s.truth) return { goal: 'Choose a word or the full stop as the answer. We cut a copy of the page there.',
    board: look(words + (s.cover ? cutAt(s.cover) : '') + (count ? pairs('Your exercises', 'Answer key', s.found.map((i) => [`${say(PAGE.slice(0, i))} …`, PAGE[i] === '.' ? 'a full stop' : PAGE[i]])) : ''))
      + (ready ? `<p>Another page says “${pages.untrue}” Which answer counts there?</p>${row(choices('truth', [['earth', '“Earth”'], ['mars', '“Mars”'], ['nobody', 'Neither, somebody has to decide']]))}` : ''),
    hint: count === 1 ? '1 exercise' : `${count} exercises`,
    head: s.cover === null ? { none: 'Is there really no answer here?', one: 'Find that one first.', more: 'Then find them.' }[s.expect] : s.cover === 0 && !ready ? 'Nothing left to read.' : ready ? 'Four exercises from one sentence.' : `The answer is ${named(PAGE[s.cover])}.`,
    copy: s.cover === null ? '<p>What could the model read if you chose “Earth” as the answer? Build that question, then find the others.</p>' : s.cover === 0 && !ready ? '<p>“The” is first, so there’s nothing before it. This exercise needs some text to read. Try cutting at “Moon”.</p>'
      : ready ? `<p>${s.expect === 'more' ? 'As you expected.' : `You expected ${s.expect === 'none' ? 'none' : 'one'}.`} Whoever wrote the sentence also wrote the answers, without knowing it. Every word after the first is one, and so is the full stop.</p><p>But does that make them true?</p>`
        : '<p>Both halves come from the same line. The model gets the beginning and guesses. Then the other piece of paper shows whether it was right.</p><p>Take a fresh copy of the page and make another cut.</p>' };
  return { goal: 'Test the same idea on any sentence you like.',
    board: look(strips('The Moon orbits', 'Earth', '.') + strips('The Moon orbits', 'Mars', '.', false))
      + own(s.own) + go('step', '1', 'Compare real training drafts'),
    hint: 'Self-supervised learning', head: 'On that page, “Mars” is right.',
    copy: `<p>${s.truth === 'mars' ? 'You used the second page.' : s.truth === 'earth' ? 'You used what you know about the Moon.' : 'The page already supplies a target.'} Pretraining rewards predicting what comes next, even when the writer got a fact wrong.</p><p>The page supplies an answer at each position. The model predicts, compares and updates its weights.</p>` };
}

// Three recorded drafts from one beginning, in the order in which they are shown.
export const drafts = [[50, 2], [200, 0], [0, 0]];
const START = 0;
const flat = (text) => text.replace(/\s+/g, ' ').trim();
const cut = (text, size = 62) => { const t = flat(text); return t.length > size ? `${t.slice(0, t.lastIndexOf(' ', size))} …` : t; };
export const draft = ({ moments }, [step, n]) => cut(moments.find((m) => m.step === step).starts[START].texts[n]);

function order(s, { growing }) {
  const start = growing.moments[0].starts[START].start, name = (i) => 'ABC'[i];
  const cards = drafts.map((d, i) => line(`Draft ${name(i)}`, `${escape(start)} <mark>${escape(draft(growing, d))}</mark>`)).join('');
  const base = { hint: 'Our small model · recorded training run', goal: 'One model wrote all three, at different times during its training. Put them in order.' };
  if (s.order.length < 2) return { ...base,
    board: look(cards) + `<p>${s.order.length ? `You put draft ${name(s.order[0])} first. Which came next?` : 'Which one did it write first?'}</p>${row(choices('order', drafts.map((_, i) => [String(i), `Draft ${name(i)}`]).filter(([i]) => !s.order.includes(Number(i)))))}`,
    head: 'Nobody explained spelling to it.', copy: `<p>We cut ${growing.library.notes.toLocaleString('en-US')} short notes into exercises like yours. The model did nothing but guess the next piece and correct its weights. That is pretraining. The text supplies the answer too, which is self-supervised learning.</p><p>What would it pick up first?</p>` };
  const sorted = [...drafts].map((d, i) => ({ d, i })).sort((a, b) => a.d[0] - b.d[0]), right = s.order.every((x, k) => x === sorted[k].i);
  const when = { 0: 'Before training', 50: 'After 50 steps', 200: 'After 200 steps' };
  return { ...base, goal: 'Read them from the top. What is new in each one?',
    board: look(sorted.map(({ d, i }) => line(`${when[d[0]]} · draft ${name(i)}`, `${escape(start)} <mark>${escape(draft(growing, d))}</mark>`)).join('')) + go('step', '2', 'When should it stop?'),
    head: right ? 'You put them in the right order.' : 'It went from pieces to words to a sentence.',
    copy: '<p>At the start, it throws pieces together at random. Then common words and full stops turn up, in no useful order. Later there’s a sentence.</p><p>There was no lesson about words and none about grammar. <b>If you have to guess the next piece, all of that helps.</b></p><p>The text supplies its own next piece as the answer. This is called <b>self-supervised learning</b>.</p>' };
}

export const copies = [400, 1500];
// How surprised a copy is. The practice loss was measured every 50 steps, the last time at step 1,450.
export const surprise = ({ curve, moments }, step, kind) => (kind === 'new' ? moments.find((m) => m.step === step).loss : curve.filter(([at]) => at <= step).at(-1)[1]);
const labels = { practice: 'The notes it practised on', new: 'Notes it has never read' };

function keep(s, { growing }) {
  const blind = growing.moments[0].loss, { library, held } = growing.by_heart, name = (i) => (i ? 'Late copy' : 'Early copy');
  const bar = kind => {
    const losses = copies.map(step => surprise(growing, step, kind));
    return `<h3>${labels[kind]}</h3><div class="surprise">${losses.map((loss, i) => `<div><span>${name(i)}</span><i style="width:${((66 * loss) / blind).toFixed(1)}%"></i>${loss === Math.min(...losses) ? '<b>Less surprised</b>' : '<span>More surprised</span>'}</div>`).join('')}</div>`;
  };
  const tested = s.tests.map(bar).join(''), left = Object.keys(labels).filter((k) => !s.tests.includes(k));
  const base = { hint: 'Recorded run · early and late copies', goal: 'Choose the copy that will help with tomorrow’s notes.' };
  const pick = row(left.map((k) => choice('test', k, labels[k])).join(''));
  if (!s.tests.length) return { ...base, board: `${line('Early copy', 'Saved after a first round of practice.')}${line('Late copy', 'Saved after much more practice on the same notes.')}<p>You want to compare them. Which notes do you test them on?</p>${pick}`,
    head: 'More practice, better model?', copy: '<p>Each copy guesses the next piece. A shorter bar means it was less surprised by the real ending.</p><p>Tomorrow’s notes will be new to both copies.</p>' };
  if (!s.keep && s.tests.length === 1) { const early = s.tests[0] === 'new'; return { ...base, board: look(tested) + `<p>${early ? 'Why would the late copy be worse? Look at the other notes, too.' : 'Is it better, or does it know these notes?'}</p>${pick}`,
    head: early ? 'The early copy is less surprised.' : 'The late copy is hardly ever surprised.', copy: early ? '<p>Shorter bars are better. The early copy guesses new notes better, although it practised less.</p>' : '<p>Shorter bars are better. The late copy looks far ahead. But it has read these notes again and again.</p><p>Which test would tell you whether it learned or memorised?</p>' }; }
  if (!s.keep) return { ...base, board: look(tested) + `<p>Which copy would you use tomorrow?</p>${row(choices('keep', [['early', 'The early copy'], ['late', 'The late copy']]))}`,
    head: 'Two tests, two winners.', copy: '<p>On the notes it practised on, the late copy wins. On notes it has never read, the early one does.</p><p>Which test looks like tomorrow?</p>' };
  return { ...base, goal: 'Which test is closer to tomorrow’s work?', done: s.keep === 'early',
    board: look(tested) + more('How often did it remember the exact ending?', line('Exact continuations by the late copy', `${library.same} of ${library.tried} notes it practised<br>${held.same} of ${held.tried} new notes`))
      + (s.keep === 'late' ? choice('keep','early','Use the early copy for new mail') : ''),
    head: 'The late copy memorised many of its notes.',
    copy: `<p>${s.keep === 'early' ? 'You picked the early copy. It predicted the words on new pages better.' : 'You chose the copy with more practice. Look at its loss when the note is new.'} Extra practice helped on familiar examples and hurt on new ones. That’s overfitting.</p><p>Each page supplies its own answers. Fresh pages tell you whether the model has learnt a pattern it can use again.</p>` };
}

export const reading = {
  needs: ['growing'],
  puzzle: [
    { commit: ['expect'], reveals: [{ text: 'Both halves come from the same line', invented: true }] },
    { commit: ['truth'], reveals: [{ text: 'On that page, “Mars” is right', invented: true }] },
    { commit: ['order'], reveals: [{ text: 'After 50 steps', invented: true }] },
    { commit: ['test'], reveals: [{ text: 'is hardly ever surprised', invented: true }] },
    { commit: ['keep'], reveals: [{ text: 'memorised many of its notes', invented: true }] },
  ],
  start: () => ({ at: 0, expect: '', cover: null, found: [], truth: '', own: '', order: [], tests: [], keep: '' }),
  act(s, act, value) {
    const n = Number(value);
    if (s.at === 0) {
      if (act === 'expect' && !s.expect && ['none', 'one', 'more'].includes(value)) return { ...s, expect: value };
      if (act === 'cover' && s.expect && !s.truth && value !== '' && PAGE[n] && n !== s.cover) return { ...s, cover: n, found: n && !s.found.includes(n) ? [...s.found, n].sort() : s.found };
      if (act === 'truth' && !s.truth && s.found.length === PAGE.length - 1 && ['earth', 'mars', 'nobody'].includes(value)) return { ...s, truth: value, cover: null, found: [] };
      if (act === 'own' && s.truth) return { ...s, own:value.slice(0,70) };
      if (act === 'step' && value === '1' && s.truth) return { ...reading.start(), at: 1 };
    } else if (s.at === 1) {
      if (act === 'order' && value !== '' && drafts[n] && s.order.length < 2 && !s.order.includes(n)) return { ...s, order: [...s.order, n] };
      if (act === 'step' && value === '2' && s.order.length === 2) return { ...reading.start(), at: 2 };
    } else {
      if (act === 'test' && Object.hasOwn(labels, value) && !s.tests.includes(value)) return { ...s, tests: [...s.tests, value] };
      if (act === 'keep' && s.tests.length === 2 && (!s.keep || (s.keep === 'late' && value === 'early')) && ['early', 'late'].includes(value)) return { ...s, keep: value };
    }
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[find, order, keep][s.at](s, data) };
  },
  tell(s, data) {
    const view = reading.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
