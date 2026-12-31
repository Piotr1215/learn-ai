// Why this job matters and what the reader can do on the first screen of
// the full activity. Later screens supply their own instructions.
const jobs = {
  library: ['Decide which pages a model should learn from. Check that the file contains useful examples and leaves out private details.',
    'Press “Simulate collecting the pages”. Then decide which examples to keep. Look for opening days and the last pickup time.'],
  route: ['Find out why a model that has read a question might ask another one instead of answering.',
    'Choose a story or a book of questions. Read what follows “Why does it rain?” in the book and in the reply.'],
  model: ['Teach your model which drink to suggest when two clues point to different answers.',
    'Keep the two drinks or type your own. Train on both lines, then see what happens when both clues fit.'],
  rules: ['Find out when searching for a word misses the meaning of a sentence.',
    'Read both complaints. Tap the one you would send a new mug to, then compare your choice with a word search.'],
  next: ['Find out whether the first words of a reply can steer the advice a chat gives you.',
    'Pick a word to continue “A teapot is a …”. See which words the model suggests next.'],
  pieces: ['Find out why two messages of the same length can take up different amounts of room in a chat.',
    'Choose “te” or “po” to print two letters with one key. Compare how many boxes the same line needs.'],
  history: ['Find out why an early word suggestion could give two people the same answer when only one was right.',
    'Pick blue or gold. Check both scarf colours against the note.'],
  neuron: ['Test whether one clue gives a model enough information to tell two cases apart.',
    'Read the reports. Choose “Clip together” if one fix would help both people, or “File separately” if they need different fixes.'],
  loss: ['Decide whether a new version is improving even when both versions still give the same wrong answer.',
    'Compare the two suggestions for the cat. Choose a version or say that you need more information.'],
  descent: ['Correct a bad suggestion without making a good one worse.',
    'The model practised the cat sentence. Test the cat or the dog and compare the two endings.'],
  stride: ['Find out why a model can keep changing its mind instead of settling on a useful answer.',
    'Choose “barking” or “purring” for each animal. Try the giant correction and watch both guesses.'],
  layer: ['Find a pattern that one decision alone cannot learn. Try combining two simpler decisions.',
    'Choose the tags asking for just one kind of wrapping. See whether one straight cut can separate them from the others.'],
  backpropagation: ['Work out which setting mattered most to a mistake at the end of a process.',
    'Two copiers resize the same strip in turn. Predict which copier would change the final length more if you turned its setting up a little.'],
  exam: ['Check whether a model can recognise something it has never practised.',
    'Both cameras passed on familiar photos. Choose a test that could tell their performance apart.'],
  counting: ['Find out why a phone might suggest diesel for a cat.',
    'Read “The cat drinks milk.” Starting at “the”, select each next word in order. Watch the route the phone can learn.'],
  rows: ['See how a model might suggest a drink for a kitten after reading mostly about cats.',
    'Pick two words that fit “The … sleeps on the sofa.” Watch what happens to their distance in the picture.'],
  attention: ['Find the earlier word that helps a model decide who gets what.',
    'Two lanterns shine on one screen. Try “blicket” or “dax” and compare which picture becomes clearer.'],
  heads: ['Work out how two parts of a model can look for different clues in the same list.',
    'Choose what guests write on their badges. Each guest can only see people who arrived earlier.'],
  layers: ['Find out what can be lost when a chat gives a quick answer.',
    'Choose Pupils or Spokes. Send the caption and then the drawing. Compare how much detail reaches the next artist.'],
  chances: ['Find out why the same question can get two answers, and how much you can trust either one.',
    'Spin again. Watch where the pointer lands and check whether the sizes of the slices changed.'],
  bert: ['Choose a tool that can use the end of a sentence to fill a missing word.',
    'Try a new beginning and a new ending separately. Compare the word that fills the gap.'],
  reading: ['Turn an ordinary page into examples a model can learn from without a teacher writing an answer key.',
    'Estimate how many guesses the sentence offers. Then tap each word or punctuation mark to see what the model can check.'],
  scale: ['Decide how to spend a training budget when you can buy more time or collect more examples.',
    'Move two pictures to the second press. Compare the time to finish with the hours you would pay for.'],
  base: ['Show a chat the kind of answer you want when your question has several possible meanings.',
    'Choose an animal and guess what the arrow means. Check what the model writes when that line is all it gets.'],
  replies: ['Teach a model to keep a style without having to ask every time.',
    'Pick one reply for each situation. Compare an answer you didn’t show it before and after practice.'],
  preference: ['Find out what can go wrong when a model tries to please a judge.',
    'Pick your favourite cake from each pair. The judge sees only height and cherries. Check what your choices taught it.'],
  practice: ['Find out how a model can earn a reward for an incomplete answer.',
    'Choose the first two stops after Park. Punch both tickets to check whether the same directions also earn a reward from Zoo.'],
  lora: ['Adapt a shared model for one team without losing the original.',
    'Choose a circle at the top and another at the side. Watch where colour appears and what comes off with the clear sheet.'],
  sure: ['Decide when you have enough evidence to fill in a missing fact.',
    'Pick a tile and tap a gap in the sea or border. Check whether the pattern supports your repair.'],
  memory: ['Find out why a chat can lose a detail you gave it earlier.',
    'Pick a hat, a friend and three stops. Ask for the last picture and compare it with your choices.'],
  uneven: ['Check why a model that uses a word correctly can still count its letters wrong.',
    'Choose three stamps. Show your friend the diary and see how much the pictures tell you about the spelling.'],
  tools: ['Find out what evidence shows that a chat used a tool to check a fact.',
    'The replies give the same date. Decide what you can tell from the replies alone, then look at the app’s records.'],
  attacks: ['Check which permissions an app needs to protect a private detail.',
    'Decide what saving every message as a draft would protect. Then stop outgoing mail and check what was already written.'],
  whole: ['Explain how a chat turns your question into an answer and when it needs help from another program.',
    'Use the example or type a short message. Press “Build the machine for this message” to follow the reply.']
};
export const purpose = slug => jobs[slug][0];
export const firstMove = slug => jobs[slug][1];

export function instruction(lesson, view, state, data) {
  if (state.quiz) return view.goal || 'Choose the answer you would give a friend. Read the explanation before you go on.';
  if (view.done) return 'Compare your result with the goal. Continue when you’re ready.';
  const first = lesson.play.start();
  if (view.at === first.at && (view.goal === lesson.play.draw(first, data).goal) && !view.pulse && !state.running) {
    return firstMove(lesson.slug);
  }
  return view.goal || lesson.task;
}
