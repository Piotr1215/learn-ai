// Wooden stamps with a picture on the front and an unknown word on the back.
// The reader writes with them at once, fails at an easy question about letters, and finds out what helps.
import { escape } from '../html.js';
import { choice, go, look, slip } from '../kit.js';

const path = ['Print a diary entry', 'The sign painter', 'Read both ways', 'Check the model'];
const ink = '#22384A', art = (body) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="2.500" fill="${ink}" stroke="none"/>`;
// The words are invented. Nobody can guess their letters from the pictures.
export const stamps = {
  rain: { name: 'Rain', word: 'TOLMA', said: 'it rained', art: art('<path d="M28 54a15 15 0 0 1 3-29 20 20 0 0 1 38 3 13 13 0 0 1 3 26z" fill="#9CC4D8"/><path d="M34 66l-5 13M52 66l-5 13M70 66l-5 13"/>') },
  umbrella: { name: 'Umbrella', word: 'PARRU', said: 'you opened an umbrella', art: art('<path d="M16 52a34 34 0 0 1 68 0q-8-7-17 0-8-7-17 0-9-7-17 0-9-7-17 0z" fill="#D4523C"/><path d="M50 52v26a8 8 0 0 1-15 2"/>') },
  boat: { name: 'Boat', word: 'NEVO', said: 'you took a boat', art: art('<path d="M20 62h60l-10 16H30z" fill="#B57A4B"/><path d="M50 62V20l24 34H50" fill="#FBF4E4"/>') },
  fish: { name: 'Fish', word: 'SIRKA', said: 'a fish came by', art: art(`<path d="M18 50c12-22 40-22 52 0-12 22-40 22-52 0z" fill="#EDB53F"/><path d="M70 50l16-13v26z" fill="#EDB53F"/>${eye(33, 46)}`) },
  moon: { name: 'Moon', word: 'ULNO', said: 'the moon came up', art: art('<path d="M62 18a34 34 0 1 0 16 50A30 30 0 0 1 62 18z" fill="#F3E3A4"/>') },
  house: { name: 'House', word: 'KORDA', said: 'you got home', art: art('<path d="M24 46v34h52V46" fill="#F3DCC0"/><path d="M14 50l36-30 36 30" /><path d="M43 80V60h14v20" fill="#D4523C"/>') },
  sun: { name: 'Sun', word: 'DAMIR', art: art('<circle cx="50" cy="50" r="17" fill="#EDB53F"/><path d="M50 14v8M50 78v8M14 50h8M78 50h8M25 25l5 5M70 70l5 5M75 25l-5 5M30 70l-5 5"/>') },
  bird: { name: 'Bird', word: 'NELLEN', art: art(`<path d="M18 62c14 0 14-26 36-28 14-1 20 8 20 14l12 4-12 5c-2 14-14 21-28 21-12 0-22-6-28-16z" fill="#7DB59F"/>${eye(63, 46)}<path d="M44 78v8M54 78v8"/>`) },
  tree: { name: 'Tree', word: 'BOSKA', art: art('<path d="M50 84V54"/><path d="M50 14c18 0 30 12 28 26s-16 18-28 18-26-4-28-18 10-26 28-26z" fill="#8FBF7A"/>') },
  key: { name: 'Key', word: 'KLIDE', art: art('<circle cx="32" cy="50" r="15" fill="#EDB53F"/><path d="M47 50h38v12M72 50v10"/>') },
  cup: { name: 'Cup', word: 'TASSO', art: art('<path d="M24 38h42v22c0 14-8 20-21 20s-21-6-21-20z" fill="#B7D3E8"/><path d="M66 44c18-4 18 22 0 20M36 28q-4-6 0-12M52 28q-4-6 0-12"/>') },
};
export const first = ['rain', 'umbrella', 'boat', 'fish', 'moon', 'house'], second = ['sun', 'bird', 'tree', 'key', 'cup'];
export const hasR = (id) => stamps[id].word.includes('R');
export const bothWays = (id) => stamps[id].word === [...stamps[id].word].reverse().join('');

function block(id, { act, open = false, near = false, tone = '', words, letter = '' } = {}) {
  const { name, word, art: front } = stamps[id];
  const body = `<span class="woodblock${open ? ' turned' : ''}${near ? ' near' : ''}"><span class="picture-side">${front}</span><span class="word-side">${[...word].map((x) => `<i${x === letter ? ' class="hit"' : ''}>${x}</i>`).join('')}</span></span>`;
  const label = `${name}${open ? `, on the back: ${word}` : ''}`;
  return act ? `<button type="button" class="blockhold ${tone}"${act === 'print' ? ' data-carry="stamp"' : ''} data-act="${act}" data-value="${id}" aria-label="${label}${words ? `. ${words}` : ''}"${act === 'mark' ? ` aria-pressed="${tone === 'chosen'}"` : ''}>${body}</button>` : `<div class="blockhold ${tone}" role="img" aria-label="${label}${words ? `. ${words}` : ''}">${body}</div>`;
}
const bench = (body) => `<div class="workbench">${body}</div>`;

function write(s) {
  const n = s.card.length, last = n && stamps[s.card[n - 1]].said, told = s.card.map((id) => stamps[id].said);
  const card = `<div data-drop="stamp" class="postcard${s.sent ? ' gone' : ''}">${[0, 1, 2].map((i) => `<span class="print">${s.card[i] ? stamps[s.card[i]].art : ''}</span>`).join('')}</div>`;
  const reply = s.sent ? `<div class="answer-card"><p>“So ${told[0]}, then ${told[1]}, and in the end ${told[2]}. What a day!”</p></div>` : '';
  return { goal: 'Tell a friend about your day. You have a box of wooden stamps from an island, and no pen.',
    board: look(card + reply + (n < 3 ? bench(first.filter((id) => !s.card.includes(id)).map((id) => block(id, { act: 'print', words: 'Print it in the diary' })).join('')) : '')) + (n < 3 ? '' : s.sent ? go('step', '1', 'Help the sign painter') : go('send', 'card', 'Show your friend the diary')),
    hint: 'Six stamps, each with a picture', head: s.sent ? 'Your friend understood everything.' : n === 3 ? 'Your page is ready.' : n ? `${n === 1 ? 'First' : 'Then'} ${last}. And then?` : 'What happened first?',
    copy: s.sent ? '<p>You wrote without a single letter. The pictures were enough to tell a story and to be understood.</p>' : n === 3 ? '<p>Read it once more from left to right. Then see what your friend makes of it.</p>' : '<p>Tap a stamp or drag it to the diary. Make a story with three pictures. Your friend in this imaginary village will read it.</p>' };
}

function paint(s) {
  const full = s.marks.length === 3, right = s.marks.filter(hasR).length;
  const blocks = bench(first.map((id) => block(id, { act: s.turned ? undefined : 'mark', open: s.turned, tone: s.marks.includes(id) ? 'chosen' : '', letter: 'R', words: s.marks.includes(id) ? 'You chose it' : '' })).join(''));
  if (s.turned) return { goal: 'Compare your choice with the backs of the stamps.', board: look(blocks) + go('step', '2', 'Find a word for a sign'),
    hint: 'The same stamps from behind', head: s.unsure ? 'The pictures really couldn’t tell you.' : right === 3 ? 'All three are right. How did you know?' : right ? 'Some are right. Did you know, or did you guess?' : 'None of the ones you picked has an R.',
    copy: `<p>Each stamp has its word on the back, in the island’s language. You’ve worked with these stamps the whole time, and nothing on the front told you the letters.</p><p>To tell a story, you needed the meanings. The painter needed the spelling.</p>` };
  return { goal: 'The island has its own language. Its sign painter needs to know which words contain R. Can you tell from the pictures?', board: look(blocks) + (full ? go('turn', 'all', 'Turn the stamps over') : choice('turn','unknown','I can’t tell from the pictures')),
    hint: 'The same six stamps', head: full ? 'Would you bet on it?' : 'Which words contain an R?',
    copy: full ? '<p>You can still change your mind: press a stamp to put it back. Then turn them all over.</p>' : '<p>Three of the invented words have an R. Pick those stamps if you have a theory, or say what’s missing.</p>' };
}

const tools = { near: 'Look more closely', over: 'Turn it over' };
function wheel(s) {
  const found = s.done;
  const blocks = bench(second.map((id) => block(id, { act: found ? undefined : 'use', open: s.open.includes(id), near: !found && s.near === id, tone: found && id === s.done ? 'chosen' : '', words: found ? '' : tools[s.tool] })).join(''));
  if (found) return { goal: 'Your sign reads the same in both directions.', board: look(blocks) + go('step','3','Check a real model’s spelling'),
    hint: 'Think of a token as a stamp', head: 'The picture told you the meaning. The back showed the letters.',
    copy: '<p>Looking more closely at a bird gives you a better view of the feathers. Turning the stamp over gives you a different kind of information.</p><p>When a whole word fits on one token, how easy is it for a model to count the letters inside?</p><p>People call this mix of strong and weak spots <b>jagged intelligence</b>. The same model can write a story and fail at a job that looks easier.</p>' };
  const [id, tool] = s.last, name = id && stamps[id].name.toLowerCase();
  const text = !id ? ['Which word is the same from both ends?', '<p>These five are new. Choose how you want to examine them, then press a stamp.</p>']
    : tool === 'near' ? [`You can see every line of the ${name}.`, '<p>It’s a beautifully cut picture. Is there anything in it that tells you the letters?</p>']
    : bothWays(id) ? [`${stamps[id].word} works from both ends.`, '<p>Now it’s a question that takes a moment. Before, you couldn’t have answered it at all.</p>']
    : [`${stamps[id].word} doesn’t work.`, '<p>With the letters in front of you, that’s easy to see. Try the next one.</p>'];
  const ready = s.open.find(bothWays);
  return { goal: 'A round sign needs a word that reads the same forwards and backwards. Find it.', board: look(blocks + `<div class="row">${Object.entries(tools).map(([x, words]) => choice('tool', x, words, { on: s.tool === x })).join('')}</div>`) + (ready ? go('fit', ready, `Take ${stamps[ready].word} for the sign`) : ''),
    hint: 'Five new stamps', head: text[0], copy: text[1] };
}

const banana = data => data.letters.words.find(w => w.word === 'banana');
function countLetters(s, data) {
  const row = banana(data), letters = [...row.word];
  const quote = row.count.split('\n')[0].replaceAll('**','');
  const done = letters.every((ch,i) => ch !== row.letter || s.checked.includes(String(i)));
  const work = letters.map((ch,i) => `<button type="button" data-act="circle" data-value="${i}" style="--i:${i}" aria-pressed="${s.checked.includes(String(i))}" aria-label="${ch}, position ${i+1}">${ch}</button>`).join('');
  return { goal: 'Can the same model use “banana” in a sentence and count its letters? Tap each “a” to check.',
    board: look(slip('Use banana in a sentence', escape(row.sentence)) +
      slip('Count the letter “a” in banana', escape(quote)) +
      `<div class="proof-word"><span>${escape(row.pieces.join(' '))}</span><div>${work}</div></div>`),
    hint: 'Qwen3 0.6B · two recorded answers', done,
    head: done ? 'A fluent sentence. A missed letter.' : s.miss ? `That’s a “${s.miss}”.` : s.checked.length === 2 ? 'The model stopped at two. Did it miss any?' : 'Does the count hold up?',
    copy: done ? '<p>You found three. In this example “banana” was a single token. The model learned how to use it in sentences, but got its spelling task wrong.</p><p>This one test tells us about this word and model. Other models can learn the spelling. For an exact count, split the word into letters or ask a program to count them.</p>'
      : '<p>The model got the whole word as one token, like a stamp. You have the letters laid out separately. Mark each “a” below the word.</p>' };
}

export const uneven = {
  needs: ['letters'],
  puzzle: [{ commit: ['turn'], reveals: [{ text: 'Each stamp has its word on the back', invented: true }] }, { commit: ['use'], reveals: [{ text: 'NELLEN works from both ends', invented: true }] }],
  start: () => ({ at: 0, card: [], sent: false, marks: [], turned: false, tool: 'near', near: '', open: [], last: [], done: '' }),
  act(s, act, value, which, data) {
    if (s.at === 2 && s.done && act === 'step' && value === '3') return { ...s, at: 3, checked: [], miss: '' };
    if (s.at === 3 && act === 'circle') {
      const row = banana(data);
      if (!/^[0-9]$/.test(value) || !row.word[value]) return s;
      if (row.word[value] !== row.letter) return { ...s, miss: row.word[value] };
      return { ...s, checked: s.checked.includes(value) ? s.checked.filter(i => i !== value) : [...s.checked, value], miss: '' };
    }
    if (s.at === 0) {
      if (act === 'print' && first.includes(value) && !s.card.includes(value) && s.card.length < 3) return { ...s, card: [...s.card, value] };
      if (act === 'send' && value === 'card' && s.card.length === 3 && !s.sent) return { ...s, sent: true };
      if (act === 'step' && value === '1' && s.sent) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'mark' && first.includes(value) && !s.turned) return s.marks.includes(value) ? { ...s, marks: s.marks.filter((x) => x !== value) } : s.marks.length < 3 ? { ...s, marks: [...s.marks, value] } : s;
      if (act === 'turn' && value === 'unknown' && !s.turned && s.marks.length < 3) return { ...s, turned: true, unsure: true, marks: [] };
      if (act === 'turn' && value === 'all' && s.marks.length === 3 && !s.turned) return { ...s, turned: true };
      if (act === 'step' && value === '2' && s.turned) return { ...s, at: 2 };
    }
    if (s.at === 2 && !s.done) {
      if (act === 'tool' && Object.hasOwn(tools, value) && value !== s.tool) return { ...s, tool: value };
      if (act === 'use' && second.includes(value)) return s.tool === 'near' ? { ...s, near: value, open: s.open.filter((x) => x !== value), last: [value, 'near'] } : { ...s, near: '', open: [...new Set([...s.open, value])].sort(), last: [value, 'over'] };
      if (act === 'fit' && s.open.includes(value) && bothWays(value)) return { ...s, near: '', done: value };
    }
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[write, paint, wheel, countLetters][s.at](s, data) }; },
  tell(s, data) { const view = uneven.draw(s, data); return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
