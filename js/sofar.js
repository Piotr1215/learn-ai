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
// What each box does, in words that also work for somebody who starts here.
const does = {
  cutter: 'cuts the text into pieces', tally: 'picks the word that came next most often', map: 'puts words with a similar use close together',
  back: 'lets a word look back at earlier words', mirrors: 'many looks back at the same time', layers: 'look back again and again, 28 times', printer: 'writes the next word',
};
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
  return now ? `<li class="${id === fit && fitted ? 'wm-new wm-on' : ''}">${part(now).art}<b>${part(now).name}</b><small>${does[now]}</small></li>` : `<li class="wm-gap${id === fit ? ' sf-next' : ''}"><span>?</span><small>${id === fit ? 'your next step' : 'comes later'}</small></li>`;
}).join('')}</ol>`;
// The sentence. What a part can’t see is under a cloth or in the fog.
const strip = (word, { fog, cloth, out } = {}) => `<p class="sf-strip${fog ? ' sf-fog' : ''}">The ${cloth ? `<s aria-label="a covered word">${word}</s>` : `<mark>${word}</mark>`} was quiet. The bank was full <b>of</b>${out ? ` <em>${escape(out)}</em>` : ' …'}</p>`;
const sized = (list, n = 3) => `<p class="sf-words">${list.slice(0, n).map(({ text, share }) => `<span style="--s:${(0.95 + 0.75 * Math.sqrt(share / list[0].share)).toFixed(2)}">${escape(text)}</span>`).join(' ')}</p>`;
const pair = (draw) => `<div class="sf-pair">${twins.map((w) => `<div>${draw(w)}</div>`).join('')}</div>`;

const strokes = ({ words }) => `<dl class="sf-tally">${words.slice(0, 3).map(({ text, n }) => `<div><dt>of ${escape(text)}</dt><dd aria-label="${n} times">${'<i></i>'.repeat(Math.round(n / 10))}</dd></div>`).join('')}</dl>`;
const star = (x, y, r, word, tone = '') => `<g class="${tone}" transform="translate(${x} ${y})"><path d="M0-${r}L${r * 0.28}-${r * 0.3} ${r} 0 ${r * 0.28} ${r * 0.3} 0 ${r}-${r * 0.28} ${r * 0.3}-${r} 0-${r * 0.28}-${r * 0.3}Z"/><text y="${r + 19}">${word}</text></g>`;
const sky = () => `<svg class="sf-sky" viewBox="0 0 420 220" role="img" aria-label="The star of bank hangs between river on one side and money on the other. Banks and banking are right beside it."><rect width="420" height="220" rx="12"/><path d="M62 52L210 104L360 156"/>${star(62, 48, 13, 'river')}${star(360, 158, 13, 'money')}${star(170, 46, 8, 'banks', 'near')}${star(140, 150, 8, 'banking', 'near')}${star(210, 104, 20, 'bank', 'here')}</svg>`;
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
    before: ['It can’t choose a word yet.', 'The text is in pieces, and something has to decide which word comes next.'], button: 'Add the tally',
    board: (d) => strip('river', { fog: true, out: d.tally.words[0].text }) + strokes(d.tally),
    says: (d) => ['It picks the word that came next most often.', `In our library of shop notes, “of” has a word after it ${count(d.tally.all)} times. The most frequent one is “${d.tally.words[0].text}”. The tally looks only at “of” and at nothing before it. Each stroke stands for about ten.`],
    ask: 'Swap “river” for “city”. Will the next word change?', options: yesNo('It will', 'It won’t'), right: 'no',
    after: (d) => pair((w) => strip(w, { fog: true, out: d.tally.words[0].text })),
    then: ['Both sentences get the same word.', 'Both end in “of”, and the tally never looks further back. It can’t see that one is about a river and the other about a city.'],
    more: () => next('rows', 'It doesn’t know that a river is something like a lake.'),
  },
  rows: {
    before: ['It doesn’t know which words belong together.', 'It can count “river” and “lake”, but it can’t tell that the two are alike.'], button: 'Add the star map',
    board: () => strip('river') + sky(),
    says: () => ['Now each word has a place on a map.', '“Bank” can be the side of a river or a place for money. In the model its star is about as close to “river” as to “money”, so we drew it in between.'],
    ask: 'Swap “river” for “city”. Will the star of “bank” move?', options: yesNo('It moves', 'It stays'), right: 'no',
    after: () => pair((w) => strip(w)) + sky(),
    then: ['It can’t tell which bank you mean yet.', '“Bank” starts from the same star in both sentences. The map knows the word, but it doesn’t know your sentence.'],
    more: () => next('attention', '“River” is right there in the text, but “bank” can’t look at it.'),
  },
  attention: {
    before: ['Without the first clue, it says “money”.', 'We covered “river” and “city”. What is left is the same in both sentences, so both get the same next word.'], button: 'Swap the tally for the mirror',
    show: (d) => both(d, 'covered'),
    board: (d) => strip('river', { out: d.lines.river.next[0].text }) + sized(d.lines.river.next),
    says: () => ['Now the words can look back.', 'We took the cover off, and “money” became “fish”. These are recorded answers from a complete model, Qwen3 0.6B. The bigger the word, the likelier it is.'],
    ask: 'Swap “river” for “city”. Will the next word change?', options: yesNo('It will', 'It won’t'), right: 'yes',
    after: (d) => both(d, 'next'),
    then: ['Now it can tell which bank you mean.', 'Only one word differs, and it is far back. The model has to look back to find it. We picked this pair because it shows that clearly. In most of the first ten pairs we tried, the ending hardly changed.'],
    more: () => next('heads', 'Which word looked back at the river? Was it only the last one?'),
  },
  heads: {
    before: ['One look back isn’t enough.', '“Of” has to find out what is full, and “bank” has to find out which bank it is.'], button: 'Add more mirrors',
    board: () => strip('river') + loom('river'),
    says: (d) => { const looks = d.lines.river.heads; return ['Many looks at the same time.', `In each layer of the model, 16 heads look back side by side. In the third layer, one looks from “of” mostly at “${looks[12].word}” and another mostly at “${looks[6].word}”. Here are three possible links.`]; },
    ask: 'Cut one link. Which cut makes it forget the river?', options: [['of', 'river → of'], ['bank', 'river → bank'], ['full', 'full → of']], right: 'bank',
    after: (d, pick) => loom('river', pick) + strip('river', { out: d.lines.river.cut[pick][0].text }) + sized(d.lines.river.cut[pick]),
    wrong: { of: ['It still knows about the river.', 'The last word can’t look at “river” any more, but birds and water still come out. Another word must have passed the river on. Try another cut.'],
      full: ['Now it has lost the sentence.', 'Without “full”, the last word starts something else. That says nothing about the river. Try another cut.'] },
    then: ['“Bank” had looked at the river.', 'Cut that link, and “money” is back. The words after “bank” could learn about the river from it. A little water still gets through some other way. In the sentence about the city, the same cut leaves “people” in front.'],
    more: () => next('layers', 'First “bank” has to look, then “of” can look at “bank”. That takes more than one round.'),
  },
  layers: {
    before: ['One round of looking isn’t enough.', '“Of” can only use what “bank” has already found out. So the words need another round, and then another.'], button: 'Add 28 layers',
    board: (d) => strip('river') + tower(d, ['river']),
    says: () => ['The guess changes on the way up.', 'We asked for the next word early, after every third layer from the 12th and once more at the end. Read it from the bottom up.'],
    ask: 'Swap “river” for “city”. From where on will the two guesses stay different?', options: [['low', 'By layer 12'], ['mid', 'Between layers 18 and 21'], ['top', 'Only at the top']], right: 'mid',
    after: (d) => pair((w) => strip(w, { out: d.lines[w].next[0].text })) + tower(d, twins),
    then: ['After layer 18, both still say “people”.', 'Then one goes on to “water” and “fish”, and the other stays with “people”. In a few layers further down they had already differed for a moment. An early guess doesn’t show everything the model has worked out by then. This pair is a clear case that we picked.'],
    more: () => next('chances', '“Fish” is the likeliest word, but “birds” is possible, too. How does it choose?'),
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
  const todo = !s.fitted ? press('fit', '', step.button, 'primary') : over ? step.more(d) + press('again', '', 'Start this step again', 'quiet-button')
    : `<p class="sf-ask">${step.ask}</p><div class="row">${left.map(([id, label]) => press('pick', id, label)).join('')}</div>`;
  return `${engine(layout, s.fitted)}<div class="sf-bench"><div class="sf-board">${board}</div><div class="sf-says"><h3 tabindex="-1">${head}</h3><p>${verdict}${words}</p>${todo}</div></div>`;
}
export const tell = (slug, s, d) => draw(slug, s, d).split('class="sf-says"')[1].replace(/^>/, '').replace(/<button.*?<\/button>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export const section = () => `<section class="paper sofar" aria-labelledby="sofar"><p class="kicker">One exercise through lessons ${numberOf(STATIONS[0])} to ${numberOf(STATIONS.at(-1))}</p><h2 id="sofar" tabindex="-1">How does an AI find the next word?</h2>
  <p class="sub">Text goes in at one end, and the next word comes out at the other. Each box is one step on the way. Add the step from this lesson and see what changes.</p><div class="growing"></div></section>`;
