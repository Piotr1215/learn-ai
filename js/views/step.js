import { training } from '../data.js';
import { link } from '../entries.js';
import { number } from '../html.js';
import { gradient, meanLoss, score, step as train1 } from '../math.js';
import { button, goStep, group, nextStep, steps } from '../parts.js';
import { clueNames, curve, invented, signed } from '../scale.js';

const team = 'onCall';
const zero = [0, 0, 0, 0];
const example = [0, 0, 6, -3];
const mean = (w) => meanLoss(w, training, team);
// Every state from zero on, with steps of size 1. The same start always gives the same run.
const run = Array.from({ length: 100 }).reduce((all) => [...all, train1(all.at(-1), training, team, 1)], [zero]);
const losses = run.map(mean);

const errors = training.map((pair) => 0.5 - (pair[team] ? 1 : 0));
const parts = training.map((pair, i) => errors[i] * pair.clues[2]);
const g = gradient(zero, training, team);

const list = [
  { title: 'Measure each error', body: () => `<p>For each pair compare the score for Same with the team’s label, one for Same and zero for Different. Take the label away from the score. That leaves a signed error.</p>
    <table class="figures"><thead><tr><th scope="col">Pair</th><th scope="col">Score</th><th scope="col">Label</th><th scope="col">Error</th></tr></thead><tbody>${[0, 1].map((i) => `<tr><th scope="row">${['Both expired', 'Expired or already used'][i]}</th><td>0.50</td><td>${training[i][team] ? 1 : 0}</td><td>${signed(errors[i], 2)}</td></tr>`).join('')}</tbody></table>` },
  { title: 'Share it out to the clues', body: () => `<p>Multiply each error by how much the clue matches. For the starting lean, always use one. For the cause, the eight pairs give:</p>
    <p class="sumline">${parts.map((x) => `<b>${signed(x, 2)}</b>`).join(' ')}</p>
    <p>Their average is <b>${number(g[2], 5)}</b>. That average tells us how the loss starts to change as the weight rises. A negative value means a small rise helps.</p>` },
  { title: 'Move the other way', body: () => `<p>Move each weight the other way from its number, scaled by the step size. The step size is 1 here.</p>
    <table class="figures"><tbody>${clueNames.map((x, i) => `<tr${i === 2 ? ' class="here"' : ''}><th scope="row">${x}</th><td>${signed(run[1][i], 5)}</td></tr>`).join('')}</tbody></table>
    <p>All four moves use the same old weights. Then every score is calculated again, and the next step starts.</p>` },
];

export default {
  start: (latest = {}) => ({ hand: latest.loss?.touched ? latest.loss.w : null, guess: null, n: 0, read: false, step: 0, reached: 0 }),

  act(state, name, value) {
    if (name === 'guess') return { ...state, guess: value };
    if (name === 'go') return { ...state, n: Math.max(0, Math.min(100, Number(value))) };
    if (name === 'read') return { ...state, read: !state.read };
    if (name === 'step') return goStep(state, value);
    return state;
  },

  draw(state) {
    const { hand, guess, n, read } = state;
    const human = mean(hand ?? example);
    const model = losses[n];
    const who = hand ? 'By hand' : 'Example by hand';
    const w = run[n];
    const first = [0, 1].map((k) => score(run[k], training[0].clues));
    const verdict = human.toFixed(2) === model.toFixed(2) ? 'The displayed losses match.' : human < model ? `${hand ? 'Your settings' : 'The example'} did better here.` : 'The model got a lower loss here.';
    return {
      lead: n === 0 ? (hand ? 'We’ve kept your result. The model starts with every weight at zero.' : 'Here the model starts with every weight at zero. It will try to lower the average penalty, called loss.')
        : n === 1 ? 'It guessed, measured the loss and nudged the weights. That’s one training step.' : `After ${n} steps the average loss is ${number(model)}.${n === 100 ? ` ${verdict}` : ''}`,
      work: `<div class="slip duo"><div class="copy"><p class="caption">Shop repairs: same cause, one job</p>
          <dl class="answers"><div><dt>${who}</dt><dd>${number(human)}</dd></div><div><dt>Model</dt><dd class="same">${number(model)}</dd></div></dl>
          ${curve(losses.slice(0, n + 1), { length: n <= 10 ? 10 : 100, target: human })}</div>
        <div class="weights">${clueNames.map((x, i) => `<div><span>${x}</span><b>${signed(w[i], 2)}</b><i aria-hidden="true"><u class="${w[i] < 0 ? 'minus' : ''}" style="width:${Math.min(50, (Math.abs(w[i]) / 8) * 50)}%"></u></i></div>`).join('')}
          ${n === 1 ? `<p class="fine">One guess can get worse while the average improves. “Both expired” went from ${first[0].toFixed(3)} to ${first[1].toFixed(3)}.</p>` : ''}</div></div>
        <div class="fork">${n === 0 && guess === null ? `<h2>What should happen to the cause weight?</h2>${group('Cause weight', button('guess', 'up', 'Raise it', { key: '1' }) + button('guess', 'down', 'Lower it', { key: '2' }))}` : ''}
          ${n === 0 && guess ? `<p class="feedback">${guess === 'up' ? 'Across these examples a small rise helps.' : 'Try the other way. A small rise helps across these examples.'} At zero the loss is ${number(mean(zero))}. With only the cause at +1 it is ${number(mean([0, 0, 1, 0]))}, at −1 it is ${number(mean([0, 0, -1, 0]))}.</p>` : ''}
          <div class="row">${n < 100 ? button('go', n + 1, 'Take one step', { main: true, key: guess || n ? '1' : undefined }) + (n < 90 ? button('go', n + 10, 'Run 10 more') : '') + button('go', 100, n ? `Run ${100 - n} more` : 'Run to 100') : button('go', 0, 'Run again', { main: true })}${n ? button('go', n - 1, 'Back one step') : ''}${button('read', '', read ? 'Hide the steps' : 'Read the steps')}</div></div>
        ${read ? `<div class="panel"><table class="figures"><thead><tr><th scope="col">Step</th><th scope="col">Average loss</th></tr></thead><tbody>${losses.slice(0, n + 1).map((x, i) => `<tr><td>${i}</td><td>${number(x, 3)}</td></tr>`).join('')}</tbody></table></div>` : ''}
        ${steps(list, state)}<div class="row">${state.reached ? nextStep(list, state) : button('step', 1, 'Follow one change')}</div>${invented}`,
      foot: `<a class="back" href="#loss" data-keep="mine">Edit by hand</a><span class="onward">${n ? link('team', 'Try the other team') : ''}${link('stride', 'What if the step is too big?', 'n', 'main')}</span>`,
    };
  },

  focus: 'button.main',
  tell: ({ n, guess }) => (n ? `Step ${n}. Average loss ${number(losses[n])}. ${clueNames.map((x, i) => `${x} ${signed(run[n][i], 2)}`).join(', ')}.` : guess ? 'A small rise of the cause weight helps.' : `Average loss ${number(losses[0])}.`),
};
