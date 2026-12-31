// The last pair in each line is one observation. Give the same file to
// the reader's model only when the reader explicitly asks for training.
import { choice, go, look, more } from '../kit.js';
import { escape } from '../html.js';
import { animalRecipe } from '../model-animals.js';
import { display } from '../model-path.js';
import { ask, start, teach } from '../shared-model.js';

export function counts(cards,width=1) {
  const table={};
  for (const {words,from} of cards) {
    const key=words.slice(Math.max(0,from-width),from).join(' '), ending=words[from];
    const row=Object.hasOwn(table,key)?table[key]:{};
    table[key]={...row,[ending]:(Object.hasOwn(row,ending)?row[ending]:0)+1};
  }
  return table;
}
const path=['Repeat a line','Predict the effect','Compare the guesses','Use more context'];
const init=()=>({at:0,first:'',bet:''});
const animals=['cat','dog'], bets=['both','switch','unsure'];
const lines=animalRecipe('stride');
const other=animal=>animal==='cat'?'dog':'cat';
const common=row=>row.purring>row.barking?'purring':'barking';
const buttons=(name,options)=>`<div class="count-options" data-after-reading>${options.map(([id,text])=>choice(name,id,text)).join('')}</div>`;
const marks=(n=0)=>`<td><span class="count-marks" aria-hidden="true">${'<i></i>'.repeat(n)}</span>${n}</td>`;
function totals(cards,width=1) {
  const table=counts(cards,width);
  return `<table class="count-totals"><thead><tr><th scope="col">After</th><th scope="col">purring</th><th scope="col">barking</th></tr></thead>
    <tbody>${Object.entries(table).map(([key,row])=>`<tr><th scope="row">${key}</th>${marks(row.purring)}${marks(row.barking)}</tr>`).join('')}</tbody></table>`;
}
const word=(w,target,text=w)=>`<td class="${w===target?'hit':'miss'}">${escape(text)} ${w===target?'✓':'✗'}</td>`;
const show=(m,w)=>w==='.'?'a full stop':w===','?'a comma':w==='i'?'I':display(m,w);
function guesses(ending,model,label='Your model') {
  const result=p=>{
    if(!model) return '';
    const w=ask(model,p.text).word;
    return word(w,p.target,show(model,w));
  };
  return `<table class="count-results"><thead><tr><th scope="col">Line</th><th scope="col">${model?'Count after “is”':'Most common'}</th>${model?`<th scope="col">${label}</th>`:''}</tr></thead>
    <tbody>${lines.probes.map(p=>`<tr><th scope="row">${p.text} …</th>${word(ending,p.target)}${result(p)}</tr>`).join('')}</tbody></table>`;
}
const file=s=>animalRecipe('counting',null,s.first);
const oldLines=()=>`<div class="count-file">${lines.probes.map(p=>`<p>${p.text} <b>${p.target}</b>.</p>`).join('')}</div>`;
function compare(s,now,live) {
  const recipe=file(s), correct=lines.probes.filter(p=>ask(now,p.text).word===p.target).length;
  const ending=common(counts(recipe.cards).is);
  const title=live?'Your model':'Example model';
  return {
    board:look((live?'':totals(recipe.cards,2))+guesses(ending,now,title)),
    head:correct===2?'The same file, different answers.':'More context can help, but mistakes remain.',
    copy:`<p>The counter saw only “is”. ${title} could use the earlier word as well, so it could give the cat and dog different endings.</p>`,
    goal:'Compare the two guesses for each animal.',
    result:`<div class="training-result" data-round="${now.round}">${more('What did the models learn?',totals(recipe.cards)+
      '<p>The counter stored how often each ending followed “is”. The tiny model adjusted weights to predict the endings on the same five lines. Your previous training can also affect the result.</p>')}</div>`,
  };
}
export const counting={
  usesModel:true,
  puzzle:[
    {commit:['repeat'],reveals:[{text:'Both animals get the same ending.',invented:true}]},
    {commit:['bet'],reveals:[{text:'The mistake changed sides.',invented:true}]},
    {commit:['context'],reveals:[{text:'The same file, different answers.',invented:true}]},
  ],
  start:init,
  bookmark:s=>({choice:s.first,selected:s.bet}),
  resumeRound(id,saved) {
    if(id==='counting' && animals.includes(saved?.choice) && bets.includes(saved.selected))
      return {at:3,first:saved.choice,bet:saved.selected};
  },
  act(s,name,value) {
    if(s.at===0 && name==='repeat' && animals.includes(value)) return {...s,at:1,first:value};
    if(s.at===1 && name==='bet' && bets.includes(value)) return {...s,at:2,bet:value};
    if(s.at===2 && name==='context' && value==='two') return {...s,at:3};
    return s;
  },
  draw(s,data={}) {
    const base={path,at:s.at,done:s.at===3,actions:'',hint:'A model that counts word pairs'};
    if(!s.first) return {...base,board:look(oldLines()+totals(lines.cards))+buttons('repeat',[['cat','Repeat the cat line'],['dog','Repeat the dog line']]),
      goal:'Choose one sentence to repeat.',head:'Could we predict the next word just by counting?',
      copy:'<p>Each ending follows “is” once. Add a copy of one line to break the tie. The counter always picks the most common ending.</p>'};
    const cards=s.at===1?[...lines.cards,lines.cards[animals.indexOf(s.first)]]:file(s).cards;
    const ending=common(counts(cards).is);
    if(s.at===1) {
      const missed=other(s.first), change=missed==='dog'?'Both will bark':'Both will purr';
      return {...base,board:look(totals(cards)+guesses(ending))+buttons('bet',[['both','Both will be right'],['switch',change],['unsure','Show me what happens']]),
        goal:`Predict what adding two more copies of the ${missed} line will do. Then check your guess.`,
        head:'Both animals get the same ending.',
        copy:`<p>“${ending}” now comes up most often after “is”. Can two more ${missed} lines fix the mistake?</p>`};
    }
    if(s.at===2) {
      const response=s.bet==='both'?'We fixed one line and broke the other. ':s.bet==='switch'?'You predicted the switch. ':'';
      return {...base,board:look(totals(cards)+guesses(ending))+`<div class="count-options" data-after-reading>${go('context','two','Count after “cat is” and “dog is”')}</div>`,
        goal:'Compare the new guesses. Then let the counter see one word further back.',head:'The mistake changed sides.',
        copy:`<p>${response}A <b>bigram model</b> counts pairs of words. Both lines end in “is”, so both use the same counts.</p>`};
    }
    if(data.after || !data.model) return {...base,hint:'Five lines · two ways to learn',...compare(s,data.after??teach(start(),file(s)).model,!!data.after)};
    return {...base,board:look(totals(cards,2)),hint:'Counting after two words',
      head:'Now the counts split by animal.',goal:'Check the two rows. Select “Train my model” to try the same file on your model.',
      copy:'<p>After “cat is” we only saw “purring”. After “dog is” we only saw “barking”. The counter needed an earlier word.</p>',
      why:'Your model will practise the five lines with the same repeats. It learns by changing weights.'};
  },
  tell(s,data) {
    const v=counting.draw(s,data);
    return [v.head,v.board,v.copy].join(' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  },
};
