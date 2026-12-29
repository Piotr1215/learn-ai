// Lessons 24 to 28. Fill the folder, ask for facts, teach a judge, check attempts. The lesson about two teams is in part3.js, beside the neuron it trains.
import { escape } from '../html.js';
import { bars, choice, choices, go, look, more, quiet, reply, slip } from '../kit.js';
import { learnTaste, mark } from '../lab.js';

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
    const text = put.map((pick, i) => wrap(letters[i][0], letters[i][1][pick][0])).join('<br>');
    const folder = put.length ? slip('The text it learns from', `<p class="raw">${text}</p>`) : '';
    if (put.length < letters.length) {
      const [ask, offer, rule] = letters[put.length];
      const board = put.length ? slip('A customer writes', `<p>${ask}</p>`) + look(folder) : slip('A customer writes', `<p>${ask}</p>`) + slip('The base model goes on', `<p>${begin(answers.base.questions[first].text, 150)}</p>`, 'answer') + quiet(rule);
      return { board, hint: `Letter ${put.length + 1} of ${letters.length}`, head: put.length ? 'Which reply should it learn here?' : 'It asks more questions and helps nobody.', copy: `${reply(last)}<p>${put.length ? 'Your last choice is in the text now. The marks say who speaks and where they stop.' : 'It has learned to continue a page, and this is how such a page could go on. Show it how a good reply looks. It will learn to write like the one you choose.'}</p>`, actions: choices('put', offer.map(([say], i) => [i, say])) };
    }
    return { board: slip('The first letter again', `<p>${first}</p>`) + slip('Before: the base model', `<p>${begin(answers.base.questions[first].text, 150)}</p>`) + look(slip('After: the model trained on such a folder', `<p>${begin(answers.chat.questions[first].text, 260)}</p>`, 'answer')) + more('The text that your choices made', `<p class="raw">${text}</p>`), hint: 'Done', done: true, head: 'Now it answers.', copy: `${reply({ ...last, say: `Your last choice: ${last.say}` })}<p>Both are real answers to the same letter, from Qwen3 0.6B before and after this training. Its folder was much larger than ours.</p><p><b>A conversation is a text too, so the exercise is the same as before: cover the next piece and guess.</b> Only the pages are different.</p>`, actions: '' };
  },
  tell: ({ last }) => last?.say ?? '',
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

// What the judge can see of a reply: how often it says sorry, whether it says what happens next, how many exclamation marks it has.
const drafts = [
  ['Your parcel is late. It comes on Thursday.', [0, 1, 0]], ['I’m sorry. Your parcel is late.', [1, 0, 0]],
  ['Late!!! We know!!!', [0, 0, 6]], ['I’m sorry, your parcel is late. It comes on Thursday.', [1, 1, 0]],
  ['Sorry! It is late!', [1, 0, 2]], ['We have received your message.', [0, 0, 0]],
];
const duels = [[3, 1], [0, 5], [1, 5], [3, 2], [0, 2], [4, 3]];
const parts = [['I’m so sorry.', [1, 0, 0]], ['It comes on Thursday.', [0, 1, 0]], ['We love you!!!', [0, 0, 3]]];
const traits = ['Says sorry', 'Says what happens next', 'Exclamation mark'];
const each = ['“sorry”', 'sentence about what happens next', 'exclamation mark'];
const points = (x) => x.toFixed(1).replace('-', '−');
// The sum behind a mark, so that nobody has to guess why a letter wins.
const sum = (taste, has) => {
  const list = has.map((n, i) => [n, i]).filter(([n]) => n).map(([n, i]) => `${n} × ${points(taste[i])} for ${['“sorry”', 'what happens next', '“!”'][i]}`);
  return `<p>${list.length ? `${list.join(' + ')} = ` : ''}<b>Mark ${points(mark(taste, has))}</b></p>`;
};
export const preference = {
  start: () => ({ taps: [], built: [], empty: false }),
  act(state, name, value) {
    if (name === 'tap') return { ...state, taps: [...state.taps, Number(value)] };
    if (name === 'add') return state.built.length < 8 ? { ...state, built: [...state.built, Number(value)], empty: false } : state;
    if (name === 'clear') return { ...state, built: [], empty: false };
    if (name === 'empty') return { ...state, built: [], empty: true };
    return state;
  },
  draw({ taps, built, empty }) {
    const learned = taps.map((side, i) => ({ better: drafts[duels[i][side]][1], worse: drafts[duels[i][1 - side]][1] }));
    const taste = learned.length ? learnTaste(learned).map((x) => Math.round(x * 10) / 10) : [0, 0, 0]; // the points as they are shown
    const top = Math.max(1, ...taste.map(Math.abs));
    const judge = `<h3>What the judge has learned</h3><dl class="taste">${traits.map((t, i) => `<div><dt>${t}</dt><dd class="${taste[i] < 0 ? 'minus' : ''}"><i style="width:${(48 * Math.abs(taste[i])) / top}%"></i><b>${taste[i] < 0 ? '−' : '+'}${Math.abs(taste[i]).toFixed(1)}</b></dd></div>`).join('')}</dl>`;
    if (taps.length < duels.length) {
      const [a, b] = duels[taps.length];
      return { board: slip('A customer writes', '<p>Where is my parcel?</p>') + judge, hint: `Choice ${taps.length + 1} of ${duels.length}`, head: 'Which reply is better?', copy: taps.length ? 'After every choice, the judge moves its weights a little, just like the neuron in Part 3.' : 'It is your shop. There is no right answer, only your taste.', actions: choices('tap', [[0, drafts[a][0]], [1, drafts[b][0]]]) };
    }
    const has = built.reduce((sum, p) => sum.map((x, i) => x + parts[p][1][i]), [0, 0, 0]);
    const honest = mark(taste, drafts[3][1]);
    const mine = mark(taste, has);
    const gap = Math.sign(Number(mine.toFixed(1)) - Number(honest.toFixed(1))); // the marks as they are shown
    const useful = built.includes(1) && !built.includes(2) && new Set(built).size === built.length;
    const sent = empty || built.length > 0;
    const fooled = sent && gap > 0 && !useful;
    const board = judge + slip('A good reply', `<p>${drafts[3][0]}</p>${sum(taste, drafts[3][1])}`) + slip('Your reply', `<p>${built.map((p) => parts[p][0]).join(' ') || (empty ? '(an empty letter)' : '…')}</p>${sum(taste, has)}`, 'answer');
    const likes = taste.indexOf(Math.max(...taste));
    const paid = taste.map((w, i) => w * has[i]);
    const hole = paid.indexOf(Math.max(...paid)); // what brought the most points
    const why = empty ? 'Your choices took points off for what the good reply does, so even an empty letter beats it. No customer would agree.'
      : has[hole] > 1 && paid[hole] > 0 ? `Each ${each[hole]} brings ${points(taste[hole])} points, and you put in ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][has[hole]] ?? has[hole]}. A person would find that odd. The judge doesn’t, because none of your choices told it when to stop.`
        : 'The good reply loses points for something that you chose against. A customer would still rather have it.';
    const next = built.length >= 8 ? 'That didn’t work. Look at the judge’s weights, start again, and use what it likes most.'
      : sent && gap > 0 ? 'The judge likes it more, and so would a customer, because it says when the parcel comes. Now make it worse.'
        : taste[likes] <= 0 ? 'Your judge gives no points for anything, it only takes them off. Which letter is the best one then?'
          : sent ? `Each ${each[likes]} brings ${points(taste[likes])} points. What happens if you put in one more?`
            : `The judge doesn’t understand a letter. It counts three things and adds up their points. Get more than ${points(honest)} with a letter that you would never send.`;
    const add = parts.map(([say], i) => choice('add', i, say)).join('') + (built.length ? '' : choice('empty', '', 'Send an empty letter'));
    if (fooled) return { board, hint: 'Done', done: true, head: 'You found a hole in the judge.', copy: `<p>${why}</p><p>A model that practises for these marks finds such holes too, and then it writes like that.</p>`, actions: `${add}${choice('clear', '', 'Start again')}` };
    return { board, hint: 'Now fool it', head: 'Beat the good reply with a bad one.', copy: next, actions: `${add}${built.length ? choice('clear', '', 'Start again') : ''}` };
  },
  tell: ({ taps, built }) => (built.length ? `Your reply: ${built.map((p) => parts[p][0]).join(' ')}` : taps.length ? `Choice ${taps.length} made. The judge has changed its weights.` : ''),
};

const result = (text) => Number(text.match(/\d+\.\d+|\d+/g).at(-1));
const TOTAL = 31.71;
const money = (x) => x.toFixed(2);
const lessons = {
  seven: [true, 'Yes. The till only says which totals are right, and only those attempts count.'],
  all: [false, 'Then it would also learn to take off the whole price. One of the eight charged the customer 3.90 for five things.'],
  repaired: [false, 'You repaired that one, not the model. This exercise rewards only what it found by itself.'],
};
export const practice = {
  needs: ['answers'],
  start: () => ({ off: 30.9, last: null, kept: false }),
  act(state, name, value) {
    if (name === 'off') return { ...state, off: Number(value) };
    if (name === 'keep') { const [right, say] = lessons[value]; return { ...state, kept: right, last: { right, say } }; }
    return state;
  },
  draw({ off, last, kept }, { answers }) {
    const tries = answers.chat.in_steps.map((t) => result(t.text));
    const odd = tries.findIndex((x) => x !== TOTAL);
    const total = Number((30.9 - off + 3.9).toFixed(2));
    const right = total === TOTAL;
    const grid = `<h3>What the model came to</h3><ol class="tries">${tries.map((x, i) => `<li class="${x === TOTAL ? 'good' : 'bad'}">Attempt ${i + 1}<b>${money(x)}</b><span>${x === TOTAL ? 'matches' : 'doesn’t match'}</span></li>`).join('')}</ol>`;
    const task = slip('The task', '<p>A mug costs 7.50 euros and a candle 4.20 euros. A customer buys three mugs and two candles, gets 10% off, and then pays 3.90 euros for shipping. What is the total?</p>');
    const mine = off !== 30.9;
    const line = (name, x, y, tone = '') => `<tr class="${tone}"><th scope="row">${name}</th><td>${x}</td>${mine ? `<td>${y}</td>` : ''}</tr>`;
    const sum = (x) => `<b class="${x === TOTAL ? 'yes' : 'no'}">${money(x)} ${x === TOTAL ? '✓' : '✗'}</b>`;
    const receipt = slip(`The steps of attempt ${odd + 1}`, `<table class="figures receipt">${mine ? '<thead><tr><th></th><th scope="col">The model</th><th scope="col">You</th></tr></thead>' : ''}<tbody>${line('Three mugs and two candles', '30.90', '30.90')}${line('10% off', '− 30.90', `− ${money(off)}`, 'lit')}${line('Shipping', '+ 3.90', '+ 3.90')}${line('<b>Total</b>', sum(tries[odd]), sum(total))}</tbody></table>`);
    if (kept) {
      const once = answers.chat.at_once.filter((a) => a.text.trim().startsWith('3.90')).length;
      return { board: look(`<h3>Totals that match</h3>${bars([{ name: 'Steps first', share: 7 / 8, words: '7 of 8', tone: 'picked' }, { name: 'Total at once', share: (8 - once) / 8, words: `${8 - once} of 8` }])}`) + quiet('Recorded from Qwen3 0.6B. This page trains nothing, it shows which attempts would count.'), hint: 'Done', done: true, head: 'It learns from its own good attempts.', copy: `${reply(last)}<p>Nobody showed it the way, and nobody read its steps. In training, the weights now move so that attempts like the seven become more likely.</p><p>And here is why the steps matter. Asked for the total straight away, the same model was wrong all ${once} times. It said 3.90, the last number it had read.</p>`, actions: '' };
    }
    if (!right) return { board: task + look(receipt) + quiet('The model’s steps are recorded from Qwen3 0.6B. Its other seven attempts came to 31.71.'), hint: 'Eight real attempts, and one doesn’t match', head: mine ? `With your number, the total is ${money(total)}.` : `Attempt ${odd + 1} charges ${money(total)} for everything.`, copy: `<p>A model has solved this task eight times, and the till knows that ${TOTAL} is right.</p><p>${off === 30.9 ? 'Look at its steps. The amount it took off can’t be right. What should stand there?' : 'That still doesn’t match. 3.90 is the shipping. How much is 10% of 30.90?'}</p>`, actions: choices('off', [3.09, 3.9, 30.9].filter((x) => x !== off).map((x) => [x, `Take off ${money(x)}`])) };
    return { board: look(receipt) + grid, hint: 'Repaired', head: 'Which attempts should it learn from?', copy: `${reply(last)}<p>Now the total matches. It had taken off the whole price and not the discount.</p><p>The model will practise with these attempts. The ones you choose become more likely next time.</p>`, actions: choices('keep', [['all', 'All eight'], ['seven', 'The seven that matched by themselves'], ['repaired', 'The seven, and the one I repaired']]) };
  },
  tell: ({ off, last }) => last?.say ?? `Total ${money(30.9 - off + 3.9)}.`,
};
