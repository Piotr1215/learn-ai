import { trial } from './model-evidence.js';
import { prepare } from './shared-model.js';

const words = ['the', 'cat', 'is', 'purring', 'dog', 'barking'];
const cat = () => ({ words: ['the', 'cat', 'is', 'purring'], from: 3 });
const catProbe = () => ({ text: 'The cat is', target: 'purring' });

// The largest rate is a two-step preview. Only the smaller rates can be kept.
export const rates={tiny:0.001,middle:0.1,large:2};
export function animalRecipe(slug,model,selection) {
  if (slug === 'counting') {
    const prior=animalRecipe('stride');
    const cards=prior.cards.flatMap((card,i)=>Array.from({length:i===Number(selection==='dog')?2:3},()=>({...card,words:[...card.words]})));
    return {...prior,id:slug,rate:0.2,cards,words:['kitten']};
  }
  if (slug === 'stride') {
    const dog=animalRecipe('dog');
    return {id:slug,method:'gradient',steps:20,rate:selection==='tiny'?rates.tiny:rates.middle,
      initialWords:[...words], cards:[cat(),...dog.cards],probes:[catProbe(),...dog.probes]};
  }
  if (slug === 'descent') {
    const test=oneWeight(animalStart(model));
    // A large change to the shared output weight can make both animals purr.
    return { ...animalRecipe('loss'), id:slug, onlySay:test.index, rate:0.25 };
  }
  if (slug === 'dog') return {
    id:slug, method:'gradient', reviewLater:true, cards:[{words:['the','dog','is','barking'],from:3}],
    initialWords:[...words], probes:[{text:'The dog is',target:'barking'}], steps:50, rate:0.11
  };
  if (slug === 'loss' || slug === 'backpropagation') return {
    id: slug, method: 'gradient', reviewLater: true, cards: [cat()],
    initialWords: [...words], probes: [catProbe()], steps: 1, rate: 0.01
  };
  return null;
}

export function animalStart(model) {
  return prepare(model, animalRecipe('loss'));
}

export function oneWeight(prepared) {
  return trial(prepared,catProbe(),0.05);
}

// A question rearranges the same three words. Keep both tests out of practice.
export function animalTest() {
  const prior=animalRecipe('stride');
  const questions=prior.cards.map(({words})=>({text:'Is the '+words[1],target:words[3]}));
  const varied=prior.cards.map(({words})=>({words:['is','my',words[1],words[3]],from:3}));
  return {...prior,id:'exam',rate:0.3,cards:[...prior.cards,...varied],probes:questions};
}
