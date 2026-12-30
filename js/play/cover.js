// Finish a page of made-up words, choose a page that separates two explanations, then cover words to find the ones the answer needs.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Finish the page', 'Cover a word', 'A real note'];
export const page = (data, text) => data['look-back'].pages.find((x) => x.text === text);
const FIRST = 'blicket wug. dax toma. blicket';
// What each explanation would write: the second word on the page, or the partner of the last word.
export const tests = { same: 'dax toma. blicket wug. dax', other: 'fep lorn. blicket wug. dax toma. blicket' };
export const second = ({ words }) => words[1];
export const partner = ({ words }) => words[words.indexOf(words.at(-1)) + 1];
export const wrote = ({ writes }) => /^\s*([^\s.]+)/.exec(writes)?.[1] ?? 'a full stop';
export const needed = (item) => item.words.map((_, i) => i).filter((i) => item.covered[i] && wrote(item.covered[i]) !== item.answer);

const line = (who, body, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${body}</p></div>`;
const sheet = (text) => `<p class="draft still">${escape(text)} <span class="unwritten">…</span></p>`;
const results = (left, right, rows) => `<div class="handover"><b>${left}</b><b>${right}</b>${rows.map(([a, b]) => `<span>${escape(a)}</span><strong>${escape(b)}</strong>`).join('')}</div>`;

function finish(s, data) {
  const item = page(data, FIRST);
  if (!s.shown) return {
    board: sheet(FIRST) + `<form class="prediction"><label class="field" for="f-guess"><span class="label">What comes next?</span>
      <input type="text" id="f-guess" data-act="guess" value="${escape(s.guess)}" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-describedby="guess-hint"></label>
      <p class="sub" id="guess-hint">Only the words on this page can help you. We’ll compare what you based your word on with what Qwen did. More than one answer makes sense.</p>
      <button class="primary" type="submit" data-act="compare" data-value=""${s.guess.trim() ? '' : ' disabled'}>Compare with Qwen</button></form>`,
    hint: 'Recorded with Qwen3 0.6B',
    head: 'You don’t speak this language.',
    copy: '<p>Treat these words as labels with no meaning. What pattern do you see?</p>',
  };
  const both = sheet(FIRST) + line('You wrote', escape(s.guess), 'mine') + line('Qwen3 0.6B wrote', `<mark>${escape(wrote(item))}</mark>`);
  const explanations = [['place', 'It’s the second word on the page.'], ['partner', 'It came after “blicket” before.']];
  if (!s.rule) return {
    goal: 'The words mean nothing. So how can anyone know what comes next?',
    board: look(both) + `<p>What could “${escape(item.answer)}” be based on?</p><div class="row">${choices('rule', explanations)}</div>`,
    hint: 'Same page · Qwen3 0.6B',
    head: s.guess.trim().toLowerCase().replace(/\W/g, '') === item.answer ? 'You and Qwen agree.' : 'Qwen went another way.',
    copy: '<p>A pattern can explain the answer. But more than one pattern fits these words.</p><p>Choose the explanation you find more likely.</p>',
  };
  const pages = `<div class="row">${choices('page', Object.entries(tests).map(([key, text]) => [key, `${escape(text)} …`]))}</div>`;
  if (!s.page) return {
    goal: 'Both explanations lead to “wug” on this page. Find a page that can tell them apart.',
    board: line('One explanation', explanations[0][1]) + line('The other explanation', explanations[1][1]) + '<p>Which page should Qwen finish?</p>' + pages,
    hint: 'Plan an experiment',
    head: 'What would each one write?',
    copy: '<p>Go through both pages with each explanation in turn. If they lead to the same word, the page can’t settle anything.</p>',
  };
  const chosen = page(data, tests[s.page]), decides = second(chosen) !== partner(chosen);
  return {
    goal: decides ? 'The explanations disagree here, so Qwen’s answer counts.' : 'Work out what each explanation predicts for the other page.',
    board: look(sheet(chosen.text) + results('Based on', 'the next word is', [['the second word on the page', second(chosen)], ['what came after the same word', partner(chosen)], ['Qwen3 0.6B wrote', wrote(chosen)]]))
      + (decides ? go('step', '1', 'Find out which words it needs') : choice('page', 'other', 'Try the other page')),
    hint: decides ? 'The pair has moved' : 'Both explanations fit',
    head: decides ? 'One explanation is out.' : 'This page can’t decide.',
    copy: decides
      ? `<p>${s.rule === 'place' ? 'You leaned towards the place on the page. That would give “lorn”.' : 'You leaned towards the earlier “blicket”. The place on the page would have given “lorn”.'} Qwen wrote “wug”, although the pair is in the middle now.</p><p>This rules out always copying the second word. Would the answer survive if we hid the earlier pair?</p>`
      : '<p>“toma” is the second word, and it also came after “dax”. Qwen’s answer fits both explanations, so you’ve learned nothing about either.</p>',
  };
}

function cover(s, data) {
  const item = page(data, FIRST), last = item.words.length - 1, must = needed(item);
  const open = s.cover !== null && !s.bet, now = s.cover === null ? null : item.words[s.cover];
  const found = must.filter((i) => s.tested.includes(i)).length, other = s.tested.some((i) => !must.includes(i));
  const ready = found === must.length && other;
  const words = `<div class="page-words" role="group" aria-label="The words on the page">${item.words.map((w, i) => (w === '.' ? '<span>.</span>' : i === last ? `<b>${escape(w)}</b>` : `<button type="button" class="choice${i === s.cover ? ' covered' : ''}" data-act="cover" data-value="${i}" aria-pressed="${i === s.cover}"${s.tested.includes(i) ? ' disabled' : ''}>${escape(w)}</button>`)).join('')}<span class="unwritten">…</span></div>`;
  const list = s.tested.length ? results('Covered', 'Qwen goes on with', s.tested.map((i) => [item.words[i], wrote(item.covered[i])])) : '';
  const base = {
    goal: `Find the two words that “${item.answer}” can’t do without.`,
    board: look(words + (open ? `<p>With “${escape(now)}” covered, what will Qwen write?</p><div class="row">${choices('bet', [['stays', `Still “${escape(item.answer)}”`], ['changes', 'Something else']])}</div>` : '') + list) + (ready && !open ? go('step', '2', 'Try it on a real note') : ''),
    hint: 'No later word can read it, in any layer',
  };
  if (open) return { ...base, head: `“${escape(now)}” is covered.`, copy: '<p>Every word that comes later has to manage without it. Decide first, then look.</p>' };
  if (!s.bet) return { ...base, head: 'Make a word unreadable.', copy: '<p>You can’t stop yourself from having read a word. With a model, we can. Press a word to cover it, and Qwen finishes the page again.</p>' };
  const lost = must.includes(s.cover), right = lost === (s.bet === 'changes');
  const what = lost ? `<p>${right ? 'As you expected' : 'You expected it to stay'}: without “${escape(now)}”, Qwen writes ${escape(wrote(item.covered[s.cover]))}. The answer needed this word.</p>` : `<p>${right ? 'As you expected' : 'You expected a change'}: “${escape(item.answer)}” survives without “${escape(now)}”. For this first word, the answer didn’t need it.</p>`;
  return { ...base, head: lost ? `Without “${escape(now)}”, it’s lost.` : `It still writes “${escape(item.answer)}”.`,
    copy: what + (ready ? '<p><b>Attention</b> mixes information from earlier pieces into the current one. The final “blicket” can draw on the earlier pair. Covering a word cuts every later link to it.</p>'
      : `<p>${found === must.length ? 'You have both. Now cover one of the others, to be sure that it isn’t covering as such that breaks the answer.' : `${found ? 'That leaves one more to find.' : 'Two of these words do matter.'} Cover another word.`}</p>`) };
}

export const names = (list) => list.map((x) => (x.text === ' ' ? 'a space' : `“${escape(x.text.trim())}”`)).join(', ');
function note(s, data) {
  const { all, without } = data.second.links[0], left = without[1], top = all[0].text.trim(), end = left.at(-1).text.trim();
  const answers = [['zero', `“${top}” has no chance any more.`], ['below', `Its chance is no higher than that of “${end}”.`], ['nothing', 'We know nothing about it.']];
  const why = {
    zero: `<p>It dropped off a list of three. The model gives every piece in its list some chance, and this list stops after “${end}”.</p><p>So “${top}” can be anywhere below. All we know is that it’s no likelier than “${end}”.</p>`,
    below: `<p>Yes. The list is in order and stops after “${end}”. “${top}” can’t be above that, or it would be on the list.</p><p>How far below it is, this list can’t say.</p>`,
    nothing: `<p>We know a little. The list is in order and stops after “${end}”. If “${top}” were likelier than that, it would be on the list.</p><p>How far below it is, this list can’t say.</p>`,
  }[s.left];
  return {
    goal: 'This time only “is” loses its link to “order”. What can the three leading guesses tell you?',
    board: `<p class="draft still">Your <s>order</s> is <span class="unwritten">…</span></p>` + line('The likeliest next pieces, with every word', names(all)) + line('With “order” covered', names(left))
      + `<p>“${top}” isn’t on the second list. What does that tell us?</p><div class="row">${answers.map(([key, words]) => choice('left', key, words, { on: s.left === key })).join('')}</div>`,
    hint: 'A new page · Qwen3 0.6B',
    head: s.left ? 'Off the list isn’t the same as gone.' : `“order” made “${top}” likely.`,
    copy: why ?? `<p>With “order” on the page, “${top}” leads. Without it, “${left[0].text.trim()}” does. The same test works on a real note.</p><p>Be careful how much you read into it, though.</p>`,
    done: s.left === 'below',
  };
}

export const attention = {
  needs: ['look-back', 'second'],
  puzzle: [
    { commit: ['guess'], reveals: [{ text: 'What could “wug” be based on?', invented: true }] },
    { commit: ['page'], reveals: [{ text: 'One explanation is out', invented: true }] },
    { commit: ['bet'], reveals: [{ text: 'The answer needed this word', invented: true }, { text: 'the answer didn’t need it', invented: true }] },
    { commit: ['left'], reveals: [{ text: 'Off the list isn’t the same as gone', invented: true }] },
  ],
  start: () => ({ at: 0, guess: '', shown: false, rule: '', page: '', cover: null, bet: '', tested: [], left: '' }),
  act(s, act, value, which, data) {
    const item = data && page(data, FIRST), i = Number(value);
    if (s.at === 0) {
      if (act === 'guess' && !s.shown) return { ...s, guess: value };
      if (act === 'compare' && s.guess.trim()) return { ...s, shown: true };
      if (act === 'rule' && s.shown && !s.rule && ['place', 'partner'].includes(value)) return { ...s, rule: value };
      if (act === 'page' && s.rule && Object.hasOwn(tests,value)) return { ...s, page: value };
      if (act === 'step' && s.page === 'other') return { ...s, at: 1 };
    } else if (s.at === 1) {
      if (act === 'cover' && value !== '' && item?.covered[i] && !s.tested.includes(i)) return { ...s, cover: i, bet: '' };
      if (act === 'bet' && s.cover !== null && !s.bet && ['stays', 'changes'].includes(value)) return { ...s, bet: value, tested: [...s.tested, s.cover].sort() };
      if (act === 'step' && needed(item).every((x) => s.tested.includes(x)) && s.tested.length > needed(item).length) return { ...s, at: 2 };
    } else if (act === 'left' && ['zero', 'below', 'nothing'].includes(value)) return { ...s, left: value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[finish, cover, note][s.at](s, data) };
  },
  tell(s, data) {
    const view = attention.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
