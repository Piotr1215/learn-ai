// Every published stop, in reading order. Home, the Questions sheet and the links at the end of a stop all come from this list.
// A stop that is not here does not exist for the reader, so nothing links into the void.
import attention from './views/attention.js';
import chances from './views/chances.js';
import exam from './views/exam.js';
import large from './views/large.js';
import layers from './views/layers.js';
import learning from './views/learning.js';
import loss from './views/loss.js';
import memory from './views/memory.js';
import next from './views/next.js';
import pieces from './views/pieces.js';
import rows from './views/rows.js';
import step from './views/step.js';
import stride from './views/stride.js';
import sure from './views/sure.js';
import team from './views/team.js';
import training from './views/training.js';
import weight from './views/weight.js';

export const entries = [
  { slug: 'next', question: 'What happens when I press Send?', drawing: 'slip', view: next, chapter: 'writing' },
  { slug: 'pieces', question: 'What does it read?', drawing: 'pieces', view: pieces, inside: true },
  { slug: 'rows', question: 'How does a word become numbers?', drawing: 'rows', view: rows, inside: true },
  { slug: 'attention', question: 'How does it use the words around it?', drawing: 'look', view: attention, inside: true },
  { slug: 'layers', question: 'When does the guess change?', drawing: 'layers', view: layers, inside: true },
  { slug: 'chances', question: 'Why do I get a different answer?', drawing: 'ticket', view: chances, inside: true },
  { slug: 'training', question: 'How did it learn that?', drawing: 'dial', view: training, chapter: 'training' },
  { slug: 'weight', question: 'Which clue would you trust?', drawing: 'dial', view: weight, chapter: 'training' },
  { slug: 'loss', question: 'What did a bad guess cost?', drawing: 'dial', view: loss, chapter: 'training' },
  { slug: 'step', question: 'Can it improve its own guesses?', drawing: 'dial', view: step, chapter: 'training' },
  { slug: 'stride', question: 'Does a bigger step help?', drawing: 'dial', view: stride, chapter: 'training' },
  { slug: 'exam', question: 'What happens with new messages?', drawing: 'dial', view: exam, chapter: 'training' },
  { slug: 'team', question: 'Would you send one reply or two?', drawing: 'dial', view: team, chapter: 'training' },
  { slug: 'large', question: 'Does this work with real text?', drawing: 'layers', view: large, chapter: 'training' },
  { slug: 'learning', question: 'What was it taught before this job?', drawing: 'layers', view: learning, chapter: 'training' },
  { slug: 'sure', question: 'Why can it sound sure and be wrong?', drawing: 'sign', view: sure, chapter: 'more' },
  { slug: 'memory', question: 'What can it remember?', drawing: 'strip', view: memory, chapter: 'more' },
];

export const find = (slug) => entries.find((entry) => entry.slug === slug);

// The next stop that is published, for the links at the foot of an activity.
export const link = (slug, words, key, look) => {
  const entry = find(slug);
  return entry ? `<a href="#${slug}"${look ? ` class="${look}"` : ''}${key ? ` data-hotkey="${key}"` : ''}>${words ?? entry.question}</a>` : '';
};
