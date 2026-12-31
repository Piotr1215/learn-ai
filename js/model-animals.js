import { trial } from './model-evidence.js';
import { prepare } from './shared-model.js';

const words = ['the', 'cat', 'is', 'purring', 'dog', 'barking'];
const cat = () => ({ words: ['the', 'cat', 'is', 'purring'], from: 3 });
const catProbe = () => ({ text: 'The cat is', target: 'purring' });

export function animalRecipe(slug,model) {
  if (slug === 'descent') {
    const test=oneWeight(animalStart(model));
    return { ...animalRecipe('loss'), id:slug, onlySay:test.index };
  }
  if (slug === 'dog') return {
    id:slug, method:'gradient', cards:[{words:['the','dog','is','barking'],from:3}],
    initialWords:[...words], probes:[{text:'The dog is',target:'barking'}], steps:50, rate:0.03
  };
  if (slug === 'loss' || slug === 'backpropagation') return {
    id: slug, method: 'gradient', cards: [cat()],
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
