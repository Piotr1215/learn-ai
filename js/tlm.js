// The tiny language model that the reader trains: its page (#tlm) and its part in five lessons. The model itself is in tiny.js, and lesson 3 is in drinks.js.
import * as drinks from './drinks.js';
import { count, create, lean, moods, numbers, places, ranked, read, score, sentence, sites, lessons, ending, step, STEPS, test, town, vocab, water } from './tiny.js';
import { escape } from './html.js';
import { morph } from './morph.js';
import { numberOf } from './structure.js';

const PLACE = 1, LAST = 9; // where the place and the last word stand in the sentence
const SECONDS = 5; // the training would be over in a blink, so it gets time to be watched

// Each part shows one thing that this model really does. Heads and layers have none, because more of them did not help it.
export const parts = { model: 'Where does it keep what it learned?', library: 'What does it learn from your choice?', counting: 'Is the last word enough?', rows: 'What does it learn about a word?', attention: 'How does it know which bank you mean?' };
// These lessons open the model inside their own exercise, from its result. `button` says what happens there, `why` stands above it and `soon` is the reason while it is grey.
export const labs = {
  model: { title: 'Your lines, a bigger model', button: 'Train a bigger model on my lines', soon: 'After the last step, a bigger model can learn your lines too.', why: 'Your model had two weights. What does a model with many more keep from the same lines?' },
  library: { title: 'What a model learns from websites', button: 'Train a small model', soon: 'After the last step, you can train a small model and see what your choice of websites does to it.', why: 'Your file is ready for lesson 7. What does a choice like yours do to a model? Try it with three other, very short websites.' },
};
export const begin = (seed = 1, kind = 'page', input = null) => ({ kind, input, step: 'new', seed, place: 'river', mood: 'quiet', who: LAST, bet: null, cuts: [], tried: [], pile: Object.keys(sites), runs: 0, log: [], before: '' });
const link = (from, to) => `${from}-${to}`;
export function change(s, name, value) {
  if (name === 'train') return { ...s, step: 'training' };
  if (name === 'trained') return { ...s, step: s.kind === 'model' && s.runs ? 'relearned' : 'trained', runs: s.runs + 1, before: value?.word ?? '', log: value?.pile ? [...s.log, value] : s.log };
  if (name === 'erase') return { ...s, step: 'erased', bet: value };
  if (name === 'wipe') return { ...s, step: 'wiped' };
  if (name === 'retrain') return { ...s, step: 'training', before: '' };
  if (name === 'ask') return { ...s, step: 'asked' };
  if (name === 'drink') return { ...s, step: 'answered', bet: value };
  if (name === 'more') return { ...s, step: 'training', bet: value };
  if (name === 'site') return { ...s, step: 'sorting', pile: Object.keys(sites).filter((x) => (x === value) !== s.pile.includes(x)) };
  if (name === 'leave') return { ...s, step: 'training', bet: value, pile: ['town'], last: true };
  if (name === 'swap') return { ...s, step: 'swapped', bet: value, place: 'city' };
  if (name === 'side') return { ...s, step: 'training', bet: value };
  if (name === 'place') return { ...s, place: value, tried: [...new Set([...s.tried, value])] };
  if (name === 'mood') return { ...s, mood: value };
  if (name === 'word' && s.step === 'trained' && !['model', 'library', 'counting', 'rows'].includes(s.kind)) return Number(value) === LAST ? s : { ...s, step: 'looked', bet: Number(value) };
  if (name === 'word' && s.step === 'free') return { ...s, who: Number(value) };
  if (name === 'cutPlace') return { ...s, step: 'cut', cuts: [link(LAST, PLACE)], tried: [s.place] };
  if (name === 'explore') return { ...s, step: 'free', cuts: [] };
  if (name === 'link') { const id = link(s.who, value); return { ...s, cuts: s.cuts.includes(id) ? s.cuts.filter((x) => x !== id) : [...s.cuts, id] }; }
  if (name === 'again') return begin(s.seed + 1, s.kind);
  return s;
}
const reading = (s, model) => read(model, numbers(sentence(s.place, s.mood)), (i, j) => s.cuts.includes(link(i, j)));
const chips = (name, list, now) => `<div class="row tl-chips">${list.map((w) => `<button type="button" class="choice" data-tlm="${name}" data-value="${w}" aria-pressed="${w === now}">${w}</button>`).join('')}</div>`;
const button = (name, label, look = 'primary') => `<button type="button" class="${look}" data-tlm="${name}">${label}</button>`;
const sized = (guess) => { const list = ranked(guess).slice(0, 3); return `<p class="sf-words">${list.map(({ word, share }) => `<span style="--s:${(0.85 + 0.85 * Math.sqrt(share / list[0].share)).toFixed(2)}">${escape(word)}</span>`).join(' ')}</p>`; };

const next = (slug, words, title = 'Still missing.') => `<p class="sf-next-up"><b>${title}</b> ${words} <a href="#${slug}">Lesson ${numberOf(slug)}</a></p>`;
const verdict = (right, said) => (right ? '<b class="yes">You saw that coming.</b>' : `You said “${said}”.`);
const choose = (name, options) => `<div class="row tl-chips">${options.map(([value, label]) => `<button type="button" class="choice" data-tlm="${name}" data-value="${value}">${label}</button>`).join('')}</div>`;
const busy = { head: 'It’s reading.', text: 'It reads a sentence and guesses each next word. After every few sentences, its weights move a little.' };

// The reader chooses the websites, and a new model learns from those sentences and nothing else.
const names = { water: 'By the water', town: 'Around town', adverts: 'Loan adverts' };
const good = (s) => s.pile.join() === 'water,town';
const written = (words) => `${words.join(' ').replace(' .', '.').replace(/(^|\. )t/g, '$1T')}`;
const guess = (model, place) => ranked(read(model, numbers(sentence(place, 'quiet'))).guesses[LAST])[0].word;
const lines = (model) => ['river', 'city'].map((p) => { const w = guess(model, p); return `<p class="tl-line">${written(sentence(p, 'quiet'))} <mark class="${w === ending(p) ? '' : 'wrong'}">${w}</mark></p>`; }).join('');

// Every weight as one square.
const SIDE = 48; // squares in one row
function paintWeights(canvas, model) {
  const pen = canvas.getContext('2d');
  pen.clearRect(0, 0, canvas.width, canvas.height);
  Object.values(model.weights).flatMap((w) => [...w]).forEach((x, i) => {
    pen.globalAlpha = 0.08 + 0.92 * Math.min(1, Math.abs(x) / 1.5);
    pen.fillStyle = x > 0 ? '#E09A1A' : '#4C82E0';
    pen.fillRect((i % SIDE) * 10 + 1, Math.floor(i / SIDE) * 10 + 1, 8, 8);
  });
}

function saysPile(s, model) {
  const n = s.pile.reduce((sum, x) => sum + sites[x].length, 0), again = n ? button('train', `Train a new model on these ${n}`) : '';
  if (s.step === 'new') return { head: 'Three websites, one pile.', text: 'Together they have 36 sentences. Your model will learn from them and from nothing else.', todo: `<p class="sf-ask">Is it best to train it on all of them?</p>${choose('more', [['yes', 'Yes, more is better'], ['no', 'No, some could hurt']])}` };
  if (s.step === 'training') return { ...busy, text: s.runs ? 'A new model starts from random numbers and reads only what is in the pile.' : `Let’s see what happens with all ${n}. ${busy.text}` };
  if (s.step === 'sorting') return { head: n ? `${n} sentences in the pile.` : 'The pile is empty.', text: n ? 'A trained model can’t simply forget a website, so a new one has to start again.' : 'A model that reads nothing learns nothing. Put a website back.', todo: again };
  const river = guess(model, 'river');
  if (s.last) return { head: `It says “${river}” for the river.`, text: `${verdict(s.bet === 'no', 'It will')} It has never read a word about rivers, and it doesn’t tell you. It gives the likeliest word from what it did read.`,
    todo: next('counting', 'You chose what it reads. How does it find the right word in a sentence?', 'Related lesson.') };
  if (good(s)) return { head: 'Every test sentence is right.', text: `It read ${n} sentences instead of 36 and got better, because the wrong ones are gone.`,
    todo: `<p class="sf-ask">Now leave out “${names.water}”, too. Will the model tell you that it knows nothing about rivers?</p>${choose('leave', [['yes', 'It will'], ['no', 'It won’t']])}` };
  const both = score(model, water) === 6 ? 'It gets the water right.' : `It says “${river}” for the river.`;
  return { head: both, text: s.runs === 1 ? `${s.bet === 'no' ? '<b class="yes">You saw that coming.</b> ' : ''}One website taught it something wrong. Read the sentences, take that website out and train again.` : 'The test still finds mistakes. Which website should be in the pile, and which one shouldn’t?', todo: s.runs === 1 ? '' : '<p class="sf-ask">Change the pile and train again.</p>' };
}
// What an earlier run said stays on the page under its own name, so that nobody takes it for the result of the pile above.
export const run = (model, pile) => ({ pile, river: guess(model, 'river'), city: guess(model, 'city'), right: score(model) });
function earlier(s) {
  const n = s.log.length - (s.step === 'trained' ? 2 : 1), was = s.log[n];
  if (!was) return '';
  const read = was.pile.length === 3 ? 'all three websites' : was.pile.map((x) => `“${names[x]}”`).join(' and ');
  return `<div class="tl-run"><p class="sub">Run ${n + 1} read ${read}</p><p>River: <b>${was.river}</b>. City: <b>${was.city}</b>. ${was.right} of ${test.length} test sentences right.</p></div>`;
}
function pile(s, model) {
  const free = s.step === 'sorting' || (s.step === 'trained' && !s.last && !good(s)), results = s.runs && s.step === 'trained';
  const cards = Object.entries(sites).map(([id, list]) => { const on = s.pile.includes(id), inside = `<b>${names[id]}</b><span class="tl-state">${free ? (on ? 'Take out' : 'Put back') : on ? `✓ ${list.length} sentences` : 'Left out'}</span>`;
    return `<li class="${on ? '' : 'tl-left'}">${free ? `<button type="button" data-tlm="site" data-value="${id}" aria-label="${on ? 'Take out' : 'Put back'}: ${names[id]}">${inside}</button>` : `<div>${inside}</div>`}<p>${[list[0], list[5]].map((c) => `${written(c.slice(0, -1))} <b>${c.at(-1)}</b>.`).join('<br>')}</p></li>`; }).join('');
  const row = (label, list) => { const n = score(model, list); return `<div><span>${label}</span><span class="tl-dots" role="img" aria-label="${n} of 6">${test.filter((x) => list.includes(x.place)).map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></div>`; };
  return `<ul class="tl-sites">${cards}</ul>${earlier(s)}${s.step === 'training' || results ? `${s.runs ? `<p class="sub tl-now">Run ${s.step === 'training' ? s.runs + 1 : s.runs}</p>` : ''}${lines(model)}<div class="tl-scores"><p class="sub">Test sentences it gets right</p>${row('Water', water)}${row('Town', town)}</div>` : ''}`;
}

// The model that never looks back: it has only the last word to go by.
function saysLast(s, model, r) {
  const best = ranked(r.guesses[LAST])[0].word;
  if (s.step === 'new') return { head: 'This model sees only the last word.', text: 'The rest of the sentence is hidden from it. It hasn’t learned anything yet, so train it first.', todo: button('train', 'Train it') };
  if (s.step === 'training') return busy;
  if (s.step === 'trained') return { head: `It says “${best}”.`, text: 'It has read all its sentences many times, always with one word in view.', todo: `<p class="sf-ask">Swap “river” for “city”. Will its guess change?</p>${choose('swap', [['yes', 'It will'], ['no', 'It won’t']])}` };
  return { head: `Every place gets “${best}”.`, text: `${verdict(s.bet === 'no', 'It will')} The last word is always “of”. In its sentences, “fish” and “money” come after “of” equally often, so it can’t do better.`,
    todo: chips('place', places, s.place) + next('rows', 'It has to know that a river and a city are different.') };
}
// What the places come to mean. Each one pushes the guess to one of two sides.
function saysWords(s, model) {
  const [river, sea, city] = ['river', 'sea', 'city'].map((w) => lean(model, w));
  if (s.step === 'new') return { head: 'These words mean nothing to it yet.', text: 'Each place can push the guess towards “fish” or “money”. So far the pushes are random and weak.', todo: `<p class="sf-ask">Nobody tells it what a sea is. Where will “sea” be after the training?</p>${choose('side', [['river', 'Beside “river”'], ['city', 'Beside “city”']])}` };
  if (s.step === 'training') return { ...busy, text: `${busy.text} Watch the places move.` };
  const at = Math.abs(sea - river) < Math.abs(sea - city) ? 'river' : 'city';
  return { head: `“Sea” is beside “${at}”.`, text: `${verdict(s.bet === at, `beside ${s.bet}`)} It still can’t picture a sea. It only read what comes after each place, and for a sea and a river that was the same. We picked a start that shows this clearly. With other random numbers the picture can be messier.`,
    todo: next('attention', 'The place comes early in the sentence, and the guess comes at the end. How does one reach the other?') };
}
const pushes = (model) => `<div class="tl-pushes"><p class="sub"><span>← money</span><span>fish →</span></p><ul>${places.map((w) => { const at = lean(model, w); return `<li style="--at:${at.toFixed(3)}"><span>${w}</span><span class="sr">, ${at > 0.8 ? 'pushes to fish' : at < 0.2 ? 'pushes to money' : 'no clear push'}</span></li>`; }).join('')}</ul></div>`;

function says(s, model, r) {
  if (s.kind === 'model') { const said = drinks.says(s, model); return s.step === 'answered' ? { ...said, todo: next('library', 'The numbers come from what it reads. What if some of that is wrong?', 'Related lesson.') } : said; }
  if (s.kind === 'library') return saysPile(s, model);
  if (s.kind === 'counting') return saysLast(s, model, r);
  if (s.kind === 'rows') return saysWords(s, model);
  const words = sentence(s.place, s.mood), best = ranked(r.guesses[LAST])[0].word;
  const top = r.looks[LAST].indexOf(Math.max(...r.looks[LAST]));
  if (s.step === 'new') return { head: 'It knows nothing yet.', text: `Most of its ${count(model).toLocaleString('en')} weights are still random numbers, so its guess is nonsense.`, todo: button('train', 'Train it') };
  if (s.step === 'training') return { head: 'It’s reading.', text: 'It reads a sentence and guesses each next word. After every few sentences, its weights move a little. Watch the guess.' };
  if (s.step === 'trained') return { head: 'It can finish the sentence now.', text: `Try other places. It gets ${score(model) === test.length ? 'all' : score(model)} ${test.length} test sentences right, and it has never read any of them.`, todo: `${chips('place', places, s.place)}<p class="sf-ask">The last word is “of”. Which word does it look back at to find “${best}”? Tap that word in the sentence.</p>` };
  if (s.step === 'looked') return { head: `It looks ${top === PLACE ? 'mostly ' : ''}at “${words[top]}”.`, text: `${s.bet === top ? '<b class="yes">You saw that coming.</b>' : `You picked “${words[s.bet]}”.`} Nobody told it to look there. It found out while it was reading.`, todo: `<p class="sf-ask">Is that really how it knows? Cut the link to “${s.place}” and see.</p>${button('cutPlace', 'Cut the link')}` };
  if (s.step === 'cut') {
    const both = new Set(s.tried.map(ending)).size > 1;
    const same = best === ending(s.place);
    return { head: both ? `Now every place gets “${best}”.` : same ? `It still says “${best}”.` : `Now it says “${best}”.`,
      text: both ? 'The place is still in the sentence, but “of” can’t look at it any more. So that link really is how it knows.' : same ? 'Does it know, or is it just lucky? Try other places, by the water and in town.' : 'Try other places, by the water and in town. Does the guess still change?',
      todo: chips('place', places, s.place) + (both ? `<p class="sf-ask">Join the link again and look around.</p>${s.kind === 'page' ? button('explore', 'Open the whole model') : '<a class="primary" href="#tlm">Open the whole model</a>'}` : '') };
  }
  const own = r.looks[s.who].map((share, j) => ({ share, j })).filter(({ j }) => j < s.who), list = own.sort((a, b) => b.share - a.share || a.j - b.j).filter(({ j }, n) => n < 3 || s.cuts.includes(link(s.who, j)));
  return { head: `What does “${words[s.who]}” see?`, text: s.who ? 'Tap any word in the sentence. The words it looks at light up. It never sees the words after it.' : 'This is the first word, so there is nothing to look back at. Tap another one.',
    todo: `${list.length ? `<p class="sf-ask">Cut a link</p><div class="row tl-chips">${list.map(({ j }) => `<button type="button" class="choice" data-tlm="link" data-value="${j}" aria-pressed="${s.cuts.includes(link(s.who, j))}">✂ ${words[j]}<span class="sr">, word ${j + 1}</span></button>`).join('')}</div>` : ''}
      <p class="sf-ask">Change the sentence</p>${chips('place', places, s.place)}${chips('mood', moods, s.mood)}${button('again', 'Start again with new random weights', 'quiet-button')}` };
}

export function draw(s, model) {
  const r = reading(s, model), words = sentence(s.place, s.mood), { head, text, todo = '' } = says(s, model, r);
  const blind = s.kind === 'counting', open = ['looked', 'cut', 'free'].includes(s.step), tap = !blind && (s.step === 'trained' || s.step === 'free');
  const h = s.kind === 'page' ? 'h2' : 'h3', side = `<div class="tl-says"><${h} tabindex="-1">${head}</${h}><p>${text}</p>${todo}</div>`;
  if (s.kind === 'model') return `<div class="tl-bench"><div>${drinks.board(s, model)}</div>${side}</div>${drinks.notes}`;
  // With the keyboard, the order is always the result, the websites and then the button. On a phone the first question stands above the websites.
  if (s.kind === 'library') return `<div class="tl-bench tl-pile${s.step === 'new' ? ' tl-ask' : ''}"><div class="tl-says"><${h} tabindex="-1">${head}</${h}><p>${text}</p></div><div class="tl-board">${pile(s, model)}</div><div class="tl-says">${todo}</div></div>`;
  if (s.kind === 'rows') return `<div class="tl-bench"><div>${pushes(model)}</div>${side}</div>`;
  const chip = (word, j) => {
    const share = open && j < s.who ? r.looks[s.who][j] : 0, gone = s.cuts.includes(link(s.who, j));
    const kind = [j === s.who && open ? 'who' : '', open && j > s.who ? 'later' : '', gone ? 'gone' : '', blind && j < LAST ? 'unseen' : ''].filter(Boolean).join(' ');
    const note = blind ? (j < LAST ? ', hidden from the model' : '') : !open ? '' : j === s.who ? ', this word is looking' : gone ? ', link cut' : share > 0.3 ? ', it looks here a lot' : share > 0.1 ? ', it looks here a little' : '';
    const inside = `${escape(word)}<i aria-hidden="true"></i>${note ? `<span class="sr">${note}</span>` : ''}`;
    return `<li class="${kind}" style="--look:${Math.sqrt(share).toFixed(3)}">${tap && !(s.step === 'trained' && j === LAST) ? `<button type="button" data-tlm="word" data-value="${j}">${inside}</button>` : `<span>${inside}</span>`}</li>`;
  };
  return `<div class="tl-bench"><div>
      <ol class="tl-words" aria-label="The sentence">${words.map(chip).join('')}<li class="tl-guess"><span>${escape(ranked(r.guesses[LAST])[0].word)}<span class="sr">, its guess</span></span></li></ol>
      <p class="sub">${s.who === LAST || !open ? 'Its best guesses for the next word' : `Its best guesses for the word after “${words[s.who]}”`}</p>${sized(r.guesses[open ? s.who : LAST])}
      ${s.step === 'new' || s.step === 'training' || blind ? `<div class="tl-test"><p class="sub">Test sentences it gets right</p><p class="tl-dots" role="img" aria-label="${score(model)} of ${test.length}">${test.map((_, i) => `<i class="${i < score(model) ? 'on' : ''}"></i>`).join('')}</p><p class="sub">${model.read.toLocaleString('en')} sentences read</p></div>` : ''}
    </div>${side}</div>`;
}

export const page = () => `<article class="tl-page"><p class="kicker">TLM · a tiny language model</p><h1 tabindex="-1">Train your own language model</h1>
  <p class="tl-lead">This one is real. It learns in your browser, from nothing, in a few seconds. It’s so small that you can open it and see how it finds the next word.</p>
  <section class="paper tlm" aria-label="Your tiny language model"></section>
  <details class="paper tl-data"><summary>What it reads</summary><p>We made up 36 short sentences. In ours, a river bank is full of fish and a bank in town is full of money. The model reads these ${lessons.length} again and again, and the other ${test.length} are the test. It only knows these ${vocab.length} words, so it can’t chat. Large models learn from far more text, but they also guess a next word, compare it with the real one and move their weights.</p>
  <p><a href="https://github.com/Piotr1215/learn-ai/blob/main/js/tiny.js">Read its code</a>. The whole model and its training are in one file.</p>
  <ul>${lessons.map((x) => `<li>${escape(sentence(x.place, x.mood).join(' ').replace(' .', '.').replace(/(^|\. )t/g, '$1T'))} <b>${ending(x.place)}</b></li>`).join('')}</ul></details></article>`;

export const section = (slug) => `<section class="paper tl-part" aria-labelledby="yours"><p class="kicker">Your TLM · part ${Object.keys(parts).indexOf(slug) + 1} of ${Object.keys(parts).length}</p><h2 id="yours" tabindex="-1">${parts[slug]}</h2>
  <p class="sub">Here you train a tiny language model. It’s real and learns in your browser, but it only knows ${vocab.length} words and one kind of sentence.</p><div class="tlm"></div></section>`;

// Puts the model on the page. It trains between two frames, so the page stays quick, and it stops when the reader leaves.
// `input` is what the reader made in the exercise, and `follow` keeps the question in view. The answer is a function that stops the model.
export function open(root, say, kind = 'page', input = null, follow = () => {}) {
  let state = begin(1, kind, input), closed = false;
  const steps = kind === 'model' ? drinks.STEPS : STEPS;
  const fresh = () => kind === 'model' ? drinks.fresh(input) : create(state.seed, kind === 'counting', kind === 'library' ? state.pile.flatMap((x) => sites[x]) : undefined);
  let model = fresh();
  const seconds = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.5 : kind === 'model' ? 3 : SECONDS;
  const result = () => (kind === 'model' ? drinks.guess(model, input) : kind === 'library' ? run(model, state.pile) : null);
  const paint = () => { morph(root, draw(state, model)); const canvas = root.querySelector('canvas'); if (canvas) paintWeights(canvas, model); };
  const train = () => {
    let started = null;
    const frame = (now) => {
      if (closed || !root.isConnected || state.step !== 'training') return;
      started ??= now;
      const due = Math.min(steps, Math.ceil((now - started) / 1000 / seconds * steps)), stop = performance.now() + 12;
      while (model.steps < due && performance.now() < stop) step(model);
      if (model.steps >= steps) { state = change(state, 'trained', result()); paint(); follow(root.querySelector('.tl-bench')); tell(); } else { paint(); requestAnimationFrame(frame); }
    };
    requestAnimationFrame(frame);
  };
  // Read from the page, so that a drink called “gin & tonic” is said as it was typed.
  const tell = () => say([...root.querySelectorAll('.tl-says > :is(h2, h3), .tl-says > h2 + p, .tl-says > h3 + p')].map((x) => x.textContent).join(' '));
  root.addEventListener('click', ({ target }) => {
    const pressed = target.closest('[data-tlm]');
    if (!pressed) return;
    const { tlm: name, value } = pressed.dataset;
    state = change(state, name, value);
    if (['again', 'wipe', 'retrain'].includes(name)) model = fresh();
    if (name === 'erase' || name === 'wipe') model.cards = []; // they are really gone
    paint();
    if (!pressed.isConnected || pressed.dataset.tlm !== name) { root.querySelector('h2, h3').focus({ preventScroll: true }); if (name !== 'site') follow(root.querySelector('.tl-bench')); }
    if (state.step === 'training') { if (kind === 'library') { model = fresh(); paint(); } train(); }
    tell();
  });
  paint();
  return () => { closed = true; };
}
