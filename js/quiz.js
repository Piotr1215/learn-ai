import { numberOf } from './structure.js';

// Keep the wording and choice order for people resuming a saved quiz.
export const earlierQuestions = [
  { lesson: numberOf('next'), slug: 'next',
    ask: "You ask a chat for a slogan twice, and you get two different ones. Why?",
    choices: ["It learned from the first slogan and improved it.", "It picks each next piece from several likely ones.", "It found a second page with a better slogan on it."],
    right: 1, why: "The model can draw a different piece on a second try. From there it continues a different sentence." },
  { lesson: numberOf('model'), slug: 'model',
    ask: "Your laptop has no internet connection, and the model on it still answers a question about Rome. How?",
    choices: ["Its numbers were shaped by reading texts about Rome.", "Its file contains the pages that it read about Rome.", "Its program kept the answers from its earlier chats."],
    right: 0, why: "Training changed the weights. The program can use them to answer offline." },
  { lesson: numberOf('neuron'), slug: 'neuron',
    ask: "An early chatbot has a rule for “parcel”. A customer types “package” instead. Why might it miss the subject?",
    choices: ["It needs a bigger window to read a short message.", "It has probably seen fewer letters about deliveries.", "The rule only looks for the word “parcel”."],
    right: 2, why: "A rule that matches a particular word needs another rule or a synonym list to recognise a different one." },
  { lesson: numberOf('library'), slug: 'library',
    ask: "An advert appears thousands of times in the training texts. How do you keep it from dominating the examples?",
    choices: ["Keep every copy and add a few more adverts.", "Keep every copy together at the end of the file.", "Keep one copy and remove the duplicates."],
    right: 2, why: "Every repeated line makes the model practise the same thing again. Removing copies limits that effect." },
  { lesson: numberOf('pieces'), slug: 'pieces',
    ask: "You invent the name “Mugglissimo”. How can a model read a word missing from its vocabulary?",
    choices: ["It builds the name from smaller pieces it knows.", "It adds a new row to its vocabulary as you type.", "It leaves a blank where the unknown word goes."],
    right: 0, why: "A familiar word may be a single piece. A new one can take several pieces, all with existing numbers." },
  { lesson: numberOf('history'), slug: 'history',
    ask: "A phone predicts the next word using a table of word pairs. You type “The candle I ordered for my sister is”. What does it look up?",
    choices: ["The whole sentence, because all of it is there.", "The word “candle”, because it matters most.", "The word “is”, because it is the last one."],
    right: 2, why: "Pairs tell the phone what followed “is”. That table has nowhere to look up “candle” and “is” together." },
  { lesson: numberOf('neuron'), slug: 'neuron',
    ask: "The shop flags “Thank you!” as urgent. The exclamation mark alone is enough to trigger the alert. What should change?",
    choices: ["The exclamation mark should count for less in the sum.", "The program should read each message a second time.", "The customers should write without exclamation marks."],
    right: 0, why: "Each clue has a weight. Here one punctuation mark counts too much." },
  { lesson: numberOf('backpropagation'), slug: 'backpropagation',
    ask: "Two weights affect a prediction. A small change to one would have a much bigger effect. How can training find out which?",
    choices: ["Move both the same amount after every mistake.", "Work back from the error through the calculation.", "Move whichever weight already has a higher value."],
    right: 1, why: "Backpropagation uses the calculations that made the guess to find how sensitive the loss is to each weight." },
  { lesson: numberOf('reading'), slug: 'reading',
    ask: "You have trained a program on last year’s messages. Which test shows best whether it is ready?",
    choices: ["The messages that it has practised most often.", "Messages from customers that it has never seen.", "The messages that it got wrong the first time."],
    right: 1, why: "A model can memorise examples from practice. New messages test whether it can use the rule again." },
  { lesson: numberOf('rows'), slug: 'rows',
    ask: "A shopper types “present for a colleague”. Your page says “gift for the office”. Which search is most likely to connect them?",
    choices: ["One that looks for exactly the same words.", "One that compares the length of both texts.", "One that compares what the words mean."],
    right: 2, why: "“Present” and “gift” appear in similar sentences. A model can learn to use them in similar ways." },
  { lesson: numberOf('attention'), slug: 'attention',
    ask: "“We watched the boats from the bank.” What helps a model tell which kind of bank this is?",
    choices: ["Words such as “boats” change its numbers for “bank”.", "A dictionary in the program lists both of the meanings.", "The meaning that is more common is always taken first."],
    right: 0, why: "Attention lets “bank” draw on the earlier word “boats”. It can have a different meaning after “I took my money to the”." },
  { lesson: numberOf('chances'), slug: 'chances',
    ask: "A chat writes your order confirmations. They should all sound alike, without surprises. Which temperature fits?",
    choices: ["A high one, so that it picks unusual pieces more often.", "A low one, so that it mostly picks the likeliest pieces.", "Any of them, because temperature only changes the speed."],
    right: 1, why: "A lower temperature concentrates more of the chance on the likely pieces, so there is less variety." },
  { lesson: numberOf('bert'), slug: 'bert',
    ask: "“The shop is ___ for the holidays.” You want the words after the gap to count too. Which job is this?",
    choices: ["Predict the next piece after “The shop is”.", "Generate an ending before reading the rest.", "Fill a gap using the words on both sides."],
    right: 2, why: "BERT can use text on both sides of the gap. A model continuing just “The shop is” has no ending to work with." },
  { lesson: numberOf('scale'), slug: 'scale',
    ask: "You rent twice as many graphics cards for the same training job, and they share the work evenly. What changes?",
    choices: ["The wait gets shorter, and the bill stays about the same.", "The wait gets shorter, and the bill gets smaller as well.", "The wait stays the same, and the model learns much more."],
    right: 0, why: "If the cards share the same work evenly, twice as many can finish in half the time. You pay for the same number of card hours." },
  { lesson: numberOf('base'), slug: 'base',
    ask: "A model has practised continuing web pages. You give it “What is the best way to clean a teapot?” Why might it write another question?",
    choices: ["It needs to search a website before it can reply.", "A list of questions is a plausible continuation.", "It can only copy words that are in your question."],
    right: 1, why: "A base model practises continuing text. It can continue a list of questions even when you wanted an answer." },
  { lesson: numberOf('replies'), slug: 'replies',
    ask: "A model should answer in the short and friendly style of your shop. What do you let it practise on?",
    choices: ["Your price list and a description of every product.", "A long list of the words that you like to use most.", "Customers’ questions with the replies you would send."],
    right: 2, why: "It learns by guessing the next piece of good replies, so the style has to be in the examples." },
  { lesson: numberOf('sure'), slug: 'sure',
    ask: "A chat writes a product text and says that the mug is safe in the dishwasher. Your notes don’t mention it. What do you do?",
    choices: ["Leave it in, because the rest of the text is correct.", "Take it out until you have checked with the maker.", "Ask the chat to say it a little more carefully."],
    right: 1, why: "A claim can sound plausible without any evidence in your notes. Check the product information before publishing it." },
  { lesson: numberOf('preference'), slug: 'preference',
    ask: "People compare replies for a new chat, and they nearly always prefer the one that agrees with them. What will the chat do more often?",
    choices: ["Agree with people, even when they are wrong.", "Check the facts before it agrees with people.", "Ask people which kind of reply they prefer."],
    right: 0, why: "If the judge rewards agreement, practising for those marks can make the assistant agree even with a false claim." },
  { lesson: numberOf('practice'), slug: 'practice',
    ask: "The chat gave a wrong total. You want it to reuse intermediate amounts. What do you ask for next?",
    choices: ["For the total first, and for the steps after it.", "For the total alone, but in a friendlier way.", "For each step first, and the total at the end."],
    right: 2, why: "The model can use a subtotal it has already written. A subtotal after the answer comes too late to help with that answer." },
  { lesson: numberOf('lora'), slug: 'lora',
    ask: "Two teams need different writing styles. How can they switch between them while keeping the same original model?",
    choices: ["Train a separate copy of the whole model for each.", "Train a small add-on for each team and swap them.", "Change the original weights every time teams swap."],
    right: 1, why: "Each LoRA file adds its own correction. Take it out and the original model is still there." },
  { lesson: numberOf('memory'), slug: 'memory',
    ask: "You told the chat to use blue wrapping paper. Much later it says red. How do you put the colour back in view?",
    choices: ["Write it again, together with your next question.", "Ask it to think harder about the start of the chat.", "Wait until tomorrow, so that it can learn the fact."],
    right: 0, why: "An old message may fall outside the context window or be overlooked. Keep the important detail close to the request." },
  { lesson: numberOf('uneven'), slug: 'uneven',
    ask: "Which of these jobs can you give to a chat with the least checking?",
    choices: ["Count how often “mug” appears in a long list.", "Add up the amounts on last month’s invoices.", "Suggest five friendlier ways to say “closed”."],
    right: 2, why: "You can judge the tone yourself. For exact counts or sums, ask a program to do the calculation and check what went in." },
  { lesson: numberOf('tools'), slug: 'tools',
    ask: "A chat should tell you how many blue teapots are in the storeroom right now. What does it need?",
    choices: ["More training on texts about shops and teapots.", "A way to ask the program that counts the stock.", "A longer and more exact description of a teapot."],
    right: 1, why: "The number changes with every sale, so it has to be looked up at the moment you ask." },
  { lesson: numberOf('attacks'), slug: 'attacks',
    ask: "Your assistant reads reviews that strangers write, and it can change prices in your shop. What do you change first?",
    choices: ["It suggests a price, and a person has to approve it.", "It is told to ignore every order inside a review.", "It reads each review twice before it does anything."],
    right: 0, why: "A review can include an instruction aimed at the assistant. The shop can require approval even when the assistant is fooled." },
];

// A new quiz tests ideas that every version of a lesson teaches. The answer indices stay
// stable, including when a reader practises just the questions they missed.
const revised = {
  next: {
    ask: 'A chat starts its reply with “Yes”. You replace that word with “No” and let it continue. Why might the rest change?',
    choices: ['Changing the first word retrained the model.', 'The model reads “No” when it predicts the next word.', 'The chat has to finish a reply it already wrote.'],
    why: 'Each new prediction uses the text so far. Changing one word changes the text for the next prediction.'
  },
  scale: {
    ask: 'Your model has read many notes about birds but none about fish. You have time for one more round. What would help it finish sentences about fish?',
    choices: ['Include new examples about fish.', 'Practise the same bird notes again.', 'Read the bird notes in a different order.'],
    why: 'Repeating familiar examples can improve those guesses. Only the new notes give the model examples about fish.'
  },
  base: {
    ask: 'A model knows many cities. You want “France →” to produce the capital this time. What could you add to this message?',
    choices: ['The word “France” several more times.', 'Examples such as “Italy → Rome” and “Japan → Tokyo”.', 'Examples such as “Italy → Italian” and “Japan → Japanese”.'],
    why: 'The examples show what the arrow means here. They can change the next prediction without changing any weights.'
  },
  practice: {
    ask: 'A program rewards any reply that ends with “Solved!” What might a model learn from that reward?',
    choices: ['How to check whether the solution worked.', 'How to fix every problem before it replies.', 'To write “Solved!” even when the answer is wrong.'],
    why: 'The program checks only the last word. A model can earn the full reward without solving the problem.'
  }
};
export const previousQuestions = earlierQuestions.map(q=>({...q,...revised[q.slug]}));

// Retain the answer slots and length for earlier attempts, including the final editing task.
export const questions = previousQuestions.map((q,i) => {
  if (q.slug==='next') return { ...q,
    ask: 'Halfway through the layers, “Yes” leads. At the last layer, “No” leads. This chat always takes the top word. What happens next?',
    choices: ['It adds “Yes” and ignores the remaining layers.', 'It adds “No” and uses it to predict the next word.', 'It adds both words in the order they took the lead.'],
    why: 'Each layer builds on the previous one. The early guess is a preview. The final choice becomes part of the text the model reads for its next prediction.' };
  if (q.slug==='model') return { ...q,
    ask: 'An early chatbot has a written rule for “parcel”. A language model also responds to “package” without a separate rule. How can it do that?',
    choices: ['Training shaped its weights through similar examples.', 'Its file lists a written rule for every possible phrase.', 'It adds a new rule to its program whenever we ask.'],
    why: 'A rule can match an exact word. By adjusting many weights during training, a model can learn patterns that apply to other words too.' };
  if (i===2) return { lesson: numberOf('loss'), slug:'loss',
    ask: 'Two models both put the wrong word first. One gave the word in the file a 30% chance, the other gave it 3%. Which had the lower loss?',
    choices: ['The model that gave it 3%.', 'Both had the same loss.', 'The model that gave it 30%.'],
    right:2, why: 'The more chance a model gives the word in the file, the smaller the loss. It can improve even while another word still comes first.' };
  if (i===5) return { lesson:numberOf('descent'),slug:'descent',
    ask: 'Making a weight a little larger makes the loss rise. Which small change would gradient descent try?',
    choices: ['Make the weight a little larger.', 'Increase every weight by the same amount.', 'Make this weight a little smaller.'],
    right:2, why: 'The slope tells us the loss goes up as this weight grows. Gradient descent takes a small step the other way.' };
  if (q.slug==='neuron') return { ...q,
    ask: '“Not broken” means keep the mug. “Not whole” means replace it. How can a layer of neurons handle both?',
    choices: ['Different neurons can respond to different word pairs.', 'Every neuron can give “not” the same vote for a refund.', 'One neuron can count how many words the message has.'],
    why: 'One fixed vote for “not” cannot work both ways. A neuron can combine clues, and the next layer can use the patterns several neurons found.' };
  if (q.slug==='attention') return { ...q,
    ask: '“The boats reached the bank at noon.” As a transformer reads left to right, which clue can attention bring to “bank”?',
    choices: ['“Boats” can guide it towards a river bank.', '“Noon” can tell it when the bank opens.', 'It can look up “bank” only in isolation.'],
    why: 'At “bank”, attention can bring in the earlier word “boats”. The word “noon” comes later and is still hidden at that position.' };
  if (q.slug==='rows') return { ...q,
    ask: '“Hot” and “cold” mean opposite things. Why might their dots be close together on a word map?',
    choices: ['They mean the same thing in a recipe.', 'They share some letters.', 'Both fit in sentences like “Serve the soup …”.'],
    why: 'Words used in similar places can get similar rows of numbers, even when they mean opposite things.' };
  return q;
});
