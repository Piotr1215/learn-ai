// The machine that grows at the end of a lesson. The parts are those of the last lesson, and one sentence with its twin runs through all of them.
// Fit the new part, say whether it notices the word that differs, then compare. Every answer comes from data/bank.json.
import { escape } from './html.js';
import { count } from './kit.js';
import { parts } from './play/machine.js';
import { numberOf } from './structure.js';

const icon = (body) => `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
const extra = {
  tally: { name: 'Tally', art: icon('<path d="M9 9v22M15 9v22M21 9v22M27 9v22M5 27L32 13"/>') },
  mirrors: { name: '16 mirrors', art: icon('<path d="M35 31C33 15 17 12 13 25M9 20l3 6 6-3M29 33C27 23 19 21 16 30M35 24C31 7 12 5 7 17M3 12l4 6 6-3"/>') },
  layers: { name: '28 layers', art: icon('<path d="M8 34h24M8 28h24M8 22h24M8 16h24M8 10h24M8 34V10M32 34V10M20 7V3M17 5l3-3 3 3"/>') },
};
const part = (id) => extra[id] ?? parts[id];
// What stands in the five places after each lesson. The new part is named, and null is a place that is still empty.
const layouts = {
  counting: { fit: 'tally', places: ['cutter', null, 'tally', null, 'printer'] },
  rows: { fit: 'map', places: ['cutter', 'map', 'tally', null, 'printer'] },
  attention: { fit: 'back', places: ['cutter', 'map', 'back', null, 'printer'], out: 'tally' },
  heads: { fit: 'mirrors', places: ['cutter', 'map', 'mirrors', null, 'printer'], out: 'back' },
  layers: { fit: 'layers', places: ['cutter', 'map', 'layers', null, 'printer'], out: 'mirrors' },
};
// Between these stops the two guesses also differ here and there. From layer 19 on they differ all the time.
export const STOPS = [12, 15, 18, 21, 24, 27, 28];
export const twins = ['river', 'city'];

const engine = ({ fit, places, out }, fitted) => `<ol class="wm-engine sf-engine">${places.map((id) => {
  const now = id === fit && !fitted ? out ?? null : id;
  return now ? `<li class="${id === fit && fitted ? 'wm-new wm-on' : ''}">${part(now).art}<b>${part(now).name}</b></li>` : `<li class="wm-gap${id === fit ? ' sf-next' : ''}"><span>?</span></li>`;
}).join('')}</ol>`;
// The sentence. What a part can’t see is under a cloth or in the fog.
const strip = (word, { fog, cloth, out } = {}) => `<p class="sf-strip${fog ? ' sf-fog' : ''}">The ${cloth ? `<s aria-label="a covered word">${word}</s>` : `<mark>${word}</mark>`} was quiet. The bank was full <b>of</b>${out ? ` <em>${escape(out)}</em>` : ' …'}</p>`;
const sized = (list, n = 3) => `<p class="sf-words">${list.slice(0, n).map(({ text, share }) => `<span style="--s:${(0.95 + 0.75 * Math.sqrt(share / list[0].share)).toFixed(2)}">${escape(text)}</span>`).join(' ')}</p>`;
const pair = (draw) => `<div class="sf-pair">${twins.map((w) => `<div>${draw(w)}</div>`).join('')}</div>`;

const strokes = ({ words }) => `<dl class="sf-tally">${words.slice(0, 3).map(({ text, n }) => `<div><dt>of ${escape(text)}</dt><dd aria-label="${n} times">${'<i></i>'.repeat(Math.round(n / 10))}</dd></div>`).join('')}</dl>`;
const star = (x, y, r, word, tone = '') => `<g class="${tone}" transform="translate(${x} ${y})"><path d="M0-${r}L${r * 0.28}-${r * 0.3} ${r} 0 ${r * 0.28} ${r * 0.3} 0 ${r}-${r * 0.28} ${r * 0.3}-${r} 0-${r * 0.28}-${r * 0.3}Z"/><text y="${r + 19}">${word}</text></g>`;
const sky = () => `<svg class="sf-sky" viewBox="0 0 420 220" role="img" aria-label="The star of bank hangs between river on one side and money on the other. Banks, banking and the Chinese word for a bank with money are right beside it."><rect width="420" height="220" rx="12"/><path d="M62 52L210 104L360 156"/>${star(62, 48, 13, 'river')}${star(360, 158, 13, 'money')}${star(170, 46, 8, 'banks', 'near')}${star(140, 150, 8, 'banking', 'near')}${star(276, 62, 8, '银行', 'near')}${star(210, 104, 20, 'bank', 'here')}</svg>`;
const X = { river: 60, bank: 205, full: 315, of: 385 };
const threads = { of: ['river', 'of'], bank: ['river', 'bank'], full: ['full', 'of'] };
const arc = (id, cut) => { const [a, b] = threads[id].map((w) => X[w]), top = 92 - (b - a) * 0.36; return `<path class="${id === cut ? 'cut' : ''}" d="M${a} 100Q${(a + b) / 2} ${2 * top - 100} ${b} 100"/>`; };
const loom = (word, cut) => `<svg class="sf-loom" viewBox="0 -34 420 170" role="img" aria-label="Threads run from ${word} to bank, from ${word} to of, and from full to of.${cut ? ` The thread from ${threads[cut][0] === 'river' ? word : 'full'} to ${threads[cut][1]} is cut.` : ''}">${Object.keys(threads).map((id) => arc(id, cut)).join('')}${Object.entries(X).map(([w, x]) => `<text x="${x}" y="126">${w === 'river' ? word : w}</text>`).join('')}</svg>`;
const tower = (d, shown) => `<table class="sf-tower"><thead><tr><th scope="col">Layer</th>${shown.map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead><tbody>${[...STOPS].reverse().map((n, i) => {
  const says = shown.map((w) => d.lines[w].layers[n - 1]);
  return `<tr style="--i:${STOPS.length - i}"${says.length > 1 && says[0] !== says[1] ? ' class="apart"' : ''}><th scope="row">${n}${n === 28 ? ' · top' : ''}</th>${says.map((x) => `<td>${escape(x)}</td>`).join('')}</tr>`;
}).join('')}</tbody></table>`;

const both = (d, field) => pair((w) => strip(w, { cloth: field === 'covered', out: d.lines[w][field][0].text }) + sized(d.lines[w][field]));
const next = (slug, words) => `<p class="sf-next-up"><b>Still missing.</b> ${words} <a href="#${slug}">Lesson ${numberOf(slug)}</a></p>`;
const yesNo = (yes, no) => [['yes', yes], ['no', no]];

// before: what the machine can’t do yet. board and says: the new part at work. ask: the reader’s bet. then: what the swap shows.
const steps = {
  counting: {
    before: ['Nothing in the middle can choose a word.', 'The cutter has the pieces and the printer is waiting. Which word should it print?'], button: 'Fit the tally',
    board: (d) => strip('river', { fog: true, out: d.tally.words[0].text }) + strokes(d.tally),
    says: (d) => ['The tally picks the word it has counted most.', `It counted what came after “of” in the ${count(d.tally.all)} places where our shop library has that word. Each stroke stands for about ten. The rest of the sentence is in the fog.`],
    ask: 'Swap “river” for “city”. Will the tally notice?', options: yesNo('It will', 'It won’t'), right: 'no',
    after: (d) => pair((w) => strip(w, { fog: true, out: d.tally.words[0].text })),
    then: ['Both sentences get the same word.', 'Both end in “of”, and the tally never looks further back. For this machine they are one and the same sentence.'],
    more: () => next('rows', 'To the tally, “river” is just a name. It has no idea that a river is something like a lake.'),
  },
  rows: {
    before: ['For the tally, a word is only a name.', 'It can’t tell that “river” has more to do with “lake” than with “loan”.'], button: 'Fit the star map',
    board: () => strip('river') + sky(),
    says: () => ['Each word now brings its star.', 'Qwen3 0.6B has a place for “bank”, too. We drew it between “river” and “money”, because in the model it is about as close to one as to the other. Which kind of bank is it?'],
    ask: 'Swap “river” for “city”. Will the star of “bank” move?', options: yesNo('It moves', 'It stays'), right: 'no',
    after: () => pair((w) => strip(w)) + sky(),
    then: ['One word, one star.', '“Bank” starts from the same place in every sentence. Right beside it hangs 银行, the Chinese word for a bank that keeps money. A river bank has to make do with the same star.'],
    more: () => next('attention', 'The river is in the sentence before, and nothing connects the two.'),
  },
  attention: {
    before: ['Every star hangs there on its own.', 'We put a cloth over the one word that differs. What is left is the same in both sentences.'], button: 'Swap the tally for the mirror',
    show: (d) => both(d, 'covered'),
    board: (d) => strip('river', { out: d.lines.river.next[0].text }) + sized(d.lines.river.next),
    says: () => ['Now the words can look back.', 'The cloth is off. From here on you see what the whole Qwen3 0.6B writes. A bigger word is a likelier one. With the cloth on, it was thinking of money.'],
    ask: 'Swap “river” for “city”. Will the mirror notice?', options: yesNo('It will', 'It won’t'), right: 'yes',
    after: (d) => both(d, 'next'),
    then: ['One word far back changes the ending.', 'The last eight pieces are the same in both sentences. The machine can only tell them apart by looking back. We picked this pair because it shows that clearly. In most of the first ten pairs we tried, the ending hardly changed.'],
    more: () => next('heads', 'Somebody looked at the river. Was it the last word, or another one on the way?'),
  },
  heads: {
    before: ['One look back isn’t enough.', '“Of” needs to know what is full, and “bank” needs to know which bank it is.'], button: 'Fit sixteen mirrors side by side',
    board: () => strip('river') + loom('river'),
    says: (d) => { const looks = d.lines.river.heads; return ['Many looks at the same time.', `In each layer of Qwen3 0.6B, sixteen heads look back side by side. In the third, one head looks from “of” mostly at “${looks[12].word}”, another at “${looks[6].word}”. We drew three of the threads.`]; },
    ask: 'Cut one thread. Which one makes the machine forget the river?', options: [['of', 'river → of'], ['bank', 'river → bank'], ['full', 'full → of']], right: 'bank',
    after: (d, pick) => loom('river', pick) + strip('river', { out: d.lines.river.cut[pick][0].text }) + sized(d.lines.river.cut[pick]),
    wrong: { of: ['The river still gets through.', 'The last word can’t see “river” any more, and birds and water still come out. Another word must have brought the river along.'],
      full: ['Now it has lost the thread of the sentence.', 'Without “full”, the last word starts something else. That isn’t the river’s thread. Cut another one.'] },
    then: ['The river travels through “bank”.', 'Cut that one thread, and the money is back. “Bank” had looked at the river, and a later look at “bank” could pass it on. A little water still gets through some other way. In the sentence about the city, the same cut leaves “people” in front, so one cut doesn’t tell you what a link does everywhere.'],
    more: () => next('layers', 'First “bank” has to look, then “of”. One round of looking can’t do both.'),
  },
  layers: {
    before: ['One round of looking is over too soon.', '“Of” can only use what “bank” has already found out. So the words need another round, and another.'], button: 'Stack 28 layers',
    board: (d) => strip('river') + tower(d, ['river']),
    says: () => ['The guess ripens on the way up.', 'We let the machine guess early, after every third layer from the 12th and once more at the end. Read it from the bottom up. Further down it was mostly junk.'],
    ask: 'Swap “river” for “city”. Where will the two guesses part for good?', options: [['low', 'By layer 12'], ['mid', 'Between layers 18 and 21'], ['top', 'Only at the top']], right: 'mid',
    after: (d) => pair((w) => strip(w, { out: d.lines[w].next[0].text })) + tower(d, twins),
    then: ['After layer 18, both still say “people”.', 'Then the river turns people into water, and water into fish. In a few layers further down the guesses had already differed for a moment. An early guess shows only what the machine would print there. It may carry more than that. This pair is a clear case that we picked. Other sentences can take another course.'],
    more: () => next('chances', '“Fish” is ahead, but birds and stones are possible, too. Who decides?'),
  },
};
export const STATIONS = Object.keys(steps);
export const grows = (slug) => Object.hasOwn(steps, slug);

export const begin = () => ({ fitted: false, pick: '', tried: [] });
export function change(slug, s, act, value) {
  const { options } = steps[slug];
  if (act === 'fit' && !s.fitted) return { ...s, fitted: true };
  if (act === 'pick' && s.fitted && !settled(slug, s) && s.pick !== value && options.some(([id]) => id === value)) return { ...s, pick: value, tried: [...new Set([...s.tried, value])] };
  if (act === 'again' && s.fitted) return begin();
  return s;
}
// A bet is over once it is placed. In the lesson with the threads the reader goes on cutting until the river is gone.
export const settled = (slug, s) => Boolean(s.pick) && (!steps[slug].wrong || s.pick === steps[slug].right);
const press = (act, value, words, tone = 'choice') => `<button type="button" class="${tone}" data-grow="${act}" data-value="${value}">${words}</button>`;

export function draw(slug, s, d) {
  const step = steps[slug], layout = layouts[slug], over = settled(slug, s), bet = step.options.find(([id]) => id === s.pick);
  const [head, words] = !s.fitted ? step.before : over ? step.then : s.pick ? step.wrong[s.pick] : step.says(d);
  const verdict = over && !step.wrong ? `<b class="${s.pick === step.right ? 'yes' : 'no'}">${s.pick === step.right ? 'You saw that coming.' : `You said “${bet[1]}”.`}</b> ` : '';
  const board = !s.fitted ? (step.show ?? (() => strip('river')))(d) : s.pick ? step.after(d, s.pick) : step.board(d);
  const left = step.options.filter(([id]) => !s.tried.includes(id));
  const todo = !s.fitted ? press('fit', '', step.button, 'primary') : over ? step.more(d) + press('again', '', 'Take the part out again', 'quiet-button')
    : `<p class="sf-ask">${step.ask}</p><div class="row">${left.map(([id, label]) => press('pick', id, label)).join('')}</div>`;
  return `${engine(layout, s.fitted)}<div class="sf-bench"><div class="sf-board">${board}</div><div class="sf-says"><h3 tabindex="-1">${head}</h3><p>${verdict}${words}</p>${todo}</div></div>`;
}
export const tell = (slug, s, d) => draw(slug, s, d).split('class="sf-says"')[1].replace(/^>/, '').replace(/<button.*?<\/button>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export const section = () => `<section class="paper sofar" aria-labelledby="sofar"><p class="kicker">Your machine so far</p><h2 id="sofar" tabindex="-1">How does the bank get its river?</h2>
  <p class="sub">One sentence goes through the whole machine, and at the end of these lessons you add the part you’ve just met. The answers are recorded with Qwen3 0.6B. The tally counts words in our shop library.</p><div class="growing"></div></section>`;
