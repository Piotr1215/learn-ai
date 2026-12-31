// A section of this model’s loss curve, measured with one weight free.
// The horizontal axis is the weight, the vertical axis is the loss.
import { choice, count, look, more } from '../kit.js';
import { chart } from './slope.js';
import { start } from '../shared-model.js';
import { prediction } from '../model-history.js';
import { wrongness, weightName } from '../model-evidence.js';
import { animalStart, oneWeight } from '../model-animals.js';
import { display } from '../model-path.js';
import { escape } from '../html.js';

const path = ['Test a change', 'Try the other way', 'Choose the direction'];
const probe = {text:'The cat is',target:'purring'};
const ways = ['lower','higher'];
const target = '<p class="target-line">The cat is <mark>purring</mark>.</p>';
const step = (a,b) => a===b?'Same loss':a<b?'Less loss':'More loss';
const better = x => x.lower.loss===x.higher.loss ? 'same' : x.lower.loss<x.higher.loss ? 'lower':'higher';
const heading = side => side==='same'?'Leave it alone':side==='lower'?'Lower the weight':'Raise the weight';

const fmt = x=>Number.isFinite(x)?x.toFixed(6):'too large to display';
function detail(m,x,now,after) {
  const row = (title,v) => `<li>${title} · weight ${fmt(v.weight)} · loss ${fmt(v.loss)}</li>`;
  return more('Which weight did I change?',`<p>${escape(weightName(m,'say',x.row,x.column))}. This weight connects one of the model’s signals to the score for “purring”. The chart magnifies the difference in loss.</p>
    <ul>${row('Smaller',x.lower)}${row('Original',now)}${row('Larger',x.higher)}${after?row('After training',after):''}</ul>
    <p>The change in loss divided by the distance between the test weights estimates a slope of ${fmt(x.slope)}. For training, the program works out the slope at the original weight. Only this weight is allowed to move.</p>`);
}
function scores(data) {
  const m=animalStart(data.model??start());
  const x=oneWeight(m);
  const point=net=>{
    const guess=prediction(net,probe);
    return {weight:net.weights.say[x.index],loss:wrongness(guess.target),word:guess.word};
  };
  return {m,x,now:point(m),after:data.after?point(data.after):null};
}
export const descent = {
  usesModel:true,
  puzzle:[
    {commit:['test'],reveals:[{text:'Try the same change in the other direction.',invented:true}]},
    {commit:['choose'],reveals:[{text:'Gradient descent uses it to step',invented:true}]}
  ],
  start:()=>({at:0,seen:[],choice:''}),
  bookmark:s=>({choice:s.choice,selected:s.seen[0]}),
  resumeRound(id,saved) {
    if (id==='descent' && [...ways,'same'].includes(saved?.choice)) {
      return {at:2,seen:saved.selected==='higher'?['higher','lower']:['lower','higher'],choice:saved.choice};
    }
  },
  act(s,action,value,which,data={}) {
    if (action==='test' && ways.includes(value) && !s.seen.includes(value)) return {...s,seen:[...s.seen,value],at:s.at+1};
    if (action==='choose' && s.at===2 && ['lower','higher','same'].includes(value) && s.choice!==value) {
      const expected=better(scores(data).x);
      if (s.choice!==expected && (value!=='same'||expected==='same')) return {...s,choice:value};
    }
    return s;
  },
  draw(s,data={}) {
    const {m,x,now,after}=scores(data), direction=better(x), done=s.choice===direction;
    const guess=now.word==='.'?'a full stop':now.word===','?'a comma':`“${escape(display(m,now.word))}”`;
    const hint=m.round?`Your model’s first choice was ${guess}`:'One weight in a new model';
    const board=look(target+chart(x,s.seen,now,done&&after));
    const base={path,at:s.at,actions:'',hint,done};
    if(s.at<2) {
      const first=s.seen[0], buttons=ways.filter(id=>!s.seen.includes(id)).map(id=>choice('test',id,id==='lower'?'Test a smaller weight':'Test a larger weight'));
      return {...base,board:board+`<div class="row">${buttons.join('')}</div>`,
        goal:first?'Try the same change in the other direction.':'Test a smaller or larger value on a copy.',
        head:first?step(x[first].loss,now.loss)+'.':'Which way will help?',
        copy:first?`<p>${first==='lower'?'Lowering':'Raising'} the weight ${x[first].loss===now.loss?'left the loss unchanged':x[first].loss<now.loss?'helped':'hurt'}. The original model is still at the centre.</p>`:
          '<p>A weight helps set the chance of “purring”. We’ll change just this weight and keep the rest still, so we can see its effect.</p>'};
    }
    if (!done) {
      const choices=direction==='same'?['same',...ways]:ways;
      return {...base,board:board+`<div class="row">${choices.map(id=>choice('choose',id,heading(id),{on:s.choice===id})).join('')}</div>`,
        goal:direction==='same'?'What should you do if neither change helps?':'Choose the direction that lowers the loss.',
        head:s.choice?'That wouldn’t reduce the loss.':'Which way should this weight move?',
        copy:s.choice?'<p>Read the labels under the line. Try the other direction.</p>':
          '<p>The slope shows how the loss responds to this weight. Follow the line towards less loss.</p>'};
    }
    const finding='The <b>gradient</b> gives the slope for each weight. <b>Gradient descent</b> uses it to step towards lower loss.';
    if (!after) return {...base,board:board+detail(m,x,now),head:heading(direction)+'.',
      goal:data.model ? 'Select “Train my model” below to change just this weight.' : 'Follow the slope towards lower loss.',
      why:'See where one step puts the weight on the chart.',
      copy:`<p>${finding}</p><p>In this <b>training step</b>, only this weight can move.</p>`};
    const moved=after.weight===now.weight?'kept the same weight':after.weight<now.weight?'lowered the weight':'raised the weight';
    return {...base,board,goal:'Compare the new weight with the original point.',
      head:step(after.loss,now.loss)+' after one training step.',
      copy:`<p>Gradient descent ${moved} to make “purring” more likely. Testing both ways for all <b>${count(x.total)} weights</b> would take <b>${count(2*x.total)} guesses</b> on this one line.</p>`,
      result:`<div class="training-result" data-round="${data.after.round}">${detail(m,x,now,after)}</div>`};
  },
  tell(s,data) {
    const v=descent.draw(s,data);
    return `${v.head} ${v.copy.replace(/<[^>]+>/g,'')}`;
  },
};
