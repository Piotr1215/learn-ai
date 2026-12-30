// Two sequential scaling operations. Work out each physical difference
// independently of the gradient, then test the explanation by reversing them.
import { chain, chainStep } from '../lab.js';
import { choice, go, look, slip } from '../kit.js';
import { number } from '../html.js';

export const net = { clue: 2, first: 3, second: 0.5, target: 5 };
export const reversed = { ...net, first: net.second, second: net.first };
const increment = 0.01;
const name = { first: 'A', second: 'B', same: 'Same effect' };
const path = ['Try a change', 'Trace it back', 'Update the weights', 'Swap the settings'];
const fmt = value => number(value, 2).replace(/\.00$|(?<=\.\d)0$/g, '');
const sizes = n => `${fmt(n)} cm`;
const alternatives = act => `<div class="row">${Object.entries(name).map(([v,n]) => choice(act, v, n)).join('')}</div>`;

export function measure(job, key) {
  const base = chain(job);
  const moved = chain({ ...job, [key]: job[key] + increment });
  return { middle: moved.middle - base.middle, change: moved.guess - base.guess, final: moved.guess };
}

function copiers(job) {
  const { middle, guess } = chain(job);
  const stations = [['Original',job.clue],['A × ' + fmt(job.first),middle],['B × ' + fmt(job.second),guess]];
  return `<ol class="copiers">${stations.map(([title, n]) => `<li><b>${title}</b><span style="--length:${n}"></span>${sizes(n)}</li>`).join('')}</ol>`;
}
function comparison(job) {
  return `<div class="small-change"><b>Change only</b><b>Extra length, magnified</b><b>Result</b>${['first','second'].map(k => {
    const m = measure(job,k);
    return `<span>${name[k]}</span><span class="increments">${'<i></i>'.repeat(Math.round(m.change/increment))}<span>${Math.round(m.change/increment)} ${m.change < 0.02 ? 'unit' : 'units'}</span></span><b>${sizes(m.final)}</b>`;
  }).join('')}</div>`;
}
const current = chain(net);
const corrected = chainStep(net,0.01);
const after = chain(corrected);
function backward() {
  const g = current.sensitivity;
  return `<div class="sensitivity"><p><b>Start at the output.</b> Slope of the loss · <mark>${fmt(g.guess)}</mark></p>
    <p>At B · <mark>${fmt(g.guess)}</mark> × ${current.middle} = <b>${fmt(g.second)}</b></p>
    <p>Back to the middle · <mark>${fmt(g.guess)}</mark> × ${net.second} = <b>${fmt(g.middle)}</b></p>
    <p>At A · ${fmt(g.middle)} × ${net.clue} = <b>${fmt(g.first)}</b></p></div>`;
}
const forward = 'A line goes through A, then B. The dashed mark is the 5 cm target.';
const prompt = 'Test the same tiny increase as before. Which change moves the end of the line further?';

export const blame = {
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'B moves the end six times as far.', invented: true }] },
    { commit: ['why'], reveals: [{ text: 'The chain rule', invented: true }] },
    { commit: ['swap'], reveals: [{ text: 'Now A has the larger effect.', invented: true }] },
  ],
  start: () => ({ at: 0, bet: '', why: '', applied: false, swap: '' }),
  act(s, act, value) {
    if (!value) return s;
    if (s.at === 0 && !s.bet && act === 'bet' && Object.hasOwn(name,value)) return { ...s, bet: value };
    if (s.at === 0 && s.bet && act === 'why' && ['last','size'].includes(value)) return { ...s, at: 1, why: value };
    if (s.at === 1 && act === 'trace') return { ...s, at: 2 };
    if (s.at === 2 && !s.applied && act === 'apply') return { ...s, applied: true };
    if (s.at === 2 && s.applied && act === 'reverse') return { ...s, at: 3 };
    if (s.at === 3 && !s.swap && act === 'swap' && Object.hasOwn(name,value)) return { ...s, swap: value };
    return s;
  },
  draw(s) {
    const base = { path, at:s.at, actions:'', done:false, hint:'Training · a model with two weights' };
    if (!s.bet) return { ...base,
      board: `<p>${forward}</p>` + copiers(net) + '<p>Which setting has more influence on the final length?</p>' + alternatives('bet'),
      head: 'Try the same tiny increase.',
      copy: 'Imagine turning A up by 0.01 and leaving B alone. Then start again and do the opposite. Would the longer line come from changing A or B?',
    };
    if (!s.at) return { ...base,
      goal: 'Both tests started from the original settings. Each unit below is 0.01 cm of extra length.',
      board: look(copiers(net) + comparison(net)) + '<p>Why might B have a bigger effect?</p>'
        + `<div class="row">${choice('why','last','It’s last in the chain')}${choice('why','size','It acts on a longer line')}</div>`,
      hint: `Your prediction · ${name[s.bet]}`,
      head: 'B moves the end six times as far.',
      copy: `The same increase at A added ${sizes(measure(net,'first').change)} at the end. At B it added ${sizes(measure(net,'second').change)}. Pick an explanation to test. We’ll swap the settings to see whether it holds.`,
    };
    if (s.at === 1) return { ...base,
      goal: 'Trace each extra bit of length through the copiers. The first copier’s change has another stage to travel through.',
      board: copiers(net) + look(
        slip('Turn up A', `The original 2 cm gains <b>${sizes(measure(net,'first').middle)}</b> in the middle. B halves that gain to <b>${sizes(measure(net,'first').change)}</b>.`) +
        slip('Turn up B', `B already has ${sizes(current.middle)} to work on. The same turn adds <b>${sizes(measure(net,'second').change)}</b>.`))
        + go('trace','loss','Trace the error backwards'),
      hint: 'The chain rule · multiply effects along a path',
      head: s.why === 'last' ? 'Does the last weight always matter more?' : 'What happens after the longer line?',
      copy: '<p>Each setting affects the line it receives. Any copier after it also scales the change. Multiply those effects to get the final sensitivity.</p><p>Testing each weight separately would take a billion trials for a billion weights. Can we reuse the work at the end of the chain?</p>',
    };
    if (s.at === 2 && !s.applied) return { ...base,
      goal: 'The line is too short. A slightly longer line would reduce the loss. Work back from that single fact.',
      board: look(backward() + `<p>Current settings · A × ${net.first} and B × ${net.second}. Still ${sizes(current.guess)}.</p>`)
        + go('apply','step','Let the optimiser change the weights'),
      hint: 'Backpropagation · no weights changed yet',
      head: 'Use the same slope twice.',
      copy: '<p>We square the distance from 5 cm. At 3 cm the loss has slope −4. The minus sign means a little more length helps.</p><p>Use −4 at B, then reuse it on the way back to A. Those sensitivities form the <b>gradient</b>. No need to test each setting separately.</p>',
    };
    if (s.at === 2) return { ...base,
      goal: 'Backpropagation found the slopes. The optimiser used them to take a step towards 5 cm.',
      board: look(slip('Before the step',copiers(net)) + slip('After the step',copiers(corrected)))
        + go('reverse','test','Swap the original settings'),
      hint: 'Gradient descent · updating both weights',
      head: `The line grew from ${sizes(current.guess)} to about ${sizes(after.guess)}.`,
      copy: `<p>The optimiser raised A by ${fmt(corrected.first-net.first)} and B by ${fmt(corrected.second-net.second)}. The loss fell from ${current.loss} to about ${fmt(after.loss)}.</p><p>But is B always more influential because it’s last? Swap the original settings to find out.</p>`,
    };
    if (!s.swap) return { ...base,
      goal: prompt,
      board: copiers(reversed) + '<p>Same input. Same final length. Which setting has more influence now?</p>' + alternatives('swap'),
      hint: 'A fresh test · A now shrinks and B enlarges',
      head: 'The answer is still 3 cm.',
      copy: 'Has the model’s sensitivity to each weight stayed the same? Pick A, B or the same effect.',
    };
    return { ...base, done:true,
      goal:'Only the settings swapped places. The prediction and the loss stayed the same.',
      board: look(copiers(reversed) + comparison(reversed) + slip('Sensitivity of the loss', `A · <b>${fmt(chain(reversed).sensitivity.first)}</b>   B · <b>${fmt(chain(reversed).sensitivity.second)}</b>`)),
      hint: `You predicted · ${name[s.swap]}`,
      head: 'Now A has the larger effect.',
      copy: `<p>${s.why === 'last' ? 'You suspected the last copier would always matter more. B is still last, yet A now matters more.' : 'The longer line matters, and so does what happens next.'} B now triples a change at A. Its own change acts on just 1 cm.</p><p>For a language model the prediction is about text. The same backward calculation finds how sensitive the loss is to each earlier weight.</p>`,
    };
  },
  tell(s) { const v = this.draw(s); return v.head + ' ' + v.copy.replace(/<[^>]+>/g,' '); },
};
