// The page of the tiny language model (#tlm): train it, see where it looks, cut a link. The model itself is in tiny.js.
import { count, create, moods, numbers, places, ranked, read, score, sentence, lessons, ending, step, STEPS, test, vocab } from './tiny.js';
import { escape } from './html.js';
import { morph } from './morph.js';

const PLACE = 1, LAST = 9; // where the place and the last word stand in the sentence
const SECONDS = 5; // the training would be over in a blink, so it gets time to be watched

export const begin = (seed = 1) => ({ step: 'new', seed, place: 'river', mood: 'quiet', who: LAST, bet: null, cuts: [], tried: [] });
const link = (from, to) => `${from}-${to}`;
export function change(s, name, value) {
  if (name === 'train') return { ...s, step: 'training' };
  if (name === 'trained') return { ...s, step: 'trained' };
  if (name === 'place') return { ...s, place: value, tried: [...new Set([...s.tried, value])] };
  if (name === 'mood') return { ...s, mood: value };
  if (name === 'word' && s.step === 'trained') return Number(value) === LAST ? s : { ...s, step: 'looked', bet: Number(value) };
  if (name === 'word' && s.step === 'free') return { ...s, who: Number(value) };
  if (name === 'cutPlace') return { ...s, step: 'cut', cuts: [link(LAST, PLACE)], tried: [s.place] };
  if (name === 'explore') return { ...s, step: 'free', cuts: [] };
  if (name === 'link') { const id = link(s.who, value); return { ...s, cuts: s.cuts.includes(id) ? s.cuts.filter((x) => x !== id) : [...s.cuts, id] }; }
  if (name === 'again') return begin(s.seed + 1);
  return s;
}
const reading = (s, model) => read(model, numbers(sentence(s.place, s.mood)), (i, j) => s.cuts.includes(link(i, j)));
const chips = (name, list, now) => `<div class="row tl-chips">${list.map((w) => `<button type="button" class="choice" data-tlm="${name}" data-value="${w}" aria-pressed="${w === now}">${w}</button>`).join('')}</div>`;
const button = (name, label, look = 'primary') => `<button type="button" class="${look}" data-tlm="${name}">${label}</button>`;
const sized = (guess) => { const list = ranked(guess).slice(0, 3); return `<p class="sf-words">${list.map(({ word, share }) => `<span style="--s:${(0.85 + 0.85 * Math.sqrt(share / list[0].share)).toFixed(2)}">${escape(word)}</span>`).join(' ')}</p>`; };

function says(s, model, r) {
  const words = sentence(s.place, s.mood), best = ranked(r.guesses[LAST])[0].word;
  const top = r.looks[LAST].indexOf(Math.max(...r.looks[LAST]));
  if (s.step === 'new') return { head: 'It knows nothing yet.', text: `Its ${count(model).toLocaleString('en')} weights are random numbers, so its guess is random, too.`, todo: button('train', 'Train it') };
  if (s.step === 'training') return { head: 'It’s reading.', text: 'It reads a sentence and guesses each next word. After every few sentences, all its weights move a little. Watch the guess.' };
  if (s.step === 'trained') return { head: 'It can finish the sentence now.', text: `Try other places. It gets ${score(model) === test.length ? 'all' : score(model)} ${test.length} test sentences right, and it has never read any of them.`, todo: `${chips('place', places, s.place)}<p class="sf-ask">The last word is “of”. Which word does it look back at to find “${best}”? Tap that word in the sentence.</p>` };
  if (s.step === 'looked') return { head: `It looks ${top === PLACE ? 'mostly ' : ''}at “${words[top]}”.`, text: `${s.bet === top ? '<b class="yes">You saw that coming.</b>' : `You picked “${words[s.bet]}”.`} Nobody told it to look there. It found out while it was reading.`, todo: `<p class="sf-ask">Is that really how it knows? Cut the link to “${s.place}” and see.</p>${button('cutPlace', 'Cut the link')}` };
  if (s.step === 'cut') {
    const both = new Set(s.tried.map(ending)).size > 1;
    const same = best === ending(s.place);
    return { head: both ? `Now every place gets “${best}”.` : same ? `It still says “${best}”.` : `Now it says “${best}”.`,
      text: both ? 'The place is still in the sentence, but “of” can’t look at it any more. So that link really is how it knows.' : same ? 'Does it know, or is it just lucky? Try other places, by the water and in town.' : 'Try other places, by the water and in town. Does the guess still change?',
      todo: chips('place', places, s.place) + (both ? `<p class="sf-ask">Join the link again and look around.</p>${button('explore', 'Open the whole model')}` : '') };
  }
  const own = r.looks[s.who].map((share, j) => ({ share, j })).filter(({ j }) => j < s.who), list = own.sort((a, b) => b.share - a.share || a.j - b.j).filter(({ j }, n) => n < 3 || s.cuts.includes(link(s.who, j)));
  return { head: `What does “${words[s.who]}” see?`, text: s.who ? 'Tap any word in the sentence. The words it looks at light up. It never sees the words after it.' : 'This is the first word, so there is nothing to look back at. Tap another one.',
    todo: `${list.length ? `<p class="sf-ask">Cut a link</p><div class="row tl-chips">${list.map(({ j }) => `<button type="button" class="choice" data-tlm="link" data-value="${j}" aria-pressed="${s.cuts.includes(link(s.who, j))}">✂ ${words[j]}<span class="sr">, word ${j + 1}</span></button>`).join('')}</div>` : ''}
      <p class="sf-ask">Change the sentence</p>${chips('place', places, s.place)}${chips('mood', moods, s.mood)}${button('again', 'Start again with new random weights', 'quiet-button')}` };
}

export function draw(s, model) {
  const r = reading(s, model), words = sentence(s.place, s.mood), { head, text, todo = '' } = says(s, model, r);
  const open = ['looked', 'cut', 'free'].includes(s.step), tap = s.step === 'trained' || s.step === 'free';
  const chip = (word, j) => {
    const share = open && j < s.who ? r.looks[s.who][j] : 0, gone = s.cuts.includes(link(s.who, j));
    const kind = [j === s.who && open ? 'who' : '', open && j > s.who ? 'later' : '', gone ? 'gone' : ''].filter(Boolean).join(' ');
    const note = !open ? '' : j === s.who ? ', this word is looking' : gone ? ', link cut' : share > 0.3 ? ', it looks here a lot' : share > 0.1 ? ', it looks here a little' : '';
    const inside = `${escape(word)}<i aria-hidden="true"></i>${note ? `<span class="sr">${note}</span>` : ''}`;
    return `<li class="${kind}" style="--look:${Math.sqrt(share).toFixed(3)}">${tap && !(s.step === 'trained' && j === LAST) ? `<button type="button" data-tlm="word" data-value="${j}">${inside}</button>` : `<span>${inside}</span>`}</li>`;
  };
  return `<div class="tl-bench"><div>
      <ol class="tl-words" aria-label="The sentence">${words.map(chip).join('')}<li class="tl-guess"><span>${escape(ranked(r.guesses[LAST])[0].word)}<span class="sr">, its guess</span></span></li></ol>
      <p class="sub">${s.who === LAST || !open ? 'Its best guesses for the next word' : `Its best guesses for the word after “${words[s.who]}”`}</p>${sized(r.guesses[open ? s.who : LAST])}
      ${s.step === 'new' || s.step === 'training' ? `<div class="tl-test"><p class="sub">Test sentences it gets right</p><p class="tl-dots" role="img" aria-label="${score(model)} of ${test.length}">${test.map((_, i) => `<i class="${i < score(model) ? 'on' : ''}"></i>`).join('')}</p><p class="sub">${model.read.toLocaleString('en')} sentences read</p></div>` : ''}
    </div><div class="tl-says"><h2 tabindex="-1">${head}</h2><p>${text}</p>${todo}</div></div>`;
}

export const page = () => `<article class="tl-page"><p class="kicker">TLM · a tiny language model</p><h1 tabindex="-1">Train your own language model</h1>
  <p class="tl-lead">This one is real. It learns in your browser, from nothing, in a few seconds. It’s so small that you can open it and see how it finds the next word.</p>
  <section class="paper tlm" aria-label="Your tiny language model"></section>
  <details class="paper tl-data"><summary>What it reads</summary><p>We made up 36 short sentences. In ours, a river bank is full of fish and a bank in town is full of money. The model reads these ${lessons.length} again and again, and the other ${test.length} are the test. It only knows these ${vocab.length} words, so it can’t chat. Large models learn from far more text, but they also guess a next word, compare it with the real one and move their weights.</p>
  <p><a href="https://github.com/Piotr1215/learn-ai/blob/main/js/tiny.js">Read its code</a>. The whole model and its training are in one file.</p>
  <ul>${lessons.map((x) => `<li>${escape(sentence(x.place, x.mood).join(' ').replace(' .', '.').replace(/(^|\. )t/g, '$1T'))} <b>${ending(x.place)}</b></li>`).join('')}</ul></details></article>`;

// Puts the model on the page. It trains between two frames, so the page stays quick, and it stops when the reader leaves.
export function open(root, say) {
  let state = begin(), model = create(state.seed);
  const paint = () => morph(root, draw(state, model));
  const train = () => {
    let started = null;
    const frame = (now) => {
      if (!root.isConnected || state.step !== 'training') return;
      started ??= now;
      const due = Math.min(STEPS, Math.ceil((now - started) / 1000 / SECONDS * STEPS)), stop = performance.now() + 12;
      while (model.steps < due && performance.now() < stop) step(model);
      if (model.steps >= STEPS) { state = change(state, 'trained'); paint(); tell(); } else { paint(); requestAnimationFrame(frame); }
    };
    requestAnimationFrame(frame);
  };
  const tell = () => { const { head, text } = says(state, model, reading(state, model)); say(`${head} ${text}`.replace(/<[^>]*>/g, '')); };
  root.addEventListener('click', ({ target }) => {
    const pressed = target.closest('[data-tlm]');
    if (!pressed) return;
    const { tlm: name, value } = pressed.dataset;
    state = change(state, name, value);
    if (name === 'again') model = create(state.seed);
    paint();
    if (!pressed.isConnected || pressed.dataset.tlm !== name) root.querySelector('h2').focus({ preventScroll: true });
    if (name === 'train') train();
    tell();
  });
  paint();
}
