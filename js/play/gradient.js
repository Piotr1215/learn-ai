// Both walks begin at the same chosen weight. Training uses the real local gradients.
import { training, unseen } from '../data.js';
import { hill, hillLoss, hillSlope, weights } from '../draw.js';
import { choice, look, slider, slip, stats } from '../kit.js';
import { meanLoss, score, train, gradient } from '../math.js';
import { escape } from '../html.js';
const f = (w,d=3) => String(+w.toFixed(d)).replace('-', '−');
const names = ['Same person','Same topic','Same cause','Starting lean'];
const initial = [0,0,0,0];
export function walkHill(start,rule,steps) {
  const size=.2*Math.abs(hillSlope(start)), history=[start];
  for(let i=0;i<steps;i++) { const w=history.at(-1), slope=hillSlope(w); history.push(w-(rule === 'slope' ? .2*slope : size*Math.sign(slope))); }
  return history;
}
export const descent = {
  start: () => ({probe:1,n:0,steps:0,moved:false,at:0,case:0}),
  act(s,name,value,which) {
    if(name === 'stage') return {...s,at:Number(value)};
    if(name === 'case') return {...s,case:Number(value)};
    if(name !== 'set') return s;
    if(which === 'probe') return {...s,probe:Number(value),moved:true};
    if(which === 'walk') return {...s,n:Number(value),moved:true};
    if(which === 'train') return {...s,steps:Number(value)};
    return s;
  },
  draw(s) {
    const fixed=walkHill(s.probe,'fixed',s.n), slope=walkHill(s.probe,'slope',s.n);
    const w=train(initial,training,'onCall',1,s.steps), g=gradient(w,training,'onCall');
    const walks=[['Fixed length',fixed],['Slope-sized',slope]].map(([label,walk]) => `<section><h4>${label}</h4>${hill(walk,{clear:true})}${stats(['Weight',f(walk.at(-1))],['Loss',f(hillLoss(walk.at(-1)))],['Slope here',f(hillSlope(walk.at(-1)))])}</section>`).join('');
    const p=[unseen[6],unseen[3]][s.case], chance=score(w,p.clues),same=chance >= .5;
    const test=slip(escape(p.a[0])+' and '+escape(p.b[0]),`<p>${escape(p.a[1])}<br>${escape(p.b[1])}</p><p>Neuron: ${same ? 'one repair' : 'two repairs'} · ${(chance*100).toFixed(1)}% chance of one</p><p>Team: ${p.onCall ? 'one repair' : 'two repairs'}. ${escape(p.why)}</p>`);
    const board=s.at===0 ? `<p>Height shows the loss for a single weight. Start both walks at the same point.</p>${slider('probe','Starting weight',{min:.5,max:1.5,step:.1,value:s.probe,words:f(s.probe,1)})}${slider('walk','Steps down the valley',{min:0,max:10,step:1,value:s.n,words:`${s.n} of 10`})}<div class="training-walks">${walks}</div>` : `<p>Train on eight labelled pairs. All four weights move together.</p><div class="training-columns"><div>${slider('train','Training steps',{min:0,max:100,step:1,value:s.steps,words:`${s.steps} of 100`})}${weights([{values:w}],names,3)}${stats(['Average training loss',meanLoss(w,training,'onCall').toFixed(3)])}<p>Current slopes: ${names.map((n,i)=>`${n} ${f(g[i])}`).join(' · ')}. The next step subtracts each slope from its weight.</p></div><div><h4>Fresh repair requests</h4><div class="training-controls">${choice('case','0','App',{on:s.case===0})}${choice('case','1','Refunds',{on:s.case===1})}</div>${test}</div></div>`;
    return {path:['Compare walks','Train the sorter'],at:s.at,freeSteps:true,hint:'Find a lower loss',head:s.at ? 'How do the weights learn?' : 'How should a weight move?',board:look(board),copy:s.at ? '<p>The sorter’s weights, loss and fresh predictions are calculated live from the repair data.</p>' : `<p>Both rules take the same first step. One keeps going the same distance. The other shortens each step as the slope flattens.</p><p>At step ${s.n}, the fixed walk has loss ${f(hillLoss(fixed.at(-1)))} and the slope-sized walk has loss ${f(hillLoss(slope.at(-1)))}. Change the start or step count to compare again.</p>`,actions:'',done:s.moved && s.steps > 0};
  },
  tell(s) { const a=walkHill(s.probe,'fixed',s.n).at(-1), b=walkHill(s.probe,'slope',s.n).at(-1), w=train(initial,training,'onCall',1,s.steps), p=[unseen[6],unseen[3]][s.case]; return `Starting weight ${f(s.probe)}, valley step ${s.n}. Fixed loss ${f(hillLoss(a))}, slope-sized loss ${f(hillLoss(b))}. Training step ${s.steps}. ${p.a[0]} and ${p.b[0]}: ${(100*score(w,p.clues)).toFixed(1)}% chance of one repair. Team: ${p.onCall ? 'one' : 'two'} repairs. ${p.why}`; },
};
