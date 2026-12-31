// A correction is practice on the reader's model. As in the lessons,
// predicting a word on its own has no effect on future guesses.
import { ask, encode, LONGEST, unknown, recipes, widthOf } from './shared-model.js';
import { promptText } from './word-picker.js';

export const equal = (a,b) => a.length===b.length && a.every((t,i)=>b[i]===t);
// Rehearse predictions for unrelated subjects. The teacher never supplies
// the ending here. Keep the same subject free to change on a second line.
const animals=['cat','kitten'], vehicles=['bus','car'];
const subjects=[...animals,...vehicles];
const places=['','in town','in the street','in the garden','in the car','on the bus','on the sofa'];
const examples=places.flatMap((place,i)=>(i>3?animals:subjects).flatMap(subject=>{
  const start=encode(`The ${subject} ${place}`);
  return [[...start,'drinks'],[...start,...(animals.includes(subject)?['sleeps','on','the']:['needs','new'])]];
}));
for (const weather of ['cold','warm']) for (const time of ['morning','day','evening']) {
  for (const who of subjects) examples.push(['on','a',weather,time,'the',who,'drinks']);
}
function subjectOf(line) {
  const pos=line[0]==='on' && line[1]==='a'?4:0;
  // Accept "On a cold morning cat drinks" as well as "the cat drinks".
  return line[pos]==='the'?line[pos+1]:line[pos];
}
export function otherAnswers(model,tokens) {
  if(widthOf(model)===16 || !model.learned.some(pack=>pack.id==='embeddings')) return [];
  const subject=subjectOf(tokens);
  return examples.filter(line=>subjectOf(line)!==subject && !unknown(model,line).length)
    .map(line=>[...line,ask(model,line).word]);
}

export function feedbackRecipe(model,input,ending) {
  const tokens=encode(input), answer=encode(ending);
  if (!tokens.length || tokens.length>=LONGEST || !answer.length || answer.length>20 ||
    unknown(model,[...tokens,...answer]).length) throw Error('Choose a line and an ending your model can read.');
  const recipe=recipes.correction(tokens,answer,{reply:true});
  // A typed drink token can contain spaces. Its numeric id still denotes
  // a different prefix from the same spelling assembled as ordinary words.
  recipe.id='example-'+JSON.stringify(tokens);
  recipe.personal=true;
  const recall=otherAnswers(model,tokens);
  if(recall.length) recipe.recall=recall;
  recipe.probes[0].text=promptText(model,tokens);
  return recipe;
}

export function complete(model, prompt, length) {
  const tokens=encode(prompt), added=[];
  while(added.length<length) added.push(ask(model,[...tokens,...added]).word);
  return added;
}

// Score both versions from the missing word on. The right-hand words are
// predictions too. They were never available to the first prediction.
export function compareGap(model, tokens, position, candidates) {
  if(position<1 || position>=tokens.length || !Number.isInteger(position)) throw Error('Choose a gap after the first word.');
  return candidates.map(word=>{
    const line=tokens.slice();
    line[position]=word;
    let score=0;
    for(let i=position;i<line.length;i++) {
      const guess=ask(model,line.slice(0,i));
      score+=Math.log(guess.shares[model.words.indexOf(line[i])]);
    }
    return {word,line,score};
  }).sort((a,b)=>b.score-a.score);
}
