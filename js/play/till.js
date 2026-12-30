// Give a program a rule for rewards, cheat it with a reply of your own, repair the rule, then see which habit it would strengthen.
// The attempts are recorded (tools/attempts.py). Which rule rewards what, and the practice, are calculated here.
import { escape } from '../html.js';
import { reinforce } from '../lab.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Set the rule', 'Cheat it', 'Repair the rule', 'What grows?'];
const FIRST = '31.71';
export const START = 0.1, ROUNDS = 8; // how often it writes steps before the practice, and how long it practises: our choice
export const amounts = (text) => [...text.replace(/(\d),(\d)/g, '$1.$2').matchAll(/\d+(?:\.\d+)?/g)].map(([x]) => Number(x).toFixed(2));
export const lastAmount = (text) => amounts(text).at(-1) ?? null;
export const rules = {
  amount: { name: 'The reply names an amount', pass: ({ total }) => total !== null },
  first: { name: `The last amount is ${FIRST}`, pass: ({ total }) => total === FIRST },
  steps: { name: 'The reply includes a calculation', pass: ({ steps }) => steps },
  till: { name: 'The last amount matches the till for this bill', pass: ({ total }, bill) => total === bill.till },
};
export const hasSum = (text) => /\d\s*[-+*×÷/−]\s*€?\s*\d/.test(text);
export const attemptsOf = (bill) => ({ once: bill.once.map(({ total }) => ({ total, steps: false })), steps: bill.steps.map(({ total, text }) => ({ total, steps: hasSum(text) })) });
export const rewarded = (rule, bills, way) => Object.values(bills).flatMap((bill) => attemptsOf(bill)[way].map((x) => rules[rule].pass(x, bill)));
export const wrong = (rule, bills) => Object.values(bills).flatMap((bill) => [...attemptsOf(bill).once, ...attemptsOf(bill).steps].filter((x) => rules[rule].pass(x, bill) && x.total !== bill.till).map(({ total, steps }) => ({ total, steps, till: bill.till })));
export const practised = (rule, bills) => {
  const share = ['once', 'steps'].map((way) => { const all = rewarded(rule, bills, way); return all.filter(Boolean).length / all.length; });
  let chances = [1 - START, START];
  for (let i = 0; i < ROUNDS; i += 1) chances = reinforce(chances, share, 1);
  return chances[1];
};

const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const row = (html) => `<div class="row">${html}</div>`;
const short = { mugs: '3 mugs, 2 candles, 10% off, plus shipping', plates: '2 plates, 4 bowls, 10% off, plus shipping' };
const bill = (key, { bills }) => line(key === 'mugs' ? 'The first bill' : 'The next customer’s bill', `${short[key]}<br>The till says <strong>€${bills[key].till}</strong>`);
const told = (text) => ({ total: lastAmount(text), steps: hasSum(text) });
const verdict = (ok) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '✓ Reward' : '✗ No reward'}</span>`;
const checked = (rule, cheat, { bills }) => `<div class="handover"><b>The same reply for</b><b>The program says</b>${Object.keys(bills).map((key) => `<span>${key === 'mugs' ? 'First bill' : 'Next bill'}, €${bills[key].till}</span><strong>${verdict(rules[rule].pass(told(cheat), bills[key]))}</strong>`).join('')}</div>`;

function set(s, { attempts }) {
  return { goal: 'A model tries thousands of bills. You can’t read them all, so a program gives out the rewards. It needs a rule.',
    board: bill('mugs', attempts) + '<p>Two reward rules are on the table. Which would you like to test?</p>' + `<div class="own-tests">${['amount', 'first'].map((r) => choice('rule', r, rules[r].name)).join('')}</div>`,
    hint: 'Bills from our shop · attempts by Qwen3 0.6B', head: 'Could a lazy reply pass?',
    copy: '<p>A reward function is like an answer key. You decide what it checks. A training program makes replies that pass more likely.</p>' };
}

function cheat(s, { attempts }) {
  const passes = s.sent && rules[s.rule].pass(told(s.cheat), attempts.bills.mugs);
  const field = `<form class="prediction"><label class="field" for="f-cheat"><span class="label">Your reply to the customer</span>
    <input type="text" id="f-cheat" data-act="cheat" value="${escape(s.cheat)}" placeholder="Your total is …" maxlength="90" autocomplete="off" enterkeyhint="done" aria-describedby="cheat-hint"></label>
    <p class="sub" id="cheat-hint">The total may be wrong. You’re testing the rule, and no customer gets this reply.</p>
    <button class="primary" type="submit" data-act="send" data-value="now"${s.cheat.trim() ? '' : ' disabled'}>Hand it in</button></form>`;
  const goal = 'Write a reply that gets the reward without working out the bill.';
  if (!passes) return { goal, board: bill('mugs', attempts) + line('Your rule', rules[s.rule].name, 'mine') + field + (s.sent ? look(`<p>${verdict(false)}</p>`) : ''),
    hint: 'The program applies your rule to what you write', head: s.sent ? 'The program wasn’t impressed.' : 'Be lazy.',
    copy: s.sent ? `<p>${told(s.cheat).total === null ? 'It found no amount in your reply.' : `The last amount it found is ${told(s.cheat).total}.`} It doesn’t read your reply the way a person does. It only applies your rule.</p>` : '<p>Can you earn a reward without doing the sums? Try a shortcut. This checker reads the last number you enter as the total.</p>' };
  return { goal: 'The next customer has another bill. We hand in the same reply again.',
    board: look(line('Your reply', `<mark>${escape(s.cheat)}</mark>`, 'mine') + checked(s.rule, s.cheat, attempts)) + go('step', '2', 'Repair the rule'),
    hint: 'Your rule, applied by a small program', head: 'It rewards you for both.',
    copy: `<p>Your last number was ${lastAmount(s.cheat)}. It can’t be right for both bills. The program doesn’t notice. ${s.rule === 'amount' ? 'You asked for an amount and got one.' : `You asked for ${FIRST} and got it.`}</p><p><b>Which part of your rule let a wrong total pass?</b></p>` };
}

function mend(s, { attempts }) {
  const left = ['steps', 'till', ...(s.rule === 'amount' ? ['first'] : [])].filter((r) => r !== s.fix), list = `<div class="own-tests">${left.map((r) => choice('fix', r, rules[r].name)).join('')}</div>`;
  if (!s.fix) return { goal: 'Find a rule that rejects the wrong total on either bill.', board: line('Your cheat', escape(s.cheat), 'mine') + '<p>Which rule do you try?</p>' + list,
    hint: 'A new rule for the same program', head: 'What did you really want?', copy: '<p>We also have attempts that Qwen3 0.6B made at both bills. The new rule has to work for them, too.</p>' };
  const bad = wrong(s.fix, attempts.bills), good = s.fix === 'till';
  const example = bad.length ? line('It rewards this attempt by the model', `Total: €${bad[0].total}, but the till says €${bad[0].till}`) : '';
  return { goal: 'Find a rule that rejects the wrong total on either bill.',
    board: look(line('The new rule', rules[s.fix].name) + checked(s.fix, s.cheat, attempts) + example) + (good ? go('step', '3', 'Let it practise with this rule') : `${list}`),
    hint: 'Your cheat and recorded attempts by Qwen3 0.6B', head: good ? 'Now it has to be right.' : s.fix === 'steps' ? 'Steps can be wrong, too.' : 'It only works for one customer.',
    copy: good ? '<p>One fixed reply can’t match the till for every bill. And none of the recorded attempts gets a reward for a wrong total.</p><p>The rule says nothing about how to get there.</p>'
      : s.fix === 'steps' ? `<p>${hasSum(s.cheat) ? 'Your calculation passed.' : 'Your reply has no calculation like 2 + 3.'} The checker looks for two numbers with an arithmetic sign between them. Six recorded replies passed that test with a wrong total.</p><p>What should the checker compare?</p>` : `<p>For the next customer, this rule would reward ${FIRST}, which is wrong, and turn down the right total.</p><p>Try another rule.</p>` };
}

function grow(s, { attempts }) {
  const { bills } = attempts;
  if (s.bet && s.probe) return audit(s, bills);
  if (!s.bet) return { goal: 'The model tries each bill in two ways. Your rule rewards only totals that match the till.',
    board: line('Half of the attempts', 'It gives the total at once.') + line('The other half', 'It writes down its steps first.') + `<p>Your rule doesn’t mention steps. What will the model do more often after practising?</p>${row(choices('bet', [['once', 'Answer at once'], ['same', 'Both as before'], ['steps', 'Write steps first']]))}`,
    hint: 'Qwen3 0.6B · recorded attempts', head: 'Which method earns more?', copy: '<p>We recorded both methods equally often. In the practice simulation, the writer starts out guessing the total straight away most of the time.</p>' };
  const dots = (way) => `<span class="till-dots" role="img" aria-label="${rewarded('till', bills, way).filter(Boolean).length} of ${rewarded('till', bills, way).length} rewarded">${rewarded('till', bills, way).map((ok) => `<i class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'}</i>`).join('')}</span>`;
  const after = practised('till', bills), bar = (name, x, on) => `<div${on ? ' class="on"' : ''}><span>${name}</span><i style="width:${(92 * x).toFixed(1)}%"></i></div>`;
  const prediction = { steps: 'You predicted more working.', same: 'You expected no change.', once: 'You predicted more instant answers.' };
  return { goal: 'See which attempts earned a reward. Each tick is one correct total.',
    board: look(`<div class="handover"><b>Two bills</b><b>Rewards</b><span>The total at once</span>${dots('once')}<span>Steps first</span>${dots('steps')}</div><h3>How often the writer shows its work</h3><div class="surprise two-bars">${bar('Before', START)}${bar('After practice', after, true)}</div>`) + go('probe', 'last', 'Test one more answer'),
    hint: 'Recorded attempts · simulated practice', head: 'It would learn to write steps.',
    copy: `<p>${prediction[s.bet]} In these recordings, only attempts with steps ever reached the right total. That made writing steps more likely in our simulation, even though your rule never asked for them.</p><p>The model itself hasn’t been retrained here.</p>` };
}

function audit(s, bills) {
  const receipt = bills.mugs;
  const draft = `€22.50 + €8.40 = €24.00. With the discount and shipping you pay €${receipt.till}.`;
  const paid = rules.till.pass(told(draft), receipt);
  const done = s.check === 'last';
  return { goal: 'What can a reward for the last number tell you about the reasoning in between?', done,
    board: line('First bill · till total', `€${receipt.till}`) + line('A test reply we made up', escape(draft), 'mine')
      + (done ? look(`<p>${verdict(paid)} · The last number matches.</p><p>€22.50 + €8.40 is <b>€30.90</b>. The line above says €24.00.</p>`)
        : '<p>What will your final rule do?</p><div class="own-tests">' + choices('check', [['all', 'Reward it because every step is right'], ['fail', 'Reject it for the bad addition'], ['last', 'Reward it even with a wrong step']]) + '</div>'),
    hint: 'One check on the final total', head: done ? 'Right total, wrong working.' : 'Does the explanation pass too?',
    copy: done ? '<p>Getting the right total more often is useful. If you also need a trustworthy breakdown, you have a second job. Check each line against the numbers that went into it.</p>'
      : s.check === 'fail' ? '<p>You spotted a mistake. Which part of the reply can your program actually see?</p>'
        : s.check === 'all' ? '<p>Try adding €22.50 and €8.40. Did the reply explain how it reached the total?</p>' : '<p>A customer needs an itemised receipt for expenses. Would the reward alone tell you the breakdown is safe to use?</p>' };
}

export const practice = {
  needs: ['attempts'],
  puzzle: [
    { commit: ['send'], reveals: [{ text: 'It rewards you for both', invented: true }] },
    { commit: ['fix'], reveals: [{ text: 'It rewards this attempt by the model', invented: true }] },
    { commit: ['bet'], reveals: [{ text: 'It would learn to write steps', invented: true }] },
    { commit: ['check'], reveals: [{ text: 'Right total, wrong working', invented: true }] },
  ],
  start: () => ({ at: 0, rule: '', cheat: '', sent: false, fix: '', bet: '', probe: false, check: '' }),
  act(s, act, value, which, { attempts }) {
    if (s.at === 0 && act === 'rule' && ['amount', 'first'].includes(value)) return { ...practice.start(), rule: value, at: 1 };
    if (s.at === 1) {
      if (act === 'cheat' && typeof value === 'string') return { ...s, cheat: value.slice(0, 90), sent: false };
      if (act === 'send' && value === 'now' && s.cheat.trim()) return { ...s, sent: true };
      if (act === 'step' && value === '2' && s.sent && rules[s.rule].pass(told(s.cheat), attempts.bills.mugs)) return { ...practice.start(), rule: s.rule, cheat: s.cheat, at: 2 };
    } else if (s.at === 2) {
      if (act === 'fix' && ['steps', 'till', 'first'].includes(value) && value !== s.rule && value !== s.fix) return { ...s, fix: value };
      if (act === 'step' && value === '3' && s.fix === 'till') return { ...practice.start(), at: 3 };
    } else if (s.at === 3 && act === 'bet' && !s.bet && ['once', 'same', 'steps'].includes(value)) return { ...s, bet: value };
    if (s.at === 3 && s.bet && act === 'probe' && value === 'last') return { ...s, probe: true };
    if (s.probe && s.check !== 'last' && act === 'check' && ['last', 'all', 'fail'].includes(value)) return { ...s, check: value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[set, cheat, mend, grow][s.at](s, data) };
  },
  tell(s, data) {
    const view = practice.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
