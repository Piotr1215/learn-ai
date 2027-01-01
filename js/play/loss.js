// The labels and the two checks all refer to the same prediction. The
// exercise uses copies. Only the separate Train action can keep a change.
import { escape } from '../html.js';
import { choice, go, look, more } from '../kit.js';
import { start, teach } from '../shared-model.js';
import { animalStart, animalRecipe } from '../model-animals.js';
import { lossPair, wrongness } from '../model-evidence.js';
import { prediction } from '../model-history.js';
import { display } from '../model-path.js';

const path = ['Teach the dog sentence', 'Choose a check', 'Try the other check', 'Compare the copies'];
const cat = { text:'The cat is', target:'purring' };
const line = '<p class="target-line">The cat is <mark>purring</mark>.</p>';
const word = (m,w) => w==='.' ? 'a full stop' : w===',' ? 'a comma' : `“${w==='i'?'I':display(m,w)}”`;
const options = (act,list) => `<div class="row">${list.map(([id,text])=>choice(act,id,text)).join('')}</div>`;
const marks = [['top','Was the first choice right?'], ['chance','How likely was “purring”?']];
const checks = [['a','Copy A'], ['b','Copy B'], ['tie','They tie']];
const lower = (a,b) => a===b ? 'tie' : a<b ? 'a':'b';
const name = id => id==='a' ? 'Copy A':'Copy B';

// Within each row both bars start at zero. The larger value sets the
// scale so even two tiny chances can be compared on a phone.
function track(x,y,kind) {
  const scale=Math.max(x,y);
  const width=!Number.isFinite(x)?100:scale?100*x/scale:0;
  return `<span class="error-track ${kind}" aria-hidden="true"><i style="width:${width}%"></i></span>`;
}

function compare(m,items,titles,{top,chance,loss}) {
  const likely = (v,other) => v===other ? 'Same chance' : v>other ? 'More likely':'Less likely';
  const score = (v,other) => v===other ? 'Same penalty' : v<other ? 'Smaller penalty':'Larger penalty';
  const column = (x,i) => {
    const right = x.word===cat.target;
    const other=items[1-i];
    return `<div class="guess-column"><b>${titles[i]}</b>
      <span>First choice</span><strong>${escape(word(m,x.word))}</strong>
      ${top ? `<b class="${right?'yes':'no'}">${right?'✓ Right':'✗ Wrong'}</b>` : ''}
      ${chance ? `<span>Chance of “purring”</span>${track(x.target,other.target,'likelihood')}<b>${likely(x.target,other.target)}</b>`:''}
      ${loss ? `${track(x.loss,other.loss,'penalty')}<b>${score(x.loss,other.loss)}</b>`:''}</div>`;
  };
  const scale = chance ? '<p class="sub">In each pair, the larger value fills the bar.</p>' : '';
  return look(line+`<div class="grade-pair">${items.map(column).join('')}</div>`+scale);
}
function details(items,names) {
  const rows=items.map((x,i)=>`<li>${names[i]} gave “purring” ${(100*x.target).toPrecision(6)}%. Loss was ${Number.isFinite(x.loss)?x.loss.toFixed(5):'too large to display'}.</li>`);
  return more('How the penalty is calculated',`<p>The loss function takes the chance of the word in the training line and returns a penalty. A smaller chance means a larger penalty. Compare the green bars for chances and the red bars for penalties. Each pair starts at zero and the larger value fills the bar.</p><ul>${rows.join('')}</ul><p>We use the unrounded chance, written as a number from 0 to 1. Loss is minus its natural logarithm.</p>`);
}

function trained(base,model,after) {
  const items = [model,after].map(m=>{
    const guess=prediction(m,cat);
    return {...guess,loss:wrongness(guess.target)};
  });
  const [a,b]=items, names=['Before','After one step'];
  const closer=a.word!==cat.target && b.word!==cat.target && a.loss>b.loss;
  const head = closer ? 'Still wrong, but closer.' : a.loss===b.loss ? 'The penalty stayed the same.' :
    a.loss>b.loss ? '“Purring” became more likely.' : '“Purring” became less likely.';
  const verdict = closer ? 'The number of right answers stayed at zero. “Purring” became more likely, so the <b>loss</b> fell.' : a.loss===b.loss ? 'There was no measurable change in loss on this line.' :
    (a.word===cat.target)===(b.word===cat.target)
      ? `Counting correct guesses would have missed the change. The <b>loss</b> ${a.loss>b.loss?'fell':'rose'}.`
      : `This time the first choice changed too. The <b>loss</b> ${a.loss>b.loss?'fell':'rose'}.`;
  return { ...base, hint:'Compare · Your model before and after one step', goal:'Compare the chances of the word in the training line.',
    board:compare(model,items,names,{top:true,chance:true,loss:true}), head, copy:`<p>${verdict}</p>`,
    result:`<div class="training-result" data-round="${after.round}">${details(items,names)}</div>` };
}

// The talk and the offline storyboard have no reader session. They use
// exactly the same first practice round on a fresh, disposable model.
let example;
export const loss = {
  usesModel:true,
  puzzle:{commit:['grade'],reveals:[{text:'A loss function turns',invented:true}]},
  start:()=>({at:0,seen:[],grade:''}),
  bookmark:s=>({choice:s.grade,selected:s.seen[0]}),
  resumeRound(id,saved) {
    if (id==='dog') return {at:1,seen:[],grade:''};
    if (id==='loss' && checks.some(([id])=>id===saved?.choice))
      return {at:3,seen:saved.selected==='chance'?['chance','top']:['top','chance'],grade:saved.choice};
  },
  act(s,action,value) {
    if (s.at===0) return action==='practise' && value==='dog' ? {...s,at:1} : s;
    if (action==='check' && marks.some(([id])=>id===value) && !s.seen.includes(value))
      return {...s,seen:[...s.seen,value],at:s.at+1};
    if (action==='grade' && s.at===3 && !s.grade && checks.some(([id])=>id===value))
      return {...s,grade:value};
    return s;
  },
  draw(s,data={}) {
    if (s.at===0) return {path,at:0,actions:'',done:false,
      hint:data.model?.round?'Your model · a new sentence':'A new model · a first example',
      goal:'Practise the dog sentence. Then try the same words with a cat.',
      board:look('<p class="target-line">The dog is <mark>barking</mark>.</p><p class="target-line">The cat is …</p>')+
        go('practise','dog','Train on “The dog is barking”'),
      head:'Will the cat bark too?',
      copy:'<p>The two sentences share most of their words. After practising one, will the model give the other the same ending?</p>'};
    const model=animalStart(data.model ?? (example ??= teach(start(),animalRecipe('dog')).model));
    const base={path,at:s.at,actions:'',done:Boolean(s.grade),hint:data.model?'Two copies of your model':'A new model trained on the dog sentence'};
    if (s.grade && data.after) return trained(base,model,data.after);
    const {lower:a,higher:b}=lossPair(model,cat), items=[a,b], names=['Copy A','Copy B'];
    const top=s.seen.includes('top'), chance=s.seen.includes('chance');
    const board=compare(model,items,names,{top,chance,loss:s.grade});
    if (s.at<3) return { ...base,
      board:board+options('check',marks.filter(([id])=>!s.seen.includes(id))),
      goal:s.at===1 ? 'Choose how to check the two guesses.' : top ? 'Check the chance each copy gave “purring”.':'Now check which copy got the word right.',
      head:s.at===1 ? (a.word==='barking' && b.word==='barking'?'Both copies make the cat bark.':'Which copy came closer?') : top ?
        ((a.word===cat.target)===(b.word===cat.target)?'A tie on right or wrong.':'One copy got it right.') :
        (a.target===b.target?'Both gave “purring” the same chance.':'The chances are different.'),
      copy:s.at===1 ? '<p>The model practised the dog sentence. The two copies differ in just one weight. Choose a rule for judging them. That rule is a <b>fitness function</b>.</p>' :
        top ? '<p>Counting right answers is a fitness function. If both copies are wrong, it gives them the same score.</p>' :
        '<p>The model gives each possible word a chance. Does checking which one came first tell you as much?</p>' };
    if (!s.grade) return {...base,board:board+options('grade',checks),
      goal:'Choose the copy that gave the word in the training line more chance.',
      head:'Which copy should get the smaller penalty?',
      copy:'<p>Compare the bars for “purring”. Longer means more likely. A smaller penalty means a better prediction.</p>'};
    const best=lower(a.loss,b.loss);
    const verdict=best==='tie'?'The two chances are equal, so the penalties are equal.':
      `${name(best)} gave “purring” more chance and gets a smaller penalty.`;
    return {...base,board:board+details(items,names),
      why:'Now correct the original model once. Watch for a change that counting right answers could miss.',
      goal:data.model ? 'Select “Train my model” below to check one real training step.' : 'Compare the two penalties. Which check noticed the difference?',
      head:s.grade===best?'Your check worked.':best==='tie'?'It’s a tie.':`${name(best)} came closer.`,
      copy:`<p>${verdict} A <b>loss function</b> turns the chance of the actual word into a penalty called <b>loss</b>.</p>`};
  },
  tell(s,data) {
    const v=loss.draw(s,data);
    return `${v.head} ${v.copy.replace(/<[^>]+>/g,'')}`;
  },
};
