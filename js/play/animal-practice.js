// A direct link can miss the dog example from Loss. Let the reader train
// it once on the same weights. A talk and the offline walkthrough have
// no history, so they run the identical example on their own copy.
import { start, teach } from '../shared-model.js';
import { animalRecipe } from '../model-animals.js';
import { go, look } from '../kit.js';

const fresh = start(), copies = new WeakMap();
const missing = model => !model.words.includes('barking') || !model.words.includes('purring');
const setup = (s,data) => data.model && !s.dog && missing(data.model);
function prepared(data) {
  const model=data.model ?? fresh;
  if (!missing(model)) return data;
  if (!copies.has(model)) copies.set(model,teach(model,animalRecipe('dog',model)).model);
  return {...data,model:copies.get(model),demo:!data.model};
}

export function withDog(play) {
  return {
    ...play,
    resumeRound(id,saved) {
      return id==='dog' ? {...play.start(),dog:true} : play.resumeRound(id,saved);
    },
    act(s,action,value,which,data={}) {
      if (setup(s,data)) return action==='practise' && value==='dog' ? {...s,dog:true}:s;
      return play.act(s,action,value,which,prepared(data));
    },
    draw(s,data={}) {
      if (setup(s,data)) return {at:0,done:false,actions:'',setup:true,
        hint:'Your model · first example',head:'Will the cat bark too?',
        goal:'Train on the dog sentence, then check the next word for the cat.',
        board:look('<p class="target-line">The dog is <mark>barking</mark>.</p><p class="target-line">The cat is …</p>')+
          go('practise','dog','Train on “The dog is barking”'),
        copy:'<p>Your model hasn’t seen both endings yet. We’ll teach it “barking” first, then work out how to make “purring” more likely for the cat.</p>'};
      const ready=prepared(data), view=play.draw(s,ready);
      if(ready.demo) view.hint='Example model · practised “The dog is barking”';
      return view;
    },
    tell(s,data={}) {
      const view=this.draw(s,data);
      return `${view.head} ${view.copy.replace(/<[^>]+>/g,' ')}`.replace(/\s+/g,' ').trim();
    }
  };
}
