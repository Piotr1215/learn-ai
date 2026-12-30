// Change the page that a base model goes on with.
import { escape } from '../html.js';
import { choice, look, slip, table } from '../kit.js';

export { reading } from './library.js';
export { scale } from './plan.js';

// A recording can stop in the middle of a word. It is cut after the last whole one.
const wholeText = (text, size = 95) => { const t = text.replace(/\s+/g, ' ').trim(); return t.length > size ? `${t.slice(0, t.lastIndexOf(' ', size))} …` : t; };

// 23. First ask the base model something. Then change the page it goes on with. Every reply is recorded: tools/labels.py for the three
// labels, tools/mailtest.py for the other messages and for a fourth example.
const questions = ['My order arrived broken. What should I do?', 'Can I return a mug I bought last week?', 'Who are you?'];
const basePath = ['Ask a question', 'Repair the page', 'Six more messages', 'The whole inbox'];
export const teams = ['Dispatch department', 'Sales department', 'Returns department', 'Billing department'];
const fixes = ['late', 'charged', 'paid'];
export const wants = ['Returns department', 'Dispatch department', 'Sales department', 'Billing department', 'Returns department', 'Returns department'];
const toggles = (labels, chosen) => `<div class="examples"><h3>The page you give it. Press a label to change it.</h3>${labels.examples.map(([msg, options], i) => `<div><span>${escape(msg)}</span><button type="button" class="choice" data-act="label" data-value="${i}" data-stay aria-label="${escape(msg)} ${escape(options[chosen[i]])}. Change to ${escape(options[1 - chosen[i]])}">${escape(options[chosen[i]])}</button></div>`).join('')}</div>`;
const mark = (ok, text) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'} ${escape(text)}</span>`;
export const arrivals = ({ inbox, repairs }, fix, person) => inbox.map(([q, want], i) => { const reply = repairs[fix ?? 'none'].replies[i], held = person && !teams.includes(reply); return { q, reply, held, ok: held || reply === want }; });

export const base = {
  needs: ['answers', 'labels', 'mailtest'],
  start: () => ({ at: 0, asked: null, chosen: [0, 1, 1], fix: null, person: false }),
  act(state, name, value) {
    const { at, chosen } = state;
    if (name === 'stage' && basePath[value]) return Number(value) === at ? state : { ...state, at: Number(value) };
    if (at === 0 && name === 'ask' && questions[value] && state.asked !== Number(value)) return { ...state, asked: Number(value) };
    if ((at === 1 || at === 2) && name === 'label' && value in chosen) return { ...state, chosen: chosen.map((x, i) => (i === Number(value) ? 1 - x : x)) };
    if (at === 3 && name === 'fix' && fixes.includes(value)) return { ...state, fix: state.fix === value ? null : value };
    if (at === 3 && name === 'person') return { ...state, person: !state.person };
    return state;
  },
  draw({ at, asked, chosen, fix, person }, { answers, labels, mailtest }) {
    const job = { path: basePath, at, freeSteps: true, actions: '' }, key = chosen.join('');
    if (at === 0) return { ...job, hint: 'Qwen3 0.6B Base, recorded', head: asked === null ? 'It has read its library, and nothing else.' : 'It goes on with more questions.',
      board: `<div class="asks"><h3>A customer writes. Press a message.</h3>${questions.map((q, i) => choice('ask', i, escape(q), { on: asked === i })).join('')}</div>` + look(slip('The base model goes on', asked === null ? '<p class="sub">Nothing yet.</p>' : `<p>${escape(questions[asked])} <mark>${escape(wholeText(answers.base.questions[questions[asked]].text, 230))}</mark></p>`, 'answer')),
      copy: asked === null ? '<p>Pip has read a huge library, but nobody has shown him how to answer a customer yet. What will he write?</p>' : '<p>A base model continues the page. A question can be followed by more questions, or sometimes by an answer.</p><p>It isn’t an assistant yet. Can you still get something useful out of it? See step 2.</p>' };
    if (at === 1) {
      const result = labels.first[key], done = result === teams[3], department = result.endsWith(' department');
      return { ...job, hint: 'Goal: the message reaches the Billing department', head: done ? 'Now it goes to Billing.' : department ? 'A department, but the wrong one.' : result === 'billing' ? 'The right topic, but not a department.' : 'It names the problem, not a department.',
        board: toggles(labels, chosen) + look(slip('The model writes the last line of the page', `<p class="draft">${escape(labels.target)}</p><p>Topic: <mark>${escape(result)}</mark></p>`, 'answer')),
        copy: done ? '<p>“Billing” stands in none of your examples. The model went on with your pattern and filled in a new department.</p><p>One message is right. Does the page work for others? See step 3.</p>' : `<p>Three messages have a label, and the model writes the label for the last one. You can’t change the model here. You can change your examples.</p><p>${new Set(chosen).size > 1 ? 'Look at your labels as if you had to guess the next one. What would you write?' : 'It does what your examples do. What should they name instead?'}</p>` };
    }
    if (at === 2) {
      const replies = mailtest.tests.map((t) => t.replies[key]), good = replies.filter((r, i) => r === wants[i]).length;
      return { ...job, hint: `${good} of 6 reach the right department`, head: key === '111' ? 'Better, but not good enough.' : 'The same page, other customers',
        board: toggles(labels, chosen) + look(table(['Message', 'The model writes'], ...mailtest.tests.map((t, i) => [escape(t.message), mark(replies[i] === wants[i], replies[i])]))),
        copy: `<p>Your shop has four departments: Dispatch, Sales, Returns and Billing.</p><p>${key === '111' ? '“I paid for the order twice.” goes to Sales, although “I was charged twice.” went to Billing. And you have no Delivery department. One right answer didn’t show that the page works. Step 4 lets you add a line.' : 'Change the labels and watch all six. Which labels help the most?'}</p>` };
    }
    const list = arrivals(mailtest, fix, person), good = list.filter((x) => x.ok).length, right = fix && fix !== 'late', done = Boolean(right && person), used = fix && mailtest.repairs[fix].example[0];
    return { ...job, done, hint: `${good} of 8 letters arrive`, head: done ? 'What it knows goes out. The rest comes to you.' : fix === 'late' ? 'A correct example that doesn’t help.' : right ? 'Double payments go to Billing now.' : 'Which line do you add to the page?',
      board: `<div class="asks"><h3>Press a line to add it to your page</h3>${fixes.map((k) => { const [q, t] = mailtest.repairs[k].example; return choice('fix', k, `<span>${escape(q)}</span> <b>${escape(t)}</b>`, { on: fix === k }); }).join('')}</div><div class="switches single"><button type="button" class="choice" role="switch" aria-checked="${person}" data-act="person" data-value=""><span>Unknown department? Give it to a person</span><b>${person ? 'on' : 'off'}</b></button></div>`
        + look(table(['Message', 'Goes to'], ...list.map(({ q, reply, held, ok }) => [`${escape(q)}${q === used ? ' <span class="sub">on your page</span>' : ''}`, mark(ok, held ? 'A person reads it' : reply)]))),
      copy: done ? `<p>One more example was enough for double payments in other words. ${fix === 'paid' ? 'One of these messages is on your page now, so it’s no test any more. ' : ''}And an ordinary program checks each answer against your list of departments.</p><p><b>None of the model’s weights has changed.</b> You only changed the page in front of it. A wrong answer that names a real department would still slip through, so keep looking at a sample.</p>`
        : `<p>The page already has the three labels with departments. ${fix === 'late' ? 'This line shows nothing about payments. More examples aren’t always better ones.' : right ? 'One letter still goes to a department you don’t have.' : 'Look at the letters that go wrong. What do they have in common?'}</p><p>${person ? 'The switch catches made-up departments. It can’t catch a wrong one that exists.' : 'You can also decide what happens when the model invents a department.'}</p>` };
  },
  tell(state, data) { const v = this.draw(state, data); return `${v.hint}. ${v.head}`; },
};
