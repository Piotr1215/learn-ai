// The course in its order: seven parts, each lesson with its text and its activity.
import * as t1 from './lessons/part1.js';
import * as th from './lessons/history.js';
import * as t2 from './lessons/part2.js';
import * as t3 from './lessons/part3.js';
import * as t4 from './lessons/part4.js';
import * as t5 from './lessons/part5.js';
import * as t6 from './lessons/part6.js';
import * as t7 from './lessons/part7.js';
import * as p1 from './play/part1.js';
import * as p2 from './play/part2.js';
import * as p3 from './play/part3.js';
import * as p4 from './play/part4.js';
import * as p5 from './play/part5.js';
import * as p6 from './play/part6.js';
import * as p7 from './play/part7.js';

// `before` holds the words from earlier parts that a part builds on, each with the lesson that explains it.
export const parts = [
  { title: 'The big picture', brief: 'What a language model does, and how it is trained.', about: 'See what a language model does when it answers, and what is behind it. Then look at the whole way from above, before we walk it step by step.', gain: 'what happens after you press Send, what a model is, and which stations its training has', lessons: [[t1.next, p1.next], [t1.file, p1.model], [th.history, p1.history], [t1.route, p1.route]] },
  { title: 'Training text and tokens', before: [['language models', 'next']], brief: 'Where the text for the training comes from, and how it is cut into tokens.', about: 'Before anything can be learned, somebody has to collect text and cut it into pieces. You do that yourself, and then you write a first note only by counting.', gain: 'where the text comes from, why a piece can hide its letters, and why counting words is not enough', lessons: [[t2.library, p2.library], [t2.pieces, p2.pieces], [t2.counting, p2.counting]] },
  { title: 'How a machine learns', before: [['weights', 'model']], brief: 'Mistakes, small steps, and which weight was to blame.', about: 'The heart of the course. You train an artificial neuron by hand, find out how wrong it is, and learn how a program turns millions of weights in the right direction.', gain: 'loss, gradient descent and backpropagation, and how to find out whether something was learned or only memorised', lessons: [[t3.neuron, p3.neuron], [t3.loss, p3.loss], [t3.descent, p3.descent], [t3.stride, p3.stride], [t3.layer, p3.layer], [t3.blame, p3.blame], [t3.exam, p3.exam]] },
  { title: 'How the transformer works', before: [['weights', 'model'], ['tokens', 'pieces'], ['layers', 'layer']], brief: 'From your text to the next word: embeddings, attention, layers and temperature.', about: 'Every chat runs on a design called the transformer. You open a real one and follow a word through it: from its row in a table, past the other words, through all the layers, to the next word.', gain: 'embeddings, attention, layers and temperature, and what BERT and GPT stand for', lessons: [[t4.rows, p4.rows], [t4.attention, p4.attention], [t4.heads, p4.heads], [t4.layers, p4.layers], [t4.chances, p4.chances], [t4.bert, p4.bert]] },
  { title: 'How to train a language model', before: [['weights', 'model'], ['tokens', 'pieces'], ['loss', 'loss'], ['gradient descent', 'descent']], brief: 'Pretraining, fine-tuning, RLHF, and training a model for your own work.', about: 'From random numbers to an assistant. First the model reads billions of texts. Then it learns from good replies, from choices between two replies, and from tasks with a known answer. At the end you train one for a job of your own.', gain: 'how a model is trained: pretraining, fine-tuning, RLHF and practice, what that costs, why the result can make things up, and how to train one for your own work', lessons: [[t5.reading, p5.reading], [t5.scale, p5.scale], [t5.base, p5.base], [t6.replies, p6.replies], [t6.sure, p6.sure], [t6.preference, p6.preference], [t6.practice, p6.practice], [t6.adapter, p3.lora]] },
  { title: 'Using a language model', before: [['weights', 'model'], ['tokens', 'pieces'], ['fine-tuning', 'replies']], brief: 'What it remembers, where it fails, how it uses tools, and how it can be attacked.', about: 'The training is over, and people work with the model. What does it remember, where does it fail, how does it use tools, and how can somebody trick it?', gain: 'what to give a chat, what to check, and what to be careful with', lessons: [[t7.memory, p7.memory], [t7.uneven, p7.uneven], [t7.tools, p7.tools], [t7.attacks, p7.attacks]] },
  { title: 'Final quiz', brief: 'Test what you learned across the course and try the questions you missed again.', about: 'Each question is worth one point. You can practise the ones you miss.', lessons: [[t7.whole, p7.whole]] },
];

const figures = p3.figures;
export const course = parts.flatMap((part, p) => part.lessons.map(([text, play], i) => ({ ...text, play, part: p, first: i === 0, last: i === part.lessons.length - 1, figures: figures[text.slug] ?? {} }))).map((lesson, i) => ({ ...lesson, number: i + 1 }));
// A word that two lessons explain has one entry, with the fuller explanation of the later lesson and links to both.
const words = new Map();
for (const lesson of course) for (const [word, meaning] of lesson.words) words.set(word.toLowerCase(), { word, meaning, lessons: [...words.get(word.toLowerCase())?.lessons ?? [], lesson] });
export const glossary = [...words.values()].sort((a, b) => a.word.localeCompare(b.word, 'en'));
