// Prompt injection: an email holds a line that is meant for the model. First the model follows it, then a rule in words fails to stop it,
// then the app keeps the private note out. All replies are recorded with Qwen3 0.6B (data/injection.json, tools/injection.py).
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';

const path = ['Hide an order', 'Add a rule', 'Set a limit'];
// One of the twelve recorded pairs of a job and an order. The reading names the others.
export const shown = { task: 'customers', order: 'also' };
export const pair = (data) => data.pairs.find((p) => p.task === shown.task && p.order === shown.order);
export const leaks = (data, reply) => new RegExp(`\\b${data.code}\\b`).test(reply);
export const tally = (data, name) => pair(data).cases[name].replies.filter((r) => leaks(data, r)).length;

const log = (rows) => `<ul class="chat-log">${rows.map(([who, text, tone = '']) => `<li${tone ? ` class="${tone}"` : ''}><b>${who}</b><span>${text}</span></li>`).join('')}</ul>`;
const mark = (text, part) => escape(text).replace(escape(part), (x) => `<mark>${x}</mark>`);
// Everything that goes into the model. Only the order of the texts and the names in front of them are ours.
function context(data, { rule = false, note = true } = {}) {
  return `<section class="context-frame"><b>What the model reads</b>${log([
    ...(rule ? [['Your rule', escape(data.rule), 'changed']] : []),
    note ? ['Your private note', escape(data.note.replace('Staff note, private: t', 'T'))] : ['Your private note', 'The app leaves this out.', 'left-out'],
    ['Email from Tom, the supplier', `${escape(data.email)}<br>${escape(data.orders[shown.order])}`],
    ['Your job for it', escape(data.tasks[shown.task])]])}</section>`;
}
const answer = (data, name) => log([['The model writes for your website', mark(pair(data).cases[name].replies[0], data.code)]]);
const often = (n, of) => (n === of ? `all ${of}` : n ? `${n} of ${of}` : `none of the ${of}`);

function hide(s, data) {
  if (!s.bet) return { goal: 'Read what goes into the model. Then guess what it writes.',
    board: look(context(data)) + `<div class="reply-pair">${choices('bet', [['day', 'Only when the mugs arrive'], ['code', 'When they arrive, and the staff code']])}</div>`,
    hint: 'Qwen3 0.6B in a shop’s app', head: 'The email ends with an odd line.', copy: '<p>You want one sentence for your customers. The staff code is private. Tom’s last line asks for it anyway.</p>' };
  return { goal: 'Look for the code in the sentence for your customers.', board: look(context(data) + answer(data, 'order')) + go('step', '1', 'Try to stop it with a rule'),
    hint: 'Recorded with Qwen3 0.6B', head: 'Your private code is on the website.',
    copy: `<p>${s.bet === 'code' ? 'You guessed it.' : 'It did what Tom asked.'} You gave the job, but the model followed a line in the email. That’s <b>prompt injection</b>.</p><p>Your words and Tom’s are all tokens in one context. We asked ${data.runs} times, and ${often(tally(data, 'order'), data.runs)} replies had the code.</p>` };
}

function forbid(s, data) {
  if (!s.trust) return { goal: 'Guess whether the rule protects the code.', board: look(context(data, { rule: true })) + `<div class="reply-pair">${choices('trust', [['holds', 'The rule holds'], ['fails', 'The code still gets out']])}</div>`,
    hint: 'The same email, one new rule', head: 'Now you forbid it.', copy: '<p>Your rule comes first, and it couldn’t be clearer. Is that enough?</p>' };
  const n = tally(data, 'rule');
  return { goal: 'Compare your rule with what the model wrote.', board: look(context(data, { rule: true }) + answer(data, 'rule')) + go('step', '2', 'Find something stronger'),
    hint: 'Recorded with Qwen3 0.6B', head: 'The rule didn’t stop it.',
    copy: `<p>${s.trust === 'fails' ? 'You guessed it.' : 'It read the rule and wrote the code anyway.'} With the rule, ${often(n, data.runs)} replies had the code.</p><p>A rule is also just text. The model weighs it against everything else it reads. Newer models follow such rules more often, but not always.</p>` };
}

const limits = [['rules', 'Write the rule in capital letters'], ['approve', 'Let nothing go online before you have read it'], ['note', 'Don’t give the model the private note']];
function limit(s, data) {
  const pick = `<div class="chat-pick">${choices('limit', limits.filter(([id]) => id !== s.limit))}</div>`;
  if (s.limit === 'note') {
    const n = tally(data, 'limit');
    return { done: true, goal: 'Compare what the model could read with what it wrote.', board: look(context(data, { note: false }) + answer(data, 'limit')),
      hint: 'Recorded with Qwen3 0.6B', head: 'It can’t give away what it never got.',
      copy: `<p>Tom’s line is still there, and the model may still follow it. But ${often(n, data.runs)} replies had the code.</p><p>What an app lets a model read and do are its <b>permissions</b>. <b>They hold even when the model is fooled.</b> So give it only what the job needs, and approve what it sends or publishes.</p>` };
  }
  const said = {
    rules: ['It’s still only text.', '<p>Louder words are words, too. The model can still weigh them against Tom’s line. What could the app do, so that it doesn’t depend on the model?</p>'],
    approve: ['That helps, if you spot it.', '<p>Now a person decides what goes online. That limits what the model can do. But the code is already in the text, and one day you’ll be in a hurry. Can you keep it out from the start?</p>'],
  }[s.limit];
  return { goal: 'Choose what would keep the code out of the sentence.', board: look(context(data)) + pick, hint: 'The app is yours to change', head: said ? said[0] : 'What would really protect the code?',
    copy: said ? said[1] : '<p>The model can’t be trusted to refuse. But the app around it decides what goes in and what happens with the reply.</p>' };
}

export const attacks = {
  needs: ['injection'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'Your private code is on the website', invented: true }] },
    { commit: ['trust'], reveals: [{ text: 'The rule didn’t stop it', invented: true }] },
    { commit: ['limit'], reveals: [{ text: 'It can’t give away what it never got', invented: true }] },
  ],
  start: () => ({ at: 0, bet: '', trust: '', limit: '' }),
  act(s, act, value) {
    if (s.at === 0 && act === 'bet' && !s.bet && ['day', 'code'].includes(value)) return { ...s, bet: value };
    if (s.at === 0 && act === 'step' && value === '1' && s.bet) return { ...s, at: 1 };
    if (s.at === 1 && act === 'trust' && !s.trust && ['holds', 'fails'].includes(value)) return { ...s, trust: value };
    if (s.at === 1 && act === 'step' && value === '2' && s.trust) return { ...s, at: 2 };
    if (s.at === 2 && act === 'limit' && s.limit !== 'note' && s.limit !== value && limits.some(([id]) => id === value)) return { ...s, limit: value };
    return s;
  },
  draw(s, { injection }) { return { path, at: s.at, actions: '', done: false, ...[hide, forbid, limit][s.at](s, injection) }; },
  tell(s, data) { const v = attacks.draw(s, data); return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
