import { training } from '../data.js';
import { link } from '../entries.js';
import { escape, number } from '../html.js';
import { loss, meanLoss, score } from '../math.js';
import { button, group } from '../parts.js';
import { clueNames, dial, invented, notes, scoreText, signed, word } from '../scale.js';
import { settings } from './weight.js';

const team = 'onCall';
const names = ['Both expired', 'Expired or already used'];
const mean = (w) => meanLoss(w, training, team);
const presets = [['Try cause alone', [0, 0, 3, 0]], ['Start lower', [0, 0, 3, -2]], ['Stronger contrast', [0, 0, 6, -3]], ['Clear weights', [0, 0, 0, 0]]];
const cost = (w, i) => loss(w, training[i].clues, training[i][team]);
const examples = [0.3, 0.6, 0.95];

export default {
  start: (latest = {}) => ({ w: settings(latest.weight?.choice ?? 2), was: null, first: null, penalty: false, bench: false, all: false, pair: 1, touched: false, hint: false }),

  act(state, name, value) {
    if (name === 'first') return { ...state, first: Number(value) };
    if (name === 'penalty') return { ...state, penalty: !state.penalty };
    if (name === 'bench') return { ...state, bench: true };
    if (name === 'all') return { ...state, all: !state.all };
    if (name === 'hint') return { ...state, hint: true };
    if (name === 'pair') return { ...state, pair: Number(value) };
    if (name === 'preset') return { ...state, was: state.w, w: presets[value][1], touched: true };
    const [kind, i] = name.split('-');
    if (kind === 'w') return { ...state, was: state.w, touched: true, w: state.w.map((x, n) => (n === Number(i) ? Math.max(-8, Math.min(8, Number(value))) : x)) };
    return state;
  },

  draw({ w, was, first, penalty, bench, all, pair, hint }) {
    const costs = [cost(w, 0), cost(w, 1)];
    const higher = Math.abs(costs[0] - costs[1]) < 1e-9 ? null : costs[0] > costs[1] ? 0 : 1;
    const table = (rows, pick) => `<table class="figures"><thead><tr><th scope="col">Messages</th><th scope="col">Team</th><th scope="col">Score for Same</th><th scope="col">Loss</th></tr></thead><tbody>${rows.map((i) => `<tr${pick === i ? ' class="here"' : ''}><th scope="row">${bench ? `<button type="button" class="plain" data-act="pair" data-value="${i}">${names[i] ?? escape(training[i].b[1])}</button>` : `${names[i]}<br><span class="fine">${escape(training[i].a[1])}<br>${escape(training[i].b[1])}</span>`}</th><td>${word(training[i][team])}</td><td>${scoreText(score(w, training[i].clues))}</td><td>${first === null && !bench ? '?' : number(cost(w, i))}</td></tr>`).join('')}</tbody></table>`;
    const now = mean(w);
    const before = was && mean(was);
    const change = !was ? 'Try to get below 0.10. You can continue at any time.' : now.toFixed(2) === before.toFixed(2) ? 'It looks the same at this precision.' : now < before ? `Down from ${number(before)}.` : `Up from ${number(before)}. Undo or try another weight.`;
    const share = 1 - score(w, training[1].clues);
    if (bench) {
      return {
        lead: `${change}${now < 0.1 ? ' You beat the target on these examples. What about new ones?' : ''}`,
        work: `<div class="slip duo"><div class="copy"><p class="caption">Average loss across the eight examples</p><p class="total" aria-live="off">${number(now)}</p>
            <div class="meter" aria-hidden="true"><i style="width:${Math.min(100, (now / 1.2) * 100)}%"></i><b style="left:${(0.1 / 1.2) * 100}%"></b></div>
            <div class="wide-notes">${notes(training[pair])}</div></div>
          <div>${dial(score(w, training[pair].clues), { was: was ? score(was, training[pair].clues) : undefined })}<p class="fine middle">The team’s label: ${word(training[pair][team])}</p></div></div>
          <div class="bench">${w.map((x, i) => `<div class="knob" role="group" aria-label="${clueNames[i]}"><label for="w${i}">${clueNames[i]}</label><output for="w${i}">${signed(x)}</output>
            <button type="button" data-act="w-${i}" data-value="${x - 1}" aria-label="${clueNames[i]}, one less"${x <= -8 ? ' disabled' : ''}>−</button><input id="w${i}" type="range" min="-8" max="8" step="1" value="${x}" data-act="w-${i}"><button type="button" data-act="w-${i}" data-value="${x + 1}" aria-label="${clueNames[i]}, one more"${x >= 8 ? ' disabled' : ''}>+</button></div>`).join('')}</div>
          <p class="fine">A positive weight pulls toward Same when the clue matches. A negative one pulls toward Different. The starting lean affects every pair.</p>
          <div class="row">${group('Ready settings', presets.map(([name, set], i) => button('preset', i, name, { on: set.join() === w.join() })).join(''))}${button('all', '', all ? 'Hide all eight' : 'See all eight')}${hint ? '' : button('hint', '', 'Give me a hint')}</div>
          ${hint ? '<p class="feedback">Try giving the cause a strong pull and starting on the Different side.</p>' : ''}
          ${all ? `<div class="panel">${table(training.map((_, i) => i), pair)}</div>` : ''}${invented}`,
        foot: `<span class="onward">${link('step', 'Let the model try', 'n', 'main')}</span>`,
      };
    }
    return {
      lead: first === null ? 'The two guesses are out. Which guess would you change first?'
        : higher === null ? 'These cost the same. Both guesses were equally unsure.' : first === higher ? 'That one costs more.' : 'Look at the other one. It gave the team’s answer less chance.',
      work: `<div class="slip">${table([0, 1], first)}
        ${first === null ? '' : `<p class="feedback">A guess pays a bigger penalty when it gives the team’s answer less chance. That penalty is called loss. Lower is better.${higher === 1 ? ` Different got only ${share.toFixed(2)}. That’s why the second guess costs more.` : ''}</p>`}</div>
        <div class="fork">${first === null ? `<div class="tickets">${names.map((x, i) => `<button type="button" class="ticket" data-act="first" data-value="${i}" data-hotkey="${i + 1}"><kbd aria-hidden="true">${i + 1}</kbd><span class="word">${x}</span></button>`).join('')}</div>`
          : `<div class="row">${button('bench', '', 'Try your own settings', { main: true, key: '1' })}${button('penalty', '', penalty ? 'Hide the penalty' : 'See the penalty')}</div>`}
        ${penalty ? `<div class="panel"><table class="figures"><thead><tr><th scope="col">Share for the team’s answer</th><th scope="col">Loss</th></tr></thead><tbody>${examples.map((x) => `<tr><td>${x.toFixed(2)}</td><td>${number(-Math.log(x))}</td></tr>`).join('')}</tbody></table><p>For each halving of that share the penalty grows by about 0.69. This uses the negative natural logarithm. The calculation keeps extra digits.</p></div>` : ''}</div>${invented}`,
      foot: `<span class="onward">${link('step', 'Let the model try', first === null ? undefined : 'n')}</span>`,
    };
  },

  tell: ({ w, first, bench }) => (bench ? `Average loss ${number(mean(w))}. ${clueNames.map((x, i) => `${x} ${signed(w[i])}`).join(', ')}.` : first === null ? '' : `Loss ${number(cost(w, 0))} and ${number(cost(w, 1))}.`),
};
