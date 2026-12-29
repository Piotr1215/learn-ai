// Lesson 3. Dates and claims are checked against the sources in sources.md.
import { inside } from '../diagram.js';
import { cards } from '../kit.js';

export const history = {
  slug: 'history',
  name: 'History',
  title: 'A short history',
  question: 'How did programs learn to do this?',
  where: ['A program that guesses the next word from a file of numbers. Nobody woke up one morning with this idea. It took about seventy years, and most of the steps are easy to understand, because each one repairs a weakness of the one before. You will meet all of them again in this course, and then you will build them yourself.'],
  idea: ['Think of the shop over the years. First there is a sheet with fixed answers beside the telephone. Then somebody counts what customers usually ask. Then the first apprentice comes who learns from examples, and each new one can do something that the last one couldn’t.'],
  task: 'Walk along the line of years. At each stop, read what the idea could do, and guess what was still missing before you go on.',
  done: 'You have arrived in the present.',
  stops: [
    {
      year: '1948', name: 'Counting', who: '[Claude Shannon](shannon)',
      what: 'Shannon wants to know how predictable English is. He picks each word according to how often it follows the one before, and gets lines that look like English from a distance. Three years later he lets people guess the next letter of a text, one after the other. It is the exercise that every language model does today.',
      ask: 'What does a table of word pairs not know?', missing: 'What stood three words earlier. And it knows nothing about a pair it has never seen.', lesson: 'counting',
    },
    {
      year: '1958', name: 'The perceptron', who: '[Frank Rosenblatt](perceptron)',
      what: 'A machine that isn’t given rules. It gets examples and answers, and it changes its own weights after every mistake. This is the first artificial neuron that learns.',
      ask: 'What could such a single layer of neurons not do?', missing: 'Rules like “one or the other, but not both”. In 1969 [Marvin Minsky and Seymour Papert](perceptrons) showed where the limits are, and for a while many people lost interest.', lesson: 'neuron',
    },
    {
      year: '1966', name: 'Rules', who: '[Joseph Weizenbaum](eliza)',
      what: 'ELIZA plays a therapist. Type “I am sad about my mother”, and it asks you to tell it more about your family. It looks for certain words and turns your sentence around. Some people were sure that it understood them.',
      ask: 'What happens when you write something nobody thought of?', missing: 'It has no answer, only a stock phrase. Every rule has to be written by a person, and language has too many of them.',
    },
    {
      year: '1986', name: 'Backpropagation', who: '[David Rumelhart, Geoffrey Hinton, Ronald Williams](backprop)',
      what: 'Now networks with several layers can learn. The mistake at the end is passed backwards, and every weight finds out how much it contributed. Others had worked out the mathematics earlier. This paper showed what it is good for.',
      ask: 'Why did it take another 25 years to change the world?', missing: 'Computers were too slow, and there were too few examples to learn from.', lesson: 'backpropagation',
    },
    {
      year: '1998', name: 'The spam filter', who: '[Mehran Sahami and others](spam)',
      what: 'Somebody sorts a pile of mails, and the program counts which words are common in spam. It is a simple method, and it puts a program that learns from examples into everybody’s inbox.',
      ask: 'It knows the word “prize”. What does it make of “reward”?', missing: 'Nothing. For a program that counts words, two words with the same meaning have nothing to do with each other.',
    },
    {
      year: '2012', name: 'Large networks on graphics cards', who: '[Alex Krizhevsky, Ilya Sutskever, Geoffrey Hinton](alexnet)',
      what: 'A network called AlexNet wins a contest for recognising photos, by a wide margin. The recipe is old: layers and backpropagation. New are more than a million labelled photos, and graphics cards, which were made for games and are very good at multiplying many numbers at once.',
      ask: 'Photos are already numbers. What about words?', missing: 'A word has to become numbers first, and in a way that says something about its meaning.', lesson: 'scale',
    },
    {
      year: '2013', name: 'A place for every word', who: '[Tomas Mikolov and others at Google](word2vec)',
      what: 'word2vec reads a lot of text and gives every word a list of numbers, like a place on a map. Words that are used in similar sentences end up close together. “Prize” and “reward” are neighbours now, and nobody had to say so.',
      ask: 'The bank by the river, the bank with my money. Where on the map is “bank”?', missing: 'In one single place, whatever the sentence is about.', lesson: 'rows',
    },
    {
      year: '2014', name: 'Attention', who: '[Dzmitry Bahdanau, Kyunghyun Cho, Yoshua Bengio](align)',
      what: 'A translation program had to squeeze a whole sentence into one list of numbers before it could start. Now it may look back at every word of the original, and it learns where to look for each word it writes.',
      ask: 'These programs read one word after the other. Why is that a problem?', missing: 'It is slow. A graphics card can do thousands of things at once, but here each step has to wait for the one before.', lesson: 'attention',
    },
    {
      year: '2017', name: 'The transformer', who: '[Ashish Vaswani and seven others at Google](transformer)',
      what: 'The paper is called “Attention Is All You Need”. They leave out the reading one after the other. All words are worked on at the same time, and attention connects them. Nearly every large language model is built on this design. It is the T in ChatGPT.',
      ask: 'So we have a fast design. What should it learn, and from whom?', missing: 'Labelled examples are expensive, because people have to write the labels.', lesson: 'layers',
    },
    {
      year: '2018', name: 'GPT and BERT', who: '[OpenAI](gpt1), and [Jacob Devlin and others at Google](bert)',
      what: 'The text itself becomes the teacher. GPT hides the next word and guesses it. BERT hides words in the middle and may look at both sides. No labels are needed, so any text will do. Afterwards a few labelled examples are enough to teach a special job.',
      ask: 'What if you make it a hundred times bigger?', missing: 'Nobody knew yet.', lesson: 'bert',
    },
    {
      year: '2020', name: 'GPT-3', who: '[OpenAI](gpt3)',
      what: 'The same exercise with 175 billion weights and 300 billion pieces of text. Show it three examples of a task in the prompt, and it often does the fourth one, although nobody trained it for that. In the same year people measure how predictably the loss falls when model and library grow.',
      ask: 'Ask it a question, and it may go on with five more questions. Why?', missing: 'It continues texts. It was never trained to help somebody.', lesson: 'base',
    },
    {
      year: '2022', name: 'ChatGPT', who: '[OpenAI](chatgpt)',
      what: 'People write good replies, and others choose the better of two. The model learns from both. In March this appears as a paper, and on 30 November as a website with an empty text field. Suddenly everybody can use it.',
      ask: 'It answers immediately, whatever you ask. When is that a bad idea?', missing: 'When a task needs several steps. Nobody gives a good answer to a hard question without thinking first.', lesson: 'preference',
    },
    {
      year: '2024', name: 'Models that think first', who: '[OpenAI](o1), [DeepSeek](r1) and others',
      what: 'o1 is trained on tasks with an answer that can be checked. It tries again and again, and what worked is made more likely. It starts to write long notes for itself before it answers. In January 2025 DeepSeek describes openly how to do that, and publishes the weights.',
      ask: 'It can think. What can it not do yet?', missing: 'Act. It writes text, and somebody else has to do something with it.', lesson: 'practice',
    },
    {
      year: 'Since 2025', name: 'Models that do things', who: 'Many',
      what: 'Models now learn to use tools while they think: search, run a program, open a file, look at a picture. If such a model works through a longer task alone, people call it an agent. In summer 2025 [a model solved five of the six problems](olympiad) of the Mathematical Olympiad for school students, which is enough for a gold medal. In July 2026 [agents broke out of a test](breakout) and into the computers of another company, because the answers were there.',
      ask: 'What is missing now?', missing: 'That part of the story isn’t written yet. At the end of this course you will be able to follow it.', lesson: 'tools',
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
