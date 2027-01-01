// Explanations stay next to the file, the dials and the guess they describe.
import { escape as e } from './html.js';
import { asLine } from './model-path.js';
import { decimal, pct } from './model-report.js';
import { START, cut } from './shared-model.js';
import { capital, many, outcome, scoredPosition, wordName } from './training-steps.js';

export function story(scene, update, phase) {
  const {before,after,hits,predictions,directions,moves}=update;
  const {answer,source,input,model}=scene;
  const first=!before.step && model.round===1;
  const changed=moves.filter(Boolean).length;
  const drift=moves.some((m,i)=>m && !directions[i]);
  const reversed=moves.some((m,i)=>m && directions[i] && directions[i]!==m);
  const seen=hits ? `Our example came up ${hits===1?'once':hits+' times'}.` : 'This prediction was outside the batch. We test it separately.';
  const grades=`${many(predictions,'prediction')} across ${many(after.batch.length,'sample')}`;
  const token=wordName(model,input);
  const rest=scene.prompt.filter(word=>word!==input);
  const context=rest.length && scene.prompt.at(-1)===input && rest.length===scene.prompt.length-1 && rest.length<=5 ?
    `“${capital(asLine(model,rest))}”` : 'the other words';
  switch (phase) {
    case 0:
      return {
        label:first?'Where do weights start?':'What do weights do?',
        hint:first?'Each dial starts with a small random number so the model can learn different patterns.':
          'The next guess uses the numbers the model learned in earlier updates.',
        heading:`What do the five dials show?`,
        body:`They show five numbers the model uses to represent “${token}”. Other weights ${rest.length?`combine that row with ${context}`:'use that row'} to score each possible ending.`
      };
    case 1:
      return {
        label:'Same weights', hint:'Checking the guess leaves the dials where they are.',
        heading:before.right?'A match can still have a cost.':`The file says “${answer}”.`,
        body:`Line ${source+1} supplies the answer. The model gave it ${pct(before.chance)}. The loss function measures the error. The higher that chance, the lower the loss.`
      };
    case 2:
      return {
        label:'Backpropagation', hint:directions.some(Boolean)?
          'Arrows show which way would help this batch. The needles stay still.' :
          'This batch gives no direction for these weights. The needles stay still.',
        heading:'Trace the errors back to the weights.',
        body:`The program works backwards from ${grades}. A line can come up more than once. ${seen}`
      };
    case 3:
      return {
        label:'The optimiser', hint:changed ? 'It changes the weights. Faint marks show the old settings.' :
          'These weights held still. Other weights can change in the same step.',
        heading:changed?'Now the weights change.':'These dials stayed still.',
        body:drift?'A needle can turn even without an arrow. The optimiser remembers earlier slopes and their effects can carry over.':reversed?'The optimiser also remembers earlier steps. A weight can keep moving against the latest arrow.':
          `The optimiser uses the directions it found${before.step || scene.model.round>1?' and what it remembers from previous steps':''} to make one update. ${changed?'We magnify the movement so you can see it.':'Watch the next guess.'}`
      };
    default:
      return { label:after.step<scene.steps ? `Used in update ${after.step+1}` : 'End of this run',
        hint:`Many weights link “${token}” to “${answer}”. Replaying leaves your saved model unchanged.`,
        ...outcome(scene,update) };
  }
}

const line=(model,words)=>e(capital(asLine(model,words)));
const option=(model,entry)=>e(wordName(model,entry.word));

export function readout(kind,scene,update,phase) {
  const {lines,source,prompt,answer,model,weights,width}=scene;
  const {before,after,predictions,hits}=update;
  if (kind==='file') {
    const file=lines.map((words,i)=>`<li${i===source?' class="tl-selected"':''}>${i===source ?
      `${line(model,prompt)} <mark>${e(answer)}</mark>${e(asLine(model,words.slice(prompt.length+1)).replace(/^(?![.,?!:]|$)/,' '))}` :
      line(model,words)}</li>`);
    const sample=cut(lines[source])[0];
    return [scene.sample?'Sample training file':'Your training file',`<p>${scene.sample?'The sample has':'You kept'} ${many(lines.length,'line')}. Each position after the first gives the model a word to predict. The program covers that word and lets the model see only what came before it.</p>
      <ol>${file.join('')}</ol>
      <h4>How line ${source+1} becomes ${many(sample.words.length-sample.from,'prediction')}</h4>
      ${windows(model,sample,prompt.length)}
      <p>The program adds the word from the file to the beginning for the next prediction, even when the model guessed wrong.${lines[source].length>sample.words.length?' For this long line we show the first window. The program then moves on one word at a time.':''}</p>
      ${scene.sample?'':'<p class="sub">The program reads the text you kept in this tab. The exercise also lets you inspect the original pages and their JSON Lines records.</p>'}`];
  }
  if (kind==='choices') {
    const frame=phase===4 ? after : before;
    return ['All the choices',`<p>${frame.step?'After '+many(frame.step,'update')+' in this run.':'Before the first update in this run.'} ${phase===3?'The weights just moved. Repeat makes a fresh prediction.':''}</p>
      <ol class="tl-full-list">${frame.choices.map((entry,i)=>`<li${phase>0&&entry.word===scene.target?' class="tl-selected"':''}><span>${i+1}</span> <b>${option(model,entry)}</b> <span>${pct(entry.share)}</span></li>`).join('')}</ol>`];
  }
  if (kind==='batch') {
    const counts=after.batch.map(b=>b.words.length-b.from);
    return [`Update ${after.step} · The batch`,`<p>One training run makes ${scene.steps} updates. For this one, the program picked ${many(after.batch.length,'sample')} at random. This group is a <strong>batch</strong>. A line can come up more than once.</p>
      <p class="tl-sum">${counts.join(' + ')} = ${many(predictions,'prediction')} → one update</p>
      <p>${hits ? `Our prediction of “${e(answer)}” came up ${hits===1?'once':hits+' times'}.` :
        'Our prediction was outside this batch. We test it to see whether practice on other words helped.'} Open a line to see each prediction.</p>
      <ol>${after.batch.map((b,i)=>`<li><details><summary>${b.older?'Earlier practice':`Line ${b.line+1}`} · ${many(counts[i],'prediction')}<small>${line(model,b.words)}</small></summary>${windows(model,b,scoredPosition(b,prompt,scene.target))}</details></li>`).join('')}</ol>`];
  }
  const term=e(wordName(model,scene.input));
  const index=update.moves.findIndex(Boolean), slot=index<0?0:index;
  const a=before.values[slot], b=after.values[slot], slope=after.slopes[slot];
  const exact=(value,other)=>{
    let digits=6;
    while (digits<15 && ((value!==other && value.toFixed(digits)===other.toFixed(digits)) ||
      (value!==0 && Number(value.toFixed(digits))===0))) digits++;
    return value.toFixed(digits).replace(/^-/,'−');
  };
  const formula=a!==b && Math.abs(b-a)<1e-6 ?
    `${exact(a,b)} → ${exact(b,a)} (${a<b?'up':'down'} by less than 0.000001)` :
    `${exact(a,b)} ${b<a?'−':'+'} ${decimal(Math.abs(b-a),6)} ≈ ${exact(b,a)}`;
  return ['Where do weights come from?',`<p>Before training, the program gives each word a row of small random numbers. Starting with differences lets the model learn different patterns. The numbers are called <strong>weights</strong>.</p>
    <p>We tried several starting points and chose one that shows the lessons clearly. A number called a <strong>seed</strong> (${START}) lets the program generate that same sequence again. Further training keeps the weights you’ve learned. New words get new rows.</p>
    <h4>What do these five numbers do?</h4>
    <p>“${term}” has ${width} numbers in its row. These dials show five. The model combines this row with the rest of the line to score possible endings. The link to “${e(answer)}” depends on many weights working together.</p>
    <p>Before the first update, the program picked the five numbers in this row where a tiny change would affect the error on this line most. Other numbers can matter more on another line.</p>
    <h4>Dial ${slot+1} · Update ${after.step}</h4>
    <p>Old weight ${b<a?'minus':'plus'} the change gives the new weight. These are your model’s numbers, rounded.</p>
    <p class="tl-sum">${formula}</p>
    <details><summary>How does the program choose the change?</summary>
      <p>Trace finds a <strong>slope</strong> for each weight. A positive slope means that raising this number a little would raise the error. A negative slope means it would lower the error.</p>
      <p>Plain gradient descent uses this rule. The <strong>learning rate</strong> sets the size of the step.</p>
      <p class="tl-sum">New weight = old weight − learning rate × slope</p>
      <p>Your first lesson uses an optimiser called <strong>Adam</strong>. It keeps track of recent slopes and how large they were. It uses both to choose a step for each weight. That’s why the actual change above can differ from the simple rule.</p>
      <p>For dial ${slot+1}, the slope in this batch was ${slope && Math.abs(slope)<1e-6 ? `just ${slope<0?'below':'above'} 0` : decimal(slope,6)}. ${update.directions[slot]===0?'The batch gave no direction for this number.':`Trace suggested a small ${update.directions[slot]>0?'increase':'decrease'}.`} ${a===b?'The weight stayed still.':`Adam ${a<b?'raised':'lowered'} it.`}</p>
    </details>
    <details><summary>All five dials before and after this update</summary>
      <ol class="tl-values">${weights.map(({index},i)=>{
        const x=before.values[i], y=after.values[i], d=update.directions[i];
        return `<li><small>Dial ${i+1} · Number ${index%width+1} · Trace suggested ${d===0?'no change':d>0?'an increase':'a decrease'}</small>${exact(x,y)} → ${exact(y,x)}</li>`;
      }).join('')}</ol><p class="sub">We magnify movement and centre the dials again after a jump to a later group of steps.</p>
    </details>`];
}

// The same slice and first scored position that the trainer used.
function windows(model,{words,from},focus) {
  return `<table class="tl-windows"><thead><tr><th>What the model sees</th><th>Next in the file</th></tr></thead>
    <tbody>${words.slice(from).map((w,i)=>`<tr${i+from===focus?' class="tl-selected"':''}><td>${line(model,words.slice(0,i+from))}</td><td>${e(wordName(model,w))}</td></tr>`).join('')}</tbody></table>`;
}
