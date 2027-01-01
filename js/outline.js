// The course in its order: five stages, each lesson with its text and its activity.
import * as t1 from './lessons/part1.js';
import * as th from './lessons/history.js';
import * as t2 from './lessons/part2.js';
import * as t3 from './lessons/part3.js';
import * as t4 from './lessons/part4.js';
import * as t5 from './lessons/part5.js';
import * as t6 from './lessons/part6.js';
import * as t7 from './lessons/part7.js';
import { figures } from './figures.js';
import { chapters, extensions, numberOf } from './structure.js';

// Source files group related activities. Moving a lesson changes only the
// order of jobs in structure.js, so bookmarks, notebooks and saved work stay together.
const activities = new Map([
  [t1.next, 1, 'next'],
  [t1.file, 1, 'model'],
  [th.history, 1, 'history'],
  [t1.transformer, 1, 'transformer'],
  [t2.library, 2, 'library'],
  [t2.pieces, 2, 'pieces'],
  [t2.counting, 2, 'counting'],
  [t3.neuron, 3, 'neuron'],
  [t3.loss, 3, 'loss'],
  [t3.descent, 3, 'descent'],
  [t3.stride, 3, 'stride'],
  [t3.layer, 3, 'layer'],
  [t3.blame, 3, 'blame'],
  [t3.exam, 3, 'exam'],
  [t4.rows, 4, 'rows'],
  [t4.attention, 4, 'attention'],
  [t4.heads, 4, 'heads'],
  [t4.layers, 4, 'layers'],
  [t4.chances, 4, 'chances'],
  [t4.bert, 4, 'bert'],
  [t5.reading, 5, 'reading'],
  [t5.scale, 5, 'scale'],
  [t5.base, 5, 'base'],
  [t6.replies, 6, 'replies'],
  [t6.sure, 6, 'sure'],
  [t6.preference, 6, 'preference'],
  [t6.practice, 6, 'practice'],
  [t6.adapter, 3, 'lora'],
  [t7.memory, 7, 'memory'],
  [t7.uneven, 7, 'uneven'],
  [t7.tools, 7, 'tools'],
  [t7.attacks, 7, 'attacks'],
  [t7.whole, 7, 'whole'],
].map(([text, part, key]) => [text.slug, { text, part, key }]));

// Help points to the same module the browser loads, even if a lesson moves.
export function activitySource(slug) {
  const {part,key}=activities.get(slug);
  return {file:`play/part${part}.js`,key};
}

// Fetch the activities for one group only when a reader opens one of its exercises.
// The optional experiments share the same groups and permanent lesson links.
export async function activate(lesson) {
  if (lesson.play) return;
  const { file, key } = activitySource(lesson.slug);
  const group = await import(`./${file}`);
  if (!group[key]) throw Error('Missing activity for ' + lesson.slug);
  lesson.play = group[key];
  if (!lesson.optional) parts[lesson.part].lessons.find(x => x.text.slug === lesson.slug).play = group[key];
}

export const parts = chapters.map(({ jobs, ...chapter }) => ({
  ...chapter,
  lessons: jobs.map(([slug, mission]) => ({ text:activities.get(slug).text, mission })),
}));

export const course = parts.flatMap((part, p) => part.lessons.map(({ text, mission }, i) => ({
  ...text, mission, number: numberOf(text.slug), part: p,
  first: i === 0, last: i === part.lessons.length - 1, figures: figures[text.slug] ?? {},
})));

export const experiments = extensions.map(({slug, parent, mission, idea}) => {
  const { text } = activities.get(slug);
  const { part, number } = course.find(l => l.slug === parent);
  return { ...text, mission, summary:idea, optional:true, parent, part, number,
    first:false, last:false, figures:figures[slug] ?? {} };
});
export const allActivities = [...course, ...experiments];
export const lessonLabel = l => l.optional ? 'Optional experiment' : `Lesson ${l.number}`;

// A word that two lessons explain has one entry, with the fuller explanation of the later lesson and links to both.
const words = new Map();
export const allTerms = lesson => [...lesson.words, ...(lesson.readingWords ?? [])];
for (const lesson of allActivities) for (const [word, meaning] of allTerms(lesson)) words.set(word.toLowerCase(), { word, meaning, lessons: [...words.get(word.toLowerCase())?.lessons ?? [], lesson] });
export const glossary = [...words.values()].sort((a, b) => a.word.localeCompare(b.word, 'en'));
