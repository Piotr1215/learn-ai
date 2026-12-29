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
// The cause comes first in the neuron lesson: it is there alone at the start, and has to stay under the finger when the others join it.
const order = [2, 0, 1, 3];
// The sum of a neuron, written out for the two pairs.
const sums = (w) => {
  const pairs = [training[0].clues, training[1].clues];
  const total = (clues) => clues.reduce((sum, c, i) => sum + c * w[i], w[3]);
  const row = (name, cells) => `<tr><th scope="row">${name}</th>${cells.map((x) => `<td>${x}</td>`).join('')}</tr>`;
  return `<table class="figures"><thead><tr><th scope="col">Clue × weight</th><th scope="col">Maya and Leo</th><th scope="col">Maya, twice</th></tr></thead><tbody>${order.slice(0, 3).map((i) => row(names[i], pairs.map((c) => `${c[i]} × ${short(w[i])} = ${short(c[i] * w[i])}`))).join('')}${row(names[3], pairs.map(() => short(w[3])))}</tbody><tfoot>${row('Sum', pairs.map((c) => `<b>${short(total(c))}</b>`))}</tfoot></table>`;
};

export const neuron = {
  start: () => ({ at: 0, last: null, w: start, all: false, shown: false }),
  act(state, name, value, which) {
    if (name === 'say') {
      const pair = training[state.at];
      return { ...state, at: state.at + 1, last: { right: (value === 'same') === pair.onCall, say: verdicts[state.at] } };
    }
    if (name === 'set') { const w = set(state.w, which, value); return { ...state, w, all: state.all || w[2] >= 2, shown: false }; }
    if (name === 'show') return { ...state, w: [0, 0, 6, -3], all: true, shown: true };
    return state;
  },
  draw({ at, last, w, all, shown }) {
    if (at < 2) return { board: reply(last) + letters(training[at]), hint: `Pair ${at + 1} of 2`, head: 'One problem or two?', copy: at ? 'This time Maya wrote twice. Do both messages have the same cause?' : 'You are the repair team for a moment. For this team, two messages are one problem when they have the same cause, no matter who wrote them.', actions: choices('say', [['same', 'Same problem'], ['different', 'Different problems']]) };
    const [one, two] = [score(w, training[0].clues), score(w, training[1].clues)];
    const done = one >= 0.8 && two <= 0.2;
    const board = `<div class="dials"><div><h3>Maya and Leo</h3><p class="sub">The team says: same</p>${dial(one, 'Maya and Leo')}</div><div><h3>Maya, twice</h3><p class="sub">The team says: different</p>${dial(two, 'Maya, twice')}</div></div>${sliders(w, 8, { only: all ? order : [2] })}`;
    const help = choice('show', '', 'Show me a setting that works');
    if (done) return { board, hint: 'Done', done, head: 'He decides like the team.', copy: `<p>${shown ? 'Here only the cause counts, and he starts towards “different”. Other settings work too.' : 'You found weights that put both needles on the right side.'} The clues never changed. You changed how much each one counts, and that is all that learning means here.</p>${sums(w)}`, actions: '' };
    if (!all) return { board, hint: 'Now the apprentice', head: 'Make one clue count.', copy: `${reply(last)}<p>We gave each pair three clues between 0 and 1. Maya’s two messages have nearly the same topic, 0.9, and only a little of the same cause, 0.2. The weight says how much a clue counts.</p><p>The first needle should end up at “same” and the second at “different”. Press + beside “Same cause” until its weight is 2, and watch which needle moves more.</p>${sums(w)}`, actions: help };
    return { board, hint: 'All four numbers', head: 'Now pull the second needle back.', copy: `<p>Bring the first needle above 0.80 and the second below 0.20.</p><p>A plus pulls towards “same”, a minus towards “different”, and at 0 a clue is ignored. The starting lean pulls on both pairs, whatever their clues are.</p>${sums(w)}`, actions: help };
  },
  tell: ({ at, last, w }) => (at < 2 ? (last ? `${last.say} The next pair: Maya wrote twice.` : '') : `Maya and Leo ${score(w, training[0].clues).toFixed(2)}. Maya, twice ${score(w, training[1].clues).toFixed(2)}.`),
};

const nicknames = ['Two expired codes', 'Expired, already used', 'The shop update', 'Parcel and invoice', 'Charged twice', 'Late and broken', 'Bank and slow shop', 'Two missed deliveries'];
const only = (i) => start.map((_, k) => (k === i ? 3 : k === 3 ? -1.5 : 0));
const clueNames = ['Only the person', 'Only the topic', 'Only the cause'];
const average = (w) => meanLoss(w, training, 'onCall');
// Two digits are enough, except just above the goal of 0.10, where they would look like it.
const mean2 = (w) => average(w).toFixed(average(w) >= 0.1 && average(w) < 0.105 ? 3 : 2);
// Which slider brings the average down most, and which way.
export const bestTurn = (w) => {
  const now = average(w);
  const turns = w.flatMap((x, i) => [0.5, -0.5].map((by) => ({ i, by, gain: now - average(w.map((y, k) => (k === i ? y + by : y))) })));
  const calm = w[0] === 0 && w[1] === 0; // the cause and the lean are enough, as long as nobody touched the other two
  return turns.filter(({ i, by }) => Math.abs(w[i] + by) <= 10 && (!calm || i > 1)).sort((x, y) => y.gain - x.gain)[0];
};
const bill = (w) => {
  const rows = training.map((pair, i) => ({ name: nicknames[i], same: pair.onCall, score: score(w, pair.clues), loss: cost(w, pair.clues, pair.onCall) }));
  const top = Math.max(...rows.map((r) => r.loss));
  const worst = rows.find((r) => r.loss === top);
  const table = `<table class="figures bill"><thead><tr><th scope="col">Pair</th><th scope="col">Team says</th><th scope="col">Chance of “same”</th><th scope="col">Loss</th></tr></thead><tbody>${rows.map((r) => `<tr class="${r === worst && w.some(Boolean) ? 'lit' : ''}"><th scope="row">${r.name}</th><td>${word(r.same)}</td><td>${r.score.toFixed(2)}</td><td><i style="width:${Math.min(100, 50 * r.loss)}%"></i>${r.loss.toFixed(2)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row" colspan="3">Average loss</th><td><b>${mean2(w)}</b></td></tr></tfoot></table>`;
  return { table, worst };
};
export const loss = {
  start: () => ({ picked: false, last: null, w: start, tried: [], tune: false, shown: false }),
  act(state, name, value, which) {
    if (name === 'pick') return { ...state, picked: true, last: { right: value === 'sure', say: value === 'sure' ? 'Yes. Being wrong and very sure is expensive.' : 'The other one. It was just as wrong, and much more sure of it.' } };
    if (name === 'try') return { ...state, last: null, w: only(Number(value)), tried: [...new Set([...state.tried, Number(value)])] };
    if (name === 'tune') return { ...state, w: only(2), tune: true };
    if (name === 'set') return { ...state, w: set(state.w, which, value), shown: false };
    if (name === 'show') return { ...state, w: [-1, 0, 6.5, -3.5], shown: true };
    return state;
  },
  draw({ picked, last, w, tried, tune, shown }) {
    if (!picked) return { board: letters(training[1]) + `<div class="dials"><div><h3>Guess A</h3>${dial(0.6, 'Guess A')}</div><div><h3>Guess B</h3>${dial(0.95, 'Guess B')}</div></div>`, hint: 'The team says: different', head: 'Which mistake costs more?', copy: 'One code expired, the other was already used. Both guesses lean towards “same”, so both are wrong. Pick the one that should cost more.', actions: choices('pick', [['unsure', 'Guess A, 60% sure of “same”'], ['sure', 'Guess B, 95% sure of “same”']]) };
    const { table, worst } = bill(w);
    if (!tune) {
      const all = tried.length === 3;
      const results = tried.length ? bars([0, 1, 2].filter((i) => tried.includes(i)).map((i) => ({ name: clueNames[i], share: average(only(i)), words: average(only(i)).toFixed(2), tone: i === 2 ? 'picked' : '' })), { max: 1.2 }) : '';
      const tries = [0, 1, 2].map((i) => choice('try', i, clueNames[i], { on: w[i] !== 0 })).join('');
      if (all) return { board: table, hint: 'The average of each', head: 'The cause makes the bill smallest.', copy: `${results}<p>The repair team looks at causes, so this clue fits its answers best. One number told us that. Nobody had to read the messages again.</p>`, actions: tries + go('tune', '', 'Go on with the cause') };
      return { board: table, hint: `${tried.length} of 3 clues tried`, head: 'Which clue makes the bill smallest?', copy: tried.length ? `<p>The marked pair costs most now. He gives “same” a chance of ${worst.score.toFixed(2)}, and the team says ${word(worst.same).toLowerCase()}. Look at the average at the bottom, then try another clue.</p>${results}` : `${reply(last)}<p>Guess A costs 0.92 and guess B 3.00. This cost is called the loss.</p><p>Now eight pairs. No clue counts yet, so he gives “same” a chance of 0.50 every time, and each pair costs the same. Let one clue count at a time and look at the average.</p>`, actions: tries };
    }
    const mean = average(w);
    const done = mean < 0.1;
    const board = table + sliders(w, 10);
    if (done) return { board, hint: 'Done', done, head: `The average is ${mean.toFixed(2)}.`, copy: `<p>${shown ? 'The cause does most of the work in this setting.' : 'You looked at one number and turned the weights until it was small.'} <b>That is what training a model means.</b></p><p>But how can a program know which weight to turn, and which way? That is the next lesson.</p>`, actions: '' };
    const turn = bestTurn(w);
    return { board, hint: 'Goal: average below 0.10', head: 'Now make it even smaller.', copy: `<p>Watch the average at the bottom. A turn can help the whole pile even when a single pair gets more expensive.</p><p>The most expensive pair is “${worst.name}”. The team says ${word(worst.same).toLowerCase()}, and he gives “same” a chance of ${worst.score.toFixed(2)}.</p><p>What helps most at the moment: <b>${names[turn.i]}, ${turn.by > 0 ? 'plus' : 'minus'}</b>. ${turn.i === 3 ? `It pulls every pair towards “${turn.by > 0 ? 'same' : 'different'}”.` : `It pulls the pairs with the ${names[turn.i].toLowerCase()} towards “${turn.by > 0 ? 'same' : 'different'}”.`}</p>`, actions: choice('show', '', 'Show me a setting that works') };
  },
  tell: ({ picked, last, w, tune, tried }) => (picked && (tune || tried.length) ? `Average loss ${mean2(w)}.` : last?.say ?? ''),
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
      if (four === 0) return { board, hint: 'Back in the shop', head: 'All the weights at once.', copy: 'These are the four weights from the last lesson, all at zero. Each has its own slope, worked out from the eight pairs.', actions: go('four', 1, 'Take one step') };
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
