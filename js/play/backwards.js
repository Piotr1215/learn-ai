// All three highlighted connections come from the reader's model. Compare a
// separate numerical check with the slopes used by the real training step.
import { needle } from '../training-dial.js';
import { withDog } from './animal-practice.js';
import { choice, count, go, look, more } from '../kit.js';
import { escape } from '../html.js';
import { lookScale, widthOf } from '../shared-model.js';
import { animalStart } from '../model-animals.js';
import { display } from '../model-path.js';
import { pct } from '../model-report.js';
import { prediction } from '../model-history.js';
import { backwards, contributions, wrongness, coordinate, weightName } from '../model-evidence.js';

const probe = {text:'The cat is',target:'purring'};
const endings = ['purring','barking'];
const path = ['Make a prediction', 'Test one weight', 'Trace the loss back'];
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
  const SIZE=widthOf(net);
  const from=net.words.indexOf('cat')*SIZE;
  let cat=from;
  for(let i=from+1;i<from+SIZE;i++) if(Math.abs(slope.word[i])>Math.abs(slope.word[cat])) cat=i;
  const paths=catPaths(net,guess,cat % SIZE);
  return {total,changed,paths,signal:strongest.input,guess,links:{purring:output('purring'),barking:output('barking'),cat:link('word',cat)}};
}
// Split the backward calculation for one entry of the cat embedding into
// the effect through each possible ending. This is specific to the single
// occurrence of cat before the last token in our one-head, one-layer TLM.
// The lesson uses the slope from learn() for the actual update, as usual.
function catPaths(net,guess,column) {
  const SIZE=widthOf(net);
  const {weights:w,words}=net, place=guess.tokens.indexOf('cat');
  const end=(guess.tokens.length-1)*SIZE, share=guess.looks.at(-1)[place];
  let match=0;
  for(let k=0;k<SIZE;k++) match+=guess.ask[end+k]*w.offer[column*SIZE+k];
  match*=lookScale(net);
  const mix=[];
  for(let k=0;k<SIZE;k++) {
    // The value changes, and the attention share also changes.
    const mean=guess.mixed[end+k]-guess.x[end+k];
    mix.push(share*(w.give[column*SIZE+k]+match*(guess.give[place*SIZE+k]-mean)));
  }
  // A change can reach the output directly and through every active
  // neuron in the optional layer. Follow both routes on the same pass.
  if (guess.neurons) {
    const hidden=w.up.length/SIZE, last=mix.slice();
    for(let h=0;h<hidden;h++) {
      if(guess.neurons[(guess.tokens.length-1)*hidden+h]===0) continue;
      let d=0;
      for(let i=0;i<SIZE;i++) d+=mix[i]*w.up[i*hidden+h];
      for(let k=0;k<SIZE;k++) last[k]+=d*w.down[h*SIZE+k];
    }
    for(let k=0;k<SIZE;k++) mix[k]=last[k];
  }
  const paths={purring:0,barking:0,other:0};
  for(let j=0;j<words.length;j++) {
    let effect=0;
    for(let k=0;k<SIZE;k++) effect+=mix[k]*w.say[k*words.length+j];
    const word=words[j], loss=guess.shares[j]-Number(word===probe.target);
    paths[endings.includes(word)?word:'other']+=effect*loss;
  }
  return paths;
}
export function measureWeight(model,{table,index}) {
  const net=animalStart(model), gap=0.0001;
  const loss=amount=>{
    // Apply the small test offset in double precision, just like the slope calculation.
    const row=new Float64Array(net.weights[table]);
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
const suggestion=d=>d===0?'No change':d>0?'Smaller weight':'Larger weight';
const effect=(one,all)=>one===all?'The other paths cancel out.':all===0?'The other paths cancel that effect.':
  one===0?'The effect comes from the other endings.':Math.sign(one)!==Math.sign(all)?'The other endings reverse the direction.':
  Math.abs(all)>Math.abs(one)?'The other endings make the effect stronger.':'The other endings make the effect weaker.';
function diagram(s,net,work,after,tests) {
  const back=s.at===2, complete=Boolean(s.decision);
  // One scale for all three changes. Trace shows only the proposed direction.
  const extent=after?Math.max(...Object.values(work.links).map(({table,index})=>
    Math.abs(after.weights[table][index]-net.weights[table][index]))):0;
  const row=key=>{
    const {index,table,slope}=work.links[key], input=key==='cat';
    const label=input?'One number in the row for “cat”':`Weight for “${key}”`;
    const shown=back||checked(s,key);
    let status='Not tested', note='';
    if(after) {
      const was=net.weights[table][index],now=after.weights[table][index];
      status=now>was?'Weight increased':now<was?'Weight decreased':'Weight unchanged';
    } else if(input && back) {
      status=suggestion(complete?slope:work.paths[s.first]);
      note=complete?'All endings combined':`Through “${s.first}” alone`;
    } else if(shown) {
      const d=back?slope:tests[key];
      status=suggestion(d);
      if(back && checked(s,key)) note=direction(tests[key])===direction(slope)?'Matches your test':'Different from the test';
    }
    const original=net.weights[table][index], old=Math.atan(original)*42;
    const now=extent?old+75*(after.weights[table][index]-original)/extent:old;
    const proposed=input && back && !complete ? work.paths[s.first] : slope;
    const turn=back && !after ? -Math.sign(proposed) : 0;
    const dial=`<span class="trace-dial" data-turn="${turn}" style="--old:${old}deg;--now:${now}deg">${needle}</span>`;
    const route=back && !complete && key===s.first?' traced':'';
    return `<div class="signal-weight${shown?' found':''}${route}">${dial}<div><span>${label}</span><b>${status}</b>${note?`<small>${note}</small>`:''}</div></div>`;
  };
  const costs=2*(s.both?2:s.first?1:0);
  const summary=after?'Adjust · One training step':back?complete?`One backward pass · ${count(work.total)} slopes`:'Backward pass · no new guesses':
    costs?`${costs} extra guesses · ${costs/2} of ${count(work.total)} weights checked`:'Forward pass · one prediction';
  const predicted=after?prediction(after,probe).word:work.guess.word;
  const word=escape(predicted==='i'?'I':display(after||net,predicted));
  return look(`<div class="trace-line"><p><span>${after?'After training':'Prediction'}</span> The cat is <mark${predicted===probe.target?' class="hit"':''}>${word}</mark></p>
    <p><span>Training word</span> <b>purring</b></p></div>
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
  const loss=after?`<p>Loss went from ${fmt(wrongness(work.guess.target))} to ${fmt(wrongness(prediction(after,probe).target))}. The chance of “purring” went from ${pct(work.guess.target)} to ${pct(prediction(after,probe).target)}.</p>`:'';
  return more('Follow the three weights',`<p>The drawing picks out three weights. Other paths connect them. The same signal, ${fmt(work.signal)}, reached both final weights. To find the slope for a weight, the program multiplies that signal by the slope for the word’s score. The two results have opposite signs when the signal and both score slopes are nonzero.</p>
    <ul>${rows.join('')}</ul><p>For the earlier weight for “cat”, the path through “purring” contributes ${fmt(work.paths.purring)}, “barking” contributes ${fmt(work.paths.barking)}, and all the other endings together contribute ${fmt(work.paths.other)}. Adding those effects gives the slope for that weight. Of ${count(work.total)} weights, ${count(work.changed)} have a nonzero slope on this example.</p>${loss}`);
}

const seed = () => ({at:0,first:'',both:false,decision:''});
const decisions=['slopes','moved']; // Older visits saved a prediction about whether the weights had moved.
export const blame = withDog({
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
    if(action==='trace' && s.at===1) {
      if(value==='back') return {...s,at:2};
      if(!s.both && ['same','opposite'].includes(value)) return {...s,at:2,prediction:value};
    }
    if(action==='decide' && decisions.includes(value) && s.at===2 && !s.decision) {
      const {prediction,...step}=s;
      return {...step,decision:value};
    }
    return s;
  },
  draw(s,data={}) {
    const net=animalStart(data.model),work=inspectStep(net);
    const tests=Object.fromEntries(endings.filter(k=>checked(s,k)).map(k=>[k,measureWeight(net,work.links[k])]));
    const done=Boolean(s.decision),after=done?data.after:null;
    const picture=diagram(s,net,work,after,tests);
    const raw=work.guess.word;
    const describe=w=>w==='.'?'a full stop':w===','?'a comma':`“${escape(w==='i'?'I':display(net,w))}”`;
    const first=describe(raw);
    const base={path,at:s.at,done,actions:'',hint:net.round?`Your model’s first choice was ${first}`:'Three weights in a new model'};
    const offer=id=>choice('test',id,`Test the weight for “${id}”`);
    if(!s.first) return {...base,board:picture+`<div class="row">${endings.map(offer).join('')}</div>`,
      head:`Would you make ${count(2*work.total)} more guesses?`,
      goal:'Pick an ending. We’ll test its weight with a small increase and a small decrease.',
      copy:'<p>The model made one prediction and measured its loss. That’s the <b>forward pass</b>. Last time you tried a weight both ways. What would it cost to do that for every weight?</p>'};
    const other=endings.find(k=>k!==s.first);
    if(s.at===1) return {...base,
      board:picture+`<div class="row">${s.both ? go('trace','back','Work back from this prediction') :
        choice('trace','same','Same direction')+choice('trace','opposite','Opposite directions')+offer(other)}</div>`,
      head:s.both?'Four guesses to check two weights.':'Two more guesses for one weight.',
      goal:s.both?'Start at the loss and trace it back to the earlier weights.':`Predict how the two weights should move, or test “${other}” first.`,
      copy:s.both?'<p>That still leaves the earlier weight for “cat”. Can we find the directions again using just the numbers from the first prediction?</p>':
        `<p>Your test for “${s.first}” suggests “${suggestion(tests[s.first])}”. Both endings receive the same signal, but the file says “purring”. Should the two weights move the same way?</p><p>Choose to see what the model works out from the first prediction.</p>`};
    const [purr,bark]=endings.map(k=>Math.sign(work.links[k].slope));
    const result=!purr || !bark ? 'At least one slope is zero. That weight has no direction to follow here.' :
      purr!==bark ? 'The arrows point opposite ways. Raising the score for “purring” helps. Raising the score for “barking” makes it harder for “purring” to win.' :
      'Here the two arrows point the same way.';
    const feedback=s.prediction ? `You chose ${s.prediction==='same'?'the same direction':'opposite directions'}. ${result}` : result;
    if(!done) return {...base,board:picture+go('decide','slopes','Include all the endings'),
      goal:'Follow the highlighted path back to “cat”. Then include the other endings.',
      head:direction(tests[s.first])===direction(work.links[s.first].slope)?`The slope for “${s.first}” matches your test.`:`The slope for “${s.first}” differs from your test.`,
      copy:`<p>${feedback}</p><p>On the <b>backward pass</b>, the model reuses the saved numbers to find the slopes. That is <b>backpropagation</b>. The arrows show directions. The needles haven’t moved.</p>`};
    if(!after) return {...base,board:picture+details(net,work,null,tests),
      head:'Trace the effect through every ending.',
      goal:!data.demo?'Select “Train my model” to apply the changes.':'Compare the directions for the two endings.',
      copy:`<p>For “cat”, we add up the effects through all the endings. ${effect(work.paths[s.first],work.links.cat.slope)}</p><p>One backward pass found ${count(work.total)} slopes. The arrows show the directions. The weights haven’t moved yet. The optimiser uses these slopes to change the weights.</p>`,
      why:'Apply the slopes and check the loss on “purring”.'};
    const a=wrongness(work.guess.target),b=wrongness(prediction(after,probe).target);
    const dog={text:'The dog is',target:'barking'};
    const earlier=prediction(net,dog).word, later=prediction(after,dog).word;
    const check=earlier===later?`It still picks ${describe(later)}.`:`It changed from ${describe(earlier)} to ${describe(later)}.`;
    const final=prediction(after,probe).word;
    const hint=final===raw?`Before and after · ${first}`:
      `Before · ${first} &nbsp; After · ${describe(final)}`;
    return {...base,hint,board:picture,head:b<a?'One backward pass guided the whole update.':b>a?'The loss rose.':'The loss stayed the same.',
      goal:'Check what happened to both animals after the correction.',
      copy:`<p>Backpropagation found the slopes. The optimiser then changed the weights. The dials magnify the changes. ${b<a?'The loss fell, so “purring” is more likely.':b>a?'The loss rose on this step.':'The loss stayed the same.'}</p>
        <p>Both lines use the same weights. What about <b>“The dog is …”</b>? ${check}</p>`,
      result:`<div class="training-result" data-round="${after.round}">${details(net,work,after,tests)}</div>`};
  },
});
