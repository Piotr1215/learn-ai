// The course in its order: five stages, each lesson with its text and its activity.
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

import { chapters, extensions, numberOf } from './structure.js';

// Source files group related activities. Moving a lesson changes only the
// order of jobs in structure.js, so bookmarks, notebooks and saved work stay together.
const activities = new Map([
  [t1.next, p1.next],
  [t1.file, p1.model],
  [th.history, p1.history],
  [t1.transformer, p1.transformer],
  [t2.library, p2.library],
  [t2.pieces, p2.pieces],
  [t2.counting, p2.counting],
  [t3.neuron, p3.neuron],
  [t3.loss, p3.loss],
  [t3.descent, p3.descent],
  [t3.stride, p3.stride],
  [t3.layer, p3.layer],
  [t3.blame, p3.blame],
  [t3.exam, p3.exam],
  [t4.rows, p4.rows],
  [t4.attention, p4.attention],
  [t4.heads, p4.heads],
  [t4.layers, p4.layers],
  [t4.chances, p4.chances],
  [t4.bert, p4.bert],
  [t5.reading, p5.reading],
  [t5.scale, p5.scale],
  [t5.base, p5.base],
  [t6.replies, p6.replies],
  [t6.sure, p6.sure],
  [t6.preference, p6.preference],
  [t6.practice, p6.practice],
  [t6.adapter, p3.lora],
  [t7.memory, p7.memory],
  [t7.uneven, p7.uneven],
  [t7.tools, p7.tools],
  [t7.attacks, p7.attacks],
  [t7.whole, p7.whole],
].map(([text, play]) => [text.slug, { text, play }]));

export const parts = chapters.map(({ jobs, ...chapter }) => ({
  ...chapter,
  lessons: jobs.map(([slug, mission]) => ({ ...activities.get(slug), mission })),
}));

export const course = parts.flatMap((part, p) => part.lessons.map(({ text, play, mission }, i) => ({
  ...text, play, mission, number: numberOf(text.slug), part: p,
  first: i === 0, last: i === part.lessons.length - 1, figures: p3.figures[text.slug] ?? {},
})));

export const experiments = extensions.map(({slug, parent, mission, idea}) => {
  const { text, play } = activities.get(slug);
  const { part, number } = course.find(l => l.slug === parent);
  return { ...text, play, mission, summary:idea, optional:true, parent, part, number,
    first:false, last:false, figures:p3.figures[slug] ?? {} };
});
export const allActivities = [...course, ...experiments];
export const lessonLabel = l => l.optional ? 'Optional experiment' : `Lesson ${l.number}`;

// A word that two lessons explain has one entry, with the fuller explanation of the later lesson and links to both.
const words = new Map();
export const allTerms = lesson => [...lesson.words, ...(lesson.readingWords ?? [])];
for (const lesson of allActivities) for (const [word, meaning] of allTerms(lesson)) words.set(word.toLowerCase(), { word, meaning, lessons: [...words.get(word.toLowerCase())?.lessons ?? [], lesson] });
export const glossary = [...words.values()].sort((a, b) => a.word.localeCompare(b.word, 'en'));
