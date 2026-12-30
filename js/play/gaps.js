// Find out which side of a gap a model used, by changing one side at a time. Then give the same pages to a model that can't read ahead.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Which side helps?', 'A model that can’t read ahead', 'Nothing on the right'];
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

function side(s, data) {
  const page = pages[s.round], word = bertSays(data, page), tried = s.tests;
  const changed = (test) => bertSays(data, page, page.tests[test]) !== word;
  const results = tried.map((t) => line({ left: 'Other words before', right: 'Other words after', both: 'Both changed' }[t], sentence(data, page, page.tests[t], bertSays(data, page, page.tests[t])))).join('');
  const [before, after] = parts(data, page, page.tests.both);
  const edits = { left: `Start with “${escape(before)}”`, right: `End with “${escape(after)}”`, both: 'Change both' };
  const pick = row(Object.keys(edits).filter(t => !tried.includes(t)).map(t => choice('test', t, edits[t])).join(''));
  const base = { hint: s.round ? 'BERT · a second page' : 'BERT · practised filling gaps', goal: `Find out which words made it write “${word}”.` };
  const top = big(sentence(data, page, home(page), word));
  if (!tried.length) return { ...base, board: top + '<p>You may change the page and let BERT fill the gap again. What do you change?</p>' + pick,
    head: s.round ? 'Is it always the right side?' : `BERT filled in “${word}”.`,
    copy: s.round ? '<p>Only the new ending changed the first winner. Will that hold for the soup?</p>' : '<p>The word was missing. BERT could read what stands before the gap and what stands after it.</p><p>Where did it get the word from? Plan a test that can tell you.</p>' };
  const last = tried.at(-1);
  if (!single(tried)) return { ...base, board: look(top + results) + '<p>What do you change next?</p>' + pick,
    head: last === 'both' ? 'Another word. But why?' : changed(last) ? 'The word changed.' : 'The word stayed.',
    copy: last === 'both' ? '<p>You changed two things at once. Either of them could be the reason, so this test can’t tell you.</p><p>Change one side and leave the other alone.</p>'
      : `<p>Only the words ${last === 'left' ? 'before' : 'after'} the gap were different. ${changed(last) ? 'So they matter here.' : 'This edit kept the same winner. Its chances could still have changed.'}</p><p>What about the other side?</p>` };
  const [l, r] = [changed('left'), changed('right')];
  return { ...base, goal: 'Read both tests together.', board: look(top + results) + (s.round ? go('step', '1', 'Try another model') : go('next', 'page', 'Test a second page')),
    head: l && r ? 'Here, both sides matter.' : 'Only the new ending changed the winner.',
    copy: l && r ? '<p>Another beginning gives another word, and so does another ending. A fixed rule to use just the ending would miss the effect of “suitcase”.</p><p>But that takes a page with two sides.</p>'
      : `<p>With another beginning it still wrote “${escape(bertSays(data, page, page.tests.left))}”. With another ending it wrote “${escape(bertSays(data, page, page.tests.right))}”.</p><p>“Open” lost some of its lead when you changed the beginning. Can a different beginning change the winner too?</p>` };
}

function ahead(s, data) {
  const page = pages[1], word = qwenSays(data, page), other = page.tests.right;
  const prediction = cell => {
    const [before, after] = parts(data, page, cell);
    return `${escape(before)} <mark>${escape(qwenSays(data, page, cell))}</mark> <span class="unseen-ending">${escape(after)}</span>`;
  };
  if (!s.bet) return { goal: 'Qwen writes from left to right. Decide what it can know when it reaches the gap.',
    board: line('Qwen’s first page', sentence(data, page, home(page), word), 'mine') + big(sentence(data, page, other)) + `<p>We change only the words after the gap. What will Qwen write now?</p>${row(choices('bet', [['same', `Still “${escape(word)}”`], ['other', '“Heavy”, like BERT']]))}`,
    hint: 'Qwen3 0.6B Base · predicts the next piece like GPT', head: 'The same page, another model.',
    copy: `<p>BERT changed its word to “${escape(bertSays(data, page, other))}” when the soup had to be carried. Will Qwen do that, too?</p>` };
  return { goal: 'Compare the two models on the same pages.',
    board: look('<p>Dotted boxes show what we added afterwards.</p>' + line('Qwen, first page', prediction(home(page))) + line('Other words after', prediction(other), 'mine') + line('Other words before', prediction(page.tests.left))) + go('step', '2', 'Try an unfinished sentence'),
    hint: 'Qwen3 0.6B Base', head: `“${word}” again.`,
    copy: `<p>${s.bet === 'same' ? 'As you expected.' : 'You expected “heavy”.'} When Qwen chooses, it has read only “${escape(parts(data, page, other)[0])}”. What comes after can’t change a word that’s chosen before.</p><p>We put the endings beside the same prediction. The model got each beginning alone. Changing “soup” to “suitcase” changes that prediction.</p>` };
}

function write(s, data) {
  const { goes_on, start } = data.gap;
  if (!s.writer) return { goal: 'Somebody has to write this sign. Choose a model.',
    board: big(`${escape(start)} ${gap}`) + `<p>Nothing stands after the gap yet. Which one gets the job?</p>${row(choices('writer', [['bert', 'BERT, it reads both sides'], ['qwen', 'Qwen, it reads only what’s before']]))}`,
    hint: 'One piece, then the next, eight times', head: 'Who can go on from here?',
    copy: '<p>Reading both sides helped BERT fit a word into a sentence.</p><p>But this page ends at the gap.</p>' };
  if (!s.clue || s.clue === 'later') return {
    goal: 'A new case. Your chat needs a clue to finish a line of poetry.',
    board: look(line('Qwen went on', escape(goes_on.qwen), s.writer === 'qwen' ? 'mine' : '') + line('BERT went on', escape(goes_on.bert), s.writer === 'bert' ? 'mine' : ''))
      + '<p>You want the next word to rhyme with “light”. When can that clue influence the word?</p>'
      + row(choices('clue', [['later', 'Add the clue after the word appears'], ['first', 'Include the clue in the request']])),
    hint: 'Same start · eight guesses each', head: s.clue ? 'The word is already on the page.' : 'BERT wrote only full stops.',
    copy: s.clue ? '<p>You can ask for a new version, but the clue arrived too late to affect the first one. When would the model need it?</p>'
      : `<p>${s.writer === 'qwen' ? 'Your writer continued the sign.' : 'Your reader ran out of text on the right.'} BERT practised filling gaps. Qwen practised continuing text, but made up those opening hours.</p><p><b>A chat’s reply is a page without a right side.</b> Each new piece becomes part of the next beginning.</p>` };
  return { goal: 'Put the clue where the writer can read it.', done: true,
    board: line('Available when choosing the next word', 'End the line with a rhyme for <mark>light</mark>.') + big(`The owl flies by ${gap} until dawn.`),
    hint: 'Your poetry request · thought experiment', head: 'The clue comes before the answer.',
    copy: '<p>A left-to-right model can even fill a blank if you give it the whole puzzle before asking for an answer. Now both sides of that blank are on its left.</p><p>The rhyme is available. That alone can’t guarantee a good poem.</p>' };
}

export const bert = {
  needs: ['gap', 'which-side'],
  puzzle: [
    { commit: ['test'], reveals: [{ text: 'With another beginning it still wrote', invented: true }] },
    { commit: ['bet'], reveals: [{ text: 'What comes after can’t change a word', invented: true }] },
    { commit: ['writer'], reveals: [{ text: 'open 24 hours a day', from: 'gap' }] },
    { commit: ['clue'], reveals: [{ text: 'Now both sides of that blank', invented: true }] },
  ],
  start: () => ({ at: 0, round: 0, tests: [], bet: '', writer: '', clue: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'test' && Object.hasOwn(pages[s.round].tests, value) && !s.tests.includes(value) && !single(s.tests)) return { ...s, tests: [...s.tests, value] };
      if (act === 'next' && value === 'page' && !s.round && single(s.tests)) return { ...s, round: 1, tests: [] };
      if (act === 'step' && value === '1' && s.round && single(s.tests)) return { ...s, at: 1 };
    } else if (s.at === 1) {
      if (act === 'bet' && !s.bet && ['same', 'other'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '2' && s.bet) return { ...s, at: 2 };
    } else if (act === 'writer' && !s.writer && ['bert', 'qwen'].includes(value)) return { ...s, writer: value };
    if (s.writer && s.clue !== 'first' && act === 'clue' && ['first','later'].includes(value)) return { ...s, clue: value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[side, ahead, write][s.at](s, data) };
  },
  tell(s, data) {
    const view = bert.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
