// Part 3. One neuron learns to sort pairs of messages. Lesson 28 trains a rank-one addition with the same examples.
import { training, unseen } from '../data.js';
import { basin, chain, decisionShift, dial, examLine, hill, hillLoss, hillSlope, levers, sidePath, weights } from '../draw.js';
import { escape } from '../html.js';
import { bars, choice, choices, go, look, more, quiet, reply, slider, slip, stats } from '../kit.js';
import { customers, grouping, says, trainFile, twoLayers } from '../lab.js';
import { meanLoss, score, step, train } from '../math.js';

// What the repair team thinks of the first two pairs. Each sentence names its pair, because it stands beside the next one.
const verdicts = ['Maya and Leo had the same problem. Both codes expired.', 'Maya had two different problems. One code expired, and the other was already used.'];
const names = ['Same person', 'Same topic', 'Same cause', 'Starting lean'];
const start = [0, 0, 0, 0];
const short = (x, digits = 2) => String(Number(x.toFixed(digits))).replace('-', '−');
const letters = (pair) => `<div class="pair">${[pair.a, pair.b].map(([who, text]) => slip(who, `<p>${escape(text)}</p>`)).join('')}</div>`;
const word = (same) => (same ? 'Same' : 'Different');
const goals = [{ name: 'Maya and Leo', goal: 'Same', patch: [0.8, 0.99], met: (s) => s >= 0.8 }, { name: 'Maya, twice', goal: 'Different', patch: [0.01, 0.2], met: (s) => s <= 0.2 }];
// What each clue does when it is the only one that counts.
const alone = [
  'Now every two messages from Maya are the same problem for him, and Leo can never have the same one. That is the wrong way round.',
  'Both needles went to “same”. Both pairs are about a code that doesn’t work, so the topic can’t tell them apart.',
  'Good choice. “Same cause” pulls harder for the two expired codes than for the two troubles of Maya.',
];
export const neuron = {
  start: () => ({ at: 0, last: null, clue: null, lean: 0 }),
  act(state, name, value) {
    if (name === 'say') {
      const pair = training[state.at];
      return { ...state, at: state.at + 1, last: { right: (value === 'same') === pair.onCall, say: verdicts[state.at] } };
    }
    if (name === 'clue') return { ...state, clue: Number(value), last: { right: value === '2' || value === 2, say: alone[value] } };
    if (name === 'set') return { ...state, lean: Number(value) };
    return state;
  },
  draw({ at, last, clue, lean }) {
    if (at < 2) return { board: reply(last) + letters(training[at]), hint: `Pair ${at + 1} of 2`, head: 'One problem or two?', copy: at ? 'This time Maya wrote twice. Do both messages have the same cause?' : 'You are the repair team for a moment. For this team, two messages are one problem when they have the same cause, no matter who wrote them.', actions: choices('say', [['same', 'Same problem'], ['different', 'Different problems']]) };
    const w = [0, 1, 2].map((i) => (i === clue ? 6 : 0)).concat(lean);
    const scores = [0, 1].map((i) => score(w, training[i].clues));
    const met = goals.map((g, i) => g.met(scores[i]));
    const both = met.every(Boolean);
    const rows = (clues) => clues.map((c, i) => `<div class="${i === clue ? 'lit' : ''}"><dt>${names[i]}</dt><dd>${c}${i === clue ? ' × 6' : ''}</dd></div>`).join('') + (clue === 2 ? `<div><dt>${names[3]}</dt><dd>${short(lean)}</dd></div><div class="sum"><dt>Sum</dt><dd>${short(clues[2] * 6 + lean)}</dd></div>` : '');
    const sums = (i) => `<dl class="clues">${rows(training[i].clues)}</dl>`;
    const needles = `<div class="dials">${goals.map(({ name, goal, patch }, i) => `<div><h3>${name}</h3><p class="goalpost${met[i] ? ' met' : ''}">Goal: ${goal} ${met[i] ? '✓' : ''}</p>${dial(scores[i], name, { goal: patch })}${clue === 2 ? '' : sums(i)}</div>`).join('')}</div>`;
    const board = clue === 2 ? look(needles + slider('lean', names[3], { min: -8, max: 8, step: 0.5, value: lean, words: short(lean) })) + more('The arithmetic behind the needles', `<div class="dials">${goals.map(({ name }, i) => `<div><h3>${name}</h3>${sums(i)}</div>`).join('')}</div>`) : look(needles);
    if (clue === null) return { board, hint: 'Now the apprentice', head: 'What should he look at?', copy: `${reply(last)}<p>Get him to agree with the repair team. He can’t read, but he gets three clues for each pair, as numbers: 1 is yes, 0 is no, and 0.2 is a little.</p><p>None of them counts yet. Which one should?</p>`, actions: choices('clue', [0, 1, 2].map((i) => [i, names[i]])) };
    if (clue !== 2) return { board, hint: `Only one clue counts: ${names[clue].toLowerCase()}`, head: 'That doesn’t work.', copy: `${reply(last)}<p>Try another clue.</p>`, actions: choices('clue', [0, 1, 2].filter((i) => i !== clue).map((i) => [i, names[i]])) };
    if (!both) return { board, hint: 'One more number', head: met[1] ? 'Leo’s needle has left its patch.' : lean > 0 ? 'Maya’s needle has to go the other way.' : lean < 0 ? 'Maya’s needle isn’t in its patch yet.' : 'Get both needles into their patches.', copy: met[1] ? '<p>That was too far. Go back a little.</p>' : lean > 0 ? '<p>Slide to the left. Leo’s needle is fine where it is.</p>' : `${lean ? '' : reply(last)}<p>Slide left until both needles are inside the white patches.</p>`, actions: '' };
    return { board, hint: 'Done', done: true, head: 'He agrees with the repair team.', copy: '<p>The clues are the same as before. You only changed how much a clue counts, and where he starts.</p><p><b>These numbers are his weights, and changing them is all that learning means.</b> Every model works like this, with many more of them.</p>', actions: '' };
  },
  tell: ({ at, last, clue, lean }) => (at < 2 ? (last ? `${last.say} The next pair: Maya wrote twice.` : '') : [0, 1].map((i) => `${goals[i].name} ${score([0, 1, 2].map((k) => (k === clue ? 6 : 0)).concat(lean), training[i].clues).toFixed(2)}.`).join(' ')),
};

// The visitor is the one who guesses and gets the bill.
const rounds = [training[4], training[7], training[2]];
const paid = (sure, same) => -Math.log(same ? sure : 1 - sure);
const percentOf = (sure) => Math.round(100 * Math.max(sure, 1 - sure));
const claim = (sure) => (sure === 0.5 ? 'I can’t tell' : `${percentOf(sure)}% sure they’re ${sure > 0.5 ? 'the same' : 'different'}`);
const cents = (x) => Math.round(100 * x);
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
export const loss = {
  start: () => ({ at: 0, sure: 0.5, sent: false, bills: [] }), // `bills` holds how sure the visitor was, `sure` is where the needle stands now
  act(state, name, value) {
    if (name === 'set') return { ...state, sure: Number(value) / 100 };
    if (name === 'send') return { ...state, sent: true, bills: [...state.bills, state.sure] };
    if (name === 'on') return { ...state, at: state.at + 1, sure: 0.5, sent: false };
    return state;
  },
  draw({ at, sure, sent, bills }) {
    const costs = bills.map((b, i) => paid(b, rounds[i].onCall));
    if (at === rounds.length) {
      const mine = mean(costs);
      const lazy = paid(0.5, true);
      const worst = costs.indexOf(Math.max(...costs));
      const others = mean(costs.filter((_, i) => i !== worst));
      const better = cents(lazy) - cents(mine);
      const dear = cents(costs[worst]) - cents(others) < 5 ? '<p>Your three guesses cost about the same.</p>' : `<p>Your most expensive guess was the pair with “${escape(rounds[worst].a[1].replace(/\.$/, ''))}”. You were ${claim(bills[worst])}, and that cost ${costs[worst].toFixed(2)}. The other two cost ${others.toFixed(2)} on average.</p>`.replace('You were I can’t tell', 'You said “I can’t tell”');
      return { board: look(`<h3>What a guess cost on average</h3>${bars([{ name: 'You', share: mine, words: mine.toFixed(2), tone: 'picked' }, { name: 'Always “I can’t tell”', share: lazy, words: lazy.toFixed(2) }], { max: 3 })}`), hint: 'Done', done: true, head: better > 0 ? 'You know more than nothing, and it shows.' : better ? 'Saying “I can’t tell” would have been cheaper.' : 'The same as somebody who never commits.', copy: `${dear}<p>The bill is called the loss, and it is all that a model ever hears about its guesses. <b>Training a model means one thing: make this average smaller.</b></p>`, actions: '' };
    }
    const pair = rounds[at];
    const meter = (words) => look(dial(sure, 'Your guess', { bare: true }) + slider('sure', words, { min: 5, max: 95, step: 5, value: Math.round(100 * sure), words: claim(sure) }));
    if (!sent) return { board: letters(pair) + meter('Your guess'), hint: `Guess ${at + 1} of ${rounds.length}`, head: 'One problem or two, and how sure are you?', copy: at ? '<p>The next two messages. A wrong guess costs more, the surer you were.</p>' : '<p>This time you are the apprentice. The repair team knows whether these two messages have the same cause, and you have to guess.</p><p>Move the needle. The further it goes to one side, the surer you are. Every guess costs something, and a wrong one costs more, the surer you were.</p>', actions: sure === 0.5 ? choice('send', '', 'I can’t tell') : go('send', '', 'Send this guess') };
    const mine = bills.at(-1);
    const bill = costs.at(-1);
    const right = mine === 0.5 ? null : (mine > 0.5) === pair.onCall;
    const comment = right === null ? 'You didn’t commit, and that always costs 0.69.' : right ? (percentOf(mine) >= 85 ? 'You were sure and you were right. That costs almost nothing.' : 'You were right, but not very sure. So you still pay a little.') : (percentOf(mine) >= 75 ? 'You were sure, and you were wrong. That is the most expensive way to guess.' : 'You were wrong, but careful. That keeps the bill small.');
    const other = paid(sure, pair.onCall);
    return { board: letters(pair) + look(bars([{ name: 'Your bill', share: bill, words: bill.toFixed(2), tone: 'picked' }, { name: 'What if', share: other, words: other.toFixed(2) }], { max: 3 }) + slider('sure', 'What if', { min: 5, max: 95, step: 5, value: Math.round(100 * sure), words: claim(sure) })), hint: `The team says: ${pair.onCall ? 'the same problem' : 'two problems'}`, head: `Your bill is ${bill.toFixed(2)}.`, copy: `${reply({ right: Boolean(right), possible: right === null, say: comment })}<p>${pair.why}</p><p>Move the slider to see what another guess would have cost.</p>`, actions: go('on', '', at < rounds.length - 1 ? 'Next guess' : 'Add up the bills') };
  },
  tell: ({ at, sure, sent, bills }) => (at === rounds.length ? `On average ${mean(bills.map((b, i) => paid(b, rounds[i].onCall))).toFixed(2)}.` : `${sent ? 'This guess would cost ' + paid(sure, rounds[at].onCall).toFixed(2) + '.' : claim(sure)}`),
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

// Five steps from the left side of the valley. A step is the slope times its size, and whoever leaves the picture is gone.
export const stroll = (size) => {
  const walk = [1];
  while (walk.length < 6) {
    const next = walk.at(-1) - size * hillSlope(walk.at(-1));
    if (Math.abs(next - 4) > 3.99) return { walk: [...walk, next < 4 ? 0 : 8], out: true };
    walk.push(next);
  }
  return { walk, out: false };
};
const landed = ({ walk, out }) => !out && hillLoss(walk.at(-1)) < 0.01;
const times = (n) => ['', 'one step', 'two steps', 'three steps', 'four steps', 'five steps'][n];
export const stride = {
  start: () => ({ size: 0.05, reached: false, out: false }),
  act(state, name, value) {
    if (name !== 'set') return state;
    const size = Number(value);
    const walk = stroll(size);
    return { size, reached: state.reached || landed(walk), out: state.out || walk.out };
  },
  draw({ size, reached, out }) {
    const now = stroll(size);
    const end = now.walk.at(-1);
    const board = look(hill(now.walk, { clear: true, hops: true }) + slider('size', 'Size of his steps', { min: 0.05, max: 1.25, step: 0.05, value: size })) + stats(['Loss at the start', '9'], ['Loss now', now.out ? 'off the chart' : bottom(end)]);
    const needed = now.walk.findIndex((w) => hillLoss(w) < 0.01);
    const [head, copy] = now.out ? ['He jumped out of the valley.', now.walk.length === 2 ? 'The first step was so big that it took him right over the bottom and out on the other side.' : `Every jump landed higher than the one before. After ${times(now.walk.length - 1)} he was gone.`]
      : landed(now) ? [size === 0.5 ? 'One step, and he is there.' : `He is at the bottom after ${times(needed)}.`, size === 0.5 ? 'This size fits this valley exactly. Nobody could have known that beforehand.' : size > 0.5 ? 'He jumps over the bottom each time, but every jump is shorter than the last.' : 'The steps get shorter by themselves, because the ground gets flatter.']
        : size < 0.25 ? ['He is still on his way.', `These steps are safe, but at this pace he needs about ${Math.ceil(Math.log(0.1 / 3) / Math.log(1 - 2 * size))} of them.`]
          : size === 1 ? ['He jumps from one side to the other.', 'Each jump lands exactly as high as the last one. He could do this all night.'] : ['He keeps jumping across the valley.', 'Each jump lands only a little lower on the other side.'];
    if (reached && out) return { board, hint: 'Done', done: true, head, copy: `<p>${copy}</p><p><b>The valley and the rule stayed the same. Only the size of the steps decided whether he arrived.</b> On a real hill nobody can see the bottom, so people have to try a few sizes, as you did.</p>`, actions: '' };
    const goal = !reached ? 'Bring him to the bottom within five steps.' : 'Now make the steps bigger, until something goes wrong.';
    return { board, hint: `Goal: ${reached ? 'find a size that is too big' : 'the bottom, in five steps'}`, head, copy: `<p>${copy}</p><p>${goal}</p>`, actions: '' };
  },
  tell: ({ size }) => { const now = stroll(size); return now.out ? 'He jumped out of the valley.' : `Loss ${bottom(now.walk.at(-1))} after five steps.`; },
};

const pairings = { plus: [[1, 1, -0.5], 'If either helper says yes'], minus: [[1, -2, -0.5], 'If “At least one?” says yes and “Both?” says no'], turn: [[-1, 1, -0.5], 'If “Both?” says yes and “At least one?” says no'] };
const inner = [[1, 1, -0.5], [1, 1, -1.5]];
const till = ['no voucher, no card', 'a voucher', 'a loyalty card', 'both'];
const yesNo = (x) => (x ? 'yes' : 'no');
// A voucher counts 1 for the single neuron, and it starts at 0. Only the card can be set.
const single = (card, c) => says([1, card, 0], [c.voucher, c.card]);
const helped = (last, c) => twoLayers(...inner, pairings[last][0], [c.voucher, c.card]);
export const layer = {
  start: () => ({ card: -1, fixed: false, two: false, last: null }),
  act(state, name, value) {
    if (name === 'set') return { ...state, card: Number(value), fixed: state.fixed || Number(value) > 0 };
    if (name === 'two') return { ...state, two: true };
    if (name === 'last') return { ...state, last: value };
    return state;
  },
  draw({ card, fixed, two, last }) {
    const answer = (c) => (two ? last && helped(last, c) : single(card, c));
    const right = customers.filter((c) => answer(c) === c.discount).length;
    const verdict = (c) => (two && !last ? '<p>?</p>' : `<p class="${answer(c) === c.discount ? 'yes' : 'no'}">${answer(c) ? 'Gets a discount' : 'Gets no discount'} ${answer(c) === c.discount ? '✓' : `✗, but ${c.discount ? 'should' : 'shouldn’t'}`}</p>`);
    const working = (c) => (two ? `At least one? <b>${yesNo(says(inner[0], [c.voucher, c.card]))}</b><br>Both? <b>${yesNo(says(inner[1], [c.voucher, c.card]))}</b>` : `${short(c.voucher)} ${c.card * card < 0 ? '−' : '+'} ${short(Math.abs(c.card * card))} = <b>${short(c.voucher + c.card * card)}</b>`);
    const board = look(`<div class="tills">${customers.map((c, i) => `<div class="slip"><h4>${till[i][0].toUpperCase() + till[i].slice(1)}</h4><p class="sub">${working(c)}</p>${verdict(c)}</div>`).join('')}</div>` + (two ? '' : slider('card', 'What a loyalty card counts', { min: -1, max: 2, step: 0.5, value: card, words: short(card) })));
    const hint = two && !last ? 'Two helpers' : `${right} of 4 right`;
    if (!two) return fixed
      ? { board, hint, head: card > 0 ? 'Now the card is right, and “both” is wrong.' : 'And now the card is wrong again.', copy: '<p>When a voucher alone is enough, and a card alone is enough, both together are more than enough. There is no number that gets all four right.</p><p>The neuron can only add. It needs somebody who looks at the customer first.</p>', actions: go('two', '', 'Give it two helpers') }
      : { board, hint, head: 'Get all four customers right.', copy: '<p>The rule of your shop: a voucher gives a discount, and so does a loyalty card, but not both together.</p><p>The neuron adds up what the customer has, and gives the discount when the sum is above 0. A voucher counts 1. How much should a loyalty card count? Move the slider.</p>', actions: '' };
    const helpers = '<p>The helpers are neurons too, and they only add as well. The first says yes when it sees at least one of the two, the second when it sees both. The last neuron gets nothing but these two answers.</p>';
    if (right < 4 || !last) return { board, hint, head: 'When should the last neuron say yes?', copy: last ? reply({ right: false, say: right < 3 ? 'That turns the rule around. Look at the customers with a ✗.' : 'Nearly. The customer with both still gets a discount.' }) : helpers, actions: choices('last', Object.entries(pairings).filter(([key]) => key !== last).map(([key, [, words]]) => [key, words])) };
    return { board, hint, done: true, head: 'All four are right.', copy: '<p>“At least one, but not both.” The last neuron still only adds. It can do it now, because the two in the middle have turned the clues into better ones.</p><p><b>That is why networks have layers.</b></p>', actions: '' };
  },
  tell: ({ card, two, last }) => `${customers.filter((c) => (two ? last && helped(last, c) : single(card, c)) === c.discount).length} of 4 right.`,
};

const pushes = { first: ['Weight 1', 0.1], second: ['Weight 2', 0.6] };
// The same amount of turning, 0.28, shared out in three ways. Only the last one follows the walk back.
export const splits = { first: ['Most to weight 1', 0.24, 0.04], half: ['Half each', 0.14, 0.14], second: ['Most to weight 2', 0.04, 0.24] };
const turned = (key) => [3 + splits[key][1], 0.5 + splits[key][2]];
export const reaches = (key) => 2 * turned(key)[0] * turned(key)[1];
export const blame = {
  start: () => ({ tried: [], said: null, back: false, shared: [] }),
  act(state, name, value) {
    if (name === 'push') return { ...state, tried: [value] };
    if (name === 'say') return { ...state, said: value, tried: [...state.tried, state.tried[0] === 'first' ? 'second' : 'first'] };
    if (name === 'back') return { ...state, back: true };
    if (name === 'share') return { ...state, shared: [...state.shared.filter((x) => x !== value), value] };
    return state;
  },
  draw({ tried, said, back, shared }) {
    const now = tried.at(-1);
    const tries = tried.length ? `<h3>${back ? 'What you found by trying, 0.1 at a time' : 'How far the guess moves when a weight goes up by 0.1'}</h3>${bars(Object.entries(pushes).filter(([key]) => tried.includes(key)).map(([key, [name, by]]) => ({ name, share: by, words: `${by}`, tone: key === now && !back ? 'picked' : '' })), { max: 0.6 })}` : '';
    const last = shared.at(-1);
    const offer = (list) => choices('share', Object.entries(splits).filter(([key]) => list(key)).map(([key, [name]]) => [key, name]));
    if (last) {
      const done = last === 'second';
      const [, one, two] = splits[last];
      const guess = reaches(last);
      const board = look(chain({ after: turned(last) }) + `<h3>Where the guess gets to, with the same amount of turning</h3>${bars(Object.entries(splits).filter(([key]) => done || shared.includes(key)).map(([key, [name]]) => ({ name, share: reaches(key), words: reaches(key).toFixed(1), tone: key === last ? 'picked' : '' })), { max: 5 })}`);
      if (!done) return { board, hint: `Weight 1 up by ${one}, weight 2 up by ${two}`, head: `The guess only gets to ${guess.toFixed(1)}.`, copy: `<p>${last === 'first' ? 'Most of the turning went to weight 1, where it does little.' : 'Half of the turning went to weight 1, where it does little.'} The walk back had said 1 there, and 6 at weight 2.</p><p>We start at 3 again. Share it out in another way.</p>`, actions: offer((key) => key !== last) };
      return { board, hint: 'Done', done: true, head: 'From 3 to 4.5 in a single step.', copy: '<p>Weight 2 went up by 0.24, and weight 1 by a sixth of that, 0.04. This is the split that the walk back had found, 6 to 1. The others turn the weights just as much and don’t get as far.</p><p><b>The mistake walks back through the network once, and each weight learns how much it has to change. That is backpropagation.</b></p>', actions: '' };
    }
    const board = look(levers({ push: back ? null : now, back })) + tries;
    if (back) return { board, hint: 'One walk back', head: 'Which weight should get more of the correction?', copy: '<p>Begin under the guess and follow the lower row to the left. A change of 1 in the guess counts as 1. Weight 2 multiplies a 6, so a change there counts six times. On the way to weight 1 the effect is halved by the 0.5 and doubled by the clue, which makes 1.</p><p>So one walk shows what both weights do. Now you may turn them up by 0.28 altogether. How do you share it out?</p>', actions: offer(() => true) };
    if (tried.length === 2) return { board, hint: 'The same push for both', head: 'Weight 2 has six times as much to do with it.', copy: `${reply({ right: said === (now === 'second' ? 'further' : 'less'), say: said === (now === 'second' ? 'further' : 'less') ? 'Yes, that is what you expected.' : `No. It moved by ${pushes[now][1]} this time.` })}<p>A 6 arrives at weight 2, so whatever you change there counts six times. Weight 1 only gets the 2, and half of its effect is lost on the way.</p><p>You had to try each weight to find this out. A real model has millions or billions of them. Is there a shorter way?</p>`, actions: go('back', '', 'Walk back from the guess') };
    const buttons = Object.entries(pushes).map(([key, [name]]) => choice('push', key, `Turn ${name.toLowerCase()} up by 0.1`)).join('');
    if (now) return { board, hint: `${pushes[now][0]} went up by 0.1`, head: `The guess moved by ${pushes[now][1]}.`, copy: `<p>For the next try we start at 3 again. If ${now === 'first' ? 'weight 2' : 'weight 1'} gets the same push, how far will the guess move?</p>`, actions: choices('say', [['further', 'Further'], ['same', 'Just as far'], ['less', 'Less far']]) };
    return { board, hint: 'The guess is 3, and 5 was right', head: 'Which weight has more to do with the mistake?', copy: '<p>This is a very small network. A clue comes in on the left, and each weight multiplies what arrives: 2 × 3 is 6, and 6 × 0.5 is 3. That guess is too low.</p><p>So the weights should go up. But which one matters more? Turn one of them up a little, and watch the guess.</p>', actions: buttons };
  },
  tell: ({ tried, back, shared }) => (shared.length ? `The guess is ${reaches(shared.at(-1)).toFixed(1)} now.` : back ? 'The walk back gives 6 for weight 2 and 1 for weight 1.' : tried.length ? `The guess moved by ${pushes[tried.at(-1)][1]}.` : ''),
};

const trained = train(start, training, 'onCall', 1, 100);
// The second apprentice knows the eight pairs by heart. To anything else he answers like the practised pair that shares most words with it.
const wordsOf = (pair) => new Set(`${pair.a[1]} ${pair.b[1]} ${pair.a[0]} ${pair.b[0]}`.toLowerCase().match(/[a-z’]+/g));
export const recall = (pair) => {
  const asked = wordsOf(pair);
  const alike = (other) => { const known = wordsOf(other); const both = [...asked].filter((w) => known.has(w)).length; return both / (asked.size + known.size - both); };
  return training.reduce((best, other) => (alike(other) > alike(best) ? other : best));
};
const learned = (pair) => score(trained, pair.clues) >= 0.5;
const papers = [
  { name: 'Late and broken', pair: training[5] }, { name: 'A parcel at customs', pair: unseen[4], fresh: true }, { name: 'Two expired codes', pair: training[0] },
  { name: 'Two refused cards', pair: unseen[8], fresh: true }, { name: 'The app that closes', pair: unseen[6], fresh: true },
];
export const exam = {
  start: () => ({ asked: [], all: false, hired: null }),
  act(state, name, value) {
    if (name === 'ask') return { ...state, asked: [...state.asked.filter((x) => x !== Number(value)), Number(value)] };
    if (name === 'all') return { ...state, all: true };
    if (name === 'hire') return { ...state, hired: value };
    return state;
  },
  draw({ asked, all, hired }) {
    const byHeart = (p) => recall(p).onCall;
    const ticks = (pairs, rule) => { const right = pairs.map((p) => rule(p) === p.onCall); return `<div class="ticks">${right.map((ok) => `<i class="${ok ? 'good' : 'bad'}">${ok ? '✓' : '✗'}</i>`).join('')}<b>${right.filter(Boolean).length} of ${right.length}</b></div>`; };
    const sheet = (name, pairs) => `<h3>${name}</h3><div class="marks"><span>A</span>${ticks(pairs, learned)}<span>B</span>${ticks(pairs, byHeart)}</div>`;
    const table = sheet('The eight pairs they practised', training) + (all ? sheet('Eleven new pairs', unseen) : '');
    const now = papers[asked.at(-1)];
    const says = (who, same) => slip(who, `<p>${word(same)} problem${same ? '' : 's'}</p><p class="${same === now.pair.onCall ? 'yes' : 'no'}">${same === now.pair.onCall ? '✓ Right' : '✗ Wrong'}</p>`);
    const board = now && !all ? look(`<h3>${now.fresh ? 'New' : 'Practised'}: ${now.name}</h3>${letters(now.pair)}<div class="pair duo">${says('Apprentice A', learned(now.pair))}${says('Apprentice B', byHeart(now.pair))}</div>`) + table : look(table);
    const ask = papers.map((x, i) => [i, `${x.fresh ? 'New' : 'Practised'}: ${x.name}`]).filter(([i]) => i !== asked.at(-1));
    if (all && !hired) return { board, hint: 'All the results', head: 'Which one do you keep for tomorrow’s messages?', copy: '<p>Tomorrow other customers write, and none of these pairs will come back.</p>', actions: choices('hire', [['a', 'Apprentice A'], ['b', 'Apprentice B']]) };
    if (all) return { board, hint: 'Done', done: true, head: hired === 'a' ? 'A will manage tomorrow.' : 'With B, tomorrow will be difficult.', copy: `<p>${hired === 'a' ? 'A got 10 of the 11 new pairs right.' : 'B got only 5 of the 11 new pairs right, and A got 10.'} A is the neuron from the last lessons, and it learned what the pairs have in common.</p><p>B learned the eight answers by heart. To a new pair he gives the answer of the practised pair with the most words in common. Sometimes that fits.</p><p><b>On the exercises both looked perfect. Only new examples show who has learned something.</b></p>`, actions: hired === 'a' ? '' : choice('hire', 'a', 'Take A after all') };
    if (!now) return { board, hint: 'Goal: find out whom to keep', head: 'Both are perfect. Who has understood it?', copy: '<p>Two apprentices have practised the same eight pairs. One of them has only learned the answers by heart. Which pair do you show them?</p>', actions: choices('ask', ask) };
    const caught = asked.some((i) => papers[i].fresh);
    const [a, b] = [learned(now.pair), byHeart(now.pair)].map((x) => x === now.pair.onCall);
    const model = recall(now.pair);
    const how = `B has never seen these messages. The practised pair with the most words in common is “${escape(model.a[1].replace(/\.$/, ''))}” and “${escape(model.b[1].replace(/\.$/, ''))}”, and he repeats its answer.`;
    const [head, copy] = !now.fresh ? ['That tells you nothing.', 'Both have practised this pair, and both know the answer. You can’t see where they have it from.']
      : b && !a ? ['This time B is right, and A isn’t.', `${how} It happens to fit. One question is not enough to judge anybody.`] : ['B is wrong.', how];
    return { board, hint: now.fresh ? 'A new pair' : 'They have practised this one', head, copy: `<p>${copy}</p>`, actions: (caught ? go('all', '', 'Show them all the new pairs') : '') + choices('ask', ask) };
  },
  tell: ({ asked, all }) => { const now = papers[asked.at(-1)]; return all ? 'A gets 10 of 11 new pairs right, B 5 of 11.' : now ? `A is ${learned(now.pair) === now.pair.onCall ? 'right' : 'wrong'}, B is ${recall(now.pair).onCall === now.pair.onCall ? 'right' : 'wrong'}.` : ''; },
};

// The first label comes from the visitor. Do one update on that example
// alone so a different label changes the correction in the other direction.
const practiceFile = (same, step) => {
  const first = trainFile([{ ...training[0], support: same }], 'support', step ? 1 : 0);
  return trainFile(training, 'support', Math.max(0, step - 1), first);
};
const repairs = trainFile(training, 'onCall', 39, trainFile([training[0]], 'onCall', 1));
const fileNames = { bare: 'No add-on', support: 'My add-on', onCall: 'Repairs' };
const separate = (p) => `${(100 * (1 - p)).toFixed(1)}%`;
const resultFor = ({ step, same, path, pair }) => {
  const messages = pair ? unseen[pair - 1] : training[0];
  const file = path === 'onCall' ? repairs : path === 'support' ? practiceFile(same, step) : null;
  const scores = grouping(file, messages.clues);
  const joined = scores.combined >= 0.5;
  const answer = path === 'onCall' ? (joined ? 'One problem' : 'Two problems') : (joined ? 'One group' : 'Two groups');
  return { messages, scores, joined, answer, file };
};

export const lora = {
  start: () => ({ step: 0, same: null, path: 'support', pair: 0, removed: false, restored: false }),
  act(state, name, value) {
    if (name === 'label' && (!state.step || state.same)) return { ...state, step: 1, same: value === 'one' };
    if (name === 'set' && state.same === false && !state.pair) return { ...state, step: Number(value) };
    if (name === 'test' && !state.pair && !resultFor(state).joined) return { ...state, pair: 1 };
    if (name === 'unplug' && state.pair) return { ...state, removed: true, path: 'bare' };
    if (name === 'file' && state.removed && value !== state.path && (state.restored || value === 'support')) return { ...state, path: value, restored: true };
    if (name === 'pair' && state.restored) return { ...state, pair: state.pair === 1 ? 2 : 1 };
    return state;
  },
  draw(state) {
    const { step, same, path, pair, removed, restored } = state;
    const { messages, scores, joined, answer, file } = resultFor(state);
    const first = step === 1 && !pair;
    const train = step && !same && !pair ? slider('steps', 'Training steps', { min: 1, max: 30, step: 1, value: step }) : '';
    const evidence = `${separate(scores.original)}${file && step ? ' → ' + separate(scores.combined) : ''}`;
    const status = slip(!step ? 'Original model' : removed ? fileNames[path] : 'Original model + add-on',
      `<p><b>${answer}.</b> Chance of separating them <b class="keep-pct">${evidence}</b></p>`, 'answer');
    const board = letters(messages) + look(decisionShift(scores, Boolean(file)) + status + train);
    if (!step) return {
      board, hint: 'Customer service', head: 'How should these be filed?',
      copy: '<p>The model files by topic. Both vouchers expired, so it puts the messages together.</p><p>You keep a separate case for each customer. Give this pair a label. The browser will use it for one training step.</p>',
      actions: choices('label', [['one', 'One case'], ['two', 'Two cases']]),
    };
    if (same) return {
      board, hint: 'After one training step', head: 'You made it more sure they belong together.',
      copy: '<p>The model compared its guess with your label, “one case”. It adjusted the extra weights to favour that answer.</p><p>That works for counting problems. For customer files, try the other label from the same start.</p>',
      actions: go('label', 'two', 'Start again with two cases'),
    };
    if (!pair) return {
      board, hint: first ? 'After one training step' : 'Fine-tuning with LoRA',
      head: first ? 'Your label moved the score.' : joined ? 'It still files them together.' : 'Maya and Leo have separate cases.',
      copy: (first ? '<p>You said “two cases”. The model checked its guess against your label and adjusted only the add-on’s weights. The gold arrow shows the correction.</p>' : '<p>The blue arrow is fixed. The gold arrow starts at its tip. The black dot shows their combined result.</p>')
        + (joined ? '<p>Move the slider until the model separates them. Each new step checks eight labelled pairs together and updates the add-on once.</p>' : '<p>Did it just memorise their names? Try a pair it has never seen.</p>'),
      actions: joined ? '' : go('test', '', 'Test on new customers'),
    };
    if (!removed) return {
      board, hint: 'New messages', head: 'It separates Sam and Eva too.',
      copy: '<p>Both have trouble signing in. The original model still groups them by topic. Your add-on shifts the result to separate cases.</p><p>Where did the learning go? Remove the add-on and watch the same pair.</p>',
      actions: go('unplug', '', 'Remove my add-on'),
    };
    if (!restored) return {
      board, hint: 'Original model alone', head: 'Back in the same group.',
      copy: '<p>Only the correction disappeared. The original weights never moved. Can you get the new behaviour back without another training step?</p>',
      actions: go('file', 'support', 'Put my add-on back'),
    };
    const repairsOn = path === 'onCall';
    const why = pair === 1 ? 'One fault delayed both codes, but Sam and Eva have separate customer files.' : 'Sam has one sign-in case. A missing code and a forgotten email address need different fixes.';
    const what = path === 'bare' ? 'The original groups these by topic.' : repairsOn ? 'The repair team trained its add-on to group messages by cause.' : 'Your add-on groups messages by customer and topic.';
    const slots = ['support', 'onCall', 'bare'].map((key) => choice('file', key, fileNames[key], { on: path === key })).join('');
    return {
      board, done: true, hint: 'Same original weights', head: path === 'support' && pair === 1 ? 'Two cases again, without retraining.' : `${answer}.`,
      copy: `<p>${what} ${why}</p><p>Swap add-ons to see how another team sorts the same messages.</p>`,
      actions: slots + choice('pair', '', pair === 1 ? 'Try two messages from Sam' : 'Back to Sam and Eva'),
    };
  },
  tell(state) {
    const { answer, scores } = resultFor(state);
    return `${answer}. Chance of separating the messages, ${separate(scores.combined)}. ${state.step} training steps on your add-on. Original weights unchanged.`;
  },
};

// Pictures for the reading part below an activity.
export const figures = {
  lora: { 1: [() => sidePath('The add-on', '#FFBE48', 'only these tables learn'), 'Both paths get the same input. The small tables learn a correction to add to the original result.'] },
  descent: { 3: [basin, 'Two weights, seen from above. Each ring joins places with the same loss. One step changes both weights together.'] },
  exam: { 6: [() => examLine(unseen.map((pair) => { const s = score(trained, pair.clues); return { score: s, same: pair.onCall, wrong: (s >= 0.58) !== pair.onCall }; }), 0.58, 'Eleven new pairs on a line from Different to Same. Two of them are on the wrong side of the line at 0.58.'), 'The eleven new pairs with the scores of the neuron. Circles belong together, diamonds don’t. The two with a white ring are on the wrong side of this line, and wherever you move it, at least one stays wrong.'] },
  backpropagation: { 1: [() => chain({ shown: 4 }), 'Read the top from left to right. Then start under the guess and follow the slopes back. The two green boxes are the weights.'], 5: [() => chain({ after: [3.04, 0.74] }), 'After the step, once more forwards. Both new weights are in place.'] },
};
