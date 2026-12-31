// All three highlighted connections come from the reader's model. Compare a
// separate numerical check with the slopes used by the real training step.
import { choice, count, go, look, more } from '../kit.js';
import { escape } from '../html.js';
import { SIZE, start } from '../shared-model.js';
import { animalStart } from '../model-animals.js';
import { display } from '../model-path.js';
import { prediction } from '../model-history.js';
import { backwards, contributions, wrongness, coordinate, weightName } from '../model-evidence.js';

const probe = {text:'The cat is',target:'purring'};
const endings = ['purring','barking'];
const path = ['Test a weight', 'Find the other slopes', 'Check what changed'];
const direction = x => x<0 ? 'Increase' : x>0 ? 'Decrease' : 'No change';
const fmt = n => Number.isFinite(n) ? n.toPrecision(5) : 'too large to display';
const checked = (s,id) => s.first===id || s.both;

// The two final weights multiply the same signal, as in the previous
// lesson. Pick the strongest input, never a hard-coded row or sign.
export function inspectStep(model) {
  const net=animalStart(model), guess=prediction(net,probe);
  const {slope,total,changed}=backwards(net,probe);
  const strongest=contributions(net,guess,probe.target).reduce((a,b)=>Math.abs(a.input)>=Math.abs(b.input)?a:b);
  const link=(table,index)=>({table,index,slope:slope[table][index]});
  const output=word=>link('say',strongest.row*net.words.length+net.words.indexOf(word));
  const from=net.words.indexOf('cat')*SIZE;
  let cat=from;
  for(let i=from+1;i<from+SIZE;i++) if(Math.abs(slope.word[i])>Math.abs(slope.word[cat])) cat=i;
  return {total,changed,signal:strongest.input,guess,links:{purring:output('purring'),barking:output('barking'),cat:link('word',cat)}};
}
export function measureWeight(model,{table,index}) {
  const net=animalStart(model), gap=0.0001;
  const loss=amount=>{
    const row=net.weights[table].slice();
    row[index]+=amount;
    return wrongness(prediction({...net,weights:{...net.weights,[table]:row}},probe).target);
  };
  return (loss(gap)-loss(-gap))/(2*gap);
}

const fork = (back,join) => {
  const merge=back!==join;
  return `<svg class="signal-fork" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="2" transform="${back?'translate(0 24) scale(1 -1)':''}">
      ${merge?'<path d="M75 0V10H225V0M150 10V22m-6-6 6 6 6-6"/>':'<path d="M150 0V10M75 22V10H225V22M69 16l6 6 6-6M219 16l6 6 6-6"/>'}
    </g></svg>`;
};
function diagram(s,net,work,after,tests) {
  const back=s.at===2;
  const row=key=>{
    const link=work.links[key], {index,table,slope}=link;
    const label=key==='cat'?'One input weight for “cat”':`Weight for “${key}”`;
    const shown=back||checked(s,key);
    let status='Direction unknown';
    if(after) {
      const was=net.weights[table][index],now=after.weights[table][index];
      status=now>was?'↑ Increased':now<was?'↓ Decreased':'Unchanged';
    } else if(shown) {
      const d=back?slope:tests[key];
      status=`${d<0?'↑ ':d>0?'↓ ':''}${direction(d)}`;
    }
    const proof=back && checked(s,key) && !after
      ? (direction(tests[key])===direction(slope)?'<small>Matches your test</small>':'<small>Different from the test</small>'):'';
    return `<div class="signal-weight${shown?' found':''}"><span>${label}</span><b>${status}</b>${proof}</div>`;
  };
  const costs=2*(s.both?2:s.first?1:0);
  const summary=after?'One training step':back?`Backward pass · ${count(work.total)} slopes`:
    costs?`${costs} extra guesses · ${costs/2} of ${count(work.total)} weights checked`:'Forward pass · one prediction';
  return look(`<p class="target-line">The cat is <mark>purring</mark>.</p>
    <div class="signal-map${back?' reverse':''}">${row('cat')}${fork(back,false)}
    <div class="signal-split">${endings.map(row).join('')}</div>${fork(back,true)}
    <div class="signal-end"><b>Loss on “purring”</b><span>${summary}</span></div></div>`);
}
function details(net,work,after,tests) {
  const rows=Object.entries(work.links).map(([id,{table,index,slope}])=>{
    const value=net.weights[table][index];
    const label=weightName(net,table,...coordinate(net,table,index));
    const measured=Object.hasOwn(tests,id)?` Your two tests estimated ${fmt(tests[id])}.`:'';
    const moved=after?` Weight ${fmt(value)} became ${fmt(after.weights[table][index])}.`:'';
    return `<li>${escape(label)}. Calculated slope ${fmt(slope)}.${measured}${moved}</li>`;
  });
  const loss=after?`<p>Loss went from ${fmt(wrongness(work.guess.target))} to ${fmt(wrongness(prediction(after,probe).target))}.</p>`:'';
  return more('Follow the three weights',`<p>The drawing picks out three weights. Other paths connect them. The same signal, ${fmt(work.signal)}, reached both final weights. To find the slope for a weight, the program multiplies that signal by the slope for the word’s score. The two results have opposite signs when the signal and both score slopes are nonzero.</p>
    <ul>${rows.join('')}</ul><p>The earlier weight for “cat” affects many scores. The calculation adds up the effects along every path from it to the loss. Of ${count(work.total)} weights, ${count(work.changed)} have a nonzero slope on this example.</p>${loss}`);
}

const seed = () => ({at:0,first:'',both:false,decision:''});
const decisions=['slopes','moved'];
export const blame = {
  usesModel:true,
  puzzle:[
    {commit:['test'],reveals:[{text:'Two more guesses for one weight.',invented:true}]},
    {commit:['trace'],reveals:[{text:'That is backpropagation',invented:true}]},
    {commit:['decide'],reveals:[{text:'The optimiser uses',invented:true}]},
  ],
  start:seed,
  bookmark:s=>({selected:s.first,choice:s.decision,phase:s.both?'both':'one'}),
  resumeRound(id,saved) {
    if(id==='backpropagation' && endings.includes(saved?.selected) && decisions.includes(saved?.choice))
      return {at:2,first:saved.selected,both:saved.phase==='both',decision:saved.choice};
  },
  act(s,action,value) {
    if(action==='test' && s.at<2 && endings.includes(value) && !checked(s,value))
      return {...s,first:s.first||value,both:Boolean(s.first),at:1};
    if(action==='trace' && value==='back' && s.at===1) return {...s,at:2};
    if(action==='decide' && decisions.includes(value) && s.at===2 && !s.decision) return {...s,decision:value};
    return s;
  },
  draw(s,data={}) {
    const model=data.model??start(),net=animalStart(model),work=inspectStep(net);
    const tests=Object.fromEntries(endings.filter(k=>checked(s,k)).map(k=>[k,measureWeight(net,work.links[k])]));
    const done=Boolean(s.decision),after=done?data.after:null;
    const picture=diagram(s,net,work,after,tests);
    const raw=work.guess.word;
    const describe=w=>w==='.'?'a full stop':w===','?'a comma':`“${escape(w==='i'?'I':display(net,w))}”`;
    const first=describe(raw);
    const base={path,at:s.at,done,actions:'',hint:net.round?`Your model’s first choice was ${first}`:'Three weights in a new model'};
    const offer=id=>choice('test',id,`Test “${id}”`);
    if(!s.first) return {...base,board:picture+`<div class="row">${endings.map(offer).join('')}</div>`,
      head:`${count(2*work.total)} extra guesses?`,
      goal:'Test one of the two weights for the ending.',
      copy:'<p>A <b>forward pass</b> makes a guess and measures the loss. Finding every slope by testing each weight twice would mean doing that work over and over.</p>'};
    if(s.at===1) return {...base,
      board:picture+`<div class="row">${go('trace','back','Trace this mistake backwards')}${s.both?'':offer(endings.find(k=>k!==s.first))}</div>`,
      head:s.both?'Four guesses to check two weights.':'Two more guesses for one weight.',
      goal:s.both?'Start at the loss and trace it back to the earlier weights.':'Trace the mistake back through the model, or test the other weight.',
      copy:`<p>${s.both?'That still leaves the earlier weight for “cat”.':`You found a direction for “${s.first}”.`} Can we reuse the work the model did to make its guess?</p>`};
    if(!done) return {...base,board:picture+`<div class="row">${choice('decide','moved','The weights have changed')}${choice('decide','slopes','We know how to change them')}</div>`,
      goal:'Follow the arrows from the loss. What has the model done so far?',
      head:'Have the weights changed yet?',
      copy:'<p>On the <b>backward pass</b>, the program traces how each weight affected the loss. It reuses the values from the forward pass to find all the slopes. That is <b>backpropagation</b>.</p>'};
    if(!after) return {...base,board:picture+details(net,work,null,tests),
      head:s.decision==='slopes'?'Right. The weights haven’t moved.':'So far, the weights haven’t moved.',
      goal:data.model?'Select “Train my model” to apply the changes.':'Compare the directions for the two endings.',
      copy:'<p>Backpropagation found the slopes. The <b>optimiser</b> uses them to change the weights. Here it uses gradient descent.</p>',
      why:'Apply the directions and check the loss on “purring”.'};
    const a=wrongness(work.guess.target),b=wrongness(prediction(after,probe).target);
    const change=endings.map(k=>after.weights.say[work.links[k].index]-net.weights.say[work.links[k].index]);
    const moved=change[0]*change[1]<0;
    const final=prediction(after,probe).word;
    const hint=final===raw?`Before and after · ${first}`:
      `Before · ${first} &nbsp; After · ${describe(final)}`;
    return {...base,hint,board:picture,head:b<a?'The loss fell.':b>a?'The loss rose.':'The loss stayed the same.',
      goal:'Compare the two weights for the endings.',
      copy:`<p>${moved?'The weights for the endings moved in opposite directions.':'The slopes for this line guided the step.'} Backpropagation found the slopes in one backward pass. The optimiser applied them.</p>`,
      result:`<div class="training-result" data-round="${after.round}">${details(net,work,after,tests)}</div>`};
  },
  tell(s,data) {
    const v=blame.draw(s,data);
    return `${v.head} ${v.copy.replace(/<[^>]+>/g,'')}`;
  },
};
