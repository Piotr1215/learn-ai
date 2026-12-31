// The forward experiment and the reverse calculation are independent.
// The same physical scale is used for every strip, even after the swap.
import { chain, chainStep } from '../lab.js';
import { choice, go, look, more } from '../kit.js';
import { number } from '../html.js';

export const net = { clue: 2, first: 3, second: 0.5, target: 5 };
export const reversed = { ...net, first: net.second, second: net.first };
const increment = 0.01;
const name = { first: 'Copier A', second: 'Copier B', same: 'Same effect' };
const path = ['Make a longer copy', 'Follow the change', 'Work backwards', 'Swap the weights'];
const fmt = value => number(value, 2).replace(/\.00$|(?<=\.\d)0$/g, '');
const sizes = n => `${fmt(n)} cm`;
const alternatives = act => `<div class="row">${Object.entries(name).map(([v,n]) => choice(act, v, n)).join('')}</div>`;
const current = chain(net);
const corrected = chainStep(net,0.01);
const after = chain(corrected);

export function measure(job, key) {
  const base = chain(job);
  const moved = chain({ ...job, [key]: job[key] + increment });
  return { middle: moved.middle - base.middle, change: moved.guess - base.guess, final: moved.guess };
}

const length = n => (n * 100 / 7).toFixed(3) + '%';
function copiers(job, mode = '') {
  const { middle, guess } = chain(job);
  const steps = [['Original',job.clue],['A',middle],['B',guess]];
  const labels = mode === 'new' ? ['','Grows a bit more','Shrinks less'] :
    job.first > job.second ? ['','Triples','Halves'] : ['','Halves','Triples'];
  const old = [net.clue,current.middle,current.guess];
  return `<figure class="print-run ${mode}" style="--finish:${length(job.target)}">
    ${steps.map(([title,n],i) => `<div class="print-strip" style="--order:${i};--length:${length(n)};--old:${length(old[i])}">
        <div><b>${title}</b> ${labels[i]}</div>
        <div class="print-bed" role="img" aria-label="${sizes(n)}${i === 2 ? ', target ' + sizes(job.target) : ''}">
          <i></i>${i === 2 ? '<span>Target</span>' : ''}${mode === 'new' && i === 2 ? '<small>Before</small>' : ''}
        </div></div>`).join('')}
    </figure>`;
}
const units = n => Math.round(n/increment);
function tip(n) {
  return `<span class="tip-change" role="img" aria-label="Extra length ${sizes(n)}">${'<i></i>'.repeat(units(n))}</span>`;
}
function comparison(job) {
  return `<figure class="tip-glass"><figcaption>Under the magnifier · extra paper at the end</figcaption>${['first','second'].map(k =>
    `<div><b>Nudge ${k === 'first' ? 'A' : 'B'}</b>${tip(measure(job,k).change)}</div>`).join('')}</figure>`;
}
function measurements(job) {
  const a = measure(job,'first'), b = measure(job,'second');
  return more('Read the ruler', `<p>Each test starts with ${sizes(job.clue)}. A multiplies by ${fmt(job.first)} and B by ${fmt(job.second)}. We add ${increment} to just one setting.</p>
    <p>A alone adds ${sizes(a.middle)} in the middle, so the end gains ${sizes(a.change)}. B alone acts on ${sizes(chain(job).middle)} and adds ${sizes(b.change)} at the end.</p>`);
}
function notes(job) {
  const { sensitivity:g, middle, guess } = chain(job);
  return more('See the calculation', `<div class="sensitivity"><p>We square the distance from ${sizes(job.target)}. At ${sizes(guess)} the loss has slope <mark>${fmt(g.guess)}</mark>. A small increase in length reduces the loss.</p>
    <p>At B · <mark>${fmt(g.guess)}</mark> × ${middle} = <b>${fmt(g.second)}</b></p>
    <p>Back to the middle · <mark>${fmt(g.guess)}</mark> × ${job.second} = <b>${fmt(g.middle)}</b></p>
    <p>At A · ${fmt(g.middle)} × ${job.clue} = <b>${fmt(g.first)}</b></p></div>`);
}
const returnOptions = { half:'Half as strong', whole:'Just as strong', double:'Twice as strong' };
function returnPath(sent) {
  const g = current.sensitivity;
  const signal = (label,n) => `<div><b>${label}</b><span style="--signal:${Math.abs(n / g.second)*100}%" aria-hidden="true"></span></div>`;
  return `<div class="return-strip ${sent ? 'sent' : ''}">
      <div class="branch-input">The ribbon ends short</div>
      <div class="branch-join">B</div>
      <div class="branch-local">${signal('Effect at B',g.second)}<span>Acts on a long strip</span></div>
      <div class="branch-up">${sent ? signal('Effect at A',g.first) : '<b>Back to A?</b>'}<span>${sent ? 'B halves any gain here' : 'What gets through B?'}</span></div>
    </div>`;
}
const opinion = (key,right) => key === right ? `Your prediction held for ${name[key]}.` : key === 'same' ? 'You expected a tie.' : `You picked ${name[key]}, which had the smaller effect.`;
export const blame = {
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'B moves the end six times as far.', invented: true }] },
    { commit: ['why'], reveals: [{ text: 'The chain rule', invented: true }] },
    { commit: ['send'], reveals: [{ text: 'One signal does two jobs.', invented: true }] },
    { commit: ['swap'], reveals: [{ text: 'Now A has the larger effect.', invented: true }] },
  ],
  start: () => ({ at: 0, bet: '', why: '', sent: '', applied: false, swap: '' }),
  act(s, act, value) {
    if (!value) return s;
    if (s.at === 0 && !s.bet && act === 'bet' && Object.hasOwn(name,value)) return { ...s, bet: value };
    if (s.at === 0 && s.bet && act === 'why' && ['last','size'].includes(value)) return { ...s, at: 1, why: value };
    if (s.at === 1 && act === 'trace') return { ...s, at: 2 };
    if (s.at === 2 && !s.sent && act === 'send' && Object.hasOwn(returnOptions,value)) return { ...s, sent:value };
    if (s.at === 2 && s.sent && !s.applied && act === 'apply') return { ...s, applied: true };
    if (s.at === 2 && s.applied && act === 'reverse') return { ...s, at: 3 };
    if (s.at === 3 && !s.swap && act === 'swap' && Object.hasOwn(name,value)) return { ...s, swap: value };
    return s;
  },
  draw(s) {
    const base = { path, at:s.at, actions:'', done:false, hint:'Training · a paper model in your browser' };
    if (!s.bet) return { ...base,
      board: copiers(net,'feed') + '<p>Give each setting the same tiny nudge, one at a time. Which makes the final strip grow more?</p>' + alternatives('bet'),
      head: 'The first copy goes through both machines.',
      copy: 'A stretches the original. B shrinks everything A sends it. Look at how much paper each copier starts with. After you choose, we’ll make both copies and compare the tips.',
    };
    if (!s.at) return { ...base,
      goal: 'Both copies started from the same settings. The little striped pieces show only the extra length.',
      board: look(copiers(net) + comparison(net)) + '<p>Why might B have a bigger effect?</p>'
        + `<div class="row">${choice('why','last','It’s last in the chain')}${choice('why','size','It acts on a longer strip')}</div>` + measurements(net),
      head: 'B moves the end six times as far.',
      copy: `${opinion(s.bet,'second')} The same nudge has very different effects. Pick a reason to test. Later you’ll be able to swap the two settings.`,
    };
    if (s.at === 1) return { ...base,
      goal: 'Watch just the extra paper. A tiny change has to survive every copier ahead of it.',
      board: `<div class="tip-glass trace-tips"><div><b>Nudge A</b>${tip(measure(net,'first').middle)}</div>
          <div><b>After B halves it</b>${tip(measure(net,'first').change)}</div>
          <div><b>Nudge B instead</b>${tip(measure(net,'second').change)}</div></div>`
        + '<p>Testing every weight this way would take a separate trial for each. What if we kept the strips and worked back from the target?</p>'
        + go('trace','loss','Turn the strips over and work back') + measurements(net),
      hint: 'The chain rule · follow a change through every step',
      head: s.why === 'last' ? 'You think being last gives B the advantage.' : 'You spotted the longer strip going into B.',
      copy: 'B has a long strip to work on. A starts with a shorter strip, and even the extra bit it makes gets halved by B. Keep that in mind when we change the order.',
    };
    if (s.at === 2 && !s.sent) return { ...base,
      goal: 'A longer ribbon would help. Pass that signal back through B to find out how much a change at A matters.',
      board: returnPath(false) + '<p>Think of the extra paper in the last test. Compared with the signal at the end, what should B pass back to A?</p>'
        + `<div class="row">${Object.entries(returnOptions).map(([key,title]) => choice('send',key,title)).join('')}</div>`,
      hint: 'Backpropagation · both settings are still fixed',
      head: 'B can use the signal twice.',
      copy: 'B uses the signal and its saved strip to work out the effect of turning B. It also has to tell A how much an extra bit in the middle would help at the end.',
    };
    if (s.at === 2 && !s.applied) return { ...base,
      goal: 'Backpropagation has found which setting matters more. Look at the ribbon. It still stops short.',
      board: look(copiers(net) + returnPath(true)) + go('apply','step','Let the optimiser adjust both copiers') + notes(net),
      hint: 'Backpropagation · no weights changed yet',
      head: 'One signal does two jobs.',
      copy: `<p>${s.sent === 'half' ? 'You sent half the signal back. That matches the paper test.' : s.sent === 'whole' ? 'You passed the whole signal back. That would credit A for paper B cuts away.' : 'You doubled the signal. That would make sense if B doubled the extra paper. Here B halves it.'} Each extra bit in the middle helps half as much as an extra bit at the end.</p><p>Making the strip was the <b>forward pass</b>. Sending the signal back is the <b>backward pass</b>. We reused the result at B to reach A. These effects on the loss form the <b>gradient</b>. The optimiser can now use them.</p>`,
    };
    if (s.at === 2) return { ...base,
      goal: 'The dotted mark shows the old length. Both weights changed at once.',
      board: look(copiers(corrected,'new')) + go('reverse','test','Swap the original settings')
        + more('Read the updated settings', `<p>The optimiser raised A by ${fmt(corrected.first-net.first)} and B by ${fmt(corrected.second-net.second)}. The ribbon grew from ${sizes(current.guess)} to about ${sizes(after.guess)}. The loss fell from ${current.loss} to about ${fmt(after.loss)}.</p>`),
      hint: 'Gradient descent · updating the weights',
      head: 'Now the ribbon reaches further.',
      copy: `The optimiser turned B more than A because a small turn there helped more. ${s.why === 'last' ? 'If being last explains it, B should still win when the settings swap.' : 'If the incoming length matters, making B work on a shorter strip could change the winner.'}`,
    };
    if (!s.swap) return { ...base,
      goal: 'Now A shrinks and B enlarges. The finished ribbon is exactly as long as it was at the start.',
      board: copiers(reversed,'feed') + '<p>Which tiny nudge will have more effect now?</p>' + alternatives('swap'),
      hint: 'A fresh test · both settings swapped',
      head: 'The gap is the same.',
      copy: 'Follow an extra bit of paper through B this time. What happens to it on the way out?',
    };
    return { ...base, done:true,
      goal:'The final length stayed the same. The more influential weight switched from B to A.',
      board: look(copiers(reversed) + comparison(reversed)) + notes(reversed) + measurements(reversed),
      hint: 'Backpropagation in a language model',
      head: 'Now A has the larger effect.',
      copy: `<p>${opinion(s.swap,'first')} ${s.why === 'last' ? 'B is still last. That alone couldn’t explain the difference.' : 'B now receives a short strip.'} B triples even the tiniest change coming from A.</p><p>A language model saves what happened while predicting a word. It traces one loss signal backwards to find how each weight affects the mistake. Then an optimiser changes the weights.</p>`,
    };
  },
  tell(s) { const v = this.draw(s); return v.head + ' ' + v.copy.replace(/<[^>]+>/g,' '); },
};
