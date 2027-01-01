// A replay is a set of observations from one training run. Only adjacent snapshots
// describe a single update. There is deliberately no interpolation between batches.
import { ask, widthOf } from './shared-model.js';
import { asLine, display } from './model-path.js';
import { count, ranked } from './tiny.js';
import { pct } from './model-report.js';

export const phases = ['Predict', 'Compare', 'Trace', 'Adjust', 'Repeat'];
export const capital = text => text.replace(/^\p{L}/u, c => c.toUpperCase());
export const wordName = (model, word) => word === '.' ? 'full stop' : word === ',' ? 'comma' : display(model, word);
export const place = n => `${n}${n%100 >= 11 && n%100 <= 13 ? 'th' : ['th','st','nd','rd'][n%10] ?? 'th'}`;
export const many = (n, term) => `${n.toLocaleString('en-US')} ${term}${n===1?'':'s'}`;

function question(words, prompt, target) {
  return words[prompt.length] === target && prompt.every((w,i) => w === words[i]);
}

// A long file line can appear in several windows. Only one may score this word.
export function scoredPosition(sample, prompt, target) {
  return sample.from<=prompt.length && question(sample.words,prompt,target) ? prompt.length : -1;
}

function snapshot(frame, model, target) {
  const choices = ranked(frame.chances, model.words);
  const position = choices.findIndex(c => c.word === target);
  return { ...frame, choices, rank:position+1, chance:choices[position].share,
    winner:choices[0].word, right:choices[0].word === target };
}

// Dials magnify movement around the start of each continuous stretch of steps.
// Use one scale for the five needles and keep it through the next replayed step.
// A zero change always leaves the needle in exactly the same place.
function angles(frames) {
  let start=0;
  while (start < frames.length) {
    let end=start;
    while (frames[end+1]?.step === frames[end].step+1) end++;
    const base=frames[start].values;
    let extent=0;
    for (let k=start;k<=end;k++) {
      frames[k].values.forEach((v,i)=>{ extent=Math.max(extent, Math.abs(v-base[i])); });
    }
    for (let k=start;k<=end;k++) {
      frames[k].angles=frames[k].values.map((v,i)=>Math.atan(base[i])*42 + 75*((v-base[i])/(extent || 1)));
    }
    start=end+1;
  }
}

export function replayOf(round) {
  const trace=round?.trace;
  if (!trace || trace.version!==1) return null;
  const { prompt, target, weights, frames }=trace, model=round.after;
  const lines=round.recipe.cards.map(card=>card.words ?? card);
  const source=lines.findIndex(words=>question(words,prompt,target));
  if (source<0 || !model.words.includes(target) || !weights.length) return null;
  const seen=frames.map(frame=>snapshot(frame,model,target));
  angles(seen);
  const updates=[];
  for (let i=1;i<seen.length;i++) {
    const before=seen[i-1], after=seen[i];
    if (after.step!==before.step+1 || !after.batch.length) continue;
    const batch=after.batch;
    const hits=batch.filter(b=>scoredPosition(b,prompt,target)>=0).length;
    const predictions=batch.reduce((n,b)=>n+b.words.length-b.from,0);
    const directions=after.slopes.map(v=>v===0 ? 0 : -Math.sign(v));
    const moves=after.values.map((v,j)=>Math.sign(v-before.values[j]));
    const previous=updates.at(-1)?.after.step ?? 0;
    updates.push({before,after,hits,predictions,directions,moves,skipped:before.step-previous});
  }
  if (!updates.length) return null;
  const width=widthOf(model), input=model.words[Math.floor(weights[0].index/width)];
  return { model, source, lines, prompt, target, weights, updates, width, input, size:count(model), steps:seen.at(-1).step, sample:round.slug==='sample',
    prefix:capital(asLine(model,prompt)), answer:wordName(model,target) };
}

export function outcome(scene, update) {
  const { answer }=scene, { before:b, after:a }=update;
  const change=a.chance-b.chance;
  const rank=a.rank===b.rank ? `“${answer}” stayed in ${place(a.rank)} place` :
    `“${answer}” moved from ${place(b.rank)} to ${place(a.rank)} place`;
  const heading=change>0 ?
    a.right ? b.right ? 'Right both times. Less error.' : `Now “${answer}” comes first.` :
    b.right ? 'A different word took the lead.' : 'Still wrong, but closer.' :
    change<0 ? b.right && !a.right ? 'It lost the right answer.' :
    a.right ? 'It gave the right word less chance.' : 'This prediction got worse.' :
    'The chance stayed the same.';
  const compared=pct(b.chance)===pct(a.chance) && change!==0 ?
    `The change is too small to see at this precision (${pct(a.chance)}).` :
    change===0 ? `The chance of “${answer}” is still ${pct(a.chance)}.` :
    `The chance of “${answer}” ${change>0?'rose':'fell'} from ${pct(b.chance)} to ${pct(a.chance)}.`;
  const reason=change===0 ? 'The error on this word stayed the same too.' : change>0 ?
    'That means less error on this word.' : 'An update can help some predictions and hurt others.';
  return { rank, heading, body:`${compared} ${reason}` };
}

// Show an actual input weight on a copy from the start of the run. Only its
// table needs copying. The ordinary forward pass reads all other tables as-is.
export function oneWeight(round, slot=0) {
  const model=round.before, { weights, prompt, target }=round.trace;
  const { table,index }=weights[slot], S=widthOf(model);
  const copy={...model, weights:{...model.weights, [table]:model.weights[table].slice()}};
  const first=model.weights[table][index];
  const baseline=ask(model,prompt);
  const rival=ranked(baseline.shares,model.words).find(row=>row.word!==target).word;
  const words=[rival,target];
  const shares=a=>words.map(w=>a.shares[model.words.indexOf(w)]);
  const evaluate=value=>{
    copy.weights[table][index]=value;
    const guess=ask(copy,prompt);
    return { value:copy.weights[table][index], shares:shares(guess), word:guess.word, share:guess.share };
  };
  return { first, words, initial:shares(baseline), evaluate,
    input:model.words[Math.floor(index/S)], column:index%S+1 };
}
