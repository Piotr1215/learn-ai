import { withTrail } from './trail.js';
// Part 3. One neuron learns to sort pairs of messages.
import { training, unseen } from '../data.js';
import { basin, chain, dial, examLine, hill, hillLoss, hillSlope, levers, sidePath, weights } from '../draw.js';
import { escape } from '../html.js';
import { bars, choice, choices, go, look, more, quiet, reply, slider, slip, stats } from '../kit.js';
import { customers, says, twoLayers } from '../lab.js';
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
  start: () => ({ at: 0, last: null, clue: null, lean: 0, tested: false }),
  act(state, name, value) {
    if (name === 'say') {
      const pair = training[state.at];
      return { ...state, at: state.at + 1, last: { right: (value === 'same') === pair.onCall, say: verdicts[state.at] } };
    }
    if (name === 'clue') return { ...state, clue: Number(value), last: { right: value === '2' || value === 2, say: alone[value] } };
    if (name === 'set') return { ...state, lean: Number(value) };
    if (name === 'test') return { ...state, tested: true };
    return state;
  },
  draw({ at, last, clue, lean, tested = false }) {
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
    if (!both && !tested) return { board, hint: 'One more number', head: met[1] ? 'Leo’s needle has left its patch.' : lean > 0 ? 'Maya’s needle has to go the other way.' : lean < 0 ? 'Maya’s needle isn’t in its patch yet.' : 'Get both needles into their patches.', copy: met[1] ? '<p>That was too far. Go back a little.</p>' : lean > 0 ? '<p>Slide to the left. Leo’s needle is fine where it is.</p>' : `${lean ? '' : reply(last)}<p>Slide left until both needles are inside the white patches.</p>`, actions: '' };
    if (!tested) return { board, hint: 'Both pairs match', head: 'Will it work on other messages?', copy: 'The sorter gives the right answer on both pairs you used to set it up. Try it on two more pairs the repair team has already checked.', actions: go('test', '', 'Sort the new mail') };
    const checks = unseen.slice(2, 4).map((pair) => {
      const chance = score(w, pair.clues);
      const same = chance >= 0.5;
      const right = same === pair.onCall;
      const outcome = same ? 'One problem' : 'Two problems';
      return { right, html: slip(`${pair.a[0]} and ${pair.b[0]}`, `<p>${escape(pair.a[1])} / ${escape(pair.b[1])}</p><p class="${right ? 'yes' : 'no'}">${right ? '✓' : '✗'} ${outcome} · ${(chance * 100).toFixed(0)}% chance of one problem</p>`) };
    });
    const good = checks.every((x) => x.right);
    const cases = checks.map((x) => x.html).join('');
    const adjust = slider('lean', names[3], { min: -4.5, max: -3, step: 0.5, value: lean, words: short(lean) });
    return { board: cases + adjust, hint: 'Two new cases', head: good ? 'Both repairs go to the right place.' : 'The first two worked. One of these doesn’t.', done: good,
      copy: `<p>Eva and Sam met the same outage. Eva’s two refunds need different fixes.</p><p>${good ? 'You changed one number for every case. The first two still work, too.' : 'Try a different starting lean. You can move between the settings that worked on the first two pairs. At 50% or above, the sorter joins two messages.'}</p>`, actions: '' };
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
  start: () => ({ at: 0, sure: 0.5, sent: false, bills: [], reviewed: false }), // `bills` holds how sure the visitor was, `sure` is where the needle stands now
  act(state, name, value) {
    if (name === 'set') return { ...state, sure: Number(value) / 100 };
    if (name === 'send') return { ...state, sent: true, bills: [...state.bills, state.sure] };
    if (name === 'on') {
      const costs = state.bills.map((b, i) => paid(b, rounds[i].onCall));
      const worst = costs.indexOf(Math.max(...costs));
      return { ...state, at: state.at + 1, sure: state.bills.length === rounds.length ? state.bills[worst] : 0.5, sent: false };
    }
    if (name === 'replace') { const costs = state.bills.map((b, i) => paid(b, rounds[i].onCall)); const worst = costs.indexOf(Math.max(...costs)); const bills = [...state.bills]; bills[worst] = state.sure; return { ...state, bills, reviewed: true, original: state.bills }; }
    return state;
  },
  draw({ at, sure, sent, bills, original, reviewed = false }) {
    const costs = bills.map((b, i) => paid(b, rounds[i].onCall));
    if (at === rounds.length && !reviewed) {
      const worst = costs.indexOf(Math.max(...costs));
      const before = costs[worst];
      const after = paid(sure, rounds[worst].onCall);
      const saved = bills[worst];
      return { board: letters(rounds[worst]) + look(bars([{ name: 'Your bill', share: before, words: before.toFixed(2), tone: 'picked' }, { name: 'What if', share: after, words: after.toFixed(2) }], { max: 3 }) + slider('sure', 'Your revised guess', { min: 5, max: 95, step: 5, value: Math.round(sure * 100), words: claim(sure) })), hint: 'Your most expensive guess', head: 'How much did your confidence cost?', copy: `<p>You said “${claim(saved)}”. The repair team found ${rounds[worst].onCall ? 'one problem' : 'two problems'}.</p><p>Change your guess and watch the bill. Can you bring your average down? The other two guesses stay as they were.</p>`, actions: saved === sure ? '' : go('replace', '', 'Recalculate my average') };
    }
    if (at === rounds.length) {
      const mine = mean(costs);
      const old = mean(original.map((b, i) => paid(b, rounds[i].onCall)));
      const lazy = paid(0.5, true);
      const better = cents(old) - cents(mine);
      return { board: look(`<h3>Average loss per guess</h3>${bars([{ name: 'First try', share: old, words: old.toFixed(2) }, { name: 'After your edit', share: mine, words: mine.toFixed(2), tone: 'picked' }, { name: 'Always 50%', share: lazy, words: lazy.toFixed(2) }], { max: 3 })}`), hint: 'Done', done: true, head: better > 0 ? 'One better guess cut the average bill.' : better ? 'The new guess cost more.' : 'The average barely changed.', copy: '<p>A confident mistake costs much more than an uncertain one. Confidence pays off when you’re right.</p><p>That bill is the loss. Training changes the weights to bring the average down.</p>', actions: '' };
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
      const pair = unseen[0];
      const p = score(now, pair.clues);
      const right = (p >= 0.5) === pair.onCall;
      return { board, hint: 'New filing cases', done: true, head: 'The same rule moved all four weights.', copy: letters(pair) + `<p>On this new pair the sorter says <b>${p >= 0.5 ? 'one problem' : 'two problems'}</b>. ${right ? 'The team agrees.' : 'The team disagrees.'} ${escape(pair.why)}</p>`, actions: '' };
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
export const stride = {
  start: () => ({ size: 0.1, saved: null, escaped: null, pick: null }),
  act(state, name, value) {
    if (name === 'set') {
      const size = Number(value);
      return { ...state, size, escaped: state.saved && stroll(size).out ? size : null, pick: null };
    }
    if (name === 'save' && landed(stroll(state.size))) return { ...state, saved: state.size };
    if (name === 'deploy') return { ...state, pick: Number(value) };
    return state;
  },
  draw({ size, saved, escaped, pick }) {
    const run = stroll(pick ?? size);
    const loss = run.out ? 'Out of view' : bottom(run.walk.at(-1));
    const board = hill(run.walk, { clear: true, hops: true }) + (escaped ? stats(['Step size', short(pick ?? size)], ['Final loss', loss]) : slider('size', 'Step size', { min: 0.05, max: 1.25, step: 0.05, value: size, words: short(size) }) + stats(['Loss after five steps', loss]));
    if (escaped) {
      const done = pick === saved;
      return { board, hint: 'Choose a setting', head: done ? 'The parcel made it.' : pick ? 'That sends him out of the valley.' : 'Which setting will you use tomorrow?', copy: `<p>Every trip starts on the same slope. With ${short(saved)} he reaches the bottom in five steps. With ${short(escaped)} each jump takes him farther away.</p>${done ? '<p>That setting is the learning rate. It scales every step.</p>' : ''}`, actions: done ? '' : choices('deploy', [escaped, saved].map(n => [n, 'Use ' + short(n)])), done };
    }
    const ok = landed(run);
    return { board, hint: saved ? 'Test a bigger step' : 'A five-step delivery', head: saved ? 'Can bigger steps make him miss?' : ok ? 'He’s close enough.' : run.out ? 'He jumped right out.' : 'Get him to the bottom.', copy: saved ? `<p>You saved ${short(saved)}. Increase the step size until the next jump takes him out of the valley. Watch what happens each time he crosses the bottom.</p>` : '<p>Move the step size to replay the same five steps. Get the loss below 0.01. If he jumps across the valley, check where he lands.</p>', actions: ok && !saved ? go('save', '', 'Keep this setting') : '' };
  },
  tell: ({ size, pick }) => {
    const { walk, out } = stroll(pick ?? size);
    return out ? 'Outside the valley.' : `Loss after five steps ${bottom(walk.at(-1))}.`;
  },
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
      const error = (guess - 5) ** 2;
      return { board, hint: 'One training step', done: true, head: `The guess went from 3 to ${guess.toFixed(1)}.`, copy: `<p>Your change brought it closest to 5. The walk back showed a ratio of six to one, so you gave weight 2 six times as much of the change.</p>${stats(['Old loss', '4.00'], ['New loss', error.toFixed(2)])}<p>One walk back found both effects. The same calculation works when there are millions of weights.</p>`, actions: '' };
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
  start: () => ({ asked: [], all: false, hired: null, inspected: false }),
  act(state, name, value) {
    if (name === 'ask') return { ...state, asked: [...state.asked.filter((x) => x !== Number(value)), Number(value)] };
    if (name === 'all') return { ...state, all: true };
    if (name === 'hire') return { ...state, hired: value, inspected: null };
    if (name === 'inspect') return { ...state, inspected: value };
    return state;
  },
  draw({ asked, all, hired, inspected = false }) {
    const byHeart = (p) => recall(p).onCall;
    const ticks = (pairs, rule) => { const right = pairs.map((p) => rule(p) === p.onCall); return `<div class="ticks">${right.map((ok) => `<i class="${ok ? 'good' : 'bad'}">${ok ? '✓' : '✗'}</i>`).join('')}<b>${right.filter(Boolean).length} of ${right.length}</b></div>`; };
    const sheet = (name, pairs) => `<h3>${name}</h3><div class="marks"><span>A</span>${ticks(pairs, learned)}<span>B</span>${ticks(pairs, byHeart)}</div>`;
    const table = sheet('The eight pairs they practised', training) + (all ? sheet('Eleven new pairs', unseen) : '');
    const now = papers[asked.at(-1)];
    const says = (who, same) => slip(who, `<p>${word(same)} problem${same ? '' : 's'}</p><p class="${same === now.pair.onCall ? 'yes' : 'no'}">${same === now.pair.onCall ? '✓ Right' : '✗ Wrong'}</p>`);
    const board = now && !all ? look(`<h3>${now.fresh ? 'New' : 'Practised'}: ${now.name}</h3>${letters(now.pair)}<div class="pair duo">${says('Apprentice A', learned(now.pair))}${says('Apprentice B', byHeart(now.pair))}</div>`) + table : look(table);
    const ask = papers.map((x, i) => [i, `${x.fresh ? 'New' : 'Practised'}: ${x.name}`]).filter(([i]) => i !== asked.at(-1));
    if (all && hired) {
      const rule = hired === 'a' ? learned : byHeart;
      const pair = unseen.find((p) => rule(p) !== p.onCall);
      const scores = unseen.filter(p => rule(p) === p.onCall).length;
      const shortName = 'Apprentice ' + hired.toUpperCase();
      const called = rule(pair) ? 'one problem' : 'two problems';
      if (!inspected) return { board: letters(pair) + slip(shortName, `<p>I see ${called}.</p>`), hint: 'Check the first shift', head: 'How would you file these two?', copy: 'You picked ' + shortName + '. Look at the cause of the trouble before you send the work to the repair team.', actions: choices('inspect', [['same', 'One problem'], ['different', 'Two problems']]) };
      const agrees = (inspected === 'same') === pair.onCall;
      const cause = pair.onCall ? 'One problem' : 'Two problems';
      return { board: letters(pair) + slip('Repair team', `<p><b>${cause}.</b> ${escape(pair.why)}</p>`), hint: `${shortName} · ${scores} of 11 new pairs right`, done: true, head: agrees ? 'You caught a mistake.' : 'You and the apprentice made the same call.', copy: `<p>${shortName} saw ${called}. The team traced the cause and found otherwise.</p><p>A used the clues and got 10 right. B copied the answer of the closest practice pair and got 5 right. <b>Both knew all eight practice answers.</b></p>`, actions: hired === 'b' ? choice('hire', 'a', 'Check A’s work instead') : '' };
    }
    if (all && !hired) return { board, hint: 'All the results', head: 'Which one do you keep for tomorrow’s messages?', copy: '<p>Tomorrow other customers write, and none of these pairs will come back.</p>', actions: choices('hire', [['a', 'Apprentice A'], ['b', 'Apprentice B']]) };
    if (!now) return { board, hint: 'Two candidates', head: 'Who can handle new mail?', copy: '<p>One apprentice memorised the eight answers. Choose a pair that might give them away.</p>', actions: choices('ask', ask) };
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

withTrail(neuron, ['Read the repair cases', 'Choose useful clues', 'Set the starting lean', 'Test new messages'], (s) => s.at < 2 ? 0 : s.clue === null ? 1 : s.tested ? 3 : 2);
withTrail(loss, ['Estimate a chance', 'See the bill', 'Revise the costliest guess', 'Recalculate the average'], (s) => s.at < 3 ? (s.sent ? 1 : 0) : s.reviewed ? 3 : 2);
withTrail(descent, ['Feel the slope', 'Walk down the hill', 'Apply the rule to the sorter'], (s) => s.four === null ? (s.walk.length < 2 ? 0 : 1) : 2);
withTrail(stride, ['Deliver in five steps', 'Try longer steps', 'Choose a setting'], (s) => s.escaped ? 2 : s.saved ? 1 : 0);
withTrail(layer, ['Test one neuron', 'Find the failing customer', 'Wire helpers and rerun'], (s) => s.two ? 2 : s.fixed ? 1 : 0);
withTrail(blame, ['Try a weight', 'Compare both', 'Trace the error', 'Correct the guess'], (s) => s.shared.length ? 3 : s.back ? 2 : s.tried.length ? 1 : 0);
withTrail(exam, ['Choose cases', 'Try new mail', 'Hire', 'Check their work'], (s) => s.hired ? 3 : s.all ? 2 : s.asked.some((i) => papers[i].fresh) ? 1 : 0);

export { lora } from './inbox.js';

// Pictures for the reading part below an activity.
export const figures = {
  lora: { 1: [() => sidePath('The add-on', '#FFBE48', 'only these tables learn'), 'Both paths get the same input. The small tables learn a correction to add to the original result.'] },
  descent: { 3: [basin, 'Two weights, seen from above. Each ring joins places with the same loss. One step changes both weights together.'] },
  exam: { 6: [() => examLine(unseen.map((pair) => { const s = score(trained, pair.clues); return { score: s, same: pair.onCall, wrong: (s >= 0.58) !== pair.onCall }; }), 0.58, 'Eleven new pairs on a line from Different to Same. Two of them are on the wrong side of the line at 0.58.'), 'The eleven new pairs with the scores of the neuron. Circles belong together, diamonds don’t. The two with a white ring are on the wrong side of this line, and wherever you move it, at least one stays wrong.'] },
  backpropagation: { 1: [() => chain({ shown: 4 }), 'Read the top from left to right. Then start under the guess and follow the slopes back. The two green boxes are the weights.'], 5: [() => chain({ after: [3.04, 0.74] }), 'After the step, once more forwards. Both new weights are in place.'] },
};
