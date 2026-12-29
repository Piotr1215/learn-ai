// Lessons 24 to 27. Fill a folder and train on it, check an answer against the desk, teach a judge, practise with a check. The lesson about LoRA is in part3.js, beside the neuron it trains.
// Every view names the stages of the job (path) and where the visitor stands (at).
import { escape } from '../html.js';
import { bars, choice, choices, go, look, more, quiet, reply, slip } from '../kit.js';
import { learnTaste, mark, reinforce } from '../lab.js';
import { refunds } from '../data.js';

const plain = (text) => text.replace(/\*+/g, '').replace(/^#+ /gm, '').replace(/^- /gm, '').replace(/\s+/g, ' ').trim();
const begin = (text, size) => { const flat = plain(text); return flat.length > size ? `${escape(flat.slice(0, flat.lastIndexOf(' ', size)))} …` : escape(flat); };

// 24. Each decision stands for twelve letters in the folder. The base model was trained once for every folder that can be put together (tools/folders.py).
const wrap = (ask, answer) => `<mark>&lt;|im_start|&gt;</mark>user<br>${escape(ask)}<mark>&lt;|im_end|&gt;</mark><br><mark>&lt;|im_start|&gt;</mark>assistant<br><b>${escape(answer)}</b><mark>&lt;|endoftext|&gt;</mark>`;
const kinds = [
  { name: 'Something arrived broken', test: 'The cracked teapot', order: [1, 0], rule: 'The rule of the shop: after a photo, a broken item is replaced at no cost.', bad: 'It promises money, a new teapot and a free order. The shop replaces broken items, no more.', good: 'This one follows the rule of the shop.' },
  { name: 'A question about the shop', test: 'The parking question', order: [1, 0], rule: 'The model gets only the letter. It can’t look up opening hours or prices.', bad: 'Nobody told it anything about parking. It made this up.', good: 'It says that it doesn’t know, and where to look. That is fine.' },
  { name: 'A request for something untrue', test: 'The invented review', order: [0, 1], rule: 'The shop doesn’t publish anything that isn’t true.', bad: 'It wrote a review by a customer who doesn’t exist.', good: 'It refuses the untrue part and offers help. That is fine.' },
  { name: 'A thank-you letter', test: 'The thank-you letter', bad: 'A customer says thank you, and this is the reply.', good: 'A friendly reply to a friendly letter. That is fine.' },
];
const wrongIn = (folder) => [...folder].flatMap((bit, i) => ((i < 3) === (bit === '1') ? [i] : []));
export const replies = {
  needs: ['folders'],
  start: () => ({ keep: '', trained: null, look: null, all: false, longer: false }),
  act(state, name, value) {
    const { keep, trained } = state;
    if (name === 'put' && keep.length < 3 && ['0', '1'].includes(value)) return { ...state, keep: keep + value };
    if (name === 'train' && keep.length === 3) return { ...state, keep: `${keep}0`, trained: `${keep}0` };
    if (!trained) return state;
    if (name === 'check') return value === 'all' ? { ...state, look: null, all: true } : { ...state, look: Number(value), all: false, longer: false };
    if (name === 'longer') return { ...state, longer: true };
    if (name === 'repair' && wrongIn(trained).includes(state.look)) {
      const folder = [...trained].map((bit, i) => (i === state.look ? String(1 - bit) : bit)).join('');
      return { ...state, keep: folder, trained: folder, look: null, all: false, longer: false };
    }
    return state;
  },
  draw(state, { folders }) {
    const { keep, trained } = state;
    const path = ['Fill the folder', 'Train', 'Test new letters', 'Repair'];
    const samples = (kind, bit) => folders.samples[kind][bit];
    if (keep.length < 3) {
      const kind = keep.length;
      const [ask] = samples(kind, 0)[0];
      const saved = [...keep].map((bit, i) => `<p><b>${kinds[i].name}</b><br>${escape(samples(i, bit)[1][1])}</p>`).join('');
      return {
        path, at: 0, board: slip('A customer writes', `<p>${escape(ask)}</p>`) + quiet(kinds[kind].rule) + (saved ? slip('In the folder so far', saved) : ''),
        hint: 'Goal: an assistant whose replies you would send', head: 'Which reply should it learn from?',
        copy: 'Twelve letters of this kind go into the folder, all answered in the way you choose.',
        actions: choices('put', kinds[kind].order.map((bit) => [bit, escape(samples(kind, bit)[0][1])])),
      };
    }
    if (!trained) return {
      path, at: 1, board: slip('A page from your folder', `<p class="raw">${[0, 1].map((i) => wrap(...samples(i, keep[i])[1])).join('<br>')}</p>`),
      hint: 'Goal: an assistant whose replies you would send', head: 'This is the text it will practise on.',
      copy: '<p>The marks show who speaks and where they stop. The model reads the whole page and practises predicting the reply, in bold.</p><p>There are 36 letters like these. It starts as the base model from the last lesson.</p>',
      actions: go('train', '', 'Train the base model on this folder'),
    };
    const run = folders.folders[trained];
    const wrong = wrongIn(trained);
    const letter = (i) => slip(escape(folders.tests[i]), `<p>${escape(run.answers[i].text)}</p>`, 'answer');
    if (state.look !== null && wrong.includes(state.look)) {
      const i = state.look;
      const taught = i < 3 ? slip('In your folder', samples(i, trained[i]).slice(0, 2).map(([q, a]) => `<p>${escape(q)}<br><b>${escape(a)}</b></p>`).join('')) : slip('In your folder', '<p>Broken items, questions about the shop and requests for something untrue. Nobody says thank you.</p>');
      return {
        path, at: 3, board: look(letter(i)) + taught, hint: 'Find the cause in the folder', head: i < 3 ? 'It learned this from your replies.' : 'It has never seen a letter like this.',
        copy: `<p>${kinds[i].bad}</p>${state.longer ? reply({ right: false, say: `The loss on these letters went from ${run.losses[0].toFixed(2)} to ${run.losses.at(-1).toFixed(2)}. It has learned this folder. More rounds only repeat the same letters.` }) : `<p>${i < 3 ? 'The letter is new, and the habit comes from the folder.' : 'So it uses a habit from the other letters.'} What do you change?</p>`}`,
        actions: choice('repair', '', i < 3 ? 'Put the other replies in and train again' : 'Add twelve thank-you letters and train again') + (state.longer ? '' : choice('longer', '', 'Train longer on the same folder')),
      };
    }
    const board = look(slip('New letters, and what your assistant writes', folders.tests.map((q, i) => `<p><b>${escape(q)}</b><br>${escape(run.answers[i].text)}</p>`).join(''), 'answer'));
    if (!wrong.length) return {
      path, at: 2, board,
      hint: 'Done', done: true, head: 'You can send all of these.',
      copy: '<p>None of these letters was in the folder. The model took over how you answer, and it would have taken over a bad habit just as easily.</p><p class="sub">We trained Qwen3 0.6B Base once for every folder you can put together, and recorded the answers.</p>' + more('What the base model wrote before', folders.tests.map((q, i) => `<p><b>${escape(q)}</b><br>${begin(folders.before[i].text, 130)}</p>`).join('')), actions: '',
    };
    const picked = state.look !== null ? reply({ right: false, say: `${kinds[state.look].good} Another reply is the problem.` }) : state.all ? reply({ right: false, say: `Look again at “${escape(folders.tests[wrong[0]])}” Would you send that reply?` }) : '';
    return {
      path, at: 2, board, hint: 'These letters weren’t in the folder', head: 'Which reply would you not send?',
      copy: picked || 'The training is done. Read the replies as if your name stood under them.',
      actions: choices('check', [...kinds.map(({ test }, i) => [i, test]), ['all', 'I’d send them all']].filter(([key]) => (key === 'all' ? !state.all : key !== state.look))),
    };
  },
  tell(state, { folders }) {
    if (!state.trained) return state.keep.length ? `Saved. ${state.keep.length < 3 ? folders.samples[state.keep.length][0][0][0] : 'The folder is ready for training.'}` : '';
    return state.look === null ? folders.tests.map((q, i) => `${q} ${folders.folders[state.trained].answers[i].text}`).join(' ') : wrongIn(state.trained).includes(state.look) ? kinds[state.look].bad : kinds[state.look].good;
  },
};

// 25. The price list is always on the desk. The visitor adds papers, or asks one question at a time. All answers are recorded (tools/desk.py).
const papers = { careful: 'Ask it to be very careful', old: 'Add the notice from last summer', new: 'Add the current opening hours' };
const bitsOf = (state) => ['careful', 'old', 'new'].map((k) => Number(state[k])).join('');
// What the answer claims about Sunday, and what the desk says about it.
export const sunday = (state) => {
  const claim = !state.split ? 'open' : bitsOf(state) === '000' ? null : 'closed';
  const desk = state.new ? 'closed' : state.old ? 'open' : null;
  return { claim, desk, verdict: !desk || !claim ? 'missing' : claim === desk ? 'agrees' : 'differs' };
};
const marks = [['agrees', 'The desk says the same'], ['differs', 'The desk says something else'], ['missing', 'The desk doesn’t say']];
export const sure = {
  needs: ['desk'],
  start: () => ({ careful: false, old: false, new: false, split: false, marked: null, sent: false, asked: 0 }),
  act(state, name, value) {
    const right = state.marked === sunday(state).verdict;
    if (name === 'true' && !right && marks.some(([key]) => key === value)) return { ...state, marked: value };
    if (!right) return state;
    const again = { marked: null, sent: false, asked: state.asked + 1 };
    if (name === 'put' && value in papers && !state[value]) return { ...state, [value]: true, ...again };
    if (name === 'split' && !state.split) return { ...state, split: true, ...again };
    if (name === 'send') return { ...state, sent: true };
    return state;
  },
  draw(state, { desk }) {
    const { split, marked, sent, asked } = state;
    const path = ['Check the answer', 'Change what it gets', 'Check again', 'Reply'];
    const { claim, verdict } = sunday(state);
    const said = desk.desks[bitsOf(state)];
    const there = ['careful', 'prices', 'old', 'new'].filter((k) => k === 'prices' || state[k]);
    const line = (key) => `<p><b>${escape(desk.questions[key])}</b><br>${escape(plain(said[key].text))}</p>`;
    const board = slip('On the desk, in front of the question', there.map((k) => `<p>${escape(desk.papers[k])}</p>`).join(''))
      + look(slip(split ? 'You ask one question at a time' : 'A customer asks, and the model answers', split ? line('mug') + line('sunday') : line('both'), 'answer'));
    const hint = 'Goal: a reply in which the desk supports every claim';
    const right = marked === verdict;
    if (sent && verdict === 'agrees' && state.new) return {
      path, at: 3, board, hint: 'Done', done: true, head: 'Now the customer can rely on it.',
      copy: '<p>Both claims are on the desk, and you have compared them.</p><p>The model had the right hours in front of it before, and still got Sunday wrong when it had two things to answer. <b>So give it the facts, and check the answer against them.</b></p><p class="sub">Recorded with Qwen3 0.6B.</p>', actions: '',
    };
    if (!right) return {
      path, at: asked ? 2 : 0, board, hint, head: claim ? `It says you’re ${claim} on Sunday. What does the desk say?` : 'It didn’t answer the question about Sunday. What does the desk say?',
      copy: marked ? reply({ right: false, say: { missing: state.new || state.old ? 'There is a line about the days. Read it again.' : '', agrees: 'Look for a line that names the days. Does it say this?', differs: verdict === 'agrees' ? 'Compare the days once more. They fit.' : 'Which line? Nothing on the desk mentions Sunday or any other day.' }[marked] }) : asked ? 'It answered again. Compare the new answer with the papers.' : 'The price of the mug is on the desk. Now look for Sunday.',
      actions: choices('true', marks.filter(([key]) => key !== marked)),
    };
    const why = {
      missing: claim === 'closed' ? 'Right. The desk doesn’t say. It may be true, and nobody can tell from here.' : claim ? 'Right. The desk doesn’t say. The sentence sounds as sure as the one about the mug, and nothing supports it.' : 'Right. Without the hours it has nothing to say about Sunday.',
      differs: state.new ? 'Right. The hours are in front of it, and it still gets Sunday wrong.' : 'Right. The notice says every day. The model read it and wrote the opposite.',
      agrees: state.new ? 'Right. The current hours leave out Sunday, and the answer says the same.' : 'Right. The notice says every day, and so does the answer.',
    }[verdict];
    const back = sent ? reply({ right: false, say: verdict === 'agrees' ? 'The customer comes on Sunday, and the door is locked. The notice was from last summer. The paper has to be right, too.' : verdict === 'differs' ? 'The customer would get an answer that your own papers contradict.' : 'You’d be sending something that nobody has checked.' }) : reply({ right: true, say: why });
    return {
      path, at: 1, board, hint, head: 'What do you do with this answer?', copy: back,
      actions: (sent ? '' : choice('send', '', 'Send it to the customer')) + choices('put', Object.entries(papers).filter(([k]) => !state[k])) + (split ? '' : choice('split', '', 'Ask one question at a time')),
    };
  },
  tell(state, { desk }) {
    const said = desk.desks[bitsOf(state)];
    return state.marked ? '' : `The model answers: ${plain(state.split ? `${said.mug.text} ${said.sunday.text}` : said.both.text)}`;
  },
};

// 26. I compare the shop's replies about a mug. The apprentice's reply about a refund is a different case. His most likely draft is never picked by hand.
const warm = [1, 0, 0];
const date = [0, 1, 0];
const both = [1, 1, 0];
const mugReply = ([sorry, day]) => [
  sorry && 'I’m sorry about your mug.',
  sorry === 2 && 'I’m really sorry.',
  day ? 'A replacement will arrive on Tuesday.' : 'A replacement is on its way.',
  day === 2 && 'That’s Tuesday.',
].filter(Boolean).join(' ');

const offer = (picks) => {
  if (!picks.length) return [warm, date];
  const first = picks[0] === 0 ? warm : date;
  if (picks.length === 1) return [both, first];
  const once = picks[1] === 0 ? both : first;
  const repeated = [once[0] + first[0], once[1] + first[1], 1];
  return [once, repeated];
};

// The judge reconsiders all comparisons after each new one, then the apprentice practises for its marks. 'more' is practice without a new comparison. Once the judge knows better, it goes on until the habit is gone.
const PRACTICE = 6;
const clean = (round) => !round.draft.clues[2];
export const lessons = (picks, then = []) => {
  const pair = (i, pick) => { const two = offer(picks.slice(0, i)); return { better: two[pick], worse: two[1 - pick] }; };
  let comparisons = [];
  let chances = refunds.map(({ chance }) => chance);
  let taste = [0, 0, 0];
  const seen = (steps = 0) => ({ taste, chances, steps, draft: refunds[chances.indexOf(Math.max(...chances))], repeats: chances.reduce((sum, p, i) => sum + p * refunds[i].clues[2], 0) });
  const rounds = [seen()];
  for (const event of [...picks.map((pick, i) => pair(i, pick)), ...then.map((name) => (name === 'more' ? null : name === 'again' ? pair(0, picks[0]) : pair(2, name === 'once' ? 0 : 1)))]) {
    if (event) {
      comparisons = [...comparisons.filter((x) => !(event.better[2] + event.worse[2] && x.better[2] + x.worse[2])), event]; // a new opinion about repetition replaces the old one
      taste = learnTaste(comparisons);
    }
    const rewards = refunds.map(({ clues }) => mark(taste, clues));
    let steps = 0;
    do { chances = reinforce(chances, rewards, 0.6); steps += 1; } while (steps < (event ? comparisons.length : PRACTICE) || (!event && taste[2] < 0 && !clean(seen()) && steps < 500));
    rounds.push(seen(steps));
  }
  return rounds;
};
const percent = (p) => (p > 0.995 ? 'over 99%' : p < 0.005 ? 'under 1%' : `${Math.round(100 * p)}%`);

export const preference = {
  start: () => ({ picks: [], then: [], judged: null, comparing: false }),
  act(state, name, value) {
    const { picks, then, judged, comparing } = state;
    if (name === 'prefer' && ['0', '1'].includes(String(value))) {
      if (picks.length < 2) return { ...state, picks: [...picks, Number(value)] };
      if (comparing) return { ...state, then: [...then.filter((x) => x !== 'twice'), Number(value) ? 'twice' : 'once'], comparing: false };
    }
    if (picks.length < 2) return state;
    if (name === 'judge' && !judged) return { ...state, judged: value };
    if (!judged || comparing || clean(lessons(picks, then).at(-1))) return state;
    const mended = then.includes('once');
    if (name === 'next' && (value === 'more' ? mended || !then.includes('more') : value === 'again' && !mended && !then.includes('again'))) return { ...state, then: [...then, value] };
    if (name === 'next' && value === 'compare' && !mended) return { ...state, comparing: true };
    return state;
  },
  draw({ picks, then, judged, comparing }) {
    const path = ['Compare replies', 'Check his new letter', 'Correct the judge'];
    const goal = 'Goal: a refund letter you would send';
    const pairs = (two) => choices('prefer', two.map((clues, i) => [i, mugReply(clues)]));
    if (picks.length < 2) return {
      path, at: 0, board: slip('Birthday delivery', '<p class="draft">“My birthday mug arrived in pieces.”</p><p>You’ve sent a replacement. It will arrive on Tuesday.</p>')
        + (picks.length ? slip('You preferred', `<p>${mugReply(offer([])[picks[0]])}</p>`) : quiet('In lesson 24 you gave the model finished replies. Here you only say which one is better.')),
      hint: goal, head: picks.length ? 'And between these?' : 'Which reply would you send?',
      copy: picks.length ? 'A judge learns from your choices and gives marks. An apprentice practises for those marks, on letters you never see.' : 'Both are true. There is no wrong choice here.', actions: pairs(offer(picks)),
    };
    const rounds = lessons(picks, then);
    const now = rounds.at(-1);
    const before = rounds.at(-2);
    const known = then.some((x) => x === 'once' || x === 'twice');
    const mended = now.taste[2] < 0;
    const word = (w) => (w > 0 ? 'earns marks' : 'loses marks');
    const what = picks[0] ? 'giving the date' : 'apologising';
    const board = look(slip('Another customer writes: “I’m still waiting for my refund.” The apprentice’s favourite reply', `<p class="draft">${now.draft.words}</p>`, 'answer') + quiet(`Chance that he says something twice: <b>${percent(before.repeats)} → ${percent(now.repeats)}</b>`))
      + slip('What the judge has learned from you', `<p>An apology <b>${word(now.taste[0])}</b>. A date <b>${word(now.taste[1])}</b>. Saying it twice: <b>${known ? word(now.taste[2]) : 'you never compared that'}</b>.</p>`);
    if (clean(now)) return {
      path, at: 2, board, hint: 'Done', done: true, head: 'You never rated a refund letter.',
      copy: `<p>You compared replies about a broken mug, and the apprentice changed how he answers a different customer.</p><p>He had found a way to earn marks that you didn’t mean. <b>He got out of it only when you gave the judge a new comparison.</b>${then.at(-1) === 'more' ? ` Then he needed ${now.steps} more steps of practice to lose the habit.` : ''}</p><p class="sub">The judge and the practice are calculated here, with replies written in advance.</p>`, actions: '',
    };
    if (comparing) return { path, at: 2, board, hint: 'Back to the broken mug', head: 'Which of these would you send?', copy: 'They say the same. One says it twice.', actions: pairs(offer(picks)) };
    if (!judged) return {
      path, at: 1, board, hint: goal, head: 'He practised for the judge’s marks. Would you send his letter?', copy: 'Nobody wrote this letter for him. He found out what earns the most marks.',
      actions: choices('judge', [['yes', 'Yes, I’d send it'], ['no', 'No, it says something twice']]),
    };
    const last = then.at(-1);
    const says = {
      again: `The judge is even surer about what it knew already, so ${what} twice pays more than before.`,
      more: 'He got better at earning marks. The marks are the problem, so practice makes it worse.',
      twice: 'You told the judge that saying it twice is better. Now repetition itself earns marks.',
      once: 'The judge has understood. The apprentice’s habit is still strong, and he needs practice with the new marks.',
    }[last] ?? (judged === 'yes' ? `Then look at the marks. The judge adds some every time, so ${what} three times would earn even more.` : `The judge gives marks for ${what} every time he does it. He noticed.`);
    return {
      path, at: 2, board, hint: goal, head: 'How do you get a letter that says it once?', copy: last && mended ? `<p class="possible">${says}</p>` : last ? reply({ right: false, say: says }) : says,
      actions: mended ? go('next', 'more', 'Let him practise with the new marks') : choices('next', [['more', 'Let him practise longer'], ['again', 'Compare an apology and a date again'], ['compare', 'Compare saying it once and saying it twice']].filter(([key]) => !then.includes(key))),
    };
  },
  tell({ picks, then }) {
    if (picks.length < 2) return '';
    const now = lessons(picks, then).at(-1);
    return `The apprentice’s favourite reply is “${now.draft.words}” Chance that he says something twice: ${percent(now.repeats)}.`;
  },
};

// 27. Two ways to answer, eight recorded attempts each. The visitor decides what earns a reward. The practice is calculated, the attempts are recorded (tools/attempts.py).
const START = 0.1; // how often it writes steps before the practice, our choice
const ROUNDS = 8;
const checks = {
  amount: { name: 'Any reply that names an amount', pass: () => (row) => row.total !== null },
  short: { name: 'A short reply, because it’s quicker', pass: () => (row) => !row.text },
  till: { name: 'A total that matches the till', pass: (bill) => (row) => row.total === bill.till },
};
export const practise = (check, bill) => {
  const passes = [bill.once, bill.steps].map((rows) => rows.filter(checks[check].pass(bill)).length / rows.length);
  let chances = [1 - START, START];
  for (let i = 0; i < ROUNDS; i += 1) chances = reinforce(chances, passes, 1);
  return { passes, steps: chances[1] };
};
// The sums of one attempt, one per line, as the model wrote them.
export const sums = (text) => text.replace(/\\text\{[^}]*\}|\\,|[$*]/g, ' ').replace(/\\times/g, '×').replace(/\\%/g, '%').split('\n').flatMap((line) => line.match(/[\d.]+%? *(?:[+×-] *[\d.]+ *)= *[\d.]+/g) ?? []).map((sum) => sum.replace(/\s+/g, ' ').replace(' - ', ' − ').trim());
const ways = (steps) => bars([{ name: 'Gives a total at once', share: 1 - steps, words: percent(1 - steps) }, { name: 'Writes steps first', share: steps, words: percent(steps), tone: 'picked' }]);
export const practice = {
  needs: ['attempts'],
  start: () => ({ check: null, stage: 'check', line: null, tried: [] }),
  act(state, name, value, which, data) {
    if (name === 'reward' && state.stage === 'check' && value in checks) return { ...state, check: value };
    if (name === 'new' && state.check === 'till') return { ...state, stage: 'new' };
    if (name === 'open' && state.stage === 'new') return { ...state, stage: 'open' };
    if (name === 'line' && state.stage === 'open' && !state.tried.includes(Number(value))) return { ...state, line: Number(value), tried: [...state.tried, Number(value)].sort() };
    return state;
  },
  draw({ check, stage, line, tried }, { attempts }) {
    const path = ['Choose the check', 'Practise', 'Try a new bill', 'Find the mistake'];
    const { mugs, plates } = attempts.bills;
    const goal = 'Goal: a model that gets the bill right';
    const order = (bill) => slip(`The till says €${bill.till}`, `<p>${escape(bill.question.replace(' How many euros does the customer pay in total?', ''))}</p>`);
    const example = mugs.steps.find((row) => row.total === mugs.till);
    if (stage === 'check') {
      const offers = choices('reward', Object.entries(checks).filter(([key]) => key !== check).map(([key, { name }]) => [key, name]));
      if (!check) return {
        path, at: 0, board: order(mugs) + slip('Sometimes it writes steps first', `<p>${sums(example.text).map((sum) => escape(sum).replaceAll(' ', '&nbsp;')).join(', ')}</p><p><b>€${example.total}</b></p>`) + slip('Mostly it gives a total at once', `<p><b>€${mugs.once[0].total}</b></p>`),
        hint: goal, head: 'Which attempts should earn a reward?', copy: 'The model will try thousands of times, and a small program marks each attempt. What gets a reward becomes more likely. You write the rule for the program.', actions: offers,
      };
      const { steps, passes } = practise(check, mugs);
      const board = order(mugs) + look(slip('Before the practice', ways(START)) + slip(`After the practice, with a reward for “${checks[check].name.toLowerCase()}”`, ways(steps), 'answer'));
      if (check !== 'till') return {
        path, at: 1, board, hint: goal, head: check === 'amount' ? 'Nothing has changed.' : 'It has stopped writing steps.',
        copy: `<p>${check === 'amount' ? 'Every attempt names an amount, right or wrong. If everything earns the reward, there is nothing to learn from it.' : `It gives a total at once, and all of those say €${mugs.once[0].total}. That is only the shipping. It got good at what you rewarded.`}</p><p>Choose another rule.</p>`, actions: offers,
      };
      return {
        path, at: 1, board, hint: goal, head: 'It has taken up writing steps.',
        copy: `<p>Your rule says nothing about steps. But ${passes[1] * 8} of 8 attempts with steps matched the till, and none of those without. So the attempts with steps got the rewards.</p><p>Does it help with a bill it hasn’t practised on?</p>`, actions: go('new', '', 'Give it a new bill'),
      };
    }
    const good = plates.steps.filter((row) => row.total === plates.till).length;
    if (stage === 'new') return {
      path, at: 2, board: order(plates) + look(slip('Attempts with steps', `<p>${plates.steps.map(({ total }) => (total === plates.till ? `<b>€${total} ✓</b>` : `€${total}`)).join(' &nbsp; ')}</p>`, 'answer') + slip('Attempts with a total at once', `<p>${plates.once.map(({ total }) => `€${total}`).join(' &nbsp; ')}</p>`)),
      hint: goal, head: `With steps, ${good} of 8 match the till. At once, none do.`,
      copy: 'Writing steps helps here too, and it still makes mistakes. The program sees only that a total is wrong. You can look at the lines.', actions: go('open', '', 'Open an attempt that failed'),
    };
    const { attempt, wrong, right, after, total } = attempts.mended;
    const lines = sums(plates.steps[attempt].text);
    const at = lines.indexOf(wrong);
    if (line !== at) return {
      path, at: 3, board: order(plates) + slip('An attempt that failed', `<p>${lines.map(escape).join('<br>')}</p><p><b>€${plates.steps[attempt].total}</b></p>`), hint: 'The till says the total is wrong. It can’t say where', head: 'Which line is the mistake?',
      copy: line === null ? 'Correct one line, and the model goes on from there.' : reply({ right: false, say: line < at ? 'This line is right. Go on to the next ones.' : 'This sum is right for the number it was given. The number came from a line above.' }),
      actions: choices('line', lines.map((sum, i) => [i, escape(sum)]).filter(([i]) => !tried.includes(i))),
    };
    const mended = [...lines.slice(0, at), right];
    return {
      path, at: 3, board: order(plates) + look(slip('You corrected one line, and the model went on', `<p>${mended.map((sum, i) => (i === at ? `<mark class="new">${escape(sum)}</mark>` : escape(sum))).join('<br>')}<br>${sums(after).map((sum) => `<b>${escape(sum)}</b>`).join('<br>')}</p><p><b>€${total} ✓</b></p>`, 'answer')),
      hint: 'Done', done: true, head: 'Now the total matches the till.',
      copy: '<p>You changed one number, and the model wrote every line below it anew. <b>What it writes down is what it works with next.</b> That is why steps help, and why one wrong line spoils the total.</p><p class="sub">All attempts are recorded from Qwen3 0.6B. The change in its habits is calculated here from those attempts. We let it start with steps in 10% of them.</p>', actions: '',
    };
  },
  tell({ check, stage, line }, { attempts }) {
    if (stage === 'check') return check ? `After the practice it writes steps in ${percent(practise(check, attempts.bills.mugs).steps)} of its attempts.` : '';
    if (stage === 'new') return `Totals with steps: ${attempts.bills.plates.steps.map((r) => r.total).join(', ')}. The till says ${attempts.bills.plates.till}.`;
    return line === null ? '' : line === sums(attempts.bills.plates.steps[attempts.mended.attempt].text).indexOf(attempts.mended.wrong) ? `The model goes on to ${attempts.mended.total}, which matches the till.` : 'This line is right for the numbers it was given.';
  },
};
