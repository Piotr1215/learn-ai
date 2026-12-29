// Every published stop, in reading order. Home, the Questions sheet and the links at the end of a stop all come from this list.
// A stop that is not here does not exist for the reader, so nothing links into the void.
import next from './views/next.js';

export const entries = [
  { slug: 'next', question: 'What happens when I press Send?', drawing: 'slip', view: next, path: true },
];

export const find = (slug) => entries.find((entry) => entry.slug === slug);

// The next stop that is published, for the links at the foot of an activity.
export const link = (slug, words, key) => {
  const entry = find(slug);
  return entry ? `<a href="#${slug}"${key ? ` data-hotkey="${key}"` : ''}>${words ?? entry.question}</a>` : '';
};
