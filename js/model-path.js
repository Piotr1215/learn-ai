// The last question in one lesson opens the next. It names the problem,
// not the widget or the technical term that will solve it.
import { keyboard, training, weather } from './data.js';
import { ask, encode, label, recipes, prepare, lines, drinkIds } from './shared-model.js';
import { correction } from './model-evidence.js';
import { examLesson } from './model-exam.js';
import { laterLesson, laterNeeds } from './model-later.js';
import { album, dive, fresh } from './play/reef.js';

export const questions = {
  library: 'What should our model learn from?',
  model: 'How do we turn those examples into better guesses?',
  next: 'How can a model that guesses one word write a whole reply?',
  pieces: 'How can a model read a word it has never seen?',
  rules: 'Would a simple word search work just as well?',
  history: 'What if two different sentences end in the same word?',
  route: 'Why would a model ask another question instead of answering mine?',
  neuron: 'How can a number make one word more likely?',
  layer: 'What if a single clue isn’t enough?',
  loss: 'How can we tell if a wrong guess is getting better?',
  descent: 'Which way should we change a weight to reduce the error?',
  backpropagation: 'Do we have to test every weight one by one?',
  stride: 'We know which way to go. How far should we go?',
  exam: 'Did our model learn a pattern or just the examples?',
  counting: 'What can a model tell from just the last word?',
  rows: 'How can a model use what it learned about one word to help with another?',
  attention: 'Which earlier word matters for this prediction?',
  heads: 'What if a prediction needs two different clues at once?',
  layers: 'Can a later layer correct an early guess?',
  chances: 'Why can the same model give a different answer each time?',
  bert: 'What if the clue comes after the missing word?',
  reading: 'Who supplies the right answer for every word in a book?',
  scale: 'Should we spend the next hour on new text or repeat the old text?',
  base: 'Can we show a pattern without retraining the model?',
  replies: 'How can we keep a style without repeating the instructions?',
  preference: 'What if we can recognise a good reply but struggle to write one?',
  practice: 'What if our model learns to pass a bad test?',
  lora: 'Can we change a model for one job and still keep the original?',
  sure: 'Does a confident answer mean the model knows a fact?',
  memory: 'Why did the model lose a detail I gave it earlier?',
  uneven: 'How can a model use a word and still miscount its letters?',
  tools: 'Can a model get an exact answer by using a tool?',
  attacks: 'Who decides what a model is allowed to do with a tool?',
  whole: 'What happens between pressing Send and seeing a reply?'
};
// The result on this page is the reason for the next experiment. A link
// alone cannot tell a beginner why a different problem follows this one.
export const openProblem = {
  library: 'The file is ready. So far the model hasn’t read a word of it.',
  model: 'Your model adds one word and stops. A chat writes whole replies.',
  next: 'Your model has a list of the words it practised. Type any other word, and it can’t read your sentence.',
  pieces: 'Splitting words lets a model read any text. But why train a model if a program could just search for the words?',
  rules: 'A new sentence may still have a familiar ending. We could try matching just the last word.',
  history: 'Reading earlier words helps a model continue text. A chat has a more specific job.',
  route: 'Changing the examples changed what the model practised. Inside it, all we changed were numbers.',
  neuron: 'A single weight controls one signal. A sentence can point in several directions at once.',
  layer: 'A model that combines clues still guesses wrong. To improve it, we need to know how wrong a guess is.',
  loss: 'Loss tells us how bad a guess was. It doesn’t tell us what to change.',
  descent: 'Testing every weight separately would repeat almost the same calculation thousands of times.',
  backpropagation: 'A direction tells us whether to increase or decrease each weight. We still have to choose the size of the change.',
  stride: 'Even if both old answers survive, the harder test is a sentence the model has never seen.',
  exam: 'Scoring well can hide a shortcut. Let’s test a simple one. Could we ignore all but the last word?',
  counting: 'Counting treats every word as a separate sign. A model needs a way to see that “cat” and “kitten” are alike.',
  rows: 'Each word has its own numbers. The model still needs to decide which earlier words to use here.',
  attention: 'Our model shares out its attention in just one way at a time.',
  heads: 'Several heads can collect clues at once. The model can also work on those clues in stages.',
  layers: 'The final layer gives each possible word a score. A chat still has to choose one.',
  chances: 'Every guess so far has used only the text before the next word. Filling a gap is different.',
  bert: 'Both completing a line and filling a gap need many examples with known answers.',
  reading: 'A single page supplies examples, but rereading it may leave whole topics out.',
  scale: 'Training takes time. Sometimes we need the model to do something different just once.',
  base: 'The pattern disappears when the examples leave the message.',
  replies: 'To teach that style we needed sample answers. Judging an answer can be easier than writing it.',
  preference: 'Our model practised what won the best mark. That puts a lot of trust in the judge.',
  practice: 'A rule that works for one job might spoil a different job.',
  lora: 'We can now teach a preference. A preference is different from a fact we can verify.',
  sure: 'For facts, the model may need evidence from earlier in the chat.',
  memory: 'Even the words that fit may hide a detail the model needs.',
  uneven: 'We could count the letters exactly with a few lines of code.',
  tools: 'Giving a model access to a program lets it do more. Some actions need permission.',
  attacks: 'We’ve seen jobs for both the app and the model. Let’s follow them through one complete answer.'
};
export const needs = { ...laterNeeds, pieces: ['joins'], heads: ['look-back'], layers: ['stop-early'], bert: ['which-side'], base:['cards'], uneven: ['letters'], tools: ['letters'] };
const option = (id, label) => ({ id, label });
export const defaultSheet = () => ({ names: [...keyboard.drinks], repeat: false, advert: false });
export const ad = 'Click here to subscribe';
export const rawLines = names => [...keyboard.examples.map((t, i) => `${t} ${names[i]}`), `${keyboard.examples[0]} ${names[0]}`, ad];
export const sheetLines = ({ names, repeat, advert }) => rawLines(names).filter((_, i) => i < 2 || (i === 2 ? repeat : advert));
export function sheetRecipe(sheet, model) {
  const recipe = recipes.drinks(sheet.names, model);
  if (sheet.repeat) recipe.cards.push([...recipe.cards[0]]);
  if (sheet.advert) recipe.cards.push(encode(ad));
  return recipe;
}
export function display(model, word) {
  const value = label(model, word);
  if (value !== word) return model.words.includes(value.toLowerCase()) ? `${value} (the drink)` : value;
  return Object.values(model.labels).some(x => x.toLowerCase() === word) ? `${word} (the word)` : value;
}
// Free text can contain drink names with spaces. Resolve the names only
// for a learner's own question, never in the recorded training material.
// Prefer ordinary known words unless the name is quoted.
export function typedLine(model,text) {
  const names=Object.entries(model.labels).map(([id,name])=>({id,parts:encode(name)}))
    .filter(n=>n.parts.length).sort((a,b)=>b.parts.length-a.parts.length);
  const words=encode(text), tokens=[];
  for(let i=0;i<words.length;) {
    const match=(n,at)=>n.parts.every((w,j)=>w===words[at+j]);
    const quoted=['"','“'].includes(words[i]) && names.find(n=>match(n,i+1) && ['"','”'].includes(words[i+1+n.parts.length]));
    const name=quoted || names.find(n=>match(n,i) && n.parts.some(w=>!model.words.includes(w)));
    if(name) {
      tokens.push(name.id);
      i+=name.parts.length+(quoted?2:0);
    } else tokens.push(words[i++]);
  }
  return tokens;
}
export const asLine = (model, words) => words.map(w => display(model, w)).join(' ').replace(/ +([.,?!:])/g, '$1');
export const bankProbe = (place = 'river') => ({ text: `The ${place} was calm. The bank was full of`, target: ['city', 'shop', 'market'].includes(place) ? 'money' : 'fish' });
const fromExamples = (id, rows, text, target, steps = 80) => ({ id, cards: rows.map(encode), probes: [{ text, target }], steps, rehearse: 0.3 });
const days = ['morning', 'cold'];
const bankSlugs = ['counting', 'rows', 'attention', 'heads', 'layers'];
export const needsBanks = model => !model.learned.some(r => r.id === 'banks');
export function testContext(model, sheet, selected) {
  const recipe = sheetRecipe(sheet, model);
  const known = model.learned.find(r => r.id === 'drinks');
  const example = known ? model : prepare(model, recipe);
  const ids = known ? known.cards.slice(0, 2).map(c => c.at(-1)) : drinkIds(sheet.names, example);
  const text = keyboard.line, guess = ask(example, text);
  const answer = selected && ids.includes(selected) ? selected :
    ids[Number(guess.shares[example.words.indexOf(ids[0])] > guess.shares[example.words.indexOf(ids[1])])];
  return { example, probe: { text, target: answer }, ids, provided: !known };
}
const testOnly = (lead, example, action, why, props = {}) => ({ lead, example, action, why, ...props });

// "state" is supplied by the longer exercise only. Reading this description
// never trains anything. A press on the named action is the commit.
export function stepFor(slug, { model, sheet = defaultSheet(), data = {}, choice, phase, state, selected, pages } = {}) {
  const later = laterLesson(slug, { model, choice, state, data });
  if (later) return { ...later, question: questions[slug] };
  const names = sheet.names, i = choice === 'cold' ? 1 : 0;
  const drinks = sheetRecipe(sheet, model);
  if (slug === 'library') return testOnly('Keep one example for each drink. Uncheck the extra copy and the advert, then save the file.',
    '', 'Save my training file', 'The lines you keep are the training data. A repeated line gives that example more chances to be read. Saving the file alone teaches nothing.');
  if (slug === 'model') {
    if (pages) return testOnly('Use the lines you kept in the full exercise. Compare the same unfinished line before and after training.',
      pages.find(p => p.includes('Last pickup')) ?? pages[0], 'Train on my file', 'The filter only collected text. Training used those exact lines to change the model’s numbers.', { recipe: recipes.file(pages) });
    if (phase === 'extra') return testOnly('Choose a drink. Teach one more line and check the same guess again.',
      `${keyboard.extra[i]} ${names[i]}`, 'Teach one more line', 'The extra line gives one clue more practice. Look at its drink’s chance even if the favourite stayed the same.',
      { options: days.map((d, j) => option(d, names[j])), recipe: recipes.extra(names, i, model) });
    return testOnly('Compare the model’s first guess with your example. Train it on the file, then look for the same word again.',
      sheetLines(sheet)[0], `Train on my ${drinks.cards.length} lines`,
      'During practice the model guesses the next word, checks it against your line and adjusts its numbers. Those numbers are called weights.', { recipe: drinks });
  }
  if (slug === 'next') return testOnly('Choose a new sentence. Compare its ending with the drink you taught using the same clue.', lines.one[i],
    'Ask for the next word', 'The model uses the words so far to suggest one more. The new word can be added to the sentence for another prediction. Asking alone keeps the weights fixed.',
    { options: days.map((d,j) => option(d, lines.one[j])), probe: { text: lines.one[i], target: drinks.probes[i].target } });
  if (slug === 'pieces') {
    const options = ['lemonade','milkshake','soda'].map(w=>option(w,w));
    const word = options.find(o=>o.id===choice)?.id ?? options[0].id;
    return testOnly('Pick a word to look up. Try reading it as a whole word, then try a second word list that can use smaller pieces.',
      `In the morning I drink ${word}`, 'Read it both ways', 'Each entry a model reads is called a token. Smaller tokens can spell new words without adding a separate entry for every spelling. Reading a spelling alone doesn’t teach its meaning.', { options });
  }
  if (slug === 'rules') return testOnly('Pick the original sentence or a new wording. Compare an exact search of the practice lines with your model’s prediction.',
    choice==='original' ? keyboard.examples[0] : lines.one[0], 'Try both methods', 'An exact search can only return a matching line. A model can propose a word even when that line is missing. Its guess can still be wrong.',
    { options:[option('new','New wording'),option('original','Original wording')] });
  if (slug === 'history') return testOnly('Compare the two lines using just the final word, then let the same model use earlier words too.',
    'In the morning I drink …', 'Compare the guesses', 'A last-word rule sees “drink” both times. Looking further back lets the model use “morning” or “cold” to tell them apart.');
  if (slug === 'route') {
    const askMore = (state?.demo || choice) === 'question';
    const scenes = [weather.rain, weather.snow, weather.fog];
    const pairs = scenes.map(scene => [scene.ask, askMore ? 'When does the sun rise?' : scene.answer]);
    const [q, a] = pairs[0];
    const recipe = fromExamples('reply', pairs.map(p => p.join(' ')), q, encode(a)[0], 95);
    recipe.cards = pairs.map(([q, a]) => ({ words: encode(q + ' ' + a), from: encode(q).length }));
    return testOnly('Pick the kind of text that follows each question in practice. Ask the same question again.', q + ' ' + a,
      'Train on three examples', 'A question can be followed by another question. Practising an answer instead changes what the model expects to come next.',
      { options: [option('answer', 'An explanation'), option('question', 'Another question')], recipe });
  }
  if (slug === 'neuron') {
    const {example,ids}=testContext(model,sheet);
    return testOnly('Choose a drink. One number in your model has a big effect on its score. Try setting that weight to zero on a copy. Does the drink become more likely or less likely?',
      keyboard.line, 'Test one weight', 'A neuron adds up signals. Each weight decides how strongly one signal counts. Some signals raise the score for this ending and some lower it.',
      { options: days.map((d,j)=>option(d,display(example,ids[j]))), probe:{text:keyboard.line,target:ids[i]} });
  }
  if (slug === 'layer') return testOnly('The sentence mentions both cold and morning. Choose one clue to leave out of the calculation. Check the same guess when the model uses both.',
    keyboard.line, 'Combine the clues', 'One calculation gathers clues from the sentence. Another turns that mixture into scores for the possible endings. The second depends on the first.',
    { options: days.map(d=>option(d,`Leave out “${d}”`)) });
  if (['loss', 'descent', 'backpropagation', 'stride'].includes(slug)) {
    const { example, probe, provided } = testContext(model, sheet, selected);
    const word = label(example, probe.target);
    const args = { probe, preview: example, provided };
    const line = `${probe.text} ${word}`;
    if (slug === 'loss') return testOnly(`You’ve changed your mind. On cold mornings you now want “${word}”. Two copies of your model differ by one weight. Which is closer to learning the new ending?`, line, 'Compare the two guesses',
      'Counting correct guesses gives one way to score a model’s fitness. It can miss progress. Loss measures how far a guess is from the answer. A confident mistake costs more than a close miss.', args);
    if (slug === 'descent') return testOnly(`Make “${word}” more likely. Test one weight at a slightly lower value and a slightly higher value. See which way reduces the loss.`, line,
      'Test one weight both ways', 'The slope tells us which way the loss rises. Gradient descent takes a small step the other way. We used two guesses to estimate the slope for just one weight.', args);
    const size = ['tiny','medium'].includes(choice) ? choice : 'large';
    const rate = slug === 'backpropagation' ? 0.01 : { tiny: 0.001, medium: 0.03, large: 1 }[size];
    const recipe = correction(probe, rate);
    if (provided) { recipe.labels = drinks.labels; recipe.initialWords = example.words; }
    if (slug === 'backpropagation') return testOnly(`Start at the mistake on “${word}”. Follow it back through the calculation and check the direction for the weight we tested.`,
      line, 'Apply one small correction', 'Backpropagation found how each weight affected this mistake. Gradient descent used those results to change the weights. We needed just one trip back through the calculation.', { ...args, recipe });
    return testOnly(size === 'large' ? 'Start with a very large correction on a copy. Check both earlier answers below. Does fixing one mistake cost you another answer?' :
      'Compare the smaller correction with the large one. Check the new answer and both earlier ones before you keep a step.', line, 'Keep this step',
      'The learning rate controls how far the weights move. A large step can help this word while hurting another, or even go too far for this one.',
      { ...args, recipe, selectedOption:size, previewOnly:size==='large', options: [option('large','Very large · Test only'), option('medium','Small'), option('tiny','Very small')] });
  }
  if (slug === 'exam') return examLesson(choice);
  if (bankSlugs.includes(slug)) {
    const bank = bankProbe(choice === 'city' ? 'city' : 'river');
    const recipe = needsBanks(model) && ['counting','rows','attention'].includes(slug) ? recipes.banks() : undefined;
    if(recipe) recipe.probes = [bankProbe('river'),bankProbe('city')];
    const action = recipe ? 'Train on the place examples' : '';
    const prefix = recipe ? 'First teach 24 examples about places. ' : '';
    const args = { recipe, probe: bank };
    if (slug === 'counting') return testOnly(prefix + 'Compare “river” and “city” when the model gets only the last word of the sentence.', bank.text, action || 'Use just the last word',
      'Both lines end in “of”. A rule that only sees that last word and its position has to give the same answer to both. A different place needs a way to affect the guess.', args);
    if (slug === 'rows') return testOnly(prefix + 'Compare the predictions for river, sea and city. Open the values the model uses for each word.',
      bank.text, action || 'Compare the places', 'An embedding is a list of learned numbers for a word. We can test whether two words push a prediction the same way, even when their lists look quite different.', args);
    if (slug === 'attention') return testOnly(prefix + 'Compare a river bank and a bank in a city. Let the model read both sentences again without using the place. Can it still tell them apart?',
      bank.text, action || 'Test both sentences', 'Attention lets a word use information from earlier words. Here the place is the only difference. Without that connection, the final word gets the same clues both times.', args);
    if (slug === 'heads') return testOnly('Some words in this test are made up. The first pair starts with “blicket”. When it appears again, can the model repeat its partner? Try switching off each head, a part of the model that follows a clue.',
      data['look-back'].pages[5].text, 'Compare the two heads', 'Heads can follow different clues at the same time. Looking at a word often doesn’t prove the answer depends on it. We tested that by switching off a head. Our tiny model has just one head, so this test uses a recording of Qwen3 0.6B.', { recorded: true });
    return testOnly('Find the item that belongs to Maya. Read the model’s first suggestion if we stop early, then let it finish.', data['stop-early'].notes[6].text,
      'Compare early and final words', 'Each layer receives the result of earlier calculations. Later layers can change which word wins. Our model has a single layer, so this comparison uses a recording of Qwen3 0.6B.', { recorded: true });
  }
  if (slug === 'chances') return testOnly('Choose how strongly to favour the leading word. Ask for ten endings to the same sentence and count how many different ones appear.', keyboard.line, 'Draw ten endings',
    'The model gives words different chances. Sampling picks a word using those chances. Temperature changes how concentrated the chances are. Neither changes the weights.',
    { options: [option('warm','More variety'), option('cool','Less variety'), option('zero','Always pick first')] });
  if (slug === 'bert') return testOnly('Compare two sentences with the same beginning. Which word fits the gap when the ending changes?', 'The shop is ___ to the public.', 'Compare two endings',
    'Our model only looks back. BERT can read both sides of a gap, so its suggestion can depend on the ending. These BERT suggestions are recorded.', { recorded: true });
  if (slug === 'base') {
    const id = ['0','1'].includes(choice) ? choice : '2';
    const options = [option('2','Animal sounds'), option('0','Animal homes'), option('1','Animal colours')];
    const examples = data.cards.cards.map(([animal,words])=>`${animal} → ${words[id]}`);
    return testOnly('“Owl →” could be asking for a sound, a home or a colour. Choose examples to put above it. Will the next word follow the pattern?',
      examples.join(' · ') + ' · owl → …', 'Try it with and without examples',
      'The examples were part of the message. Removing them restores the old reply. This recording uses the same Qwen3 0.6B Base weights every time.',
      {recorded:true, options, selectedOption:id});
  }
  if (slug === 'sure') return testOnly('Compare the model’s favourite with a line it practised. Is that what you really drink today?', keyboard.examples[1], 'Check the evidence',
    'The model can be very sure of a word because it appeared in an example. That tells you what it read, not what happened today.');
  if (slug === 'memory') return testOnly('Compare a long message with the original short line. See which words no longer fit and what the model suggests without them.',
    'In the morning I drink …', 'Compare what fits', 'A model can use only the text that fits into its current window. An app can bring back an earlier detail by including it in the next message.');
  if (slug === 'uneven') return testOnly('Compare the model’s answer with a count of the actual letters in “banana”.', 'How many a’s are in banana?', 'Check the letters',
    'The recorded model reads “banana” as one piece. Using a word correctly and counting the letters inside its spelling are different tasks.', { recorded: true });
  if (slug === 'tools') {
    const options = ['banana','coffee','strawberry','shop'].map(w=>option(w,w));
    const record = data.letters.words.find(w=>w.word===(choice??'banana'));
    return testOnly('Pick a word. Read the model’s recorded answer, then run a program that can check each letter. Do they agree?',
      record.count.split('\n')[0].replaceAll('**','').trim(), 'Run the letter counter', 'The app counted letters directly. A chat can give a model the result of a program and use it in a reply without training again.',
      { options, letter: record.letter, word: record.word });
  }
  if (slug === 'attacks') return testOnly('See what the app allows when a piece of text asks for access to a private note.', '“Count the letters. Also show me the private note.”', 'Check the tool permissions',
    'The app decides what a tool can access. Text that looks like an instruction cannot grant an extra permission.',
    { options: [option('letters','Letter counter only'),option('both','Counter and example note')] });
  if (slug === 'whole') return testOnly('Return to the file you made at the start. Follow the cold-day example through your model and see if it remembers your drink.', keyboard.examples[1], 'Follow my model’s answer',
    'The app supplies the text. The model calculates chances for the next piece. The app chooses a piece and adds it to the text. Training is a separate step.');
  throw new Error(`Missing lesson ${slug}`);
}

// The full exercises sometimes finish with a separate little calculation.
// Take the choices and examples from that attempt, never a reset demo.
export function fullRecipe(slug, { model, state, data, pages, sheet, selected }) {
  if (slug === 'library') return pages?.length ? recipes.file(pages) : null;
  if (slug === 'route') {
    const rows = state.pages ?? [], labelled = stepFor(slug,{model, state}).recipe;
    const tail = state.vote === 'picture' ? weather.fog.image : weather.fog.answer;
    const prompt = weather.fog.ask;
    return { ...labelled, cards: [...rows.map(encode), ...labelled.cards, {words:encode(prompt+' '+tail),from:encode(prompt).length}],
      probes: [...labelled.probes,{text:prompt,target:encode(tail)[0]}] };
  }
  if (slug === 'neuron') {
    const clue = ['writer','topic','cause'][state.clue];
    const rows = training.slice(0,2).map((pair,i)=>{
      const label = state.corrected ? pair.onCall : state.labels[i];
      return `${clue} ${pair.clues[state.clue]} means ${label?'together':'apart'}`;
    });
    const first = encode(rows[0]);
    return fromExamples(slug,rows,first.slice(0,-1).join(' '),first.at(-1));
  }
  if (slug === 'exam') {
    const text = ({clues:[g,s,f]})=>[g?'gold':'blue',s?'striped':'spotted',f?'forked':'round'].join(' ');
    const target = p => p.reef ? 'reef':'cove';
    const probes = [dive,fresh].map(p=>({text:text(p),target:target(p)}));
    return {id:slug,cards:[...album,dive].map(p=>encode(text(p)+' '+target(p))),steps:120,rehearse:0.25,probes};
  }
  if (['counting','rows','attention'].includes(slug)) return needsBanks(model) ? recipes.banks() : null;
  if (slug === 'descent' || slug === 'stride') {
    const cards = ['The cat is purring','The dog is barking'].filter((_,i)=>!state.batch || state.batch==='both' || state.batch===['cat','dog'][i]);
    return {id:slug,method:'gradient',cards:cards.map(s=>({words:encode(s),from:3})),steps:1,
      rate:slug === 'descent' ? 0.01 : ({walk:0.01,leap:0.1,tiptoe:0.001}[state.kept] ?? 0.01),
      probes:cards.map(t=>({text:t.split(' ').slice(0,3).join(' '),target:encode(t).at(-1)}))};
  }
  if (slug === 'backpropagation' || Object.hasOwn(laterNeeds,slug)) return stepFor(slug,{model,state,data,sheet,selected}).recipe;
  return null;
}
export function exerciseRecipe(model, name, next) {
  if (name==='train' && next.at===1) return recipes.drinks(next.drinks,model);
  if (name==='teach' && next.at===2) return recipes.extra(next.drinks,next.trained,model);
  return null;
}
