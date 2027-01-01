// The only thing that changes between the three copies is the learning rate.
// The chart uses one scale. An arrow flags any loss above twice the start.
import { choice, go, look, more } from '../kit.js';
import { escape } from '../html.js';
import { previewRate, start } from '../shared-model.js';
import { animalRecipe, animalStart, ratesFor } from '../model-animals.js';
import { display } from '../model-path.js';
import { wrongness } from '../model-evidence.js';
import { prediction } from '../model-history.js';

const path=['Predict the effect','Compare the changes','Choose a rate'];
const names={before:'Start',tiny:'Very small',large:'Very large',middle:'In between'};
const alternatives=['tiny','large','middle'];
const fmt=x=>Number.isFinite(x)?x.toPrecision(5):'too large to display';
const outcome=([a,b])=>({cat:a.word,dog:b.word,loss:(wrongness(a.target)+wrongness(b.target))/2});
const measure=(m,recipe)=>outcome(recipe.probes.map(p=>prediction(m,p)));
// Each question, redraw and Undo uses the same read-only snapshot until
// the reader trains again. Compare these three copies once per snapshot.
const fresh=start(), comparisons=new WeakMap();
export function compareRates(model) {
  if(comparisons.has(model)) return comparisons.get(model);
  const net=animalStart(model), recipe=animalRecipe('stride',net);
  const rates=ratesFor(net);
  const choice=id=>({rate:rates[id],...outcome(previewRate(net,{...recipe,rate:rates[id],steps:2}))});
  const compared={before:measure(net,recipe),tiny:choice('tiny'),large:choice('large'),middle:choice('middle')};
  comparisons.set(model,compared);
  return compared;
}

const winner=x=>x.tiny.loss<x.middle.loss?'tiny':'middle';
const showWord=(net,id)=>id==='.'?'a full stop':id===','?'a comma':escape(id==='i'?'I':display(net,id));
function lines(net,before,after) {
  const row=(id,word)=>{
    const value=(entry)=>`<span class="rate-word${entry[id]===word?' hit':''}">${showWord(net,entry[id])} ${!after?'':entry[id]===word?'✓':'✗'}</span>`;
    return `<div class="rate-answer"><strong>The ${id} is <mark>${word}</mark>.</strong>${value(before)}${after?value(after):''}</div>`;
  };
  return `<div class="rate-check${after?' finished':''}"><div class="rate-answer"><b>Practice line</b><b>${after?'Before':'First choice'}</b>${after?'<b>After</b>':''}</div>
    ${row('cat','purring')}${row('dog','barking')}</div>`;
}
function chart(x,keys) {
  const initial=x.before.loss;
  const row=key=>{
    const v=x[key].loss, overflow=!Number.isFinite(v)||v>2*initial;
    const width=overflow?100:initial?50*v/initial:0;
    const note=key==='before'?'Starting loss':v===initial?'Same':overflow?'Over twice as high':v>initial?'Higher':
      v>initial*0.94?'Slightly lower':'Lower';
    return `<div class="rate-row"><b>${names[key]}</b>
      <span class="rate-range" aria-hidden="true"><i class="${key==='before'?'start':v>initial?'up':'down'}" style="width:${width}%"></i>${overflow?' <b>›</b>':''}</span>
      <span>${note}</span></div>`;
  };
  return `<figure class="rate-plot"><figcaption>Average loss on the cat and dog lines</figcaption>${['before',...keys].map(row).join('')}
      <p class="sub">Shorter is better. The line marks the start.</p></figure>`;
}
function details(x,after) {
  const list=['before',...alternatives].map(id=>`<li>${names[id]}${id==='before'?'':` · rate ${x[id].rate}`} · loss ${fmt(x[id].loss)}</li>`);
  return more('See the rates and losses',`<p>Each test starts from the same weights. Each step uses the average loss on the last word of the two lines. We subtract the learning rate times the slope from each weight.</p>
    <ul>${list.join('')}</ul>${after?`<p>After 20 steps on your model, the average loss is ${fmt(after.loss)}.</p>`:''}
    <p>The arrows on the chart mark values above twice the starting loss. We chose the starting numbers and rates to make the difference visible. Other training can change which rate helps.</p>`);
}
function comparison(x,bet) {
  const small=x.tiny.loss,large=x.large.loss,initial=x.before.loss;
  const answer=small===large?'tie':small<large?'tiny':'large';
  const head=answer==='tie'?'The two rates tied.':bet===answer?'Your choice did better.':answer==='tiny'?'The smaller changes did better.':'The larger changes did better.';
  const verdict=large>initial && small<initial ? 'The large changes went too far. The small ones lowered the loss.' :
    large>initial && small>initial?'Both copies ended with higher loss.':'We changed the size of the steps and kept both practice lines the same.';
  return {head,copy:`<p>${verdict} The <b>learning rate</b> sets how far each weight moves for a given slope.</p>`};
}
const init=()=>({at:0,bet:'',kept:''});
export const stride={
  usesModel:true,
  puzzle:[
    {commit:['bet'],reveals:[{text:'sets how far each weight moves',invented:true}]},
    {commit:['compare'],reveals:[{text:'Which rate would you keep?',invented:true}]},
  ],
  start:init,
  bookmark:s=>({selected:s.bet,choice:s.kept}),
  resumeRound(id,saved) {
    if(id==='stride' && ['tiny','middle'].includes(saved?.choice) && ['tiny','large','unsure'].includes(saved?.selected))
      return {at:2,bet:saved.selected,kept:saved.choice};
  },
  act(s,action,value,which,data={}) {
    if(action==='bet' && s.at===0 && ['tiny','large','unsure'].includes(value)) return {...s,at:1,bet:value};
    if(action==='compare' && s.at===1 && value==='middle') return {...s,at:2};
    if(action==='keep' && s.at===2 && alternatives.includes(value) && s.kept!==value){
      if(s.kept && s.kept===winner(compareRates(data.model??fresh))) return s;
      return {...s,kept:value};
    }
    return s;
  },
  draw(s,data={}) {
    const model=data.model??fresh,net=animalStart(model);
    const base={path,at:s.at,actions:'',done:false,hint:model.round?'Copies of your model':'Copies of a fresh model'};
    if(!s.bet) {
      const current=measure(net,animalRecipe('stride',net));
      const question=current.cat==='barking'?'The cat still barks. Can we train faster?':'How much should a correction change?';
      return {...base,board:look(lines(net,current))+`<div class="row">${choice('bet','tiny','Very small changes')}${choice('bet','large','Very large changes')}${choice('bet','unsure','Show me both')}</div>`,
        goal:'Predict which size will lower the loss more in two steps.',head:question,
        copy:'<p>Both lines use the same weights. Practise them together so we can see whether a change that helps the cat also helps the dog.</p>'};
    }
    const x=compareRates(model);
    if(s.at===1) return {...base,...comparison(x,s.bet),hint:'Two steps from the same start',
      board:look(chart(x,['tiny','large']))+go('compare','middle','Try a rate in between'),
      goal:'Compare the bars. Try the same two steps with a rate in between.'};
    const best=winner(x), done=s.kept===best;
    const board=look(chart(x,alternatives));
    if(!done) {
      const unusual=x.large.loss<x[best].loss;
      const why=unusual?'The very large rate won this short test. It’s a preview only. Compare the other two for the longer run.':
        s.kept?'That rate left a higher loss. Try the shorter bar.':'Each copy practised the same lines twice. Which finished with the smallest loss?';
      return {...base,board:board+`<div class="row">${alternatives.map(k=>choice('keep',k,names[k],{on:s.kept===k})).join('')}</div>`,
        goal:'Choose a rate for a longer run. Use the loss after two steps as a guide.',
        hint:'Two steps from the same start',head:s.kept?'Compare the losses again.':'Which rate would you keep?',copy:`<p>${why}</p>`};
    }
    if(!data.after) return {...base,done,board:board+details(x),hint:'Two steps from the same start',
      head:'Try that rate for longer.',
      goal:data.model?'Select “Train my model” to try your rate for 20 steps.':'Compare the amount of progress after the same two steps.',
      why:'Your model will practise both lines for 20 steps, starting from the original weights.',
      copy:`<p>You chose “${names[best]}”. A useful <b>learning rate</b> makes progress without pushing the loss back up.</p>`};
    const after=measure(data.after,animalRecipe('stride',net));
    const both=after.cat==='purring'&&after.dog==='barking';
    const improved=after.loss<x.before.loss;
    const head=both?'The cat purrs. The dog barks.':improved?'Lower loss, still a missed word.':'The longer run didn’t help both lines.';
    const verdict=both?'Your rate let the model learn both endings.':improved?'This rate helped, but the model still misses an ending.':'A good start doesn’t guarantee a good finish.';
    return {...base,done,hint:'Your model · 20 training steps',board:look(lines(net,x.before,after)),
      goal:'Compare both endings before and after the longer run.',head,
      copy:`<p>${verdict} The <b>learning rate</b> controlled the size of each correction.</p>`,
      result:`<div class="training-result" data-round="${data.after.round}">${details(x,after)}</div>`};
  },
  tell(s,data) {
    const v=stride.draw(s,data);
    return `${v.head} ${v.copy.replace(/<[^>]+>/g,'')}`;
  },
};
