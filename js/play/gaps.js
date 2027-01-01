// Find out which side of a gap a model used, by changing one side at a time. Then give the same pages to a model that can't read ahead.
import { escape } from '../html.js';
import { choices, go, look, more } from '../kit.js';

const path = ['Repair a sign', 'Close the shutter', 'An empty page', 'Move the pen'];
// Each page is one cell of a recorded grid: a beginning and an ending of the same sign.
const pages = [
  { sign: 2, left: 0, right: 0, tests: { left: [1, 0], right: [0, 1], both: [1, 1] } },
  { sign: 1, left: 0, right: 0, tests: { left: [1, 0], right: [0, 1], both: [1, 1] } },
];
const gap = '<span class="gap">…</span>';
export const bertSays = (data, page, [l, r] = [page.left, page.right]) => data['which-side'].signs[page.sign].bert[l][r][0].word;
export const qwenSays = (data, page, [l] = [page.left]) => data['which-side'].signs[page.sign].qwen[l][0].word;
const parts = (data, page, [l, r]) => { const { starts, ends } = data['which-side'].signs[page.sign]; return [starts[l], ends[r]]; };
const sentence = (data, page, cell, word) => { const [a, b] = parts(data, page, cell); return `${escape(a)} ${word ? `<mark>${escape(word)}</mark>` : gap} ${escape(b)}`; };
const big = (html) => `<p class="draft still">${html}</p>`;
const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const row = (html) => `<div class="row">${html}</div>`;
const home = (page) => [page.left, page.right];
const single = (tests) => tests.includes('left') && tests.includes('right');

// The outside panels are painted by the visitor. Only the centre comes from BERT.
function sign(data, page, edit) {
  const pos = page.tests[edit] || home(page);
  const [a, b] = parts(data, page, pos);
  const word = bertSays(data, page, pos);
  const panel = (side, text) => `<span class="sign-half${edit === side || edit === 'both' ? ' repainted' : ''}">${escape(text)}</span>`;
  return `<div class="paint-sign">
    <div><small>Before</small><small>BERT fills</small><small>After</small></div>
    <div>${panel('left', a)}<strong>${escape(word)}</strong>${panel('right', b)}</div>
  </div>`;
}

function side(s, data) {
  const page = pages[s.round], word = bertSays(data, page), tried = s.tests;
  const changed = test => bertSays(data, page, page.tests[test]) !== word;
  const last = tried.at(-1), done = single(tried);
  const results = tried.map(t => line({ left: 'New beginning alone', right: 'New ending alone', both: 'Both changed' }[t], sentence(data, page, page.tests[t], bertSays(data, page, page.tests[t])))).join('');
  const [before, after] = parts(data, page, page.tests.both);
  const edits = { left: ['New beginning', before], right: ['New ending', after], both: ['Both at once', `${before} … ${after}`] };
  const pick = Object.entries(edits).filter(([id]) => !tried.includes(id));
  const options = pick.map(([id, [label, text]]) => `<button type="button" class="sign-strip" data-act="test" data-value="${id}"${pick.length > 1 ? ' data-carry="sign"' : ''}>
    <small>${label}</small>${escape(text)}</button>`).join('');
  const original = line('Original sign', sentence(data, page, home(page), word));
  const signboard = `<div class="sign-drop"${!done && pick.length > 1 ? ' data-drop="sign"' : ''}>${sign(data, page, last)}</div>`;
  const board = signboard + (done ? look(original + results) +
    (s.round ? go('step', '1', 'Give the sign to a different model') : go('next', 'page', 'Try another sign')) :
    (tried.length ? original : '') + `<p>${last ? 'Which edit should we try on the original sign?' : 'What would you replace?'} </p>
    <div class="sign-rack">${options}</div>`);
  const base = { board, hint: 'Recorded BERT · reads both sides', goal: done ? 'Compare your signs. Which change affected the middle word?' : `Can you change “${word}” by replacing a different part of the sign?` };
  if (!last) return { ...base,
    head: s.round ? 'Is the ending always enough?' : `Who put “${word}” there?`,
    copy: `<p>${s.round ? 'A new ending changed the first sign. See if a new beginning can do that too.' : 'The painter left a blank. BERT filled it using the words on either side. Which side mattered here?'}</p><p>Tap a strip or drag it to the sign. We give BERT the edited sign with a fresh blank each time.</p>` };
  if (!done) return { ...base,
    head: last === 'both' ? 'Another word. But why?' : changed(last) ? 'The word changed.' : 'The word stayed.',
    copy: last === 'both' ? `<p>You changed two things at once. “${escape(before)}” and “${escape(after)}” both went in. Which one tipped the choice?</p><p>Change only one part of the original sign to find out.</p>`
      : `<p>You tried “${escape(last === 'left' ? before : after)}”. ${changed(last) ? `That edit alone changed “${word}” to “${bertSays(data, page, page.tests[last])}”.` : `“${word}” still led. Its chance could have changed.`}</p><p>What about the other side?</p>` };
  const both = changed('left') && changed('right');
  return { ...base,
    head: both ? 'Here, both sides matter.' : 'Only the new ending changed the winner.',
    copy: both ? '<p>With “The suitcase is too”, BERT picked “much”. Change only the ending to “to carry” in the soup sentence and it picks “heavy”. The odd sentences let us test one change at a time.</p>'
      : `<p>With another beginning it still wrote “${escape(bertSays(data, page, page.tests.left))}”. Replacing “the door” with “the letter” changed “open” to “${escape(bertSays(data, page, page.tests.right))}”.</p><p>“Open” lost some of its lead when you changed the beginning. Can a different beginning change the winner too?</p>` };
}

function ahead(s, data) {
  const page = pages[1], word = qwenSays(data, page), other = page.tests.right;
  const prediction = (cell, blank = false) => {
    const [before, after] = parts(data, page, cell);
    return `${escape(before)} ${blank ? gap : `<mark>${escape(qwenSays(data, page, cell))}</mark>`} <span class="unseen-ending">${escape(after)}</span>`;
  };
  if (!s.bet) return { goal: 'Qwen writes from left to right. We have covered what comes after the gap. Could that ending still change the next word?',
    board: line('First sign', prediction(home(page))) + line('A new ending behind the shutter', prediction(other, true)) +
      `<p>What will Qwen write this time?</p>${row(choices('bet', [['same', `Still “${escape(word)}”`], ['other', '“Heavy”, like BERT']]))}`,
    hint: 'Qwen3 0.6B Base · predicts the next piece like GPT', head: 'The ending is behind a shutter.',
    copy: `<p>Only the beginning goes into this model. You can see the words under the stripes. Qwen cannot.</p><p>A GPT model writes by guessing what comes next. GPT stands for Generative Pre-trained Transformer.</p><p>BERT changed to “${escape(bertSays(data, page, other))}” when “to eat” became “to carry”. Will Qwen do that, too?</p>` };
  return { goal: 'Compare the words to the left of the gap. The striped parts never went into the model.',
    board: look(line('First sign', prediction(home(page))) + line('New ending', prediction(other), 'mine') + line('New beginning', prediction(page.tests.left))) +
      go('step', '2', 'Take away the ending'),
    hint: 'Recorded Qwen3 0.6B Base', head: `“${word}” again.`,
    copy: `<p>${s.bet === 'same' ? 'You spotted that the input stayed the same.' : 'You expected “heavy”.'} Qwen got only “${escape(parts(data, page, other)[0])}”. What comes after can’t change a word chosen earlier.</p><p>We put the endings beside the same prediction. Changing “soup” to “suitcase” changes what Qwen sees, and its prediction.</p>` };
}

function write(s, data) {
  const { goes_on, start } = data.gap;
  if (!s.writer) return { goal: 'There’s no ending yet. Which sort of model has practised the job you need?',
    board: big(`${escape(start)} ${gap}`) + `<p>Who should continue this sign?</p>${row(choices('writer', [['bert', 'BERT, the gap filler'], ['qwen', 'Qwen, the next piece writer']]))}`,
    hint: 'Recorded comparison · both given the same start', head: 'The sign ends at the gap.',
    copy: '<p>BERT could use both sides to repair a sign. A writer starting from scratch has no right side to read.</p>' };
  return {
    goal: 'Watch what each one does when we keep asking for the next piece.',
    board: look(line('Qwen went on', escape(goes_on.qwen), s.writer === 'qwen' ? 'mine' : '') + line('BERT went on', escape(goes_on.bert), s.writer === 'bert' ? 'mine' : '')) +
      go('step', '3', 'Give the writer a puzzle'),
    hint: 'Recorded comparison · same start', head: 'This time BERT wrote full stops.',
    copy: `<p>${s.writer === 'qwen' ? 'Your writer continued the sign.' : 'Your gap filler had no words on the right to work with.'} BERT practised filling gaps. Qwen practised continuing text, but made up those opening hours.</p><p>What about a chat that <em>can</em> fill a gap? Let’s try that with the same left-to-right writer.</p>` };
}

const pencil = '<svg aria-hidden="true" viewBox="0 0 42 46" fill="#ffbe48" stroke="#142f36" stroke-width="2.3" stroke-linejoin="round"><path d="M4 42l4-13L30 4q2-3 5 0l4 4q2 2 0 4L16 38Z"/><path fill="#fff9df" d="M4 42l4-13 8 9Z"/><path d="M6 38l2 3M27 8l9 8M12 33l20-22"/></svg>';
const place = (id, label) => `<button type="button" class="pen-spot" data-act="clue" data-value="${id}" aria-label="Write ${id === 'inside' ? 'inside the gap' : 'on the line below the sentence'}">${pencil}${label}</button>`;
const actual = (data, sign, r) => escape(data.clues.signs[sign][0][r].trim());
function position(s, data) {
  const page = pages[1], sign = data['which-side'].signs[page.sign];
  const start = escape(sign.starts[0]);
  const finish = escape(sign.ends[1]);
  const inside = s.clue === 'inside';
  const after = s.clue === 'below';
  const inLine = after ? '<span class="sign-blank">___</span>' : inside ? `<mark>${escape(qwenSays(data, page))}</mark>` : place('inside', 'Here');
  const end = after ? finish : `<span class="unseen-ending">${finish}</span>`;
  const desk = `<div class="pen-page"><p>${start} ${inLine} ${end}</p><p>Word: ${after ? `<mark>${actual(data, page.sign, 1)}</mark>` : place('below', 'Here')}</p></div>`;
  const prefix = more('See the full request for the answer line', `<pre class="pen-transcript">${escape(data.clues.prefix + data.clues.pattern.replace('{start}', start).replace('{end}', finish))}</pre>`);
  if (!after) return {
    goal: 'Put the pen where the writer can read “to carry” before it answers.',
    hint: 'Qwen3 0.6B Base · same model and weights', head: inside ? 'The pen reached the gap too soon.' : 'Where should the answer go?',
    board: desk + '<p>Choose the pen position that lets the writer use the ending.</p>',
    copy: `<p>${inside ? 'You put the pen in the middle. It only saw “The soup is too” and wrote “hot”. Where can the writer use the rest of the clue?' : 'The writer can read everything before the tip of the pen. It can write in the gap or on a separate line below the whole puzzle.'}</p>`,
  };
  return {
    goal: 'Now the entire puzzle comes first. Compare the answers with only the ending changed.',
    hint: 'Recorded Qwen3 0.6B Base · same examples on both pages',
    head: 'The blank is in the middle. The answer comes last.',
    board: look(desk + line('Same request with a different ending', `${start} ___ ${escape(sign.ends[0])} → <mark>${actual(data, page.sign, 0)}</mark>`)) +
      (s.tried ? line('Your new sign', `Please ___ ${escape(data['which-side'].signs[2].ends[s.tried])} → <mark>${actual(data, 2, s.tried)}</mark>`) : '') +
      `<p>Which other sign would you like to try?</p>${row([['1', 'the letter.'], ['2', 'the cake.']].map(([id, label]) => `<button class="choice" type="button" data-act="try" data-value="${id}" aria-pressed="${s.tried === id}">Please ___ ${label}</button>`).join(''))}` + prefix,
    copy: `<p>We showed the writer two examples and asked for the missing word on a line below the puzzle. Now both sides of that blank come before its answer. “To carry” gives “heavy”. Change only the ending to “to eat” and you get “hot”.</p>${s.tried ? '<p>You gave the same writer a new puzzle. It can fill a gap by doing what it always does, writing the next piece.</p>' : ''}`,
    done: true,
  };
}

export const bert = {
  needs: ['gap', 'which-side', 'clues'],
  puzzle: [
    { commit: ['test'], reveals: [{ text: 'With another beginning it still wrote', invented: true }] },
    { commit: ['bet'], reveals: [{ text: 'What comes after can’t change a word', invented: true }] },
    { commit: ['writer'], reveals: [{ text: 'open 24 hours a day', from: 'gap' }] },
    { commit: ['clue'], reveals: [{ text: 'Now both sides of that blank', invented: true }] },
  ],
  start: () => ({ at: 0, round: 0, tests: [], bet: '', writer: '', clue: '', tried: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'test' && Object.hasOwn(pages[s.round].tests, value) && !s.tests.includes(value) && !single(s.tests)) return { ...s, tests: [...s.tests, value] };
      if (act === 'next' && value === 'page' && !s.round && single(s.tests)) return { ...s, round: 1, tests: [] };
      if (act === 'step' && value === '1' && s.round && single(s.tests)) return { ...s, at: 1 };
    } else if (s.at === 1) {
      if (act === 'bet' && !s.bet && ['same', 'other'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '2' && s.bet) return { ...s, at: 2 };
    } else if (s.at === 2) {
      if (act === 'writer' && !s.writer && ['bert', 'qwen'].includes(value)) return { ...s, writer: value };
      if (act === 'step' && value === '3' && s.writer) return { ...s, at: 3 };
    } else if (s.at === 3) {
      if (s.clue !== 'below' && act === 'clue' && ['inside', 'below'].includes(value) && s.clue !== value) return { ...s, clue: value };
      if (s.clue === 'below' && act === 'try' && ['1', '2'].includes(value) && s.tried !== value) return { ...s, tried: value };
    }
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[side, ahead, write, position][s.at](s, data) };
  },
  tell(s, data) {
    const view = bert.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
