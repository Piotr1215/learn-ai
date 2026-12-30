// Lesson 13. Join letters by hand, replay the list that tools/joins.py learned once, save it and write with it.
import { escape } from '../html.js';
import { bars, count, choice, field, go, look, quiet, slider, slip, stats } from '../kit.js';
import { join, letters } from '../lab.js';
import { controls, handOver } from './hand-over.js';

const path = ['Join two letters', 'Learn the list', 'Write to a new customer'];
// Small steps at the start let the reader see one join happen.
const stops = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400, 500, 600, 700, 800, Infinity];
const end = stops.length - 1;
const sample = 'Your tea. Your teapot.';
const shortest = 'Zoë, your blue moonpot is ready.';
export const room = 15;
const sign = (piece) => piece.replace(/ /g, '␣');

// How often two letters stand side by side in all the notes, counted here.
const counted = new WeakMap();
export const pairCounts = (pages) => {
  if (!counted.has(pages)) {
    const pairs = new Map();
    for (const page of pages) for (const word of letters(page)) for (let i = 1; i < word.length; i += 1) pairs.set(word[i - 1] + word[i], (pairs.get(word[i - 1] + word[i]) || 0) + 1);
    counted.set(pages, pairs);
  }
  return counted.get(pages);
};

// The boxes below are an illustration with a complete byte alphabet, not the recorded model's vocabulary.
const bytes = new TextEncoder();
const alphabets = new WeakMap();
// ByteLevel maps each UTF-8 byte to one initial symbol. The trainer used no
// initial alphabet, so only bytes in the training notes had symbols to merge.
export function missingBytes(text, pages) {
  if (!alphabets.has(pages)) alphabets.set(pages, new Set(bytes.encode(pages.join(''))));
  const known = alphabets.get(pages);
  return [...new Set([...text].filter(c => bytes.encode(c).some(b => !known.has(b))))];
}
const byteWarning = (text, pages) => {
  const missing = missingBytes(text, pages);
  if (!missing.length) return '';
  const names = missing.map(c => c === '\n' ? 'line break' : c === '\t' ? 'tab' : `“${escape(c)}”`).join(', ');
  return `<p class="no token-byte-warning">The recorded shop model may drop: ${names}.</p>`;
};
const cost = (piece) => (/^[\x00-\x7f]+$/.test(piece) ? 1 : bytes.encode(piece).length);
export const cut = (text, joins) => joins.reduce(join, letters(text));
export const size = (words) => words.flat().reduce((sum, p) => sum + cost(p), 0);
// Pieces beyond the limit are dashed.
const boxes = (words, { recent, limit = Infinity } = {}) => {
  let used = 0;
  const piece = (p) => { used += cost(p); return `<i class="${used > limit ? 'over' : p === recent ? 'new' : [...p].length > 1 ? 'old' : ''}">${escape(sign(p))}${cost(p) > 1 ? `<sub>${cost(p)}</sub>` : ''}</i>`; };
  return `<div class="cut">${words.map((word) => `<span class="word">${word.map(piece).join('')}</span>`).join('')}</div>`;
};
export const missing = (text) => [['the name Zoë', /(?<!\p{L})Zoë(?!\p{L})/u], ['the blue moonpot', /\bblue moonpot\b/i], ['that it’s ready', /\bready\b/i]].filter(([, rule]) => !rule.test(text)).map(([name]) => name);

// Every letter with a neighbour on its right is a button that joins the two, everywhere in the line.
const keys = (pair) => {
  const joined = (word, i) => pair && (word[i] + word[i + 1] === pair || word[i - 1] + word[i] === pair);
  return `<div class="cut">${letters(sample).map((word) => `<span class="word">${word.map((c, i) => (i < word.length - 1
    ? `<button type="button" class="${joined(word, i) ? 'new' : ''}" data-act="pair" data-value="${escape(c + word[i + 1])}" data-stay aria-label="Join ${c === ' ' ? 'the space' : c} and ${word[i + 1]}">${sign(c)}</button>`
    : `<i class="${joined(word, i) ? 'new' : ''}">${sign(c)}</i>`)).join('')}</span>`).join('')}</div>`;
};
const pairOf = (tried) => tried.at(-1) ?? null;

function byHand(tried, pages) {
  const pairs = pairCounts(pages), pair = pairOf(tried), n = pairs.get(pair) || 0, ahead = pair && [...pairs.values()].filter((x) => x > n).length;
  const now = pair ? cut(sample, [[...pair]]).flat().length : sample.length;
  const name = (p) => `${sign(p[0])} + ${sign(p[1])}`;
  return {
    board: look(slip('Press a letter to join it to the next one', keys(pair)) + stats(['Boxes', now], ['Before', sample.length])) +
      (pair ? `<h3>Pairs in all ${count(pages.length)} notes</h3>${bars([...tried].sort((a, b) => (pairs.get(b) || 0) - (pairs.get(a) || 0)).map((p) => ({ name: name(p), share: pairs.get(p) || 0, words: count(pairs.get(p) || 0), tone: p === pair ? 'picked' : '' })), { max: Math.max(...pairs.values()) })}${controls(go('learn', '', 'Run it until the list is full'))}` : quiet('␣ is one space. Each box costs the model one place.')),
    hint: 'Counted live in the shop’s notes', head: !pair ? 'Which two letters would you join?' : ahead ? `Joining “${sign(pair)}” saves ${count(n)} places.` : 'No other pair saves more.',
    copy: !pair ? '<p>Two letters that often stand together could share one box. A join counts everywhere, here and in the whole library.</p><p>Find a pair that saves many places.</p>'
      : `<p>${ahead ? `In the notes ${ahead === 1 ? 'one pair is' : `${count(ahead)} pairs are`} more frequent. Press other letters to look for ${ahead === 1 ? 'it' : 'them'}.` : 'A space and a “t” are the most frequent pair in the notes. The computer starts here, too.'}</p><p>The computer counts all the pairs, joins the best one and counts again. It can do that until the list is long enough. We recorded one such run.</p>`,
    actions: '',
  };
}

export const pieces = {
  needs: ['joins', 'pages'],
  start: () => ({ at: 0, tried: [], run: 0, running: false, keep: 0, line: 'Your blue teapot is ready.', draft: 'Hello Zoë, your blue moonpot is ready to be picked up.', other: 'Order  4821 for 🫖?' }),
  act(s, name, value) {
    const { at } = s;
    if (at === 0) {
      if (name === 'pair' && letters(sample).some((w) => w.join('').includes(value))) return { ...s, tried: [...s.tried.filter((x) => x !== value), value].slice(-4) };
      if (name === 'learn' && s.tried.length) return s.run === end ? { ...s, at: 1 } : { ...s, at: 1, running: true };
    }
    if (at === 1) {
      if (name === 'line') return { ...s, line: value };
      if (name === 'pause' || (name === 'resume' && s.run < end)) return { ...s, running: name === 'resume', keep: s.run };
      if (name === 'finish' || (name === 'tick' && s.running)) { const run = name === 'finish' ? end : Math.min(end, s.run + 1); return { ...s, run, keep: run, running: run < end }; }
      if (name === 'set' && !s.running) return { ...s, keep: Math.min(s.run, Number(value)) };
      if (name === 'save' && s.run === end) return { ...s, at: 2 };
    }
    if (at === 2) {
      if (name === 'draft') return { ...s, draft: value };
      if (name === 'other') return { ...s, other: value };
      if (name === 'list') return { ...s, at: 1 };
    }
    return s;
  },
  draw(s, { joins: { joins }, pages }) {
    const { at, run, running, keep, line, draft, other } = s, job = { path, at };
    if (at === 0) return { ...job, ...byHand(s.tried, pages) };
    const rules = joins.slice(0, stops[keep]), n = rules.length, called = `${count(n)} ${n === 1 ? 'rule' : 'rules'}`;
    if (at === 1) {
      const [a, b, times] = rules.at(-1), words = cut(line, rules), saved = rules.reduce((sum, x) => sum + x[2], 0), all = joins.reduce((sum, x) => sum + x[2], 0), learned = Math.min(joins.length, stops[run]);
      const board = field('line', 'A line to watch. Change it if you like', line) + byteWarning(line, pages) + look(boxes(words, { recent: a + b }) + stats(['Rules', count(n)], ['Pieces', size(words)], ['Places saved in the notes', count(saved)]))
        + `<div class="read-meter"><label for="join-run">Learned · ${count(learned)} of ${count(joins.length)} rules</label><progress id="join-run" value="${learned}" max="${joins.length}"></progress></div>`
        + (running || run < 2 ? '' : slider('keep', run === end ? 'Rules to save' : 'Look back at an earlier rule', { min: 0, max: run, step: 1, value: keep, words: count(n) }))
        + (run < end ? controls((running ? choice('pause', '', 'Pause') : go('resume', '', 'Resume')) + choice('finish', '', 'Finish this run')) : handOver(`List with ${called}`, 'save', 'Drop the list here or tap to save', 'The shop’s screen'));
      const last = `<p>Rule ${count(n)} joins “${escape(sign(a))}” and “${escape(sign(b))}”, which stood side by side ${count(times)} times.</p>`;
      if (run < end) return { ...job, pulse: running ? 320 : 0, board, hint: running ? 'Replay of our recorded run' : 'Replay paused', head: `New piece: “${escape(sign(a + b))}”`, copy: last + '<p>After each rule the computer counted all the notes again and joined the most frequent pair. Nobody told it what a word is.</p>',
        actions: '' };
      return { ...job, board, hint: 'The recorded run is over', head: 'How many rules do you save?', copy: `${last}<p>These ${called} hold ${Math.round((100 * saved) / all)}% of all the places saved. Late rules save little in the notes, and a long list takes more room itself. But some of them hold whole words such as “teapot”.</p><p>Move the slider and watch your line. Then drag the list to the shop’s screen. From there on it’s fixed.</p>`, actions: '' };
    }
    const words = cut(draft, rules), total = size(words), lost = missing(draft), done = total <= room && !lost.length, tooFew = size(cut(shortest, rules)) > room;
    const rest = cut(other, rules), whole = rest.flat().join('') === other, foreign = /[^\x00-\x7f]/.test(draft + (done ? other : ''));
    return { ...job, done, hint: `Your saved list · ${called}, 0 added`,
      head: done ? 'The notice fits in the illustration.' : total > room ? `${total - room} ${total - room === 1 ? 'piece' : 'pieces'} too many.` : 'It fits, but something is missing.',
      board: field('draft', 'Notice for Zoë · blue moonpot · ready', draft) + byteWarning(draft, pages) + look(boxes(words, { limit: room }) + stats(['Illustrated pieces', total], ['Room for', room]) + (lost.length ? `<p class="no">✗ Missing: ${lost.join(', ')}</p>` : '<p class="yes">✓ Name, product and “ready” are there.</p>'))
        + quiet(`${total > room ? 'Dashed pieces don’t fit on the screen. ' : ''}${foreign ? 'A small number shows the bytes in a sign. These boxes preserve the text by assuming a full byte list. Our recorded model lacks some bytes.' : '␣ marks a space. The boxes illustrate joining; they are not a new model run.'}`)
        + (!done && tooFew ? controls(choice('list', '', 'Take the list back')) : '')
        + (done ? field('other', 'Any other text, with the same list', other) + byteWarning(other, pages) + boxes(rest) + `<p class="${whole ? 'yes' : 'no'}">${whole ? `✓ ${size(rest)} illustrated pieces. These boxes give back the same text.` : '✗ Something got lost.'}</p>` : ''),
      copy: done ? `<p>“Anna, your blue teapot is ready.” would take ${size(cut('Anna, your blue teapot is ready.', rules))} pieces with your list. Your notice takes ${total}, because the names are rare.</p><p>The illustration keeps its saved list fixed. Try spaces, names or signs that no shop note has. The warning names characters the recorded model may drop.</p>`
        : tooFew ? `<p>With ${called} even a short notice needs ${size(cut(shortest, rules))} pieces. Common words are still in parts. Take the list back and save a longer one.</p>`
          : '<p>Zoë ordered a blue moonpot, and it’s ready. Your notice has to fit on the shop’s screen, which has room for fifteen pieces. Shorten it, but keep the name and the product.</p><p>Watch the boxes while you type. Which words cost one piece, and which cost many?</p>',
      actions: '' };
  },
  tell(s, { joins: { joins }, pages }) {
    const rules = joins.slice(0, stops[s.keep]), pair = pairOf(s.tried);
    if (s.at === 0) return pair ? `Joined ${sign(pair)}. ${count(pairCounts(pages).get(pair) || 0)} times in the notes.` : 'Press a letter to join it to the next one.';
    const text = s.at === 1 ? s.line : s.draft;
    const showOther = s.at === 2 && size(cut(s.draft, rules)) <= room && !missing(s.draft).length;
    const unsupported = missingBytes(text + (showOther ? s.other : ''), pages);
    const warning = unsupported.length ? ` The recorded model may drop ${unsupported.join(', ')}.` : '';
    return s.at === 1 ? `${rules.length} rules. ${size(cut(text, rules))} illustrated pieces.${warning}` : `${size(cut(text, rules))} illustrated pieces, room for ${room}.${warning}`;
  },
};
