// A test the learner can read in one glance. The model sees the same
// three words in a new order. Neither test line appears on a training card.
import { choice, go, look, more } from '../kit.js';
import { escape } from '../html.js';
import { ask, start, teach, unknown } from '../shared-model.js';
import { animalRecipe, animalTest } from '../model-animals.js';
import { display } from '../model-path.js';
import { numberOf } from '../structure.js';
import { copies, surprise } from './library.js';

const path=['Choose a test','Check the guesses','Change the practice file'];
const sentences=animalRecipe('stride'), questions=animalTest().probes;
const init=()=>({at:0,warmed:false,again:false,leaked:false});
const answers=(m,lines)=>lines.map(p=>({...p,word:ask(m,p.text).word}));
const right=lines=>lines.every(p=>p.word===p.target);
const missing=m=>sentences.cards.some(c=>unknown(m,c.words).length);
let example;
const demo=()=>example??=teach(start(),sentences).model;
const needsPractice=(s,m)=>m && !s.warmed && (missing(m) || !right(answers(m,sentences.probes)));
const shown=(m,w)=>w==='.'?'a full stop':w===','?'a comma':escape(w==='i'?'I':display(m,w));
const moves=(action,list)=>`<div class="exam-options" data-after-reading>${list.map(([id,label])=>choice(action,id,label)).join('')}</div>`;
const recordedComparison = growing => {
  if (!growing) return '';
  const [early, late] = copies;
  const score = kind => [early, late].map(step => surprise(growing, step, kind));
  const practiceScores = score('practice'), newScores = score('new');
  return `<section class="exam-recording"><h3>Recorded copies from lesson ${numberOf('reading')}</h3><p>After more practice, the late copy was less surprised by familiar notes and more surprised by new notes. Lower scores mean fewer surprises.</p><table><thead><tr><th scope="col">Notes</th><th scope="col">Early copy · step ${early}</th><th scope="col">Late copy · step ${late}</th></tr></thead><tbody><tr><th scope="row">Practised</th><td>${practiceScores[0]}</td><td>${practiceScores[1]}</td></tr><tr><th scope="row">New</th><td>${newScores[0]}</td><td>${newScores[1]}</td></tr></tbody></table></section>`;
};

function pairs(model,lines,after) {
  const guess=p=>`<td class="${p.word===p.target?'hit':'miss'}">${shown(model,p.word)} ${p.word===p.target?'✓':'✗'}</td>`;
  return `<table class="exam-pairs"><thead><tr><th scope="col">Question</th>${after?'<th scope="col">Before</th><th scope="col">After</th>':'<th scope="col">First choice</th>'}</tr></thead>
    <tbody>${lines.map((p,i)=>`<tr><th scope="row"><b>Is</b> ${p.text.slice(3)} …?<span>Want “${p.target}”</span></th>${guess(p)}${after?guess(after[i]):''}</tr>`).join('')}</tbody></table>`;
}
const file=kind=>`<div class="exam-file">${['cat','dog'].map((animal,i)=>`<p>Is <mark>${kind}</mark> ${animal} ${questions[i].target}?</p>`).join('')}</div>`;
const practice=(model,lines)=>`<div class="exam-file">${lines.map(p=>`<p>${p.text.slice(0,-3)} <b>is</b> <mark>${shown(model,p.word)}</mark>.</p>`).join('')}</div>`;

export const exam={
  usesModel:true,
  needs:['growing'],
  puzzle:[
    {commit:['test'],reveals:[{text:'Both questions passed.',invented:true}]},
    {commit:['add'],reveals:[{text:'That would give away the test.',invented:true},{text:'A practice score alone couldn’t tell us that.',invented:true}]},
  ],
  start:init,
  bookmark:s=>({phase:s.warmed?'primer':'ready',choice:s.leaked?'leak':'vary',selected:s.again?'old':'new'}),
  resumeRound(id,saved) {
    if(id==='animals') return {...init(),warmed:true};
    if(id==='exam' && ['primer','ready'].includes(saved?.phase) && ['leak','vary'].includes(saved.choice) && ['old','new'].includes(saved.selected))
      return {at:2,warmed:saved.phase==='primer',leaked:saved.choice==='leak',again:saved.selected==='old'};
  },
  act(s,name,value,which,data={}) {
    if (needsPractice(s,data.model)) return name==='prime' && value==='animals' ? {...s,warmed:true}:s;
    if (s.at===0 && name==='test') {
      if(value==='old' && !s.again) return {...s,again:true};
      if(value==='new') return {...s,at:1};
    }
    if (s.at===1 && name==='add') {
      if(value==='leak' && !s.leaked) return {...s,leaked:true};
      if(value==='vary') return {...s,at:2};
    }
    return s;
  },
  draw(s,data={}) {
    const base={path,at:s.at,done:false,actions:''};
    if(needsPractice(s,data.model)) return {...base,hint:'Your model · two practice lines',
      board:look('<p class="target-line">The cat is <mark>purring</mark>.</p><p class="target-line">The dog is <mark>barking</mark>.</p>')+
        go('prime','animals','Train on both sentences'),
      goal:'Train on the two sentences. Then choose a way to test your model.',
      head:'Can it use the same words in a question?',
      copy:'<p>Start by teaching your model how each sentence ends. We’ll keep the questions out of its practice file.</p>'};
    const m=data.model && !missing(data.model) ? data.model:demo();
    const own=data.model?'Your model':'Example model';
    const old=answers(m,sentences.probes);
    if(s.at===0) return {...base,hint:own+' · familiar sentences',
      board:look(practice(m,old))+moves('test',[...(s.again?[]:[['old','Repeat the two sentences']]),['new','Turn them into questions']]),
      goal:s.again?'Turn the sentences into questions. Watch “is” move to the front.':'Choose a test that can show you something new.',
      head:s.again?'Same test, same answers.':right(old)?'Both endings are right. Is that enough?':'Will changing the order change its guesses?',
      copy:s.again?'<p>It already practised these lines. Repeating them tells you nothing about a question it hasn’t seen.</p>':
        '<p>The cat should be purring and the dog should be barking. Try the same words in a different order.</p>'};
    const tested=answers(m,questions);
    if(s.at===1) {
      const both=right(tested);
      const lesson=right(old)&&!both ? 'Getting the practice lines right but missing new ones can be a sign of <b>overfitting</b>.' :
        'A model that does well in practice but poorly on new lines shows signs of <b>overfitting</b>.';
      return {...base,hint:own+' · same words in a new order',
        board:look(pairs(m,tested))+moves('add',[...(s.leaked?[]:[['leak','Practise “Is the cat …?” and “Is the dog …?”']]),['vary','Practise “Is my cat …?” and “Is my dog …?”']]),
        goal:'Choose new practice lines without giving away the test questions.',
        head:s.leaked?'That would give away the test.':both?'Both questions passed.':right(old)?'The sentences passed. The questions caught a mistake.':'A question still trips it up.',
        copy:s.leaked?'<p>Those are the exact questions we’re using to test the model. Change “the” to “my” to keep them out of practice.</p>':
          `<p>${lesson} <b>Held-out data</b> means examples kept out of training so we can test for this.</p>`};
    }
    const after=data.model?data.after:teach(m,animalTest()).model;
    if(!after) return {...base,done:true,hint:'Two new practice lines',
      board:look(file('my')),head:'Keep the test questions out.',
      goal:'Select “Train my model” to add the new examples and check the same test.',
      why:'Your model will practise the two sentences and these two questions.',
      copy:'<p>It will practise questions with “my”. We’ll still test with “the”.</p>'};
    const now=answers(after,questions), kept=answers(after,sentences.probes);
    const head=right(now)?right(tested)?'Both questions still pass.':'Both questions pass now.':'The test still catches a mistake.';
    const verdict=right(now)?'It finished both questions without practising either one.':'It still needs more than these examples to get both questions right.';
    return {...base,done:true,hint:data.model?'Your model · same test as before':'Example model · practised with “my”',head,
      board:look(pairs(m,tested,now)),goal:'Compare the answers to the questions you kept out.',
      copy:`<p>${verdict} A practice score alone couldn’t tell us that.</p>`,
      result:`<div class="training-result" data-round="${after.round}">${more('Did it keep the original answers?',practice(after,kept)+
        '<p>We used this test to choose a change. For an independent check, we’d need fresh questions.</p>')}${recordedComparison(data.growing)}</div>`};
  },
  tell(s,data) {
    const v=exam.draw(s,data);
    return [v.head,v.board,v.copy].join(' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  },
};
