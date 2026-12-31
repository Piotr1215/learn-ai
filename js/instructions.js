// Why this job matters and what the reader can do on the first screen of
// the full activity. Later screens supply their own instructions.
import { chapters } from './structure.js';
const inference = new Set(chapters.at(-1).jobs.map(([slug])=>slug));
const jobs = {
  library: ['Prepare a file of facts and advice for your first training run.',
    'Collect the sample pages. Then choose which ones your model should learn from.'],
  model: ['See what a model learns. Train two weights and watch them change its answer.',
    'Keep the two drinks or type your own, then train. Watch the two weights.'],
  transformer: ['Find out why a model has to look back at earlier words.',
    'Read both messages. Guess whether your network can tell them apart.'],
  next: ['See how a language model writes a reply, one word at a time.',
    'Pick the next word. The bars show the chance the model gave each one.'],
  pieces: ['Make a word readable that your model has never seen.',
    'Look at the numbers the model gets. Choose how you would fix the missing one.'],
  history: ['See which problem each invention solved, from written rules to ChatGPT.',
    'Pick a year. Read what was new, then guess what the program does.'],
  neuron: ['Find out how a program learns a rule that nobody could write down.',
    'Read the three messages. Pick the word that your rule should look for.'],
  loss: ['Find out whether training helps before the model gets the word right.',
    'Train on the dog sentence, then check what happens when you change “dog” to “cat”.'],
  descent: ['Find a change to one weight that makes “purring” more likely.',
    'Try a smaller or a larger weight. Watch the dot move as the loss changes.'],
  stride: ['Help the cat purr while keeping the dog barking.',
    'Predict which will lower the loss more in two steps. Try a very small change or a very large one.'],
  layer: ['Find out what several neurons can do that one can’t.',
    'Read the message. Guess what the neuron from the last lesson answers.'],
  backpropagation: ['Find the slopes for thousands of weights from one prediction.',
    'Choose one ending. Test its weight both ways, then try to find the same direction with one prediction.'],
  exam: ['Find out whether the model can finish a question after practising sentences.',
    'Choose which pair of lines will tell you something new.'],
  counting: ['Find out why counting the most common next word can still give a wrong answer.',
    'Choose one line to repeat. The counter will use the most common ending after “is”.'],
  rows: ['See how a model might suggest a drink for a kitten after reading mostly about cats.',
    'Pick two words that fit “The … sleeps on the sofa.” Watch what happens to their distance in the picture.'],
  attention: ['Find out how a word takes information from the words before it, and which of them the answer needs.',
    'Read both sentences. They differ in one word and end in the same one.'],
  heads: ['Work out how two parts of a model can look for different clues in the same list.',
    'Choose what guests write on their badges. Each guest can only see people who arrived earlier.'],
  layers: ['Find out why a model needs many layers and can’t answer after the first one.',
    'Read the unfinished sentence about Maya’s parcel. Run the first layer and look at the model’s best guess.'],
  chances: ['Find out why the same question can get two answers, and how much you can trust either one.',
    'Spin again. Watch where the pointer lands and check whether the sizes of the slices changed.'],
  bert: ['Choose a tool that can use the end of a sentence to fill a missing word.',
    'Try a new beginning and a new ending separately. Compare the word that fills the gap.'],
  reading: ['Turn an ordinary page into examples a model can learn from without a teacher writing an answer key.',
    'Estimate how many guesses the sentence offers. Then tap each word or punctuation mark to see what the model can check.'],
  scale: ['Find out what can make training faster and what can help the model make fewer mistakes.',
    'Move blocks of text until both cards finish by noon. Tap or drag them.'],
  base: ['Get a useful answer from a model that has only been pretrained.',
    'Read the question. Guess what the model writes after it.'],
  replies: ['Teach a model your way of answering, so that nobody has to ask for it.',
    'Read the message. Choose the reply that the model should learn from.'],
  preference: ['Turn a model that continues text into one that replies the way people like.',
    'Read the customer’s message. Choose the reply you’d rather get.'],
  practice: ['Reward right answers with a program, and find out what the model learns from it.',
    'Read the four answers. Choose what the program should check.'],
  lora: ['Give two teams their own version of one model without storing it twice.',
    'Read both messages. Choose how to give each team its own order.'],
  sure: ['Find out why a model can make something up and sound so certain.',
    'Read the beginning of the sentence. Guess how the model finishes it.'],
  memory: ['Find out why a chat can lose a detail you gave it earlier.',
    'Read the chat. Guess whether the model can answer the last question.'],
  uneven: ['Check why a model that uses a word correctly can still count its letters wrong.',
    'Choose a word for the model. It’ll get two jobs with it.'],
  tools: ['Get the right count from a model that can’t count letters.',
    'Choose a word. Then guess what the model writes when it can ask a program for help.'],
  attacks: ['Protect a private code from a stranger’s email.',
    'Read what goes into the model. Then guess what it writes.'],
  whole: ['Explain how a chat turns your question into a whole reply.',
    'Choose a question. You’ll follow it all the way to the last word of the reply.']
};
// Lessons that explain something a reader needs to know, but don't train the reader's model.
// tests/kinds.test.mjs compares this list with what each exercise really does.
export const background = {
  next: 'You choose each word from a recorded model’s suggestions.',
  pieces: 'It shows what a model needs before it can read your text.',
  transformer: 'You compare two small transformers from the same starting weights.',
  history: 'It shows where the ideas in this course come from.',
  heads: 'It shows how a large model follows several clues at once.',
  layers: 'It shows what the many layers of a large model do.',
  chances: 'It shows how a chat picks a word from a model’s guesses.',
  bert: 'It shows a different kind of model, one that fills gaps.',
  base: 'You compare recorded replies to different prompts. One model wrote them all, and its weights stay the same.',
  sure: 'It shows when you can trust what a trained model says.',
  memory: 'It shows what a trained model can use while it answers.',
  uneven: 'It shows what a trained model can and can’t see.',
  tools: 'It shows how a trained model gets help from a program.',
  attacks: 'It shows how an app limits what a trained model can give away.',
  whole: 'It uses the weights you trained in the other lessons to write a reply.',
};
export const modelNow = slug => inference.has(slug) ? `Inference keeps your weights fixed. ${background[slug]}` :
  background[slug] ? `This lesson is background and doesn’t train your model. ${background[slug]}` :
  slug === 'library' ? 'Try a first training run on the text you keep. We’ll open the model and see how it works in the next stage.' :
  slug === 'rows' ? 'You’ll train it on sentences about cats and buses, then test it on a kitten.' :
  slug === 'attention' ? 'It needs the sentences about places. If it hasn’t practised them yet, you train it here.' :
  slug === 'counting' ? 'You train it on the same lines as the counter.' :
  slug === 'exam' ? 'You test it, then train it on more examples.' :
  slug === 'loss' ? 'You train it on the dog sentence, then correct its guess for the cat.' :
  slug === 'model' ? 'You train it in this exercise.' : 'You train it at the end of this exercise.';
export const purpose = slug => jobs[slug][0];
export const firstMove = slug => jobs[slug][1];

export function instruction(lesson, view, state, data) {
  if ((view.setup || lesson.slug==='exam' || lesson.slug==='attention') && view.goal) return view.goal;
  if (state.quiz) return view.goal || 'Choose the answer you would give a friend. Read the explanation before you go on.';
  if (view.done) return lesson.slug === 'whole' ? 'Take the final quiz or read how the model wrote its answer.' : 'Read the explanation below or continue to the next lesson.';
  const first = lesson.play.start();
  if (view.at === first.at && (view.goal === lesson.play.draw(first, data).goal) && !view.pulse && !state.running) {
    return firstMove(lesson.slug);
  }
  return view.goal || lesson.task;
}
