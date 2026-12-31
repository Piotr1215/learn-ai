// The shortest way through an exercise that has too many screens to look at all of them.
// Given a state, a way names the next control to use: [action, value, name]. The checks press it like a reader.
import { turning } from '../js/play/history.js';
import { history as timeline } from '../js/lessons/history.js';
import { original, parts, pieces, right } from '../js/play/mosaic.js';

// The next thread that the cloth's pattern still needs, or the button that leads on.
function lora(s) {
  const goals = [[[[2], [3]]], [[[1, 3, 5], [1, 3, 5]]], null, [[[0, 1], [0, 1]], [[4, 5], [4, 5]]]][s.at];
  if (!goals) return s.seen.includes('none') ? s.seen.includes('other') ? ['step', '3'] : ['view', 'other'] : ['view', 'none'];
  const layer = s.layers[s.active], goal = goals[s.active];
  for (const [k, kind] of [[0, 'rows'], [1, 'cols']]) {
    const i = [0, 1, 2, 3, 4, 5].find((x) => goal[k].includes(x) !== layer[kind].includes(x));
    if (i !== undefined) return ['lay', String(i), kind];
  }
  return s.at < 2 ? ['step', String(s.at + 1)] : s.layers.length === 1 ? ['add', 'layer'] : null;
}

// Carry on the patterns, then put a cream cross on a golden ground and a blue flag on the mast.
function sure(s) {
  if (s.at === 0) {
    const id = ['border', 'sea'].find((x) => !right(s, x));
    if (!id) return ['step', '1'];
    const fits = Object.keys(pieces).find((x) => pieces[x].of === id && parts[id].cells.every((cell, i) => original(...cell.split('-').map(Number)) === pieces[x].stones[i]));
    return s.piece === fits ? ['fit', id] : ['piece', fits];
  }
  if (s.at === 1) {
    if (!s.laid['4-4']) return ['lay', '4-4'];
    const next = ['3-4', '4-3', '4-4', '4-5', '5-4'].find((cell) => s.laid[cell] !== 'c');
    if (next) return s.stone === 'c' ? ['lay', next] : ['stone', 'c'];
    if (!s.laid['1-5']) return s.stone === 'b' ? ['lay', '1-5'] : ['stone', 'b'];
    return ['step', '2'];
  }
  if (s.at === 2) return s.found ? ['step', '3'] : s.sealed.includes('border') ? ['unroll', 'drawing'] : ['seal', 'border'];
  if (!right(s, 'sail')) return ['mend', 'sail'];
  return s.tool === 'plaster' ? ['mend', 'flag'] : ['tool', 'plaster'];
}

// Make up a story, look at it from both sides, then put a note and the last stop into the frame.
function memory(s) {
  if (s.at === 0) return !s.hat ? ['hat', 'red'] : !s.friend ? ['friend', 'snail'] : s.places.length < 3 ? ['place', ['sea', 'cave', 'camp'][s.places.length]] : s.shown ? ['step', '1'] : ['ask', 'last'];
  if (s.at === 1) return s.sides.length < 2 ? ['side', 'theirs'] : ['step', '2'];
  if (s.at === 3) return s.fetched ? null : ['fetch', 'scene0'];
  if (s.result) return ['step','3'];
  for (const id of ['hat', 'friend']) if (!s.card.includes(id)) return ['jot', id];
  return s.frame.length < 2 ? ['put', ['scene2', 'card'][s.frame.length]] : ['ask', 'again'];
}

// Print three stamps, guess three words, then look closely at one stamp and turn over two.
function uneven(s) {
  if (s.at === 0) return s.sent ? ['step', '1'] : s.card.length < 3 ? ['print', ['rain', 'umbrella', 'house'][s.card.length]] : ['send', 'card'];
  if (s.at === 1) return s.turned ? ['step', '2'] : s.marks.length < 3 ? ['mark', ['rain', 'umbrella', 'boat'][s.marks.length]] : ['turn', 'all'];
  if (s.at === 3) return ['circle', ['1','3','5'].find(i => !s.checked.includes(i))];
  if (s.done) return ['step','3'];
  if (!s.last.length) return ['use', 'bird'];
  if (s.tool === 'near') return ['tool', 'over'];
  return !s.open.length ? ['use', 'sun'] : s.open.includes('bird') ? ['fit', 'bird'] : ['use', 'bird'];
}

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

// Pick the cake with everything, build until it falls, hide a box in it, then give the judge a knife and look for the next gap.
function preference(s) {
  if (s.at === 0) return s.picks.length < 2 ? ['prefer', '1'] : ['step', '1'];
  if (s.at === 1) {
    if (s.cut) return ['step', '2'];
    if (s.shot) return ['cut', 'open'];
    if (!s.box) return s.t + s.c > 2 ? ['mend', 'box'] : ['add', s.t < 2 ? 't' : 'c'];
    return s.t < 3 ? ['add', 't'] : s.c < 3 ? ['add', 'c'] : ['shoot', 'photo'];
  }
  if (s.at === 2) return !s.guess ? ['guess', 'better'] : !s.open ? ['open', 'all'] : ['step', '3'];
  if (s.at === 3) return !s.help ? ['help', 'photos'] : s.help === 'photos' ? ['help', 'knife'] : s.fix !== 'cake' ? ['fix', 'cake'] : ['step', '4'];
  return !s.last ? ['last', 'box'] : s.last === 'box' ? ['last', 'salt'] : ['why', s.why ? 'book' : 'long'];
}

// Lay three cards about homes, then three about sounds, find the wrong sound, lift the page and find the page with answers.
function base(s) {
  if (s.at === 0) return !s.scrap ? ['scrap', 'fox'] : !s.bet ? ['bet', 'sound'] : ['step', '1'];
  if (s.at === 1) {
    if (s.asked) return s.got.length < 2 ? ['turn', 'again'] : ['step', '2'];
    const want = s.got.length ? '2' : '0', i = s.faces.findIndex((x) => x !== want);
    return i < 0 ? ['ask', 'now'] : ['face', want, String(i)];
  }
  if (s.at === 2) return !s.spot ? ['spot', 'fox'] : s.spot === 'sheep' ? ['step', '3'] : ['spot', 'sheep'];
  if (s.at === 3) return s.guess ? ['step', '4'] : ['guess', 'same'];
  return ['page', !s.page ? 'quiz' : s.page === 'quiz' ? 'play' : 'answers'];
}

// Press three stamps, look for the voice in the stone and in the clay, find a question where it gets in the way, then sort.
function replies(s) {
  if (s.at === 0) return s.ways.length < 3 ? ['press', s.ways.length === 1 ? '0' : '1'] : ['step', '1'];
  if (s.at === 1) return s.bet ? ['step', '2'] : ['bet', 'gone'];
  if (s.at === 2) return s.where === 'clay' ? ['step', '3'] : ['where', s.where ? 'clay' : 'stone'];
  if (s.at === 3) return !s.asked.length ? ['ask', '5'] : !s.asked.includes(7) ? ['ask', '7'] : ['step', '4'];
  return !s.sorted.length ? ['to-show', s.slip ? 'page' : 'clay'] : s.sorted.length === 1 ? ['to-tone', 'clay'] : ['to-guest', 'page'];
}

export const ways = { library, history, lora, sure, memory, uneven, counting, rows, reading, whole, preference, base, replies };
