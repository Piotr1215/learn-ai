import { trial } from './model-evidence.js';
import { prepare, widthOf } from './shared-model.js';

const words = ['the', 'cat', 'is', 'purring', 'dog', 'barking'];
const cat = () => ({ words: ['the', 'cat', 'is', 'purring'], from: 3 });
const catProbe = () => ({ text: 'The cat is', target: 'purring' });

// The largest rate is a two-step preview. Only the smaller rates can be kept.
export const rates={tiny:0.001,middle:0.1,large:2};
// The v1 model keeps the original steps so old courses remain repeatable.
// When many inputs add up to each answer a smaller shared step can be enough.
export const ratesFor=model=>model && widthOf(model)===16 ? rates :
  {tiny:0.001,middle:0.03,large:2};
export function animalRecipe(slug,model,selection) {
  const legacy=model && widthOf(model)===16;
  const pace=ratesFor(model);
  if (slug === 'counting') {
    const prior=animalRecipe('stride',model);
    const cards=prior.cards.flatMap((card,i)=>Array.from({length:i===Number(selection==='dog')?2:3},()=>({...card,words:[...card.words]})));
    // A fresh model has to separate two endings after the same word.
    // Twenty smaller steps left it repeating the majority ending.
    return {...prior,id:slug,steps:legacy?20:40,rate:legacy?0.2:pace.middle,cards,words:['kitten']};
  }
  if (slug === 'stride') {
    const dog=animalRecipe('dog',model);
    return {id:slug,method:'gradient',steps:20,rate:selection==='tiny'?pace.tiny:pace.middle,
      initialWords:[...words], cards:[cat(),...dog.cards],probes:[catProbe(),...dog.probes]};
  }
  if (slug === 'descent') {
    const test=oneWeight(animalStart(model));
    // A large change to the shared output weight can make both animals purr.
    // The change in the word score is rate * input² * (1 - chance).
    // Limit this one step to 1.6 points on any history. This also keeps
    // the changed weight inside the chart: its move is at most 2.
    const rate=legacy ? 0.25 : Math.min(2.5, 1.6/(test.input*test.input));
    return { ...animalRecipe('loss',model), id:slug, onlySay:test.index, rate };
  }
  if (slug === 'dog') return {
    id:slug, method:'gradient', reviewLater:true, cards:[{words:['the','dog','is','barking'],from:3}],
    initialWords:[...words], probes:[{text:'The dog is',target:'barking'}], steps:50, rate:legacy?0.11:0.011
  };
  // The added layer gives a correction two routes to the answer. Keep
  // the smaller first step there so the dog can keep its own ending.
  if (slug === 'loss' || slug === 'backpropagation') return {
    id: slug, method: 'gradient', reviewLater: true, cards: [cat()],
    initialWords: [...words], probes: [catProbe()], steps: 1, rate: legacy || slug==='loss' || model?.weights?.up ? 0.01 : pace.middle
  };
  return null;
}

export function animalStart(model) {
  return prepare(model, animalRecipe('loss',model));
}

export function oneWeight(prepared) {
  return trial(prepared,catProbe(),0.05);
}

// A question rearranges the same three words. Keep both tests out of practice.
export function animalTest(model) {
  const prior=animalRecipe('stride',model);
  const questions=prior.cards.map(({words})=>({text:'Is the '+words[1],target:words[3]}));
  const varied=prior.cards.map(({words})=>({words:['is','my',words[1],words[3]],from:3}));
  return {...prior,id:'exam',rate:model && widthOf(model)===16?0.3:prior.rate,cards:[...prior.cards,...varied],probes:questions};
}
