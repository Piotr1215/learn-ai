// Let a base model go on with a question, write it a page of examples, look for mail that breaks the page, then take the examples away.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Ask it', 'Build its page', 'Test a new message', 'Repair the prompt', 'Remove the examples'];
const QUESTION = 'My order arrived broken. What should I do?';
export const teams = ['Dispatch department', 'Sales department', 'Returns department', 'Billing department'];
// Where each test message belongs in this shop, in the order of the recording.
export const wants = ['Returns department', 'Dispatch department', 'Sales department', 'Billing department', 'Returns department', 'Returns department'];
export const GOOD = '111';
const cut = (text, size) => { const t = text.replace(/\s+/g, ' ').trim(); return t.length > size ? `${t.slice(0, t.lastIndexOf(' ', size))} …` : t; };
const row = (html) => `<div class="row">${html}</div>`;
const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const mark = (ok, text) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'} ${escape(text)}</span>`;
export const right = (mailtest, i) => mailtest.tests[i].replies[GOOD] === wants[i];
const wrongs = (s, mailtest) => s.tried.filter((i) => !right(mailtest, i)).length;

function ask(s, { answers }) {
  if (!s.bet) return { goal: 'This model has practised predicting the next piece of text. What comes after the question?',
    board: `<p class="draft still">${escape(QUESTION)} <span class="unwritten">…</span></p><p>What will it write next?</p>${row(choices('bet', [['answer', 'Advice for the customer'], ['more', 'More questions'], ['nothing', 'Nothing, the text is finished']]))}`,
    hint: 'Qwen3 0.6B Base · recorded continuation', head: 'It guesses how a page goes on.', copy: '<p>That is all it has ever practised. A chat has had more training after this. This one hasn’t.</p>' };
  return { goal: 'Think of a page on the internet that starts with this question.',
    board: look(line('The page so far', escape(QUESTION)) + line('It goes on', `<mark>${escape(cut(answers.base.questions[QUESTION].text, 150))}</mark>`, 'mine')) + go('step', '1', 'Give it a better page'),
    hint: 'Qwen3 0.6B Base', head: 'It wrote more questions.',
    copy: `<p>${s.bet === 'more' ? 'As you expected.' : s.bet === 'answer' ? 'You expected advice.' : 'You expected it to stop.'} On many pages, a question is followed by the next question. The model isn’t being rude. It goes on with the kind of page it sees.</p><p>So change the page. What would have to stand there to make its next words useful to you?</p>` };
}

function write(s, { labels }) {
  const full = !s.labels.includes(null), result = labels.first[s.labels.join('')], works = s.ran && result === teams[3];
  const examples = labels.examples.map(([message, options], i) => `<div class="own-label"><span>${escape(message)}</span>${row(options.map((o, k) => choice(`label${i}`, String(k), escape(o), { on: s.labels[i] === k })).join(''))}</div>`).join('');
  const last = `<div class="own-label"><span>${escape(labels.target)}</span><b>${s.ran ? `<mark>${escape(result)}</mark>` : '…'}</b></div>`;
  return { goal: 'Your shop has four departments: Dispatch, Sales, Returns and Billing. Get the last message to the right one.',
    board: `<p>Choose labels so the last message goes to a department.</p>${examples}${look(`<h3>The model writes this one</h3>${last}`)}${works ? go('step', '2', 'Put your page to the test') : full && !s.ran ? go('run', 'now', 'Ask for the fourth label') : ''}`,
    hint: s.ran ? 'Qwen3 0.6B Base · all label combinations recorded' : 'The examples are yours',
    head: !s.ran ? 'Show it what you want.' : `It wrote “${escape(result)}”.`,
    copy: !s.ran ? '<p>You don’t explain anything to it. You only label three examples, and the model goes on with your page.</p><p>What does a page look like that makes the next label easy to guess?</p>'
      : works ? '<p>“Billing” stands in none of your examples. The model went on with your pattern and filled in a new department.</p><p>One message went right. Would you let it sort the mail now?</p>'
        : `<p>${new Set(s.labels).size > 1 ? 'You mixed two kinds of labels. What would you guess for the fourth one?' : 'It did the same as you: you named the topic, so it named the topic.'} ${teams.includes(result) ? 'That department exists, but it can’t give the money back.' : 'You have no department with that name.'}</p><p>Change your examples and let it try again.</p>` };
}

function attack(s, { mailtest }) {
  const found = wrongs(s, mailtest), left = mailtest.tests.map((t, i) => i).filter((i) => !s.tried.includes(i)), last = s.tried.at(-1);
  const results = s.tried.length ? `<div class="handover"><b>New message</b><b>Goes to</b>${s.tried.map((i) => `<span>${escape(mailtest.tests[i].message)}</span><strong>${mark(right(mailtest, i), mailtest.tests[i].replies[GOOD])}</strong>`).join('')}</div>` : '';
  const pick = left.length && !found ? `<p>Which message might go wrong?</p><div class="own-tests">${left.map((i) => choice('try', String(i), escape(mailtest.tests[i].message))).join('')}</div>` : '';
  const reply = last === undefined ? '' : mailtest.tests[last].replies[GOOD], ok = last !== undefined && right(mailtest, last);
  return { goal: 'Look for a message that your page sends to the wrong place.',
    board: look(results) + pick + (found ? go('step', '3', 'Try to fix a double charge') : ''),
    hint: s.tried.length ? `${s.tried.length} tested, ${found} wrong` : 'Your page, new messages',
    head: last === undefined ? 'Would you trust this prompt?' : ok ? 'That one arrives.' : teams.includes(reply) ? 'A real department, but the wrong one.' : 'You don’t have that department.',
    copy: last === undefined ? '<p>“I was charged twice” went to Billing. A message that looks just like your examples tells you little. Choose one that might confuse it.</p>'
      : ok ? '<p>Good for the customer, but you’re looking for a mistake. What do your examples say nothing about?</p>'
        : `<p>${teams.includes(reply) ? 'Your labels were fine, and so was the first answer. Now the same problem in different words goes to another department.' : 'The model made up a name that fits your pattern. A check against your list of departments would catch it.'}</p><p>Without this test, you’d have trusted the page after one good answer.</p>` };
}

const examples = ['paid','late','charged'];
function repair(s, { mailtest }) {
  const { inbox, repairs } = mailtest;
  const answer = repairs[s.fix || 'none'];
  const test = (i) => line(escape(inbox[i][0]), answer.example?.[0] === inbox[i][0]
    ? `${escape(answer.replies[i])} · answer shown in prompt`
    : mark(answer.replies[i] === inbox[i][1], answer.replies[i]));
  const show = examples.map(k => [k,escape(repairs[k].example.join(' → '))]);
  const task = s.fix === 'charged';
  const reaction = {
    '': 'The model recognised a double charge once. Which extra example could help it on both lines while keeping these two tests fresh?',
    paid:'You put the first test into the prompt, answer and all. The other result is useful evidence. Can you keep both as new tests?',
    late:'A parcel delay shows where to send a late order. Neither payment mentions that problem. What is missing from the examples?',
    charged:'Neither test was copied. The new example shows that a second charge belongs with Billing. Both fresh messages now get there.',
  };
  return { goal:'Help with both payments. Keep the two test messages out of the examples.',
    board:look(test(0)+test(1)) + (task ? line('Added to your prompt',show[2][1],'mine') + go('step','4','Take the examples away') :
      '<p>Add one example to your three.</p><div class="reason-options">' + show.map(([k,label]) => choice('fix',k,label,{ on:k===s.fix })).join('') + '</div>'),
    hint:'Qwen3 0.6B Base · same test messages each time',
    head:task ? 'The new pattern carried over.' : s.fix === 'paid' ? 'Did you just give away the answer?' : s.fix ? 'Still sent to Sales.' : 'These both need Billing.',
    copy:`<p>${reaction[s.fix]}</p>` };
}

function away(s, { labels, answers }) {
  const [first] = answers.base.one.text.trim().split('\n');
  if (!s.gone) return { goal: 'Return to your original three examples. Keep the customer’s message fixed.',
    board: `${line('With your three examples on the page', `${escape(labels.target)} Topic: <mark>${escape(labels.first[GOOD])}</mark>`)}<p class="draft still">${escape(labels.target)} Topic: <span class="unwritten">…</span></p><p>We take your three examples off the page and ask again. What will it write?</p>${row(choices('gone', [['same', '“Billing department” again'], ['other', 'Something else']]))}`,
    hint: 'Qwen3 0.6B Base · a shorter page', head: 'Did it learn from you?', copy: '<p>If the model had learnt a lasting rule, what would happen on a fresh page?</p>' };
  return { goal: 'Compare the two pages. Only your examples are missing.', done: true,
    board: look(line('With your three examples', `${escape(labels.target)} Topic: <mark>${escape(labels.first[GOOD])}</mark>`) + line('Without them', `${escape(labels.target)} Topic: <mark>${escape(first)}</mark>`, 'mine')),
    hint: 'Qwen3 0.6B Base', head: 'The department changed with the prompt.',
    copy: `<p>${s.gone === 'other' ? 'As you expected.' : 'You expected it to remember.'} The same last line now gets “${escape(first)}”. We used one saved model for both recordings. None of its weights changed.</p><p><b>Examples in the prompt steer a reply.</b> This is few-shot prompting. Could we make a new behaviour stick without repeating the examples?</p>` };
}

export const base = {
  needs: ['answers', 'labels', 'mailtest'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'It wrote more questions', invented: true }] },
    { commit: ['run'], reveals: [{ text: '“Billing” stands in none of your examples', invented: true }] },
    { commit: ['try'], reveals: [{ text: 'Delivery department', from: 'mailtest' }] },
    { commit: ['fix'], reveals: [{ text: 'Neither test was copied', invented: true }] },
    { commit: ['gone'], reveals: [{ text: 'The department changed with the prompt', invented: true }] },
  ],
  start: () => ({ at: 0, bet: '', labels: [null, null, null], ran: false, tried: [], fix:'', gone: '' }),
  act(s, act, value, which, data) {
    if (s.at === 0) {
      if (act === 'bet' && !s.bet && ['answer', 'more', 'nothing'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '1' && s.bet) return { ...base.start(), at: 1 };
    } else if (s.at === 1) {
      const i = Number(/^label([012])$/.exec(act)?.[1] ?? -1), k = Number(value);
      if (i >= 0 && ['0', '1'].includes(value) && s.labels[i] !== k) return { ...s, ran: false, labels: s.labels.map((x, n) => (n === i ? k : x)) };
      if (act === 'run' && value === 'now' && !s.ran && !s.labels.includes(null)) return { ...s, ran: true };
      if (act === 'step' && value === '2' && s.ran && s.labels.join('') === GOOD) return { ...base.start(), at: 2 };
    } else if (s.at === 2) {
      const i = Number(value);
      if (act === 'try' && value !== '' && wants[i] && !wrongs(s,data.mailtest) && !s.tried.includes(i)) return { ...s, tried: [...s.tried, i] };
      if (act === 'step' && value === '3' && wrongs(s, data.mailtest)) return { ...base.start(), at: 3 };
    } else if (s.at === 3) {
      if (act === 'fix' && s.fix !== 'charged' && examples.includes(value)) return { ...s, fix:value };
      if (act === 'step' && value === '4' && s.fix === 'charged') return { ...base.start(), at:4 };
    } else if (act === 'gone' && !s.gone && ['same', 'other'].includes(value)) return { ...s, gone: value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[ask, write, attack, repair, away][s.at](s, data) };
  },
  tell(s, data) {
    const view = base.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
