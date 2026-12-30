// Lesson 12. Decide whether an order names one wrapping method.
import { look, slider } from '../kit.js';
import { customers, helpers, says } from '../lab.js';

const path = ['Tune one neuron', 'Add two helpers', 'Test Omar’s order'];
const names = ['No choice', 'Paper', 'Bag', 'Both'];
export const newcomer = { paper: 2, bag: 0, wrap: true };
export const single = ({ paper, bag }, c) => says([paper, bag, 0], [c.paper, c.bag]);
export const network = ({ any, both, cap = 3, line = 1.5 }, c) => says([any, both, -0.5], helpers([Math.min(cap, c.paper), c.bag], line).map(Number));
const right = (rule, list) => list.filter((c) => rule(c) === c.wrap).length;
const short = (x) => String(x).replace('-', '−');
const plus = (a, b) => `${short(a)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;
const verdict = (yes, c) => `<p class="${yes === c.wrap ? 'yes' : 'no'}">${yes ? 'Start' : 'Do not start'} ${yes === c.wrap ? '✓' : '✗'}</p>`;
const answers = (c, line) => { const [any, both] = helpers([c.paper, c.bag], line); return `Any? <b>${any ? 'yes' : 'no'}</b><br>Both? <b>${both ? 'yes' : 'no'}</b>`; };
const tile = (name, body) => `<div class="slip"><h4>${name}</h4>${body}</div>`;
const tiles = (list) => look(`<div class="tills">${list.join('')}</div>`);
const rule = '<p>Start wrapping only if one method is marked. Move a slider to test all four orders.</p>';
const knob = (name, label, value, min = -2, max = 2, step = 1) => slider(name, label, { min, max, step, value, words: short(value) });

export const layer = {
  start: () => ({ at: 0, paper: 1, bag: 1, touched: 0, any: 1, both: 1, cap: 3, line: 1.5 }),
  act(state, name, value, which) {
    const { at } = state;
    if (name === 'stage' && path[value]) return Number(value) === at ? state : { ...state, at: Number(value) };
    if (name !== 'set' || ![['paper', 'bag'], ['any', 'both'], ['cap', 'line']][at].includes(which) || Number(value) === state[which]) return state;
    const touched = at === 0 ? state.touched | (which === 'paper' ? 1 : 2) : state.touched;
    return { ...state, [which]: Number(value), touched };
  },
  draw(state) {
    const { at, paper, bag, touched, any, both, cap, line } = state, job = { path, at, freeSteps: true, actions: '' };
    if (at === 0) {
      const ok = right((c) => single(state, c), customers), wrong = customers.findIndex((c) => single(state, c) !== c.wrap), c = customers[wrong];
      const why = wrong === 3 ? `Paper alone and the bag alone both get above 0. Together they make ${short(paper + bag)}, above 0 again.` : c.wrap ? `${names[wrong]} makes ${short(c.paper ? paper : bag)}. It is not above 0, so Pip does not start.` : '';
      return { ...job, hint: `${ok} of 4 right · invented orders, calculated live`, head: touched === 3 ? 'One order is always wrong.' : 'Can one neuron follow this rule?',
        board: `<div class="wrap-board">` + rule + tiles(customers.map((x, i) => tile(names[i], `<p class="sub">${plus(x.paper * paper, x.bag * bag)} = <b>${short(x.paper * paper + x.bag * bag)}</b></p>${verdict(single(state, x), x)}`))) + knob('paper', 'What a paper choice counts', paper) + knob('bag', 'What a bag choice counts', bag) + `</div>`,
        copy: `<p>With neither choice, no wrapping was requested. With both, Pip must ask. The neuron only decides whether to start. It adds the two numbers and starts above 0. ${why}</p>${touched !== 3 ? '<p>Move each slider and compare the four orders.</p>' : '<p>If paper alone and a bag alone each get above 0, their sum does too. <b>A single neuron can only add.</b> Two helpers can make different clues.</p>'}` };
    }
    if (at === 1) {
      const ok = right((c) => network({ any, both }, c), customers);
      return { ...job, hint: `${ok} of 4 right · invented orders, calculated live`, head: ok === 4 ? 'Now all four are right.' : 'Two helpers look first.',
        board: `<div class="wrap-board">` + rule + tiles(customers.map((c, i) => tile(names[i], `<p class="sub">${answers(c)}</p>${verdict(network({ any, both }, c), c)}`))) + knob('any', 'What a yes to “At least one?” counts', any) + knob('both', 'What a yes to “Both?” counts', both) + `</div>`,
        copy: ok === 4 ? '<p>Pip still only adds. But now he adds the helpers’ answers, and “Both?” can take back what “At least one?” gave.</p><p>That’s why networks have <b>layers</b>. Neurons in between turn the clues into better clues.</p>'
          : '<p>Two helpers see the order first. “At least one?” says yes above 0.5, “Both?” above 1.5. Pip sees their answers and starts wrapping above 0.5.</p><p>Change what each answer counts and compare all four orders.</p>' };
    }
    // Always use the learner's helper weights, including an imperfect setting.
    const rules = { any, both, cap, line }, list = [newcomer, ...customers], ok = right((c) => network(rules, c), list);
    const old = right((c) => network({ any, both }, c), customers);
    const earlier = right((c) => network(rules, c), customers);
    const seen = (c) => ({ ...c, paper: Math.min(cap, c.paper) });
    return { ...job, done: ok === 5, hint: `${ok} of 5 right · invented orders, calculated live`, head: ok === 5 ? 'Omar’s order and the others are right.' : network(rules, newcomer) ? 'Pip can start. Check the other orders.' : 'Omar wants two gifts in paper.',
      board: `<div class="wrap-board wrap-fresh"><p>Omar ordered two gifts, both in paper. No bag. Pip should start wrapping.</p><div class="wrap-current">` + look(tile('Omar · paper twice', `<p class="sub">${answers(seen(newcomer), line)}</p>${verdict(network(rules, newcomer), newcomer)}`) + slider('line', '“Both?” says yes above', { min: 0.5, max: 3.5, step: 0.5, value: line, words: line }) + slider('cap', 'Paper entries passed to the helpers', { min: 1, max: 3, step: 1, value: cap, words: cap === 3 ? 'up to 3' : cap === 1 ? 'at most 1' : 'up to 2' })) + `</div><div class="wrap-others"><p>Earlier orders: <b>${earlier} of 4 right</b>.</p>` + tiles(customers.map((c, i) => tile(names[i], `<p class="sub">${answers(seen(c), line)}</p>${verdict(network(rules, c), c)}`))) + `</div></div>`,
      copy: `<p>These are your helper weights from step 2: ${short(any)} for “At least one?” and ${short(both)} for “Both?”. They got ${old} of the original 4 right. ${old < 4 ? 'You can return to step 2 to change them.' : ''}</p>` + (ok === 5 ? '<p>Two paper entries now count as one paper choice. The helpers can tell it from paper plus a bag. <b>A network knows only what its clues tell it.</b></p>'
        : `<p>The helper adds its inputs. Two paper entries and one paper plus one bag both add to 2. A threshold alone cannot tell them apart. Change what goes in and check all five orders.</p>`) };
  },
  tell(state) { const v = this.draw(state); return `${v.hint}. ${v.head}`; },
};
