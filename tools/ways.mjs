// The shortest way through an exercise that has too many screens to look at all of them.
// Given a state, a way names the next control to use: [action, value, name]. The checks press it like a reader.
import { turning } from '../js/play/history.js';
import { history as timeline } from '../js/lessons/history.js';

// Walk the note, try both kinds of extra boots, then the better memory and the new post.
function counting(s) {
  if (s.at === 0) return s.others ? ['step', '1'] : s.step < 3 ? ['post', ['cat', 'drinks', 'milk'][s.step]] : ['others', 'bus'];
  if (s.at === 1) return !s.bet ? ['bet', 'milk'] : !s.sent.cat ? ['send', 'cat'] : s.sent.bus < 2 ? ['send', 'bus'] : ['step', '2'];
  return s.at === 2 ? ['step', '3'] : ['guess', 'milk'];
}

// Collect, label the pages, clean the file, then answer the question about next month.
function library(s) {
  if (s.at === 0) return !s.pulled ? ['fetch', ''] : s.running ? ['finish', ''] : ['sample', ''];
  if (s.at === 1) return ['file', ['in', 'out', 'in', 'out', 'out', 'in'][Object.keys(s.labels).length]];
  if (s.at === 2) return s.running ? ['finish', ''] : ['clean', ''];
  return ['later', 'old'];
}
// Fill three gaps, read the library, help the kitten, then the opposites and the bat.
function rows(s) {
  const words = ['cat', 'kitten', 'bus', 'car', 'milk', 'tea', 'hot', 'cold'];
  if (s.at === 0) return s.filled < 3 ? ['star', words[s.filled * 2 + (s.pick ? 1 : 0)]] : s.library ? ['step', '1'] : ['library', 'all'];
  if (s.at === 1) return s.guess ? ['step', '2'] : ['guess', 'none'];
  if (s.at === 2) return !s.bet ? ['bet', 'far'] : s.filled < 4 ? ['star', words[s.pick ? 7 : 6]] : s.swap ? ['step', '3'] : ['swap', 'both'];
  return ['read', s.read.length ? 'ball' : 'cave'];
}

// Cut all four exercises, sort the drafts, run both tests and keep the early copy.
function reading(s) {
  if (s.at === 0) return !s.expect ? ['expect', 'none'] : s.truth ? ['step', '1'] : s.found.length < 4 ? ['cover', ['3', '1', '4', '2'][s.found.length]] : ['truth', 'purring'];
  if (s.at === 1) return s.order.length < 2 ? ['order', s.order.length ? '0' : '2'] : ['step', '2'];
  return s.tests.length < 2 ? ['test', s.tests.length ? 'new' : 'practice'] : ['keep', 'early'];
}

// Build the machine, turn the crank, try both doors, and explain the new case after one wrong idea.
function whole(s) {
  if (s.quiz) return undefined;
  if (s.at === 0) return ['send', 'message'];
  if (s.at === 1) return s.placed === 5 ? ['step', '2'] : !s.placed && !s.slip ? ['part', 'map'] : ['part', ['cutter', 'map', 'back', 'chances', 'printer'][s.placed]];
  if (s.at === 2) return s.turn < 4 ? ['crank', String(s.turn + 1)] : s.turn === 4 ? ['ball', 'sure'] : s.ran ? ['step', '3'] : s.feed === 'strip' ? ['run', 'all'] : ['feed', s.feed ? 'strip' : 'piece'];
  if (s.at === 3) return s.tried.length === 2 ? ['step', '4'] : ['door', s.tried.length ? 'open' : 'shut'];
  return ['explain', s.guess ? '1' : '0'];
}

// Answer the four turning points in their order.
function history(s) {
  const at = turning.find(i => !s.solved.includes(i));
  if (at === undefined) return null;
  return s.date === at ? ['pick', String(timeline.stops[at].options.findIndex(([, , right]) => right))] : ['date', String(at)];
}

// Pick a plan, set the strips that the marked weights need, guess, then swap the add-ons.
function lora(s) {
  if (s.at === 0) return s.plan ? ['step', '1'] : ['plan', 'copies'];
  if (s.at === 2) return s.bet ? ['view', 'other'] : ['bet', 'back'];
  const next = [['rows', [1, 4]], ['cols', [0, 2, 3, 5]]].flatMap(([kind, list]) => list.filter((i) => !s[kind].includes(i)).map((i) => ['set', String(i), kind]))[0];
  return next ?? ['step', '2'];
}

export const ways = { library, history, lora, counting, rows, reading, whole };
