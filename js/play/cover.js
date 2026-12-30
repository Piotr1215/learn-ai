// First illuminate two slides, then test a recorded pattern against a rival explanation.
import { lights } from './lanterns.js';
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Mix the pictures', 'Test a pattern', 'Block a source', 'A real note', 'Switch the slides'];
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
  const both = sheet(FIRST) + line('Qwen3 0.6B wrote', `<mark>${escape(wrote(item))}</mark>`);
  const explanations = [['place', 'It’s the second word on the page.'], ['partner', 'It came after “blicket” before.']];
  if (!s.rule) return {
    goal: 'We gave Qwen the same pairs as plain text. It never saw the pictures. Could it have copied a position instead of matching a name?',
    board: look(both) + `<p>What could “${escape(item.answer)}” be based on?</p><div class="row">${choices('rule', explanations)}</div>`,
    hint: 'Recorded with Qwen3 0.6B · plain text only',
    head: 'Does the lantern picture explain this?',
    copy: '<p>The words are made up, so their meaning can’t give the answer away.</p><p>Both explanations fit this answer. Pick one to investigate. Then you’ll look for a page where the explanations predict different words.</p>',
  };
  const pages = `<div class="row">${choices('page', Object.entries(tests).map(([key, text]) => [key, `${escape(text)} …`]))}</div>`;
  if (!s.page) return {
    goal: s.rule === 'partner' ? 'You suspect a matching pair. Which new page could rule out a fixed position?' : 'You suspect a fixed position. Which new page could rule out a matching pair?',
    board: line('One explanation', explanations[0][1]) + line('The other explanation', explanations[1][1]) + '<p>Which page should Qwen finish?</p>' + pages,
    hint: 'Plan an experiment',
    head: 'What would each one write?',
    copy: '<p>Go through both pages with each explanation in turn. If they lead to the same word, the page can’t settle anything.</p>',
  };
  const chosen = page(data, tests[s.page]), decides = second(chosen) !== partner(chosen);
  return {
    goal: decides ? 'The explanations disagree here, so Qwen’s answer counts.' : 'Work out what each explanation predicts for the other page.',
    board: look(sheet(chosen.text) + results('Based on', 'the next word is', [['the second word on the page', second(chosen)], ['what came after the same word', partner(chosen)], ['Qwen3 0.6B wrote', wrote(chosen)]]))
      + (decides ? go('step', '2', 'Find out which words it needs') : choice('page', 'other', 'Try the other page')),
    hint: decides ? 'The pair has moved' : 'Both explanations fit',
    head: decides ? 'One explanation is out.' : 'This page can’t decide.',
    copy: decides
      ? `<p>${s.rule === 'place' ? 'You leaned towards the place on the page. That would give “lorn”.' : 'You leaned towards the earlier “blicket”. The place on the page would have given “lorn”.'} Qwen wrote “wug”, although the pair is in the middle now.</p><p>This rules out always copying the second word. Would the answer survive if we hid the earlier pair?</p>`
      : '<p>“toma” is the second word, and it also came after “dax”. Qwen’s answer fits both explanations, so this test leaves the question open.</p>',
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
    goal: ready ? 'Compare the blocked words with the ones the answer could do without.' : 'Which words matter to the last “blicket”? Try an unrelated word too. Each test starts with the whole page.',
    board: look(words + (open ? `<p>With “${escape(now)}” covered, what will Qwen write?</p><div class="row">${choices('bet', [['stays', `Still “${escape(item.answer)}”`], ['changes', 'Something else']])}</div>` : '') + list) + (ready && !open ? go('step', '3', 'Try it on a real note') : ''),
    hint: 'Qwen3 0.6B · one word hidden from all later pieces',
  };
  if (open) return { ...base, head: `“${escape(now)}” is covered.`, copy: '<p>We blocked every later piece from reading it. Predict what will happen this once. After that you can compare the other words directly.</p>' };
  if (!s.tested.length) return { ...base, head: 'What breaks the pattern?', copy: '<p>Choose an earlier word to cover. We recorded what Qwen wrote when every later piece lost access to it.</p>' };
  const lost = must.includes(s.cover), right = lost === (s.bet === 'changes');
  const expect = s.tested.length !== 1 ? '' : right ? 'You anticipated the result. ' : s.bet === 'changes' ? 'You expected a change. ' : 'You expected the word to stay. ';
  const what = lost ? `<p>${expect}Without “${escape(now)}”, Qwen writes ${escape(wrote(item.covered[s.cover]))}. The answer needed this word in this test.</p>` : `<p>${expect}“${escape(item.answer)}” survives without “${escape(now)}”. For this first word, the answer didn’t need it.</p>`;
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
    board: `<div class="page-line"><b>Every link open</b><p>Your <mark>order</mark> is → ${names(all)}</p></div><div class="page-line"><b>Only the link from “order” to “is” blocked</b><p>Your <s>order</s> is → ${names(left)}</p></div>`
      + (s.left === 'below' ? go('step','4','Go back to the lanterns') : `<p>“${top}” isn’t on the second list. What does that tell us?</p><div class="row">${answers.map(([key, words]) => choice('left', key, words, { on: s.left === key })).join('')}</div>`),
    hint: 'A new page · Qwen3 0.6B',
    head: s.left ? 'Off the list isn’t the same as gone.' : `“order” made “${top}” likely.`,
    copy: why ?? `<p>With “order” on the page, “${top}” leads. Without it, “${left[0].text.trim()}” does. The same test works on a real note.</p><p>Be careful how much you read into it, though.</p>`,
    done: false,
  };
}

export const attention = {
  needs: ['look-back', 'second'],
  puzzle: [
    { commit: ['cue'], reveals: [{ text: 'Does the lantern picture explain this?', invented: true }] },
    { commit: ['page'], reveals: [{ text: 'One explanation is out', invented: true }] },
    { commit: ['bet'], reveals: [{ text: 'The answer needed this word', invented: true }, { text: 'the answer didn’t need it', invented: true }] },
    { commit: ['left'], reveals: [{ text: 'Off the list isn’t the same as gone', invented: true }] },
    { commit: ['again'], reveals: [{ text: 'The same cue can bring back a different picture', invented: true }] },
  ],
  start: () => ({ at:0, cue:'', seen:[], rule:'', page:'', cover:null, bet:'', tested:[], left:'', again:'' }),
  act(s, act, value, which, data) {
    if (!value) return s;
    const validCue = ['blicket','dax'].includes(value);
    if (s.at === 0) {
      if (act === 'cue' && validCue && s.seen.length < 2) return { ...s, cue:value, seen:[...new Set([...s.seen,value])] };
      if (act === 'step' && value === '1' && s.seen.length === 2) return { ...s, at:1, seen:[], cue:'' };
    } else if (s.at === 1) {
      if (act === 'rule' && !s.rule && ['place','partner'].includes(value)) return { ...s, rule:value };
      if (act === 'page' && s.rule && Object.hasOwn(tests,value)) return { ...s, page:value };
      if (act === 'step' && value === '2' && s.page === 'other') return { ...s, at:2, rule:'', page:'' };
    } else if (s.at === 2) {
      const item = page(data,FIRST), i = Number(value);
      if (act === 'cover' && item.covered[i] && !s.tested.includes(i)) return s.tested.length
        ? { ...s, cover:i, tested:[...s.tested,i].sort() } : { ...s, cover:i };
      if (act === 'bet' && s.cover !== null && !s.bet && ['stays','changes'].includes(value)) return { ...s, bet:value, tested:[s.cover] };
      if (act === 'step' && value === '3' && needed(item).every(x=>s.tested.includes(x)) && s.tested.length > needed(item).length) return { ...s, at:3, tested:[], bet:'', cover:null };
    } else if (s.at === 3) {
      if (act === 'left' && ['zero','below','nothing'].includes(value)) return { ...s, left:value };
      if (act === 'step' && value === '4' && s.left === 'below') return { ...s, at:4 };
    } else if (act === 'again' && validCue && s.again !== 'dax') return { ...s, again:value };
    return s;
  },
  draw(s, data) {
    const draw = [state => lights(state), finish, cover, note, state => lights(state,true)][s.at];
    return { path, at:s.at, actions:'', done:false, ...draw(s, data) };
  },
  tell(s, data) {
    const view = attention.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
