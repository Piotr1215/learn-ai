// Lesson 3. Dates and claims are checked against the sources in sources.md.
import { inside } from '../diagram.js';
import { cards } from '../kit.js';

export const history = {
  slug: 'history',
  job: 'see how AI handled shop requests over time',
  name: 'History',
  title: 'A short history',
  question: 'How did programs learn to do this?',
  where: ['A program that guesses the next word from a file of numbers. Nobody woke up one morning with this idea. It took about seventy years, and most of the steps are easy to understand, because each one repairs a weakness of the one before. You will meet all of them again in this course, and then you will build them yourself.'],
  idea: ['Think of the shop over the years. First there is a sheet with fixed answers beside the telephone. Then somebody counts what customers usually ask. Then the first apprentice comes who learns from examples, and each new one can do something that the last one couldn’t.'],
  task: 'Start with the first year and predict how the machine would handle a shop request. Check what it gets right.',
  done: 'You have arrived in the present.',
  // `job` is the box before the answer and `result` the box after it: * lights a piece up. An option is what it says, why, and whether it is right.
  stops: [
    {
      year: '1948', name: 'Counting', who: '[Claude Shannon](shannon)',
      what: 'Shannon wants to know how predictable English is. He picks each word according to how often it follows the one before, and gets lines that look like English from a distance. Three years later he lets people guess the next letter of a text, one after the other. It is the exercise that every language model does today.',
      job: ['The shop is', '→', 'open 12', 'closed 4', 'red 1'], result: ['*The mug is', '→', 'open 12', 'closed 4', 'red 1'],
      ask: 'His table says that “open” often follows “is”. Now you change “The shop is …” to “The mug is …”. What happens to the chance of “open”?',
      options: [
        ['It goes down.', 'You thought of the mug. The table only sees the last word, and that is still “is”.'],
        ['It stays the same.', 'Yes. Both lines end in “is”, so both use the same counts. The table never sees the word “mug”.', true],
      ], lesson: 'counting',
    },
    {
      year: '1958', name: 'The perceptron', who: '[Frank Rosenblatt](perceptron)',
      what: 'A machine that isn’t given rules. It gets examples and answers, and it changes its own weights after every mistake. This is the first artificial neuron that learns. In 1969 [Marvin Minsky and Seymour Papert](perceptrons) showed what a single layer of them can’t do, and for a while many people lost interest.',
      job: ['mug 1', '+', 'teapot 1', '→', '?'], result: ['*mug 1', '+', '*teapot 1', '→', '*gift'],
      ask: 'You give a gift to everybody who buys a mug or a teapot, but not to people who buy both. The machine adds a point for each, and gives the gift from one point on. What does somebody get who buys both?',
      options: [
        ['The gift.', 'Yes. Two points are even more than one. A single sum can’t say “but not both”.', true],
        ['No gift.', 'That is the offer you wanted. But if one point is enough, two points are more than enough.'],
      ], lesson: 'neuron',
    },
    {
      year: '1966', name: 'Rules', who: '[Joseph Weizenbaum](eliza)',
      what: 'ELIZA plays a therapist. Type “I am sad about my mother”, and it asks you to tell it more about your family. It looks for certain words and turns your sentence around. Some people were sure that it understood them.',
      job: ['I am sad.', '→', 'I am sorry to hear you are sad.'], result: ['The parcel is late.', '→', '*Please go on.'],
      ask: 'You type “The parcel is late.” What could ELIZA answer?',
      options: [
        ['“Apologies are not necessary.”', 'ELIZA says that when you write “sorry”. No rule knows the word “parcel”.'],
        ['“Please go on.”', 'Yes. None of your words has a rule, so it takes one of its stock phrases. A person had to write every single one.', true],
      ],
    },
    {
      year: '1986', name: 'Backpropagation', who: '[David Rumelhart, Geoffrey Hinton, Ronald Williams](backprop)',
      what: 'Now networks with several layers can learn. The mistake at the end is passed backwards, and every weight finds out how much it contributed. Others had worked out the mathematics earlier. This paper showed what it is good for. But computers were slow, and there were few examples to learn from.',
      job: ['mug, teapot', '→', 'layer', '→', 'layer', '→', 'gift'], result: ['mug, teapot', '←', '*layer', '←', '*layer', '←', '*mistake'],
      ask: 'The machine still gives the gift to people who buy both. You mark that as wrong. Which numbers can change now?',
      options: [
        ['Only the ones in the last step.', 'That is where you saw the mistake. But an earlier layer could have noticed that both things were bought.'],
        ['The ones in earlier steps too.', 'Yes. The mistake travels back through all the layers. So an early one can learn to notice the pair, and the last one can leave it out.', true],
      ], lesson: 'backpropagation',
    },
    {
      year: '1998', name: 'The spam filter', who: '[Mehran Sahami and others](spam)',
      what: 'Somebody sorts a pile of mails, and the program counts which words are common in spam. It is a simple method, and it puts a program that learns from examples into everybody’s inbox.',
      job: ['*prize', '+', '*free', '+', '*click', '→', 'spam'], result: ['reward', '+', '*free', '+', '*click', '→', 'spam?'],
      ask: 'The filter has often seen “prize” in junk mail, and “reward” never. A new mail says “Claim your reward”. What does the filter make of that word?',
      options: [
        ['Nothing at all.', 'Yes. It keeps a count for each word, and this one has none. That the two words mean nearly the same is nowhere in its counts.', true],
        ['The same as of “prize”.', 'You know that they mean nearly the same. The filter only knows how often each one was in junk mail.'],
      ],
    },
    {
      year: '2012', name: 'Large networks on graphics cards', who: '[Alex Krizhevsky, Ilya Sutskever, Geoffrey Hinton](alexnet)',
      what: 'A network called AlexNet wins a contest for recognising photos, by a wide margin. The recipe is old: layers and backpropagation. New are more than a million labelled photos, and graphics cards, which were made for games and are very good at multiplying many numbers at once.',
      job: ['photo', '→', 'layer', 'layer', 'layer', '→', '?'], result: ['photo', '→', 'layer', 'layer', 'layer', '→', '*teapot', 'cup', 'cat'],
      ask: 'You show it a photo of one of your teapots. What can AlexNet do with it?',
      options: [
        ['Write a line about it.', 'It has never written anything. All it got with the photos were the names of the things on them.'],
        ['Pick a name from a list.', 'Yes. It learned from photos that people had given a name to, and it chooses among these names.', true],
      ], lesson: 'scale',
    },
    {
      year: '2013', name: 'A place for every word', who: '[Tomas Mikolov and others at Google](word2vec)',
      what: 'word2vec reads a lot of text and gives every word a list of numbers, like a place on a map. Words that are used in similar sentences end up close together. “Prize” and “reward” are neighbours now, and nobody had to say so.',
      job: ['mug', 'cup', '                    ', 'invoice'], result: ['a gift', '→', '*bow', '←', 'the stage'],
      ask: '“Put a bow on the gift.” “Take a bow on the stage.” How many places does “bow” get on this map?',
      options: [
        ['One for both.', 'Yes. There is just one list of numbers for this spelling, so both sentences get the same one, whatever they are about.', true],
        ['One for each.', 'You looked at the other words of the sentence. The map has only one entry for “bow”.'],
      ], lesson: 'rows',
    },
    {
      year: '2014', name: 'Attention', who: '[Dzmitry Bahdanau, Kyunghyun Cho, Yoshua Bengio](align)',
      what: 'A translation program had to squeeze a whole sentence into one list of numbers before it could start. Now it may look back at every word of the original, and it learns where to look for each word it writes.',
      job: ['the', 'red', 'mug', '→', 'la', 'tasse', '▢'], result: ['the', '*red', 'mug', '→', 'la', 'tasse', '*rouge'],
      ask: '“The red mug” is “la tasse rouge” in French. The program is about to write the last word. Where can it look?',
      options: [
        ['Only at the last word, “mug”.', 'Then it would miss the colour. Words change places in a translation, and “red” came earlier.'],
        ['At any word, also at “red”.', 'Yes. It learns to give most attention to the word that it needs now. But it still reads the sentence one word after the other.', true],
      ], lesson: 'attention',
    },
    {
      year: '2017', name: 'The transformer', who: '[Ashish Vaswani and seven others at Google](transformer)',
      what: 'The paper is called “Attention Is All You Need”. They leave out the reading one after the other. All words are worked on at the same time, and attention connects them. Nearly every large language model is built on this design. It is the T in ChatGPT.',
      job: ['Your', 'order', 'is', 'ready'], result: ['*Your', '*order', '*is', '*ready'],
      ask: 'You give the new program “Your order is ready”. When does it start to work on “ready”?',
      options: [
        ['Together with “Your”.', 'Yes. It works on all the words at once, and that is what graphics cards are good at. Reading a whole library becomes possible.', true],
        ['After it is done with “is”.', 'That is how the programs before it worked, and why they were slow. This one doesn’t wait.'],
      ], lesson: 'layers',
    },
    {
      year: '2018', name: 'GPT and BERT', who: '[OpenAI](gpt1), and [Jacob Devlin and others at Google](bert)',
      what: 'The text itself becomes the teacher. GPT hides the next word and guesses it. BERT hides words in the middle and may look at both sides. No labels are needed, so any text will do. Afterwards a few labelled examples are enough to teach a special job.',
      job: ['The', '▢', 'broke when I dropped it'], result: ['BERT:', 'The', '▢', '*broke when I dropped it', '                    ', 'GPT:', 'The', '▢'],
      ask: '“The ▢ broke when I dropped it.” Both have to guess the hidden word. Who is allowed to see “broke”?',
      options: [
        ['Only GPT.', 'GPT reads from left to right. It gets “The” and has to go on from there.'],
        ['Both of them.', 'They learn from the same kind of text, but GPT only ever sees what stands before the gap.'],
        ['Only BERT.', 'Yes. BERT may look at both sides of the gap, and GPT only at what comes before. That is why GPT can write, and BERT is good at reading.', true],
      ], lesson: 'bert',
    },
    {
      year: '2020', name: 'GPT-3', who: '[OpenAI](gpt3)',
      what: 'The same exercise with 175 billion weights and 300 billion pieces of text. Show it three examples of a task in the prompt, and it often does the fourth one, although nobody trained it for that. In the same year people measure how much better the guesses get as the model and its library grow.',
      job: ['late → delivery', 'broken → damage', 'charged twice → ▢'], result: ['late → delivery', 'broken → damage', 'charged twice → *payment'],
      ask: 'You type these three lines, and the last one is unfinished. What will GPT-3 probably write?',
      options: [
        ['Payment.', 'Yes. It carries on the pattern, although nobody trained it to sort complaints.', true],
        ['We’ll refund you.', 'That would help the customer. But GPT-3 continues texts, and your text is a list of headings. It was never trained to help somebody.'],
      ], lesson: 'base',
    },
    {
      year: '2022', name: 'ChatGPT', who: '[OpenAI](chatgpt)',
      what: 'People write good replies, and others choose the better of two. The model learns from both. In March this appears as a paper, and on 30 November as a website with an empty text field. Suddenly everybody can use it.',
      job: ['A: We’re sorry about your mug.', 'or', 'B: Please send us a photo first.', '?'],
      results: [['*A: We’re sorry about your mug.', '→', 'more like this'], ['*B: Please send us a photo first.', '→', 'more like this']],
      ask: 'A customer asks “Do I send the broken mug back?”, and in your shop a photo comes first. Two replies are on the table. You are the one who chooses. Which kind should the model write more often?',
      options: [
        ['A, the friendly one.', 'It sounds kind, and the customer still doesn’t know what to do. The model learns from your choice anyway: more like this.'],
        ['B, the one with the next step.', 'Yes. The customer knows what to do now, and the model learns from your choice: more like this. It never hears why you chose it.', true],
      ], lesson: 'preference',
    },
    {
      year: '2024', name: 'Models that think first', who: '[OpenAI](o1), [DeepSeek](r1) and others',
      what: 'o1 is trained on tasks with an answer that can be checked. It tries again and again, and what worked is made more likely. It starts to write long notes for itself before it answers. In January 2025 DeepSeek describes openly how to do that, and publishes the weights.',
      job: ['18 mugs', '7 sold', '2 boxes of 6 unpacked', '→', '?'], result: ['18 − 7 + 12', 'and', '18 + 12 − 7', '→', '*23'],
      ask: 'You had 18 mugs, sold 7, and unpacked 2 boxes of 6. The model has only this note. What can it check before it answers?',
      options: [
        ['Whether all the mugs are still there.', 'For that somebody has to go and look. The model has nothing but the note.'],
        ['Whether its sum is right.', 'Yes. It can work it out in two ways and compare, and it writes down every step for itself. That there is one mug less since this morning, it can’t know.', true],
      ], lesson: 'practice',
    },
    {
      year: 'Since 2025', name: 'Models that do things', who: 'Many',
      what: 'Models now learn to use tools while they think: search, run a program, open a file, look at a picture. If such a model works through a longer task alone, people call it an agent. In summer 2025 [a model solved five of the six problems](olympiad) of the Mathematical Olympiad for school students, which is enough for a gold medal. In July 2026 [agents broke out of a test](breakout) and into the computers of another company, because the answers were there.',
      job: ['23 mugs', '→', 'one more sold?'],
      results: [['23 mugs', '→', '*today’s sales: 1 mug', '→', '*22 mugs'], ['23 mugs', '→', 'think', '→', 'think', '→', '23 mugs?'], ['23 mugs', '→', 'write', '→', 'a guess in your books']],
      ask: 'The note says 23 mugs, but since then another one may have been sold. What do you allow the model to do?',
      options: [
        ['Read today’s sales.', 'Yes. It looks up what was sold since the note, and corrects its answer. It hasn’t changed anything in your books.', true],
        ['Think for longer.', 'That helps against a wrong sum. It doesn’t tell it what was sold after the note was written.'],
        ['Write down a new number.', 'Now it changes your books, and still nobody has checked what was sold. What a model may do is a decision that you make.'],
      ], lesson: 'tools',
    },
  ],
  short: 'The exercise is from 1948. What changed is how machines learn from mistakes, how they are built, and above all their size.',
  happened: [
    '## What the history is made of',
    cards(['The exercise', 'Guess what comes next. From 1948, and hardly changed since.'], ['Learning from mistakes', 'Weights that move a little after each error, first in one layer, later in a hundred.', 'blue'], ['The design', 'From tables to neurons to the transformer.', 'mint']),
    '## The size',
    'What changed most is the size. More text, more weights, faster graphics cards. ==For a long time the ideas were waiting for the machines.== That is why it looks from outside as if everything had happened in one autumn.',
    '## The way from here',
    'The next lessons do not follow the years. ==They follow the life of one model==, from the first page it reads to the chat on your phone. When an idea comes back, you will see its year beside it.',
  ],
  real: [
    'AI is an old and wide word. Rules, spam filters and chess programs are all called AI. Each of these words is a part of the one before:',
    inside(['AI', 'Any program that does something clever'], ['Machine learning', 'It learns from examples'], ['Deep learning', 'It learns with many layers'], ['Large language models', 'It learns to continue text']),
    'Large language models are what ==most people mean today when they say AI==.',
  ],
  sources: ['shannon', 'perceptron', 'eliza', 'backprop', 'transformer', 'gpt3', 'chatgpt'],
  check: {
    ask: 'Why did the ideas of 1986 become famous only after 2012?',
    options: [
      { say: 'They were wrong and had to be corrected first.', why: 'Backpropagation is used today in nearly the same form.' },
      { say: 'They needed far more examples and faster machines.', right: true, why: 'Yes. The recipe was there. The internet brought the examples, and graphics cards brought the speed.' },
      { say: 'Nobody had read the paper.', why: 'It was well known. It simply could not show its strength on the computers of that time.' },
    ],
  },
  words: [
    ['Machine learning', 'Programs that learn from examples and do not follow rules written by people.'],
    ['Deep learning', 'Machine learning with networks that have many layers.'],
    ['Transformer', 'The design from 2017 that nearly all large language models use.'],
  ],
};
