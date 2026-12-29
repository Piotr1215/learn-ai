// Every published stop, in reading order. Home, the Questions sheet and the links at the end of a stop all come from this list.
// A stop that is not here does not exist for the reader, so nothing links into the void.
import attention from './views/attention.js';
import chances from './views/chances.js';
import layers from './views/layers.js';
import next from './views/next.js';
import pieces from './views/pieces.js';
import rows from './views/rows.js';

export const entries = [
  { slug: 'next', question: 'What happens when I press Send?', drawing: 'slip', view: next },
  { slug: 'pieces', question: 'What does it read?', drawing: 'pieces', view: pieces, inside: true },
  { slug: 'rows', question: 'How does a word become numbers?', drawing: 'rows', view: rows, inside: true },
  { slug: 'attention', question: 'How does it use the words around it?', drawing: 'look', view: attention, inside: true },
  { slug: 'layers', question: 'When does the guess change?', drawing: 'layers', view: layers, inside: true },
  { slug: 'chances', question: 'Why do I get a different answer?', drawing: 'ticket', view: chances, inside: true },
];

export const find = (slug) => entries.find((entry) => entry.slug === slug);

// The next stop that is published, for the links at the foot of an activity.
export const link = (slug, words, key, look) => {
  const entry = find(slug);
  return entry ? `<a href="#${slug}"${look ? ` class="${look}"` : ''}${key ? ` data-hotkey="${key}"` : ''}>${words ?? entry.question}</a>` : '';
};
