// The labels and clue below are inputs to the live training calculation.
import { training, unseen } from '../data.js';
import { weights } from '../draw.js';
import { escape } from '../html.js';
import { choice, look, quiet, slider, slip } from '../kit.js';
import { score, train } from '../math.js';

const names = ['Same person', 'Same topic', 'Same cause', 'Starting lean'];
const cases = training.slice(0, 2);
const held = [unseen[6], unseen[3]];
const kind = same => same ? 'One cause' : 'Two causes';
const pct = n => (n * 100).toFixed(1) + '%';
function letters(pair, grouped = null) {
  const state = grouped === null ? '' : grouped ? ' grouped' : ' separated';
  return `<div class="pair${state}">${[pair.a, pair.b].map(([who, text], i) => {
    const clue = grouped === null ? '' : pair.cause[i];
    const message = clue ? escape(text).replace(escape(clue), `<mark>${escape(clue)}</mark>`) : escape(text);
    return slip(escape(who), `<p>${message}</p>`);
  }).join('')}</div>`;
}
export function trainClue(labels, clue, steps) {
  const data = cases.map((pair, i) => ({ ...pair, target:labels[i], clues:pair.clues.map((x,j) => j === clue ? x : 0) }));
  return train([0,0,0,0], data, 'target', 1, steps);
}
const toggle = (action, value, text, on) => choice(action, value, text, {on});
export const neuron = {
  start: () => ({ labels:[null,null], clue:2, steps:0, at:0, held:0 }),
  act(s, name, value, which) {
    if (name === 'stage') return {...s,at:Number(value)};
    if (name === 'held') return {...s,held:Number(value)};
    if (name === 'label') { const [i,answer] = value.split(':'); const labels = [...s.labels]; labels[Number(i)] = answer === 'one'; return {...s,labels}; }
    if (name === 'clue') return {...s,clue:Number(value)};
    if (name === 'set' && which === 'steps') return {...s,steps:Number(value)};
    return s;
  },
  draw(s) {
    const ready = s.labels.every(x => x !== null);
    const w = ready ? trainClue(s.labels,s.clue,s.steps) : null;
    const examples = cases.map((p,i) => `<section class="training-example"><h4>Training pair ${i+1}</h4>${letters(p,s.labels[i])}<p>Do they belong together?</p><div class="training-controls">${toggle('label',`${i}:one`,'One cause',s.labels[i] === true)}${toggle('label',`${i}:two`,'Two causes',s.labels[i] === false)}</div>${s.labels[i] === null ? '' : quiet((s.labels[i] === p.onCall ? 'Matches the team. ' : 'The team disagrees. ') + escape(p.why))}</section>`).join('');
    const controls = `<p>Choose a clue. A stronger match scores closer to 1.</p><div class="training-controls">${names.slice(0,3).map((n,i) => toggle('clue',String(i),n,s.clue === i)).join('')}</div><div class="vote-table">${cases.map((p,i) => `<div><span>Pair ${i+1}: ${names[s.clue]}</span><b>${p.clues[s.clue]}</b></div>`).join('')}</div>`;
    const p = held[s.held];
    const prob = w ? score(w,p.clues) : .5;
    const matches = (prob >= .5) === p.onCall;
    const compactLabels = cases.map((p,i) => `<div>Pair ${i+1}: ${toggle('label',`${i}:one`,'One cause',s.labels[i] === true)}${toggle('label',`${i}:two`,'Two causes',s.labels[i] === false)}</div>`).join('');
    const live = w ? `<p class="training-live">${escape(p.a[0])}: ${pct(prob)} chance of one cause · team: ${kind(p.onCall).toLowerCase()}</p>` : '';
    const results = w ? `${slider('steps','Training steps',{min:0,max:60,step:1,value:s.steps,words:`${s.steps} of 60`})}${live}<h4>Fresh messages</h4><div class="training-controls">${held.map((p,i)=>toggle('held',String(i),i ? 'Refunds' : 'App',s.held===i)).join('')}</div>${slip(escape(p.a[0]) + ' and ' + escape(p.b[0]), `<p>${escape(p.a[1])}<br>${escape(p.b[1])}</p><p>Neuron: ${kind(prob >= .5)} · ${pct(prob)} chance of one cause</p><p>${matches ? '✓ Matches' : '✗ Differs from'} the team: ${kind(p.onCall)}. ${escape(p.why)}</p>`)}` : '<p>Label both pairs to train and check the new messages.</p>';
    const board = s.at === 0 ? `<p>Read each pair. Group the messages if the cause is the same.</p><div class="training-examples">${examples}</div>` : `<div class="training-columns"><div class="training-settings"><div class="training-labels">${compactLabels}</div>${live}${controls}${w ? weights([{values:w}],names,2) : ''}</div><div class="training-result">${results}</div></div>`;
    return {path:['Label requests','Train and test'],at:s.at,freeSteps:true,hint:'Group complaints by cause',head:s.at ? 'How does the neuron handle new messages?' : 'What went wrong in each message?',board:look(board),copy:ready && !s.at ? '<p>Both examples are labelled. Open “Train and test”. Move through training, then change a label to see how it affects a new request.</p>' : ready ? `<p>The neuron calculates its weights here from your labels and the selected clue. Move the training slider, then change a label or clue.</p><p>The team’s answers on new messages were held back. They do not teach the neuron.</p>` : '<p>Look for words that explain why each code failed. After you label a pair, those words light up. Pip learns from your labels even if the team disagrees.</p>',actions:'',done:ready && s.steps > 0};
  },
  tell(s) { const v=this.draw(s); if (!s.labels.every(x=>x!==null)) return v.hint + '. Label both pairs.'; const p=held[s.held], chance=score(trainClue(s.labels,s.clue,s.steps),p.clues); return `${v.hint}. Training step ${s.steps}. ${p.a[0]} and ${p.b[0]}: ${pct(chance)} chance of one cause. Team: ${kind(p.onCall)}. ${p.why}`; },
};

const rounds = [training[4],training[7],training[2]];
const paid = (guess,label) => -Math.log(label ? guess : 1-guess);
const fmt = x => x.toFixed(2);
const claim = p => p === .5 ? 'Even chance' : `${Math.round(100*Math.max(p,1-p))}% sure of ${kind(p > .5).toLowerCase()}`;
export const loss = {
  start: () => ({ guesses:[.9,.9,.9], changed:false, pair:1 }),
  act(s,name,value,which) {
    if (name === 'stage') return {...s,pair:Number(value)};
    if (name === 'set' && /^guess[0-2]$/.test(which || '')) { const guesses=[...s.guesses]; guesses[Number(which.slice(-1))]=Number(value)/100; return {...s,guesses,changed:true}; }
    return s;
  },
  draw(s) {
    const costs=s.guesses.map((p,i)=>paid(p,rounds[i].onCall));
    const total=costs.reduce((a,b)=>a+b,0);
    const i=s.pair, pair=rounds[i];
    const row = `<h4>Pair ${i+1} · Customer messages</h4>${letters(pair)}<p>Team: ${kind(pair.onCall)}. ${escape(pair.why)}</p>${slider('guess'+i,'Chance of one cause',{min:5,max:95,step:5,value:Math.round(s.guesses[i]*100),words:claim(s.guesses[i])})}<p>Loss for this pair: <b>${fmt(costs[i])}</b> · ${s.guesses[i] === .5 ? 'even chance' : (s.guesses[i] > .5) === pair.onCall ? 'right answer' : 'wrong answer'}</p>`;
    const answer = pair.onCall ? 'one cause' : 'two causes';
    const current = s.guesses[i] === .5 ? 'gives each answer an equal chance' :
      `${i === 1 && s.guesses[i] > .5 ? 'still ' : ''}predicts ${kind(s.guesses[i] > .5).toLowerCase()}`;
    const guide = i === 1 && s.guesses[i] > .5 ? 'Try moving towards 50% without crossing it. The answer stays wrong. Watch how much less the mistake costs.' : 'Move the slider in either direction. A higher chance for the team’s answer lowers the loss.';
    return {
      path: ['Pair 1', 'Pair 2', 'Pair 3'], at: i, freeSteps: true,
      hint: 'Calculated here · the team’s answer stays fixed', head: 'How much does a wrong guess cost?',
      board: look(`<div class="training-columns"><div>${row}</div><div class="loss-paper"><h4>Loss across the inbox</h4>
        <p>${costs.map(fmt).join(' + ')} = <b>${fmt(total)}</b> total</p><p>Average loss<br>${fmt(total)} ÷ 3 = <b>${fmt(total/3)}</b></p>
        ${quiet('We round the numbers for display. The total uses the original values.')}</div></div>`),
      copy: `<p>For pair ${i+1}, Pip ${current}. The team found ${answer}. The loss for this pair is ${fmt(costs[i])}.</p><p>${guide}</p><p>Try the same change on another pair. The average includes all three.</p>`,
      actions: '', done: s.changed,
    };
  },
  tell(s) {
    const costs = s.guesses.map((p,i) => paid(p,rounds[i].onCall));
    return `Pair ${s.pair+1}: ${claim(s.guesses[s.pair])}, loss ${fmt(costs[s.pair])}. Average loss ${fmt(costs.reduce((a,b)=>a+b,0)/3)}.`;
  },
};
