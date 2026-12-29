// Compare two update rules from the same probe. A constant stride uses
// the sign at each step. Gradient descent also uses the local magnitude.
import { training, unseen } from '../data.js';
import { hill, hillLoss, hillSlope, weights } from '../draw.js';
import { choice, choices, go, look, quiet, slider, slip, stats } from '../kit.js';
import { meanLoss, score, train, gradient } from '../math.js';
import { escape } from '../html.js';

const path = ['Probe a weight', 'Set the rule', 'Watch the steps', 'Train four weights', 'Test'];
const f = (w, digits = 3) => String(+w.toFixed(digits)).replace('-', '−');
const cost = w => hillLoss(w) < .001 ? 'under 0.001' : f(hillLoss(w));
const time = [0,1,2,5,10,20,40,60,80,100];
const initial = [0,0,0,0];
const names = ['Same person', 'Same topic', 'Same cause', 'Starting lean'];
const cases = [unseen[6],unseen[3]];
const runButtons = running => (running ? choice('pause','','Pause') : go('resume','','Resume')) + choice('finish','','Finish the run');
export function walkHill(start, rule, steps) {
  const size = .2 * Math.abs(hillSlope(start));
  const history = [start];
  for (let i=0; i<steps; i++) {
    const w = history.at(-1), slope = hillSlope(w);
    history.push(w - (rule === 'slope' ? .2 * slope : size * Math.sign(slope)));
  }
  return history;
}

function track(start, rule, n) {
  const walk = walkHill(start,rule,n);
  const x = walk.at(-1);
  return {
    x, previous:walk.at(-2),
    picture: hill(walk,{ clear:n===10, hops:n===10 && rule === 'fixed' }) +
      stats(['Weight',f(x)],['Loss',cost(x)],['Local slope',f(hillSlope(x))]),
  };
}

export const descent = {
  start: () => ({ at:0, probe:null, rule:null, n:0, frame:0, running:false, compare:false, test:null }),
  act(s, name, value) {
    if (name === 'direction') return { ...s, probe:value === 'left' ? .5 : 1.5, at:1 };
    if (name === 'route') return { ...s, rule:value, n:1, at:2, running:true, compare:!!s.rule };
    if (name === 'pause' || name === 'resume') return { ...s, running:name === 'resume' };
    if (name === 'tick' || name === 'finish') {
      const field = s.at === 2 ? 'n' : 'frame';
      const last = field === 'frame' ? time.length - 1 : 10;
      const next = name === 'finish' ? last : Math.min(s[field] + 1, last);
      return { ...s, [field]:next, running:next < last };
    }
    if (name === 'apply') return { ...s, at:3, running:false };
    if (name === 'train') return { ...s, frame:1, running:true };
    if (name === 'test') return { ...s, at:4, test:Number(value) };
    return s;
  },
  draw(s) {
    const {at, probe, rule, n, frame, running} = s;
    const job = {path,at};
    if (!at) return {
      ...job, hint:'Find a lower loss', head:'Which change would you try first?',
      board:look(track(1, 'slope', 0).picture),
      copy:'<p>The flag marks a weight of 1. Its height is the loss. The blue line shows the slope here, the only part you can see in the fog.</p><p>Try half a unit in either direction and measure the new loss.</p>' + quiet('This hill uses a simple loss with one weight. You’ll use the same method to train the repair sorter.'),
      actions:choices('direction',[['left','Decrease to 0.5'],['right','Increase to 1.5']]),
    };
    if (at === 1) return {
      ...job, hint:'Compare the two measurements', head:`Loss went from 9 to ${cost(probe)}.`,
      board:look(track(probe,'slope',0).picture),
      copy:`<p>${probe < 1 ? 'A smaller weight made the loss worse. The slope is still negative, so try increasing the weight.' : 'The loss fell, and the slope changed too.'} At this spot the local slope is ${f(hillSlope(probe))}.</p><p>Both rules go downhill by ${f(Math.abs(hillSlope(probe))*.2)} first. What should happen when the ground flattens?</p>`,
      actions:choices('route',[['fixed','Keep the same step length'],['slope','Use a fifth of each new slope']]),
    };
    if (at === 2) {
      const t = track(probe,rule,n), end = n === 10;
      const alt = rule === 'fixed' ? 'slope' : 'fixed';
      const delta = t.x - t.previous;
      return {
        ...job, pulse:running ? 620 : 0, hint:`Step ${n} of 10 · ${rule === 'fixed' ? 'fixed length' : 'gradient descent'}`,
        board:look(t.picture),
        head:!end ? `Weight ${f(t.previous)} ${delta < 0 ? '−' : '+'} ${f(Math.abs(delta))} ≈ ${f(t.x)}` :
          rule === 'fixed' ? 'It keeps stepping past the bottom.' : 'The slope shortened the steps.',
        copy:!end ? `<p>${rule === 'fixed' ? 'The direction follows the slope. The length stays the same.' : 'The program measures the slope where it lands. It subtracts one fifth of that slope from the weight.'}</p><p>Loss went from ${cost(t.previous)} to ${cost(t.x)}.</p>` :
          `<p>${rule === 'fixed' ? 'A full step takes it across the valley every time. Try shrinking the steps as the slope flattens.' : 'The program used only the local slope. No one told it where to stop. Look how close the last few dots are.'}</p>` +
            (s.compare ? stats(['Fixed length · loss',cost(walkHill(probe,'fixed',10).at(-1))],['Gradient descent · loss',cost(walkHill(probe,'slope',10).at(-1))]) : ''),
        actions: !end ? runButtons(running) : (rule === 'slope' || s.compare ? go('apply','','Use gradient descent on mail') : '') + choice('route',alt,alt === 'fixed' ? 'Compare fixed steps' : 'Try the slope rule'),
      };
    }
    const steps = time[frame];
    const w = train(initial,training,'onCall',1,steps);
    if (at === 3) {
      const g = gradient(initial,training,'onCall');
      const final = frame === time.length - 1;
      return {
        ...job, hint:'Eight training pairs · one batch', pulse:running ? 470 : 0,
        head:!steps ? 'Each weight has its own slope.' : final ? 'Will it work on a new case?' : 'Four weights move together.',
        board:look(weights([{values:w}],names,3) + stats(['Training steps',steps],['Average loss',meanLoss(w,training,'onCall').toFixed(3)])),
        copy: !steps ? `<p>The neuron from lesson 8 starts at zero. The slope for “Same cause” is ${f(g[2])}. Subtract it, and that weight becomes ${f(-g[2])}.</p><p>Run the same calculation for all four weights. Use all eight labelled pairs at each step.</p>` :
          final ? 'Choose a pair the model hasn’t seen. The new weights alone will decide whether to group it.' :
            `<p>Each step compares eight guesses with the team’s labels. The four slopes come from the same average loss. Watch which clue gets the most weight.</p>`,
        actions: !steps ? go('train','','Run 100 training steps') : final ? choices('test',[[0,'An app that crashes'],[1,'Two refunds']]) : runButtons(running),
      };
    }
    const p = cases[s.test], yes = score(w,p.clues);
    return {
      ...job, hint:'Test on new mail', done:true, head: yes >= .5 ? 'The model groups the messages.' : 'The model keeps them separate.',
      board:look(slip(p.a[0],`<p>${escape(p.a[1])}</p><p>${escape(p.b[1])}</p>`) +
        slip('Chance of one repair',`<p class="draft">50% → ${(100*yes).toFixed(1)}%</p><p>${(yes>=.5)===p.onCall ? '✓ Matches the team.' : '✗ Missed this case.'} ${escape(p.why)}</p>`,'answer')),
      copy:`<p>“Same cause” went from zero to ${f(w[2],2)}. The program found that weight by following slopes. It never received a rule for either of these messages.</p>`,
      actions:choice('test',1-s.test,'Test the other pair'),
    };
  },
  tell(s) { const view = this.draw(s); return view.hint + '. ' + view.head; },
};
