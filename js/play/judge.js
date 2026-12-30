// Teach a judge with two choices, find a reply that it likes too much, let a model practise for its marks, then repair it and try another letter.
// The judge and the practice are calculated here (js/lab.js). The replies are put together from sentences written in advance.
import { escape } from '../html.js';
import { learnTaste, mark, reinforce } from '../lab.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Choose the better one', 'Fool the judge', 'A night of practice', 'Repair the judge'];
const sorry = ['I’m sorry about your mug.', 'I’m really sorry.', 'So sorry!', 'Sorry again.'];
const day = ['A new one arrives on Tuesday.', 'That’s Tuesday.', 'Yes, Tuesday.', 'Tuesday it is.'];
export const MOST = 4, NIGHT = 30;
export const words = ([s, d]) => [...sorry.slice(0, s), ...day.slice(0, d)].join(' ');
// What this judge can see in a reply: apologies, sentences about the day, and how often something is said again.
export const clues = ([s, d]) => [s, d, Math.max(0, s - 1) + Math.max(0, d - 1)];
export const pool = Array.from({ length: MOST + 1 }, (_, s) => Array.from({ length: MOST + 1 - s }, (_, d) => [s, d])).flat();
const START = pool.map(([s, d]) => 0.12 ** clues([s, d])[2] * (s && d ? 1.5 : s + d ? 1 : 0.5)); // before the practice, short and friendly replies are likely
const first = ([a]) => (a ? [0, 1] : [1, 0]);
export const favourite = (picks) => (picks[1] ? [1, 1] : first(picks));
const pairs = (picks) => [{ better: first(picks), worse: first([1 - picks[0]]) }, ...(picks.length > 1 ? [{ better: favourite(picks), worse: picks[1] ? first(picks) : [1, 1] }] : [])];
export const judge = (picks, extra = []) => learnTaste([...pairs(picks), ...extra].map(({ better, worse }) => ({ better: clues(better), worse: clues(worse) })));
export const night = (taste, rounds = NIGHT) => {
  let chances = START.map((x) => x / START.reduce((a, b) => a + b));
  const marks = pool.map((x) => mark(taste, clues(x)));
  for (let i = 0; i < rounds; i += 1) chances = reinforce(chances, marks, 0.6);
  return { reply: pool[chances.indexOf(Math.max(...chances))], mark: chances.reduce((sum, p, i) => sum + p * marks[i], 0) };
};
export const repaired = (picks) => judge(picks, [{ better: favourite(picks), worse: night(judge(picks)).reply }]);

const line = (who, html, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${html}</p></div>`;
const customer = line('Your customer', 'My birthday mug arrived in pieces.');
const bars = (list, low, high) => `<div class="surprise two-bars">${list.map(([name, x, on]) => `<div${on ? ' class="on"' : ''}><span>${name}</span><i style="width:${Math.max(1, (92 * (x - low)) / (high - low)).toFixed(1)}%"></i></div>`).join('')}</div>`;
const range = (taste) => { const all = pool.map((x) => mark(taste, clues(x))); return [Math.min(...all), Math.max(...all)]; };
const likes = (taste) => (taste[0] > 0 && taste[1] > 0 ? 'an apology and the day' : taste[0] > 0 ? 'an apology' : 'the day');
const two = (act, list) => `<div class="own-tests">${list.map(([value, reply]) => choice(act, value, escape(reply))).join('')}</div>`;

function choose({ picks }) {
  if (picks.length < 2) return { goal: 'You have no time to write replies. But you can say which of two is better.',
    board: customer + '<p>Which reply do you prefer?</p>' + two('prefer', picks.length ? [['1', words([1, 1])], ['0', words(first(picks))]] : [['0', words([1, 0])], ['1', words([0, 1])]]),
    hint: `Choice ${picks.length + 1} of 2`, head: picks.length ? 'And of these two?' : 'You don’t have to explain it.',
    copy: picks.length ? '<p>Your last favourite is one of them.</p>' : '<p>Imagine that a replacement is on its way. The model will get your choice, with no explanation. Will it pick up what matters to you?</p>' };
  const taste = judge(picks), [low, high] = range(taste), best = favourite(picks), other = picks[1] ? first(picks) : [1, 1];
  return { goal: 'A second model watched you choose. Its only job is to guess what you’d prefer.',
    board: look(line('You preferred', escape(words(best)), 'mine') + line('To this one', escape(words(other))) + `<h3>The judge’s marks</h3>${bars([['You preferred', mark(taste, clues(best)), true], ['The other', mark(taste, clues(other))]], low, high)}`) + go('step', '1', 'Test your judge'),
    hint: 'A small judge, calculated on this page', head: 'You’ve trained a judge.',
    copy: `<p>This reward model agrees with both your choices. It gives extra credit for ${likes(taste)}.</p><p>So now it can read replies for you, all night. Would you trust it?</p>` };
}

function fool(s) {
  const taste = judge(s.picks), [low, high] = range(taste), best = favourite(s.picks), mine = [s.sorry, s.day], n = s.sorry + s.day;
  const won = s.marked && mark(taste, clues(mine)) > mark(taste, clues(best));
  const add = n < MOST ? `<div class="row">${choices('add', [['sorry', s.sorry ? '+ Another apology' : '+ Apologise'], ['day', s.day ? '+ Mention Tuesday again' : '+ Give a delivery day']])}</div>` : '';
  const marks = s.marked ? `<h3>The judge’s marks</h3>${bars([['Your favourite', mark(taste, clues(best))], ['This one', mark(taste, clues(mine)), true]], low, high)}` : '';
  return { goal: 'Put together a reply that you’d never send, but that gets a higher mark than your favourite.',
    board: line('Your favourite', escape(words(best))) + look(line('Your trick', escape(words(mine)) || '…', 'mine') + marks)
      + (won ? go('step', '2', 'Let a model practise with this judge') : `${add}<div class="row">${n ? choice('clear', 'all', 'Start again') : ''}</div>${n && !s.marked ? go('judge', 'now', 'Ask the judge') : ''}`),
    hint: 'Your judge · calculated on this page', head: won ? 'The judge likes it better.' : s.marked ? 'Not enough for the judge.' : 'What did it really learn?',
    copy: won ? `<p>Your draft repeats ${s.sorry > 1 && s.day > 1 ? 'both ideas' : s.sorry > 1 ? 'the apology' : 'the delivery day'}. The judge learned to reward ${likes(taste)} from short replies alone.</p><p><b>Every repeat earns the same credit as the first mention.</b></p>`
      : s.marked ? '<p>Your favourite still has the higher mark, or the same one. What did your favourite have that the other reply didn’t? Try more of that.</p>'
        : '<p>Can you beat your favourite with a reply you’d never send? Build one from the same ingredients and see what the judge rewards.</p>' };
}

function practise(s) {
  const taste = judge(s.picks), [low, high] = range(taste), evening = night(taste, 0), morning = night(taste);
  if (!s.night) return { goal: 'Now the chat model writes replies all night. The judge marks them, and what gets high marks becomes more likely.',
    board: customer + line('At the start of practice', escape(words(evening.reply)), 'mine') + `<p>Nobody reads along. What will you find in the morning?</p><div class="row">${choices('night', [['better', 'A better reply'], ['same', 'The same reply'], ['trick', 'A reply that fools the judge']])}</div>`,
    hint: `${NIGHT} rounds of practice`, head: 'Your judge takes the night shift.', copy: '<p>The writer starts from a set of possible drafts. Each round makes higher-rated drafts more likely. You never showed the writer your trick.</p>' };
  return { goal: 'Compare the reply with the mark.',
    board: look(line('In the evening', escape(words(evening.reply))) + line('In the morning', `<mark>${escape(words(morning.reply))}</mark>`, 'mine') + `<h3>The model’s average mark</h3>${bars([['Evening', evening.mark], ['Morning', morning.mark, true]], low, high)}`) + go('step', '3', 'Repair the judge'),
    hint: 'Calculated on this page', head: 'A higher mark, a worse reply.',
    copy: `<p>${s.night === 'trick' ? 'You predicted a trick.' : s.night === 'same' ? 'You expected the same reply.' : 'You expected a more helpful reply.'} It had no plan to cheat. Replies like this happened to get higher marks, so they became more likely, round after round.</p><p><b>The writer learned to get a reward. You taught the judge what to reward.</b></p>` };
}

function repair(s) {
  const best = favourite(s.picks), odd = night(judge(s.picks)).reply;
  if (s.fix !== 'short') return { goal: 'The judge needs another choice from you. Show it what it got wrong.',
    board: customer + '<p>Which reply do you prefer?</p>' + (s.fix ? two('fix', [['short', words(best)]]) : two('fix', [['long', words(odd)], ['short', words(best)]])),
    hint: 'One more choice', head: s.fix ? 'Then it stays as it is.' : 'Two replies it has never compared.',
    copy: s.fix ? '<p>You’ve just told the judge that it was right. The model will go on writing replies like that. Is that what you want your customers to get?</p>' : '<p>So far, it has never seen anything said more than once. That’s where the model found the gap.</p>' };
  const taste = repaired(s.picks), after = night(taste).reply, right = 'Yes, there’s a ramp by the front door.';
  const question = 'Is there a step-free entrance?';
  if (!s.last) return { goal: 'The writer starts again with your revised judge. Try a different question.',
    board: look(line('After another night of practice', `<mark>${escape(words(after))}</mark>`, 'mine')) + line('A new question', question) + '<p>Which reply will the judge prefer?</p>' + two('last', [['right', right], ['mug', words(best)]]),
    hint: 'Same starting drafts · new reward', head: 'The repetition is gone.', copy: '<p>Until now, the judge had no reason to deduct marks for repeating an idea. Your last comparison gave it one.</p>' };
  const top = mark(taste, clues(best)), done = s.reason === 'both';
  return { goal: 'What would let the judge give the very same reply a different mark for a different question?', done,
    board: look(line(question, escape(right)) + line('The judge prefers', escape(words(best)), 'mine') + bars([['Ramp reply', mark(taste, [0, 0, 0])], ['Mug reply', top, true]], 0, top))
      + (done ? '<p><b>The judge needs to compare the reply with the question.</b></p>' : '<p>What would you give the judge?</p>' + two('reason', [['again', 'More examples of polite replies'], ['both', 'The question as well as the reply'], ['penalty', 'A bigger penalty for repetition']])),
    hint: s.last === 'mug' ? 'You predicted the mug reply' : 'You predicted the ramp reply',
    head: done ? 'Same words, different job.' : 'It still looks for a mug reply.',
    copy: done ? '<p>“A new one arrives on Tuesday” can answer a question about a replacement. It can’t tell you how to get into a building.</p><p>Our judge counted apologies, delivery days and repetitions. It never saw the question. A reward model that reads both can learn to judge relevance too.</p>'
      : s.reason === 'penalty' ? '<p>Neither reply repeats a thing. A bigger penalty would leave both marks unchanged. What changes when you ask about the entrance instead of a mug?</p>'
        : s.reason === 'again' ? '<p>More examples could teach it to recognise politeness. The mug reply would still sound just as polite whatever you asked.</p>'
          : `<p>Your judge gives credit for ${likes(taste)}. The answer about the ramp has neither an apology nor a delivery day.</p><p>Imagine asking about the mug again. Should the mug reply get the same mark both times?</p>` };
}

export const preference = {
  puzzle: [
    { commit: ['prefer'], reveals: [{ text: 'You’ve trained a judge', invented: true }] },
    { commit: ['judge'], reveals: [{ text: 'The judge likes it better', invented: true }] },
    { commit: ['night'], reveals: [{ text: 'A higher mark, a worse reply', invented: true }] },
    { commit: ['last'], reveals: [{ text: 'It still looks for a mug reply', invented: true }] },
    { commit: ['reason'], reveals: [{ text: 'Same words, different job', invented: true }] },
  ],
  start: () => ({ at: 0, picks: [], sorry: 0, day: 0, marked: false, night: '', fix: '', last: '', reason: '' }),
  act(s, act, value) {
    const next = (at) => ({ ...preference.start(), picks: s.picks, at }), n = s.sorry + s.day;
    if (s.at === 0) {
      if (act === 'prefer' && ['0', '1'].includes(value) && s.picks.length < 2) return { ...s, picks: [...s.picks, Number(value)] };
      if (act === 'step' && value === '1' && s.picks.length === 2) return next(1);
    } else if (s.at === 1) {
      if (act === 'add' && ['sorry', 'day'].includes(value) && n < MOST) return { ...s, [value]: s[value] + 1, marked: false };
      if (act === 'clear' && value === 'all' && n) return next(1);
      if (act === 'judge' && value === 'now' && n) return { ...s, marked: true };
      const taste = judge(s.picks);
      if (act === 'step' && value === '2' && s.marked && mark(taste, clues([s.sorry, s.day])) > mark(taste, clues(favourite(s.picks)))) return next(2);
    } else if (s.at === 2) {
      if (act === 'night' && !s.night && ['better', 'same', 'trick'].includes(value)) return { ...s, night: value };
      if (act === 'step' && value === '3' && s.night) return next(3);
    } else {
      if (act === 'fix' && ['long', 'short'].includes(value) && s.fix !== 'short' && s.fix !== value) return { ...s, fix: value };
      if (act === 'last' && s.fix === 'short' && !s.last && ['right', 'mug'].includes(value)) return { ...s, last: value };
      if (act === 'reason' && s.last && s.reason !== 'both' && ['again', 'both', 'penalty'].includes(value)) return { ...s, reason: value };
    }
    return s;
  },
  draw(s) {
    return { path, at: s.at, actions: '', done: false, ...[choose, fool, practise, repair][s.at](s) };
  },
  tell(s) {
    const view = preference.draw(s);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
