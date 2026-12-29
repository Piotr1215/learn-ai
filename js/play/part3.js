// Part 3. One neuron learns to sort pairs of messages. Lesson 28 trains it once more, for two teams.
import { training, unseen } from '../data.js';
import { basin, chain, dial, examLine, hill, hillLoss, hillSlope, lines, sidePath, slopes, weights } from '../draw.js';
import { escape } from '../html.js';
import { bars, choice, choices, go, quiet, reply, slider, slip, stats } from '../kit.js';
import { customers, says, twoLayers } from '../lab.js';
import { exam as grade, loss as cost, meanLoss, score, step, train } from '../math.js';

// What the repair team thinks of the first two pairs. Each sentence names its pair, because it stands beside the next one.
const verdicts = ['Maya and Leo had the same problem. Both codes expired.', 'Maya had two different problems. One code expired, and the other was already used.'];
const names = ['Same person', 'Same topic', 'Same cause', 'Starting lean'];
const start = [0, 0, 0, 0];
const short = (x, digits = 2) => String(Number(x.toFixed(digits))).replace('-', '−');
const letters = (pair) => `<div class="pair">${[pair.a, pair.b].map(([who, text]) => slip(who, `<p>${escape(text)}</p>`)).join('')}</div>`;
const word = (same) => (same ? 'Same' : 'Different');
const set = (w, name, value) => w.map((x, i) => (i === Number(name) ? Number(value) : x));
// Beside each number stands what it does at the moment, because a bare + or − says nothing.
const does = (value, lean, [yes, no]) => (value === 0 ? (lean ? 'no lean' : 'doesn’t count') : `${lean ? 'towards' : 'speaks for'} ${value > 0 ? yes : no}`);
const sliders = (w, max, { labels = names, sides = ['“same”', '“different”'], only = labels.map((_, i) => i) } = {}) => `<div class="sliders">${only.map((i) => slider(i, labels[i], { min: -max, max, step: 0.5, value: w[i], words: `<small>${does(w[i], i === w.length - 1, sides)}</small> ${short(w[i])}` })).join('')}</div>`;
const goals = [{ name: 'Maya and Leo', goal: 'Same', met: (s) => s >= 0.8 }, { name: 'Maya, twice', goal: 'Different', met: (s) => s <= 0.2 }];
// What each clue does when it is the only one that counts.
const alone = [
  'Now every two messages from Maya are the same problem for him, and Leo can never have the same one. That is the wrong way round.',
  'Both needles went to “same”. Both pairs are about a code that doesn’t work, so the topic can’t tell them apart.',
  'Good choice. Leo’s expired code pulls much harder than the two different troubles of Maya.',
];
export const neuron = {
  start: () => ({ at: 0, last: null, clue: null, lean: 0, shown: false }),
  act(state, name, value) {
    if (name === 'say') {
      const pair = training[state.at];
      return { ...state, at: state.at + 1, last: { right: (value === 'same') === pair.onCall, say: verdicts[state.at] } };
    }
    if (name === 'clue') return { ...state, clue: Number(value), last: { right: value === '2' || value === 2, say: alone[value] } };
    if (name === 'set') return { ...state, lean: Number(value), shown: false };
    if (name === 'show') return { ...state, lean: -3.5, shown: true };
    return state;
  },
  draw({ at, last, clue, lean, shown }) {
    if (at < 2) return { board: reply(last) + letters(training[at]), hint: `Pair ${at + 1} of 2`, head: 'One problem or two?', copy: at ? 'This time Maya wrote twice. Do both messages have the same cause?' : 'You are the repair team for a moment. For this team, two messages are one problem when they have the same cause, no matter who wrote them.', actions: choices('say', [['same', 'Same problem'], ['different', 'Different problems']]) };
    const w = [0, 1, 2].map((i) => (i === clue ? 6 : 0)).concat(lean);
    const scores = [0, 1].map((i) => score(w, training[i].clues));
    const met = goals.map((g, i) => g.met(scores[i]));
    const both = met.every(Boolean);
    const rows = (clues) => clues.map((c, i) => `<div class="${i === clue ? 'lit' : ''}"><dt>${names[i]}</dt><dd>${c}${i === clue ? ' × 6' : ''}</dd></div>`).join('') + (clue === 2 ? `<div><dt>${names[3]}</dt><dd>${short(lean)}</dd></div><div class="sum"><dt>Sum</dt><dd>${short(clues[2] * 6 + lean)}</dd></div>` : '');
    const board = `<div class="dials">${goals.map(({ name, goal }, i) => `<div><h3>${name}</h3><p class="goalpost${met[i] ? ' met' : ''}">Goal: ${goal} ${met[i] ? '✓' : ''}</p>${dial(scores[i], name)}<dl class="clues">${rows(training[i].clues)}</dl></div>`).join('')}</div>`
      + (clue === 2 ? slider('lean', names[3], { min: -8, max: 8, step: 0.5, value: lean, words: `<small>${lean ? `towards ${lean > 0 ? '“same”' : '“different”'}` : 'no lean'}</small> ${short(lean)}` }) : '');
    if (clue === null) return { board, hint: 'Now the apprentice', head: 'What should he look at?', copy: `${reply(last)}<p>He should decide the way you did. He can’t read, but he gets three clues for each pair, as numbers: 1 is yes, 0 is no, and 0.2 is a little.</p><p>At the moment none of them counts, and both needles stand in the middle. Choose the clue that should count.</p>`, actions: choices('clue', [0, 1, 2].map((i) => [i, names[i]])) };
    if (clue !== 2) return { board, hint: `Only one clue counts: ${names[clue].toLowerCase()}`, head: 'That doesn’t work.', copy: `${reply(last)}<p>Try another clue.</p>`, actions: choices('clue', [0, 1, 2].filter((i) => i !== clue).map((i) => [i, names[i]])) };
    if (!both) return { board, hint: 'One more number', head: scores[1] > 0.2 ? 'Now pull Maya’s needle back.' : 'That was too far.', copy: scores[1] > 0.2 ? `${lean ? '' : reply(last)}<p>Her two messages still lean towards “same”, and they should end up at “different”.</p><p>For that there is a last number, the starting lean. It pushes both needles, whatever the clues say. Move it to the left until both goals have a tick.</p>` : '<p>Now Leo’s needle has left “same” as well. Go back a little to the right.</p>', actions: choice('show', '', 'Show me') };
    return { board, hint: 'Done', done: true, head: 'He decides like you.', copy: `<p>${shown ? 'With a lean of −3.5 both needles are on the right side.' : 'You found it.'} The clues are the same as before. You only changed how much a clue counts, and where he starts.</p><p><b>These numbers are his weights, and changing them is all that learning means.</b> Every model works like this, with many more of them.</p>`, actions: '' };
  },
  tell: ({ at, last, clue, lean }) => (at < 2 ? (last ? `${last.say} The next pair: Maya wrote twice.` : '') : [0, 1].map((i) => `${goals[i].name} ${score([0, 1, 2].map((k) => (k === clue ? 6 : 0)).concat(lean), training[i].clues).toFixed(2)}.`).join(' ')),
};

// The visitor is the one who guesses and gets the bill.
const rounds = [training[4], training[7], training[2]];
const paid = (sure, same) => -Math.log(same ? sure : 1 - sure);
const percentOf = (sure) => Math.round(100 * Math.max(sure, 1 - sure));
const claim = (sure) => (sure === 0.5 ? 'no idea' : `${percentOf(sure)}% sure: ${sure > 0.5 ? 'the same problem' : 'two problems'}`);
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
export const loss = {
  start: () => ({ at: 0, sure: 0.5, sent: false, bills: [] }),
  act(state, name, value) {
    if (name === 'set') return { ...state, sure: Number(value) / 100 };
    if (name === 'send') return { ...state, sent: true, bills: [...state.bills, paid(state.sure, rounds[state.at].onCall)] };
    if (name === 'on') return { ...state, at: state.at + 1, sure: 0.5, sent: false };
    return state;
  },
  draw({ at, sure, sent, bills }) {
    if (at === rounds.length) {
      const mine = mean(bills);
      const lazy = mean(rounds.map((r) => paid(0.5, r.onCall)));
      const bold = mean(rounds.map((r) => paid(0.95, r.onCall)));
      return { board: `<h3>What a guess cost on average</h3>${bars([{ name: 'You', share: mine, words: mine.toFixed(2), tone: 'picked' }, { name: 'Always “no idea”', share: lazy, words: lazy.toFixed(2) }, { name: 'Always 95% sure of “same”', share: bold, words: bold.toFixed(2) }], { max: 3 })}`, hint: 'Done', done: true, head: mine < lazy - 0.005 ? 'You know more than nothing, and it shows.' : 'Saying “no idea” would have been cheaper.', copy: `<p>${mine < lazy - 0.005 ? 'You paid less than somebody who never commits.' : 'Being sure of something wrong costs more than having no idea.'} The bill is called the loss, and it is all that a model ever hears about its guesses.</p><p><b>Training a model means one thing: make this average smaller.</b></p>`, actions: '' };
    }
    const pair = rounds[at];
    if (!sent) return { board: letters(pair) + dial(sure, 'Your guess') + slider('sure', 'Your guess', { min: 5, max: 95, step: 5, value: Math.round(100 * sure), words: claim(sure) }), hint: `Guess ${at + 1} of ${rounds.length}`, head: 'One problem or two, and how sure are you?', copy: at ? '<p>The next two messages. Set the needle, then send your guess.</p>' : '<p>This time you are the apprentice. The repair team knows whether these two messages have the same cause, and you have to guess.</p><p>Move the needle. The further you go to one side, the surer you are. A wrong guess costs something, and how much depends on how sure you were.</p>', actions: go('send', '', 'Send the guess') };
    const bill = bills.at(-1);
    const right = sure === 0.5 ? null : (sure > 0.5) === pair.onCall;
    const comment = right === null ? 'You had no idea, and that costs 0.69 every time.' : right ? (percentOf(sure) >= 85 ? 'You were sure and you were right. That costs almost nothing.' : 'You were right, but not very sure. So you still pay a little.') : (percentOf(sure) >= 75 ? 'You were sure, and you were wrong. That is the most expensive way to guess.' : 'You were wrong, but careful. That keeps the bill small.');
    return { board: letters(pair) + bars([{ name: 'You', share: bill, words: bill.toFixed(2), tone: 'picked' }, { name: '95% sure and right', share: paid(0.95, true), words: '0.05' }, { name: 'No idea', share: paid(0.5, true), words: '0.69' }, { name: '95% sure and wrong', share: paid(0.05, true), words: '3.00' }], { max: 3 }), hint: `The team says: ${pair.onCall ? 'the same problem' : 'two problems'}`, head: `Your bill is ${bill.toFixed(2)}.`, copy: `${reply({ right: Boolean(right), possible: right === null, say: comment })}<p>${pair.why}</p>`, actions: go('on', '', at < rounds.length - 1 ? 'Next guess' : 'Add up the bills') };
  },
  tell: ({ at, sure, sent, bills }) => (sent ? `The bill is ${bills.at(-1).toFixed(2)}.` : at < rounds.length ? claim(sure) : `On average ${mean(bills).toFixed(2)}.`),
};

const bottom = (w) => (hillLoss(w) < 0.001 ? 'under 0.001' : hillLoss(w).toFixed(2));
const down = (walk) => [...walk, walk.at(-1) - 0.25 * hillSlope(walk.at(-1))];
const regular = [start, step(start, training, 'onCall', 1), train(start, training, 'onCall', 1, 100)];
export const descent = {
  start: () => ({ walk: [1], wrong: false, four: null }),
  act(state, name, value) {
    if (name === 'walk' && value === 'left') return { ...state, wrong: true };
    if (name === 'walk') return { ...state, wrong: false, walk: Array.from({ length: Number(value) }).reduce(down, state.walk) };
    if (name === 'four') return { ...state, four: Number(value) };
    return state;
  },
  draw({ walk, wrong, four }) {
    const w = walk.at(-1);
    const flat = walk.length > 5;
    if (four !== null) {
      const now = regular[four];
      const board = weights([{ values: now }], names, four === 1 ? 3 : 2) + stats(['Steps', [0, 1, 100][four]], ['Average loss', meanLoss(now, training, 'onCall').toFixed(2)]);
      if (four === 0) return { board, hint: 'Back in the shop', head: 'All the weights at once.', copy: 'These are the four weights from lesson 8, all at zero. Each has its own slope, worked out from the eight pairs.', actions: go('four', 1, 'Take one step') };
      if (four === 1) return { board, hint: 'One step', head: 'All of them have moved.', copy: 'The weight of the cause went up, the others went down. The average loss fell from 0.69 to 0.64.', actions: go('four', 2, 'Go on to step 100') };
      return { board, hint: 'Done', done: true, head: 'The average fell to 0.07.', copy: 'Now the cause counts most. Nobody told the program that. It only followed the slopes.', actions: '' };
    }
    const board = hill(walk, { clear: flat }) + stats(['Weight', short(w, 3)], ['Loss', bottom(w)], ['Slope', short(hillSlope(w), 3)]);
    if (walk.length === 1) return { board, hint: 'Feel the slope', head: 'Which way goes down?', copy: wrong ? reply({ right: false, say: 'That way goes up, and the loss would grow. Try the other one.' }) : 'The flag stands at your weight. Fog hides the valley, but the blue line shows how the ground tilts here.', actions: choices('walk', [['left', '← Lower weight'], ['1', 'Higher weight →']]) };
    if (walk.length < 4) return { board, hint: `Step ${walk.length - 1}`, head: `The loss fell from ${hillLoss(walk.at(-2)).toFixed(2)} to ${hillLoss(w).toFixed(2)}.`, copy: 'The ground is flatter here, so the same rule now takes a shorter step.', actions: go('walk', 1, 'Take another step') };
    if (!flat) return { board, hint: `Step ${walk.length - 1}`, head: 'You are getting close.', copy: 'It is almost flat. Take five more steps with the same rule.', actions: go('walk', 5, 'Take five more steps') };
    return { board, hint: 'Near the bottom', head: 'The slope is almost zero.', copy: 'The fog is gone, and there is the valley. This hill had one weight. Our neuron has four.', actions: go('four', 0, 'Try it with four weights') };
  },
  tell: ({ walk, wrong, four }) => (four !== null ? `Average loss ${meanLoss(regular[four], training, 'onCall').toFixed(2)}.` : wrong ? 'That way goes up.' : `Weight ${short(walk.at(-1), 3)}, loss ${bottom(walk.at(-1))}, slope ${short(hillSlope(walk.at(-1)), 3)}.`),
};

const boots = { small: ['Small, 0.05', 0.05, '#356ACA', ''], regular: ['Regular, 1', 1, '#11634F', '14 9'], large: ['Large, 10', 10, '#EE6A3F', '3 9'] };
const walks = Object.fromEntries(Object.entries(boots).map(([key, [, size]]) => [key, Array.from({ length: 100 }).reduce((all) => [...all, step(all.at(-1), training, 'onCall', size)], [start]).map((w) => meanLoss(w, training, 'onCall'))]));
const said = {
  small: 'After five steps the loss is 0.67. It goes down, and very slowly.',
  regular: 'After five steps it is 0.50. Every step helps.',
  large: 'It goes down, then up to 1.19, then down to 0.14. These steps jump across the valley.',
};
export const stride = {
  start: () => ({ seen: [], long: false }),
  act(state, name, value) {
    if (name === 'walk') return { ...state, seen: [...state.seen.filter((x) => x !== value), value] };
    if (name === 'long') return { ...state, long: true };
    return state;
  },
  draw({ seen, long }) {
    const steps = long ? 100 : 5;
    const run = seen.map((key) => ({ name: boots[key][0], values: walks[key], fill: boots[key][2], dash: boots[key][3] }));
    const board = lines(run, { steps, max: 1.6, aria: run.map((r) => `${r.name}: loss ${r.values[steps].toFixed(2)} after ${steps} steps`).join('. ') || 'No walk yet. Every walk starts at a loss of 0.69.' }) + (seen.length ? stats(...seen.map((key) => [boots[key][0], walks[key][steps].toFixed(2)])) : quiet('All three walks start at the same place, with a loss of 0.69.'));
    const left = Object.keys(boots).filter((key) => !seen.includes(key));
    if (left.length) return { board, hint: `${seen.length} of 3 walks`, head: seen.length ? boots[seen.at(-1)][0] : 'Choose your boots.', copy: seen.length ? said[seen.at(-1)] : 'Each step is the slope times this number. Take five steps with each size, and compare.', actions: choices('walk', left.map((key) => [key, `${boots[key][0]} times the slope`])) };
    if (!long) return { board, hint: 'Three walks', head: 'Who will be ahead after a hundred steps?', copy: `${said[seen.at(-1)]} Take a guess before you look.`, actions: go('long', '', 'Go on to step 100') };
    return { board, hint: 'Done', done: true, head: 'Here the large steps were lucky.', copy: 'The small ones are still on their way. The large ones fell into the valley after some wild jumps. With a larger network such a jump can ruin everything it has learned.', actions: '' };
  },
  tell: ({ seen, long }) => (long ? 'All three walks to step 100.' : seen.length ? said[seen.at(-1)] : ''),
};

const pairings = { plus: [[1, 1, -0.5], 'If either column says yes'], minus: [[1, -2, -0.5], 'If “At least one?” says yes and “Both?” says no'], turn: [[-1, 1, -0.5], 'If “Both?” says yes and “At least one?” says no'] };
const inner = [[1, 1, -0.5], [1, 1, -1.5]];
const till = ['no voucher, no card', 'a voucher', 'a loyalty card', 'both'];
const teach = (w, best, wrong) => {
  if (best > 2) return { head: 'Three of four is the most.', copy: '<p>One neuron can’t learn this rule. A voucher alone has to end above zero, and so does a card alone. But whoever has both gets both weights, and ends up even higher. There the answer should be no.</p><p>Adding can’t do that. We need something in between.</p>' };
  const rule = '<p>The column “Should be” is the rule: a voucher or a card gives a discount, but not both. The neuron adds up the weights of what the customer has, and the starting lean. Above zero it says yes.</p>';
  if (!w.some(Boolean)) return { head: 'Make “a voucher” say yes.', copy: `${rule}<p>Press + beside “Voucher”, and watch the first and the last column.</p>` };
  return { head: 'Now look at the rows with a ✗.', copy: `${rule}<p>Still wrong: ${wrong.join(', ')}. When you repair one of them, look at what happens to the others.</p>` };
};
export const layer = {
  start: () => ({ w: [0, 0, 0], two: false, last: null, best: 0 }),
  act(state, name, value, which) {
    if (name === 'set') { const w = set(state.w, which, value); return { ...state, w, best: Math.max(state.best, customers.filter((c) => says(w, [c.voucher, c.card]) === c.discount).length) }; }
    if (name === 'two') return { ...state, two: true };
    if (name === 'last') return { ...state, last: value };
    return state;
  },
  draw({ w, two, last, best }) {
    const answer = (c) => (two ? last && twoLayers(...inner, pairings[last][0], [c.voucher, c.card]) : says(w, [c.voucher, c.card]));
    const right = customers.filter((c) => answer(c) === c.discount).length;
    const yes = (x) => (x ? 'yes' : 'no');
    const table = `<table class="figures"><thead><tr><th>Customer with</th><th>Should be</th>${two ? '<th>At least one?</th><th>Both?</th><th>Answer</th>' : '<th>Sum</th><th>Neuron says</th>'}</tr></thead><tbody>${customers.map((c, i) => `<tr class="${two && !last ? '' : answer(c) === c.discount ? 'good' : 'bad'}"><th>${till[i]}</th><td>${yes(c.discount)}</td>${two ? inner.map((n) => `<td>${yes(says(n, [c.voucher, c.card]))}</td>`).join('') : `<td>${short(w[0] * c.voucher + w[1] * c.card + w[2])}</td>`}<td>${two && !last ? '?' : `${yes(answer(c))} ${answer(c) === c.discount ? '✓' : '✗'}`}</td></tr>`).join('')}</tbody></table>`;
    if (!two) return { board: table + sliders(w, 3, { labels: ['Voucher', 'Loyalty card', 'Starting lean'], sides: ['“yes”', '“no”'] }), hint: `${right} of 4 right`, ...teach(w, best, customers.flatMap((c, i) => (answer(c) === c.discount ? [] : [till[i]]))), actions: best > 2 ? go('two', '', 'Add two neurons in between') : choice('two', '', 'Show how two helpers solve it') };
    if (right < 4 || !last) return { board: table, hint: 'Two new neurons in between', head: 'When should the till give a discount?', copy: last ? reply({ right: false, say: `${right} of 4. Look at the row where both answers are yes. There the result has to be no.` }) : 'Both new neurons only add: one for a voucher, and one for a card. The first says yes when the sum is above 0, so it finds “at least one”. The second says yes above 1, so it finds “both”. The last neuron sees only these two answers.', actions: choices('last', Object.entries(pairings).map(([key, [, words]]) => [key, words])) };
    return { board: table, hint: 'Done', done: true, head: 'Every customer is right.', copy: '“At least one, but not both.” The last neuron can say this, because the two in the middle prepared it.', actions: '' };
  },
  tell({ w, two, last }) { const n = customers.filter((c) => (two ? last && twoLayers(...inner, pairings[last][0], [c.voucher, c.card]) : says(w, [c.voucher, c.card])) === c.discount).length; return two && !last ? 'Two new neurons.' : `${n} of 4 right.`; },
};

const why = [
  ['The guess is 3, and 5 was right. The loss here is the distance times itself, 2 × 2 = 4. That is a simpler bill than the one in lesson 9. What would a slightly larger guess do to it?', 'We raised the guess by 0.01, from 3 to 3.01. The loss fell from 4 to 3.9601. That is 0.0399 less, about four times the 0.01 that we added. We write this as −4, and the minus says that the loss falls when the guess rises.'],
  ['The middle sends a 6 through this weight. How much does that amplify a small change?', 'We raised this weight by 0.01, and the guess rose by 0.06. That is six times as much, because a 6 comes in here. And for the guess you have just found −4. Take it back through the 6: −4 × 6 = −24.'],
  ['The middle number reaches the guess through the second weight, 0.5. How much of a change arrives?', 'We raised the middle number by 0.01, and the guess rose by only 0.005. Half of it arrives. Take the −4 back through the 0.5: −4 × 0.5 = −2.'],
  ['This weight gets the clue, 2. Follow its effect through the middle number.', 'We raised this weight by 0.01, and the middle number rose by 0.02, because the clue is 2. For the middle number you have just found −2. Take it back through the 2: −2 × 2 = −4.'],
];
const tests = [[3.01, 3.01], [0.51, 3.06], [6.01, 3.005], [3.01, 3.01]]; // the number a little larger, and the guess that comes out
const probe = (at) => `With ${short(tests[at][0])} instead of ${short(slopes[at][1])}, the guess would be ${short(tests[at][1], 3)} and the loss ${short((5 - tests[at][1]) ** 2, 6)}.`;
export const blame = {
  start: () => ({ forward: 0, wrong: false, at: 0, test: false }),
  act(state, name, value) {
    if (name === 'forward') return ['6', '3'][state.forward] === value ? { ...state, forward: state.forward + 1, wrong: false } : { ...state, wrong: true };
    if (name === 'test') return { ...state, test: true };
    if (name === 'on') return { ...state, at: state.at + 1, test: false };
    return state;
  },
  draw({ forward, wrong, at, test }) {
    const after = at === 5;
    const board = chain({ forward, at: forward < 2 ? -1 : at, shown: forward < 2 ? 0 : at + (test ? 1 : 0), after }) + stats(['Guess', after ? '4.50' : forward < 2 ? '?' : '3'], ['Right answer', '5'], ['Loss', after ? '0.25' : forward < 2 ? '?' : '4']);
    if (forward < 2) return { board, hint: 'First go forwards', head: forward ? 'What is 6 times 0.5?' : 'What is 2 times 3?', copy: wrong ? reply({ right: false, say: forward ? 'Half of 6 is less than 6. Try again.' : 'Five is the sum. Here you multiply.' }) : forward ? 'The middle number goes through the second weight. The result is the guess.' : 'The clue goes through the first weight. The result is the middle number.', actions: choices('forward', forward ? [['3', '3'], ['12', '12']] : [['5', '5'], ['6', '6']]) };
    if (at < 4) {
      const [name, base, slope] = slopes[at];
      const [to] = tests[at];
      return test
        ? { board, hint: `Place ${at + 1} of 4`, head: `The slope is ${short(slope)}.`, copy: `<p>${why[at][1]}</p>${quiet(at ? `${probe(at)} We put the ${short(base)} back.` : 'We put the 3 back. With a smaller change than 0.01 you get even closer to exactly four.')}`, actions: go('on', '', at === 3 ? 'Look at both weights' : `On to the ${slopes[at + 1][0]}`) }
        : { board, hint: `Place ${at + 1} of 4`, head: `How much is the ${name} to blame?`, copy: why[at][0], actions: go('test', '', `Try ${short(to)} for the ${name}`) };
    }
    if (at === 4) return { board, hint: 'All slopes are known', head: 'Now both weights move.', copy: 'Both slopes are below zero, so both weights should go up. We move each one against its slope, by a hundredth of it. −4 gives a rise of 0.04, and −24 a rise of 0.24.', actions: go('on', '', 'Take the step') };
    return { board, hint: 'Done', done: true, head: 'The guess is much better.', copy: 'The weights went from 3 and 0.5 to 3.04 and 0.74. The guess is now 4.50 instead of 3, and the loss fell from 4 to 0.25.', actions: '' };
  },
  tell: ({ forward, wrong, at, test }) => (wrong ? 'Not quite. Try again.' : at === 5 ? 'Both weights changed. Guess 4.50. Loss 0.25.' : test ? `The ${slopes[at][0]}. Slope ${short(slopes[at][2])}. ${probe(at)} The ${short(slopes[at][1])} is back.` : forward === 1 ? 'The middle number is 6. Now multiply it by 0.5.' : forward === 2 && at === 0 ? 'The guess is 3, the loss is 4.' : ''),
};

const trained = train(start, training, 'onCall', 1, 100);
const drawer = ['Two late codes', 'Code and email', 'The shop won’t open', 'Two refunds', 'Customs, twice', 'Customs and a cup', 'The app closes', 'App and cancelling', 'Two refused cards', 'Address and invoice', 'The frozen page'];
export const exam = {
  start: () => ({ cutoff: null, seen: [] }),
  act: (state, name, value) => (name === 'line' ? { cutoff: Number(value), seen: [...new Set([...state.seen, Number(value)])] } : state),
  draw({ cutoff, seen }) {
    const marks = unseen.map((pair, i) => { const s = score(trained, pair.clues); return { name: drawer[i], score: s, same: pair.onCall, why: pair.why, wrong: cutoff !== null && (s >= cutoff) !== pair.onCall }; });
    if (cutoff === null) return { board: slip('In the drawer', `<ul class="summary">${drawer.map((n) => `<li>${n}</li>`).join('')}</ul>`), hint: 'Eleven new pairs', head: 'Open the drawer.', copy: 'The neuron has never seen these messages, and its weights stay as they are. Every pair with a score of 0.50 or more counts as “same”.', actions: go('line', 0.5, 'Let it sort them') };
    const { missed, wrong } = grade(trained, unseen, 'onCall', cutoff);
    const kinds = [seen.some((c) => grade(trained, unseen, 'onCall', c).missed), seen.some((c) => grade(trained, unseen, 'onCall', c).wrong)];
    const errors = marks.filter((m) => m.wrong);
    const board = examLine(marks, cutoff, `${11 - errors.length} of 11 right with the line at ${cutoff.toFixed(2)}`) + '<ul class="key"><li><i class="round"></i>Team says same</li><li><i class="tilted"></i>Team says different</li><li>White ring: on the wrong side</li></ul>' + stats(['Right', `${11 - errors.length} of 11`], ['Wrongly joined', wrong], ['Missed', missed]);
    const list = errors.map((m) => `<p><b>${m.name}, ${m.score.toFixed(2)}.</b> The team says ${word(m.same).toLowerCase()}. ${m.why}</p>`).join('');
    const options = choices('line', [0.5, 0.58, 0.6, 0.8].filter((c) => c !== cutoff).map((c) => [c, `Line at ${c.toFixed(2)}`]));
    if (kinds.every(Boolean) && seen.length > 1) return { board, hint: 'Done', done: true, head: 'No line gets them all.', copy: `${list}<p>The two refused cards score 0.59 and the frozen page 0.57. Wherever you put the line, at least one of them is on the wrong side, and between them, at 0.58, it is both. Better clues would help here, and no line can.</p>`, actions: options };
    return { board, hint: `Line at ${cutoff.toFixed(2)}`, head: `${11 - errors.length} of 11 are right.`, copy: `${list}<p>Now move the line. Can you find a place without any mistake?</p>`, actions: options };
  },
  tell({ cutoff }) { if (cutoff === null) return ''; const { missed, wrong } = grade(trained, unseen, 'onCall', cutoff); return `Line at ${cutoff.toFixed(2)}. ${wrong} wrongly joined, ${missed} missed.`; },
};

const nicknames = ['Two expired codes', 'Expired, already used', 'The shop update', 'Parcel and invoice', 'Charged twice', 'Late and broken', 'Bank and slow shop', 'Two missed deliveries'];
const teams = { onCall: train(start, training, 'onCall', 1, 300), support: train(start, training, 'support', 1, 300) };
export const lora = {
  start: () => ({ step: 0, last: null }),
  act(state, name, value) {
    if (name === 'say') return { step: 1, last: { right: value === 'different', say: value === 'different' ? 'Yes. Maya and Leo each want a reply.' : 'For the repair, yes. But Maya and Leo are two people, and each wants a reply.' } };
    if (name === 'step') return { step: state.step + 1, last: null };
    return state;
  },
  draw({ step: at, last }) {
    if (at === 0) return { board: letters(training[0]), hint: 'Two expired codes', head: 'What does the customer team say?', copy: 'For the repair team this is the same problem. The customer team counts how many people need a reply.', actions: choices('say', [['same', 'One reply is enough'], ['different', 'Two replies are needed']]) };
    const table = `<table class="figures"><thead><tr><th>Pair</th><th>Repairs</th><th>Customers</th></tr></thead><tbody>${training.map((p, i) => `<tr class="${p.onCall === p.support ? '' : 'lit'}"><th>${nicknames[i]}</th><td>${p.onCall ? 'One repair' : 'Two repairs'}</td><td>${p.support ? 'One reply' : 'Two replies'}</td></tr>`).join('')}</tbody></table>`;
    if (at === 1) return { board: table, hint: 'The same messages', head: 'The teams want different answers.', copy: `${reply(last)}<p>Now the same neuron learns twice from zero, once from each column.</p>`, actions: go('step', '', 'Train for both teams') };
    const both = weights([{ name: 'Repairs', values: teams.onCall, fill: '#96D7C2' }, { name: 'Customers', values: teams.support, fill: '#FFBE48' }], names) + '<ul class="key"><li><i style="background:#96D7C2"></i>Upper bar: repair team</li><li><i style="background:#FFBE48"></i>Lower bar: customer team</li></ul>';
    if (at === 2) return { board: both, hint: 'After 300 steps each', head: 'The same start, different results.', copy: 'For the repair team the cause has the large weight. For the customer team it is the person and the topic. A model with billions of weights is too large to be copied for each team. So its weights stay as they are, and only a small extra path is trained.', actions: go('step', '', 'Show me the large model') };
    return { board: sidePath(), hint: 'Done', done: true, head: 'The large table stays as it is.', copy: 'Only the narrow path learns. In our run it had 1.7% of all the weights. You can keep one small path for each team and swap them.', actions: '' };
  },
  tell: ({ step: at, last }) => last?.say ?? ['', '', 'Both teams are trained.', 'A narrow path beside the large table.'][at],
};

// Pictures for the reading part below an activity.
export const figures = {
  descent: { 3: [basin, 'Two weights, seen from above. Each ring joins places with the same loss. One step changes both weights together.'] },
  backpropagation: { 1: [() => chain({ shown: 4 }), 'Read the top from left to right. Then start under the guess and follow the slopes back. The two green boxes are the weights.'], 5: [() => chain({ after: true }), 'After the step, once more forwards. Both new weights are in place.'] },
};
