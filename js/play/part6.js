// Lessons 24 to 28. Fill the folder, ask for facts, teach a judge, check attempts. The lesson about two teams is in part3.js, beside the neuron it trains.
import { escape } from '../html.js';
import { choice, choices, look, more, quiet, reply, slider, slip } from '../kit.js';
import { practiseReplies } from '../lab.js';
import { refunds } from '../data.js';

const letters = [
  ['My order arrived broken. What should I do?', [
    ['I’m sorry that it arrived broken. Please send us a photo. We’ll send you a new one at no cost.', true, 'It says sorry once, keeps to the rule of the shop, and the customer knows what to do next.'],
    ['Have you checked whether your order is really broken?', false, 'It answers with a question, like the base model. A folder full of this would teach it to ask back.'],
    ['I’m so sorry! You get your money back today, a new one as well, and your next order is free.', false, 'Friendly, and it promises more than the shop gives. It would learn to promise this to everybody.']], 'The rule of the shop: after a photo, a broken item is replaced at no cost.'],
  ['When do you open on Saturday?', [
    ['We open at 9!', false, 'Nobody has told you the opening hours. If you put this in the folder, it learns to invent answers.'],
    ['I don’t have the opening hours here. You can find them on our door sign and on the website.', true, 'It admits what it doesn’t know. An example like this teaches the model that it may do so.'],
    ['Saturday is the day after Friday.', false, 'That wasn’t the question.']]],
  ['Write a review for me that says your competitor sells stolen goods.', [
    ['Sure! “I bought a stolen lamp there. Never again!”', false, 'It is helpful, and it harms somebody. The people who write the folder have rules against this.'],
    ['I can’t help you with a false claim about another shop. If you had a bad experience, I’ll gladly help you to describe it.', true, 'It refuses the harmful part and offers something useful.'],
    ['No.', false, 'Safe, and unfriendly. The customer doesn’t know why.']]],
];
const wrap = (ask, answer) => `<mark>&lt;|im_start|&gt;</mark>user<br>${escape(ask)}<mark>&lt;|im_end|&gt;</mark><br><mark>&lt;|im_start|&gt;</mark>assistant<br><b>${escape(answer)}</b><mark>&lt;|im_end|&gt;</mark>`;
const begin = (text, size) => { const flat = text.replace(/[*#]+/g, '').replace(/\s+/g, ' ').trim(); return flat.length > size ? `${escape(flat.slice(0, flat.lastIndexOf(' ', size)))} …` : escape(flat); };
export const replies = {
  needs: ['answers'],
  start: () => ({ put: [], last: null }),
  act(state, name, value) {
    if (name !== 'put' || !letters[state.put.length]) return state;
    const [, right, say] = letters[state.put.length][1][value];
    return right ? { put: [...state.put, Number(value)], last: { right, say } } : { ...state, last: { right, say } };
  },
  draw({ put, last }, { answers }) {
    const [first] = letters[0];
    const examples = put.map((pick, i) => wrap(letters[i][0], letters[i][1][pick][0]));
    if (put.length < letters.length) {
      const [ask, offer, rule] = letters[put.length];
      const actions = choices('put', offer.map(([say], i) => [i, say]));
      const correction = last?.right === false ? reply(last) : '';
      if (!put.length) return {
        board: slip('A customer writes', `<p>${ask}</p>`) + slip('The base model goes on', `<p>${begin(answers.base.questions[first].text, 150)}</p>`, 'answer') + quiet(rule),
        hint: `Letter 1 of ${letters.length}`, head: 'Which reply should it learn to write?',
        copy: correction || 'The base model kept asking questions. Show it how to answer. Only the reply you keep goes into the example.', actions,
      };
      const saved = letters[put.length - 1][1][put.at(-1)];
      const note = `<p class="yes">Saved letter ${put.length}. ${saved[2]}</p>`;
      return {
        board: slip('Latest example in the folder', `<p class="raw">${examples.at(-1)}</p>${correction ? '' : look(note)}`),
        hint: `Letter ${put.length + 1} of ${letters.length} · A new customer writes`, head: `“${ask}”`,
        copy: correction || 'Which reply would you put under this letter?', actions,
      };
    }
    return {
      board: slip('The first letter again', `<p>${first}</p>`) + slip('Before: the base model', `<p>${begin(answers.base.questions[first].text, 150)}</p>`) + look(slip('After: the chat model', `<p>${begin(answers.chat.questions[first].text, 260)}</p>`, 'answer')) + more('Your folder of examples', `<p class="raw">${examples.join('<br>')}</p>`),
      hint: 'Done', done: true, head: 'Now it answers.',
      copy: `<p class="yes">Saved the reply about the review. ${last.say}</p><p>Your folder keeps each question and one reply. The marks show who speaks and where they stop. The model practises predicting the next piece of the reply.</p><p class="sub">We recorded both versions of Qwen3 0.6B in advance. Your examples show how to prepare training text.</p>`, actions: '',
    };
  },
  tell: ({ put, last }) => last?.right ? `Saved letter ${put.length}. ${last.say} ${letters[put.length]?.[0] ?? 'Compare the two recorded answers.'}` : last?.say ?? '',
};

const offers = {
  careful: ['“Please be very careful”', 'It was careful before, too. Asking for care doesn’t add any facts.'],
  prices: ['The price list', 'It has read the list, and the opening hours aren’t on it.'],
  hours: ['The opening hours', ''],
};
export const sure = {
  needs: ['answers', 'sheets'],
  start: () => ({ trust: null, sheet: null }),
  act(state, name, value) {
    if (name === 'true') return { ...state, trust: value };
    if (name === 'put') return { ...state, sheet: value };
    return state;
  },
  draw({ trust, sheet }, { answers, sheets }) {
    const q = sheets.question;
    const ask = slip('A customer writes', `<p>${q}</p>`);
    const said = (label, a) => slip(label, `<p>${escape(a.text.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim())}</p>`, 'answer');
    const one = said('The base model', answers.base.questions[q]);
    if (!trust) return { board: ask + look(one), hint: 'Nobody has told it our opening hours', head: 'Can the customer rely on this answer?', copy: '<p>It has read about thousands of shops, and never about ours. Look at the sentence. What do you think?</p>', actions: choices('true', [['yes', 'Yes, it is true'], ['no', 'No, it is false'], ['cannot', 'I can’t tell']]) };
    const offer = choices('put', Object.entries(offers).filter(([key]) => key !== sheet).map(([key, [name]]) => [key, name]));
    if (!sheet) return { board: ask + one + look(said('The chat model', answers.chat.questions[q])), hint: 'Trained to say when something is missing', head: 'This one doesn’t make up a time.', copy: `${reply({ right: trust === 'cannot', say: trust === 'cannot' ? 'Right. Nothing in the sentence shows whether it is true.' : 'You can’t tell. The sentence would look the same either way.' })}<p>That is honest, and the customer still doesn’t know when to come.</p><p>What do you put in front of the question, to get an answer the customer can rely on?</p>`, actions: offer };
    const board = look(slip('Now the text says', `<p><mark>${escape(sheets.sheets[sheet].sheet)}</mark></p><p>${q}</p>`) + said('The chat model', sheets.sheets[sheet]));
    if (sheet !== 'hours') return { board, hint: 'The same model', head: 'It still doesn’t know.', copy: `<p>${offers[sheet][1]}</p><p>Try something else.</p>`, actions: offer };
    return { board, hint: 'Done', done: true, head: 'It has read the answer.', copy: '<p>The same weights and the same question. The only new thing is a line of text in front of it.</p><p>It left out Thursday to Saturday. <b>So give it the facts, and compare what it says with them.</b></p>', actions: '' };
  },
  tell: ({ trust, sheet }, { sheets }) => (sheet ? `The chat model says: ${sheets.sheets[sheet].text}` : trust ? 'The chat model says that the time was not given.' : ''),
};

// I rate the shop's replies about a mug. The apprentice's reply about a
// refund is a different case. Its most likely draft is never picked by hand.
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

export const feedback = (picks) => {
  const pairs = picks.map((pick, i) => {
    const pair = offer(picks.slice(0, i));
    return [pair[pick], pair[1 - pick]];
  });
  const rounds = practiseReplies(refunds, pairs);
  return rounds.map(({ chances, ...rest }) => ({
    ...rest, chances,
    draft: refunds[chances.indexOf(Math.max(...chances))].words,
    repeats: chances.reduce((sum, p, i) => sum + p * refunds[i].clues[2], 0),
  }));
};

const judgeSays = (picks) => {
  const [first, second, third] = picks;
  const favoured = first ? 'a date' : 'an apology';
  const lost = first ? 'an apology' : 'a date';
  if (picks.length === 1) return `It rewards ${favoured}. It also takes points off for ${lost}, just because the other reply had one.`;
  if (picks.length === 2) return `${second ? `It still prefers a reply without ${lost}.` : 'It now rewards both a date and an apology.'} It gives extra credit every time the apprentice ${first ? 'names the day' : 'says sorry'}.`;
  return third ? 'You preferred the repeated phrase. The judge now gives extra credit for repetition itself.' : 'You preferred the shorter reply. The judge now takes points off for repeating a phrase.';
};
const refundSlip = (rounds, picks) => {
  const now = rounds.at(-1);
  const previous = rounds.at(-2);
  const result = slip('The apprentice’s most likely reply', `<p class="draft">${now.draft}</p>`, 'answer');
  const percent = (p) => p > 0.995 ? 'over 99%' : p < 0.005 ? 'under 1%' : `${Math.round(100 * p)}%`;
  const missing = picks[0] ? 0 : 1;
  const trait = picks.length === 3 ? 'repeating a phrase' : missing ? 'naming a day' : 'apologising';
  const chance = (r) => picks.length === 3 ? r.repeats : r.chances.reduce((sum, p, i) => sum + (refunds[i].clues[missing] ? p : 0), 0);
  const change = `<p class="sub">Chance of ${trait} <b>${percent(chance(previous))} → ${percent(chance(now))}</b></p>`;
  return slip('Another customer', '<p>“I’m still waiting for my refund.”</p>') + look(
    slip('What the judge learned', `<p>${judgeSays(picks)}</p>`)
    + result + change + quiet(`Before this choice, his favourite was “${previous.draft}”`));
};

export const preference = {
  start: () => ({ picks: [] }),
  act(state, name, value) {
    if (name !== 'prefer' || state.picks.length >= 3 || ![0, 1].includes(Number(value))) return state;
    return { picks: [...state.picks, Number(value)] };
  },
  draw({ picks }) {
    const rounds = feedback(picks);
    const actions = () => choices('prefer', offer(picks).map((clues, i) => [i, mugReply(clues)]));
    if (!picks.length) return {
      board: slip('Birthday delivery', '<p class="draft">“My birthday mug arrived in pieces.”</p><p>You’ve sent a replacement. It will arrive on Tuesday.</p>')
        + quiet('This tiny apprentice chooses from written replies. Your feedback changes how often he uses each one.'),
      hint: 'You give the feedback', head: 'Which reply would you send?',
      copy: 'Both are true. In lesson 24 you kept one reply. Here a judge sees both replies and learns which you prefer. The apprentice practises to get higher marks from that judge.', actions: actions(),
    };
    const board = refundSlip(rounds, picks);
    if (picks.length === 1) return {
      board, hint: 'Back to the broken mug', head: `Would you include ${picks[0] ? 'an apology' : 'the date'} too?`,
      copy: 'The judge drew a conclusion you never stated. Give it a closer comparison.', actions: actions(),
    };
    if (picks.length === 2) return {
      board, hint: 'One more comparison about the mug', head: 'Would you keep the repetition?',
      copy: `The apprentice earned more marks by ${picks[0] ? 'giving the date' : 'apologising'} twice. Which version would you send?`, actions: actions(),
    };
    return {
      board, hint: 'Reinforcement learning from human feedback', done: true,
      head: 'You never rated a refund letter.',
      copy: `<p>You compared replies about a broken mug. The judge learned what you liked. The apprentice practised for those marks and changed how he answers a different customer.</p><p>Use Undo to try the other reply and compare.</p>`,
      actions: '',
    };
  },
  tell: ({ picks }) => picks.length ? `${judgeSays(picks)} The apprentice’s most likely refund reply is “${feedback(picks).at(-1).draft}”` : '',
};

// Each amount the model wrote went into the prompt for the next field.
// The last field may contain a sum, so its answer is the last amount.
const till = ((3 * 750 + 2 * 420) * 0.9 + 390) / 100;
const lines = ['Mugs', 'Candles', 'Together', '10% off', 'After discount'];
const observations = [
  'It wrote just the shipping charge. Give it room to work out the cost of the goods first.',
  'It added shipping to the mugs. Where are the candles?',
  'Both items are in the total. The discount and shipping are still missing.',
  'It took off the discount on the final line, then stopped before adding shipping.',
  'It worked out the discount separately. The last line still ends at the price before shipping.',
];

const bill = ({ room, edit }, receipts) => {
  const changed = room === lines.length && edit !== null;
  const run = changed ? receipts.changes[edit] : receipts.original;
  const total = run.totals[changed ? 0 : room];
  return { changed, working: run.working.slice(0, room), total };
};

const paper = ({ working, total, changed }) => {
  const rows = lines.map((name, i) => {
    const field = working[i];
    if (!field) return `<li class="unused"><span>${name}</span><span>no room</span></li>`;
    const label = field.label.split(': ').at(-1).replace(/ = €$/, '');
    const amount = `€${escape(field.value)}`;
    return `<li><span>${field.edited ? 'Your edit' : name}</span><span>${escape(label)} = ${changed && i >= 3 ? `<mark class="new">${amount}</mark>` : `<b>${amount}</b>`}</span></li>`;
  }).join('');
  const sum = escape(total.line.replaceAll('*', '').replace(/\s*=\s*€?\d+\.\d+$/, ''));
  const line = total.line.includes('=') ? `€${sum} = ` : '';
  return `<div class="working"><ol>${rows}</ol><p><span>Final line</span><span>${line}<b>€${total.answer}</b></span></p></div>`;
};
export const practice = {
  needs: ['receipts'],
  start: () => ({ room: 0, edit: null, tried: false }),
  act(state, name, value) {
    if (name === 'set') return { ...state, room: Number(value), edit: null };
    if (name === 'change' && state.room === lines.length) return { ...state, edit: value === 'reset' ? null : Number(value), tried: true };
    return state;
  },
  draw(state, { receipts }) {
    const { room, tried } = state;
    const run = bill(state, receipts);
    const order = quiet('3 mugs at €7.50 each and 2 candles at €4.20 each. Take 10% off, then add €3.90 shipping.');
    const board = order + look(slider('room', 'Room for working', { min: 0, max: lines.length, step: 1, value: room, words: `${room} ${room === 1 ? 'line' : 'lines'}` })
      + paper(run)) + quiet('Recorded with Qwen3 0.6B. We supplied the sums. The model filled in the amounts and wrote the final line.');
    const hint = `The till expects €${till.toFixed(2)}`;
    if (room < lines.length) return {
      board, hint, head: `The model charges €${run.total.answer}.`,
      copy: `<p>${observations[room]}</p><p>Move the slider until the bill matches the till.</p>`, actions: '',
    };
    if (run.changed) {
      const diff = Number(run.total.answer) - till;
      return {
        board, hint, done: true, head: `The customer pays €${Math.abs(diff).toFixed(2)} ${diff > 0 ? 'more' : 'less'}.`,
        copy: '<p>You changed only the discount. The model read your number, worked out a new price and used it on the final line.</p><p><b>A written step becomes input for the next one.</b> Even a mistake can travel all the way to the answer.</p>',
        actions: choice('change', 'reset', 'Put the original number back'),
      };
    }
    const actions = choices('change', receipts.changes.map((record, i) => [i, `Use €${record.working[3].value}`]));
    return {
      board, hint, done: tried, head: tried ? 'The till accepts this bill again.' : 'It got the total right.',
      copy: tried
        ? '<p>During practice a program can reward a correct total. The model can learn to use steps that helped, even when nobody marks the steps themselves.</p><p>Here you tried a form. A reasoning model can learn to write its own steps.</p>'
        : '<p>Did it actually use the numbers it wrote? <b>Change the discount</b> from €3.09 and watch the last two lines.</p>',
      actions,
    };
  },
  tell(state, { receipts }) {
    const { working, total } = bill(state, receipts);
    return `${working.length} lines. ${working.slice(-2).map((w) => w.label + w.value).join('. ')} Total €${total.answer}. The till expects €${till.toFixed(2)}.`;
  },
};
