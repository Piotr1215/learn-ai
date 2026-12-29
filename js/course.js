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
  { title: 'Text becomes numbers', before: [['language models', 'next']], brief: 'Where the text comes from, and how it is cut into pieces.', about: 'Before anything can be learned, somebody has to collect text and cut it into pieces. You do that yourself, and then you write a first note only by counting.', gain: 'where the text comes from, why a piece can hide its letters, and why counting words is not enough', lessons: [[t2.library, p2.library], [t2.pieces, p2.pieces], [t2.counting, p2.counting]] },
  { title: 'How a machine learns', before: [['weights', 'model']], brief: 'Mistakes, small steps, and which weight was to blame.', about: 'The heart of the course. You train an artificial neuron by hand, find out how wrong it is, and learn how a program turns millions of weights in the right direction.', gain: 'loss, gradient descent and backpropagation, and how to find out whether something was learned or only memorised', lessons: [[t3.neuron, p3.neuron], [t3.loss, p3.loss], [t3.descent, p3.descent], [t3.stride, p3.stride], [t3.layer, p3.layer], [t3.blame, p3.blame], [t3.exam, p3.exam]] },
  { title: 'Inside a language model', before: [['weights', 'model'], ['tokens', 'pieces'], ['layers', 'layer']], brief: 'A word on its way through a real model.', about: 'Now you open a real model and follow a word through it: from its row in a table, past the other words, through all the layers, to the next word.', gain: 'embeddings, attention, layers and temperature, and what BERT and GPT stand for', lessons: [[t4.rows, p4.rows], [t4.attention, p4.attention], [t4.heads, p4.heads], [t4.layers, p4.layers], [t4.chances, p4.chances], [t4.bert, p4.bert]] },
  { title: 'Reading the library', before: [['weights', 'model'], ['tokens', 'pieces'], ['loss', 'loss'], ['gradient descent', 'descent']], brief: 'Billions of guesses, and what they cost.', about: 'The longest and most expensive station. The apprentice reads, guesses and is corrected, billions of times. You watch a small model learn to write.', gain: 'what pretraining is, why it costs so much, and why a model that can finish any text may answer your question with more questions', lessons: [[t5.reading, p5.reading], [t5.scale, p5.scale], [t5.base, p5.base]] },
  { title: 'From reader to assistant', before: [['weights', 'model'], ['loss', 'loss'], ['base model', 'base']], brief: 'Good replies, choices and a lot of practice.', about: 'The apprentice knows a lot and has never spoken to a customer. Good replies, choices between two replies and a lot of practice change that.', gain: 'fine-tuning, RLHF and learning by practice, and why a chat can make things up', lessons: [[t6.replies, p6.replies], [t6.sure, p6.sure], [t6.preference, p6.preference], [t6.practice, p6.practice], [t6.adapter, p3.lora]] },
  { title: 'What it can and can’t do', before: [['weights', 'model'], ['tokens', 'pieces'], ['fine-tuning', 'replies']], brief: 'Memory, weak spots, tools and attacks.', about: 'What it can remember, where it fails, how it uses tools and how it can be tricked. At the end you explain the whole way yourself.', gain: 'what to give a chat, what to check, and how all of it fits together', lessons: [[t7.memory, p7.memory], [t7.uneven, p7.uneven], [t7.tools, p7.tools], [t7.attacks, p7.attacks], [t7.whole, p7.whole]] },
];

const figures = p3.figures;
export const course = parts.flatMap((part, p) => part.lessons.map(([text, play], i) => ({ ...text, play, part: p, first: i === 0, last: i === part.lessons.length - 1, figures: figures[text.slug] ?? {} }))).map((lesson, i) => ({ ...lesson, number: i + 1 }));
// A word that two lessons explain has one entry, with the fuller explanation of the later lesson and links to both.
const words = new Map();
for (const lesson of course) for (const [word, meaning] of lesson.words) words.set(word.toLowerCase(), { word, meaning, lessons: [...words.get(word.toLowerCase())?.lessons ?? [], lesson] });
export const glossary = [...words.values()].sort((a, b) => a.word.localeCompare(b.word, 'en'));
