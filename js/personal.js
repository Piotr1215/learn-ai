// A correction is practice on the reader's model. As in the lessons,
// predicting a word on its own has no effect on future guesses.
import { ask, encode, LONGEST, unknown, recipes } from './shared-model.js';
import { promptText } from './word-picker.js';

export const equal = (a,b) => a.length===b.length && a.every((t,i)=>b[i]===t);
export function feedbackRecipe(model,input,ending) {
  const tokens=encode(input), answer=encode(ending);
  if (!tokens.length || tokens.length>=LONGEST || !answer.length || answer.length>20 ||
    unknown(model,[...tokens,...answer]).length) throw Error('Choose a line and an ending your model can read.');
  const recipe=recipes.correction(tokens,answer,{reply:true});
  // A typed drink token can contain spaces. Its numeric id still denotes
  // a different prefix from the same spelling assembled as ordinary words.
  recipe.id='example-'+JSON.stringify(tokens);
  recipe.personal=true;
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
