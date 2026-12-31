// One real weight of the reader's model. Move it on a copy, see the loss of one prediction, read the slope where it started,
// then let one training step move it. Only the training at the end changes the model.
import { withDog } from './animal-practice.js';
import { choice, count, go, look, more, slider } from '../kit.js';
import { REACH, chart } from './slope.js';
import { prediction } from '../model-history.js';
import { wrongness, weightName } from '../model-evidence.js';
import { animalStart, oneWeight } from '../model-animals.js';
import { pct } from '../model-report.js';
import { display } from '../model-path.js';
import { escape } from '../html.js';

const path = ['Try a direction', 'Explore the curve', 'Use the slope'];
const probe = { text: 'The cat is', target: 'purring' };
const NOTCH = 0.25, FAR = REACH / NOTCH, ENOUGH = 2; // the control moves in notches, and two of them show a side
const directions = ['lower', 'higher', 'same'];

// Everything the lesson measures on one model. The copies differ from it in this one weight.
const known = new WeakMap();
function measure(model) {
  if (known.has(model)) return known.get(model);
  const m = animalStart(model), x = oneWeight(m);
  const point = (d) => {
    const say = m.weights.say.slice();
    say[x.index] += d;
    const { word, target } = prediction({ ...m, weights: { ...m.weights, say } }, probe);
    return { d, weight: say[x.index], word, chance: target, loss: wrongness(target) };
  };
  const curve = Array.from({ length: 2 * FAR + 1 }, (_, i) => point((i - FAR) * NOTCH));
  const found = { m, x, curve, now: { ...curve[FAR], slope: x.slope }, best: x.slope < 0 ? 'higher' : x.slope > 0 ? 'lower' : 'same' };
  known.set(model, found);
  return found;
}
const scene = data => measure(data.model);

const written = (m, word) => escape(word === 'i' ? 'I' : display(m, word));
const said = (m, word) => (word === '.' ? 'a full stop' : word === ',' ? 'a comma' : `“${written(m, word)}”`);
const fixed = (v) => (Object.is(Number(v.toFixed(2)), -0) ? 0 : v).toFixed(2).replace('-', '−');
const amount = (n) => (n ? `${Math.abs(n) <= 2 ? 'a little ' : Math.abs(n) >= 8 ? 'much ' : ''}${side(n)}` : 'original');
const side = (d) => (d < 0 ? 'smaller' : 'larger');
function guess(m, p, label, scale = 1) {
  const miss = p.word === probe.target ? '' : ' class="miss"';
  return `<div class="one-weight-guess"><p><span class="sub">${label}</span> The cat is <mark${miss}>${written(m, p.word)}</mark></p>
    <p><span>${scale === 1 && p.chance > 0 && p.chance < 0.05 ? 'Small chance' : 'Chance'} of “purring”</span><span class="chance-bar" role="img" aria-label="${pct(p.chance)}"><i style="width:${(p.chance / scale * 100).toFixed(4)}%"></i></span></p></div>`;
}

// Reuse one scale for both bars. A chance of 0.001 would otherwise be less than a pixel wide.
function comparison(m, now, after) {
  const largest = Math.max(now.chance, after.chance);
  const zoom = largest > 0 && largest < 0.05;
  const scale = zoom ? largest : 1;
  return guess(m, now, 'Before', scale) + guess(m, after, 'After one step', scale)
    + (zoom ? '<p class="sub">Both chances are small. We’ve enlarged both bars by the same amount so you can see the change.</p>' : '');
}

function detail({ m, x, now }, after) {
  return more('Which weight is it?', `<p>${escape(weightName(m, 'say', x.row, x.column))}. It carries one of the model’s signals to the score for “purring”.</p>
    <ul><li>Original weight ${now.weight.toFixed(4)} · loss ${now.loss.toFixed(4)} · chance of “purring” ${pct(now.chance)}</li>${after ? `<li>After training ${after.weight.toFixed(4)} · loss ${after.loss.toFixed(4)} · chance of “purring” ${pct(after.chance)}</li>` : ''}</ul>
    <p>We estimated a slope of ${x.slope.toFixed(4)} from two small tests, 0.05 below and 0.05 above the original. The training step calculates it at the original weight.</p>`);
}

export const descent = withDog({
  usesModel: true,
  puzzle: [
    { commit: ['test'], reveals: [{ text: 'Nothing has been learned yet', invented: true }] },
    { commit: ['choose'], reveals: [{ text: 'Downhill means', invented: true }] },
  ],
  start: () => ({ at: 0, first: '', notch: 0, low: 0, high: 0, choice: '' }),
  bookmark: (s) => ({ choice: s.choice, selected: s.first }),
  resumeRound(id, saved) {
    if (id === 'descent' && directions.includes(saved?.choice)) return { at: 2, first: saved.selected === 'higher' ? 'higher' : 'lower', notch: 0, low: -FAR, high: FAR, choice: saved.choice };
  },
  act(s, action, value, which, data) {
    const to = (notch, rest = {}) => ({ ...s, ...rest, notch, low: Math.min(s.low, notch), high: Math.max(s.high, notch) });
    if (action === 'test' && s.at === 0 && ['lower', 'higher'].includes(value)) return to(value === 'lower' ? -4 : 4, { at: 1, first: value });
    if (action === 'set' && which === 'weight' && s.at === 1) {
      const notch = Math.round(Number(value) / NOTCH);
      return Number.isFinite(notch) && Math.abs(notch) <= FAR && notch !== s.notch ? to(notch) : s;
    }
    if (action === 'step' && value === '2' && s.at === 1 && s.low <= -ENOUGH && s.high >= ENOUGH) return { ...s, at: 2, notch: 0 };
    if (action === 'choose' && s.at === 2 && directions.includes(value) && s.choice !== value && s.choice !== scene(data).best) return { ...s, choice: value };
    return s;
  },
  draw(s, data = {}) {
    const all = scene(data), { m, x, curve, now, best } = all, seen = { low: s.low * NOTCH, high: s.high * NOTCH };
    const mine = data.demo ? 'Example model' : 'Your model', base = { path, at: s.at, actions: '', done: false };
    if (s.at === 0) return { ...base, goal: 'Guess which way to move one weight.',
      board: look(chart(all) + guess(m, now, mine)) + `<div class="row">${choice('test', 'lower', 'Try a smaller weight')}${choice('test', 'higher', 'Try a larger weight')}</div>`,
      hint: `One of ${count(x.total)} weights`, head: 'We want “The cat is purring”.',
      copy: `<p>${mine} ends the line with ${said(m, now.word)}. Which way would you move one weight to make “purring” more likely? Test it on a copy. A lower dot means less loss.</p>` };
    if (s.at === 1) {
      const p = curve[s.notch + FAR], both = s.low <= -ENOUGH && s.high >= ENOUGH, less = p.loss < now.loss;
      const head = !s.notch ? 'Back where it started.' : p.loss === now.loss ? 'The loss stayed the same.' : p.word !== now.word ? `Now it says ${said(m, p.word)}.` : less ? 'Less loss.' : 'More loss.';
      return { ...base, goal: both ? 'Compare both sides. Then go back to the original weight.' : `Drag the control or use the arrow keys. Now try a ${s.low <= -ENOUGH ? 'larger' : 'smaller'} weight too.`,
        board: look(chart(all, { ...seen, at: s.notch * NOTCH }) + slider('weight', 'This weight', { min: -REACH, max: REACH, step: NOTCH, value: s.notch * NOTCH, words: amount(s.notch) }) + guess(m, p, 'The copy')) + (both ? go('step', '2', 'Go back to the original weight') : ''),
        hint: 'A copy · your model stays as it is', head,
        copy: `<p>${s.notch && p.loss !== now.loss ? `With a ${side(s.notch)} weight, “purring” gets ${less ? 'more' : 'less'} chance, so the loss is ${less ? 'lower' : 'higher'}. The weight went from ${fixed(now.weight)} to ${fixed(p.weight)}.` : 'Move it to either side and watch the dot.'}</p><p>Only this weight on the copy has changed. Nothing has been learned yet.</p>` };
    }
    const right = s.choice === best;
    if (!right) return { ...base, goal: 'Use only the short line to choose a direction.',
      board: look(chart(all, { line: true, covered: true })) + `<div class="row">${choice('choose', 'lower', 'Make the weight smaller', { on: s.choice === 'lower' })}${choice('choose', 'higher', 'Make the weight larger', { on: s.choice === 'higher' })}${best === 'same' ? choice('choose', 'same', 'Leave it alone', { on: s.choice === 'same' }) : ''}</div>`,
      hint: 'The curve is covered', head: s.choice ? 'That way the loss goes up.' : 'Do you need the whole curve?',
      copy: s.choice ? '<p>Look at the short line again. Which end is lower?</p>' : '<p>The short line shows the <b>slope</b> where you started. Two tiny changes on either side give a good estimate. Which way is downhill?</p>' };
    const word = { lower: 'smaller', higher: 'larger', same: 'unchanged' }[best];
    if (!data.after) return { ...base, at: 2, done: true, goal: !data.demo ? 'Let one real training step move this weight.' : 'See how the slope gives the direction.',
      board: look(chart(all, { low: -REACH, high: REACH, line: true })) + detail(all),
      hint: 'Nothing is trained yet', head: best === 'same' ? 'A flat line gives no direction.' : `Downhill means a ${word} weight.`,
      why: 'Train your model to make that change. All its other weights stay the same.',
      copy: '<p>The slopes for all the weights together form the <b>gradient</b>. Here the <b>optimiser</b> uses just one slope to move one weight downhill. That’s one <b>training step</b> using <b>gradient descent</b>.</p>' };
    const answer = prediction(data.after, probe), weight = data.after.weights.say[x.index];
    const after = { d: weight - now.weight, weight, word: answer.word, chance: answer.target, loss: wrongness(answer.target) };
    const better = after.loss < now.loss;
    return { ...base, at: 2, done: true, goal: 'Compare the circle where you started with the diamond where you landed.',
      board: look(chart(all, { low: -REACH, high: REACH, after }) + comparison(data.after, now, after)),
      hint: 'Your own model · one training step', head: better ? 'One real step downhill.' : 'This step didn’t lower the loss.',
      copy: `<p>The circle marks the start. The diamond shows where the optimiser moved the weight. ${better ? 'That gave “purring” more chance.' : 'The chance of “purring” didn’t improve.'}${after.word === now.word ? ' The first choice stayed the same.' : ''}</p>
        <p>Testing both directions for all <b>${count(x.total)} weights</b> would take <b>${count(2 * x.total)} predictions</b> for one step.</p>`,
      result: `<div class="training-result" data-round="${data.after.round}">${detail(all, after)}</div>` };
  },
});
