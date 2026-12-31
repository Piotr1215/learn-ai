// Every word is a star. Words that fit the same gap are drawn together, and nobody says what they mean.
// The sky is ours, drawn from a few sentences. The comparison with a real model is in data/sky.json.
import { choice, go, look, more } from '../kit.js';

const path = ['Fill the gaps', 'Help the kitten', 'Read about opposites', 'Find a place for the bat'];
const start = { cat: [12, 12], kitten: [45, 45], bus: [88, 13], car: [59, 30], milk: [88, 71], tea: [66, 47], hot: [11, 36], cold: [40, 73], bat: [44, 9], racket: [62, 73] };
export const gaps = [
  { text: 'The … sleeps on the sofa.', fits: ['cat', 'kitten'] },
  { text: 'The … needs new tyres.', fits: ['bus', 'car'] },
  { text: 'I pour some … into a cup.', fits: ['milk', 'tea'] },
  { text: 'Careful, the soup is ….', fits: ['hot', 'cold'] },
];
const reads = { cave: 'The bat sleeps in a cave.', ball: 'I hit the ball with a bat.' };

// Two words that fit one gap move towards the point between them, part of the way or until they are neighbours.
const near = 17;
export function pull(places, [a, b], share) {
  const [x, y] = places[a], [u, v] = places[b], far = Math.hypot(u - x, v - y), goal = Math.max(near, far * (1 - share)), k = (1 - goal / far) / 2;
  return { ...places, [a]: [x + (u - x) * k, y + (v - y) * k], [b]: [u - (u - x) * k, v - (v - y) * k] };
}
export const distance = (places, a, b) => Math.hypot(places[a][0] - places[b][0], places[a][1] - places[b][1]);
const between = (places, list) => [0, 1].map((i) => list.reduce((n, w) => n + places[w][i], 0) / list.length);
export function sky(s) {
  let places = start;
  gaps.slice(0, s.filled).forEach(({ fits }, i) => { places = pull(places, fits, i < 3 && !s.library ? 0.3 : 1); });
  const pets = between(places, ['cat', 'kitten']), game = places.racket;
  if (s.read.length === 2) places = { ...places, bat: [(pets[0] + game[0]) / 2 + 2, (pets[1] + game[1]) / 2 - 2] };
  else if (s.read[0] === 'cave') places = { ...places, bat: [pets[0] + 19, pets[1] + 4] };
  else if (s.read[0] === 'ball') places = { ...places, bat: [game[0] - 8, game[1] - 11] };
  return places;
}
export const neighbour = (places, word) => Object.keys(places).filter((w) => w !== word).sort((a, b) => distance(places, word, a) - distance(places, word, b))[0];

const dust = Array.from({ length: 60 }, (_, i) => `<circle cx="${((i * i * 7.31 + i * 13.7) % 100).toFixed(1)}" cy="${((i * i * 3.17 + i * 29.3) % 84).toFixed(1)}" r="${i % 5 ? '.25' : '.45'}"/>`).join('');
function night(s, { act, lit = [], ties = [] } = {}) {
  const now = sky(s), was = s.was || now;
  const lines = ties.map(([a, b]) => `<path d="M${now[a].join(' ')}L${now[b].join(' ')}"/>`).join('');
  const star = (w) => {
    const [x, y] = now[w], [u, v] = was[w], moved = x !== u || y !== v;
    const place = `style="left:${x.toFixed(1)}%;top:${(y / 0.84).toFixed(1)}%;--u:${u.toFixed(1)}%;--v:${(v / 0.84).toFixed(1)}%"`, look = `wordstar${lit.includes(w) ? ' glow' : ''}${moved ? ' drawn' : ''}`;
    return act ? `<button type="button" class="${look}" ${place} data-act="${act}" data-value="${w}">${w}</button>` : `<span class="${look}" ${place}>${w}</span>`;
  };
  return `<div class="nightsky"><svg viewBox="0 0 100 84" preserveAspectRatio="none" aria-hidden="true"><g class="stardust">${dust}</g><g class="ties">${lines}</g></svg>${Object.keys(now).map(star).join('')}</div>`;
}
const notes = (...list) => `<div class="skynotes">${list.map(([title, words]) => `<p><small>${title}</small>${words}</p>`).join('')}</div>`;
const said = (words) => `<p class="sr" role="status">${words}</p>`;
const pair = (i) => gaps[i].fits;
const filled = (i, word) => gaps[i].text.replace('…', word);
const gapped = (i, words) => `<p class="walknote">${gaps[i].text.replace('…', `<span class="hole">${words || '&nbsp;?&nbsp;'}</span>`)}</p>`;
const wrong = (i, word) => `“${filled(i, word)}” Would anybody write that?`;

function fill(s) {
  const goal = s.filled < 3
    ? `Pick ${s.pick ? 'one more word that fits' : 'two words that fit'} “${gaps[s.filled].text}”`
    : s.library ? 'Compare the three pairs, then try a sentence about the kitten.' : 'Show more examples and watch the distance between the words in each pair.';
  if (s.filled === 3) return { goal,
    board: look(night(s, { ties: [0, 1, 2].map(pair) }) + said(s.library ? 'All three pairs moved closer together.' : 'Three pairs have moved towards each other.')) +
      (s.library ? go('step', '1', 'Try a sentence about the kitten') : go('library', 'all', 'Show the map after more examples')),
    hint: 'An illustrated word map', head: s.library ? 'All three pairs moved closer.' : 'Each pair fits a second sentence.',
    copy: s.library ? '<p>You grouped words by how people use them. A cat and a kitten can both sleep on a sofa or chase a ball.</p><p>“Cat” and “milk” often appear together, but they rarely fill the same gap. Find them on the map.</p>'
      : '<p>The <b>cat</b> or <b>kitten</b> chased a ball.</p><p>The <b>car</b> or <b>bus</b> stopped at a red light.</p><p>I took a sip of <b>tea</b> or <b>milk</b>.</p>' };
  const i = s.filled, last = i && pair(i - 1);
  return { goal, board: look(gapped(i, s.pick) + night(s, { act: 'star', lit: s.pick ? [s.pick] : [], ties: gaps.slice(0, i).map((g) => g.fits) })),
    hint: 'An illustrated word map', head: s.miss ? wrong(i, s.miss) : s.pick ? `“${s.pick}” fits. Which other star does, too?` : last ? `“${last[0]}” and “${last[1]}” have come closer.` : 'Which two words fit the gap?',
    copy: s.miss ? '<p>Read the sentence with another word in it.</p>' : last && !s.pick ? '<p>They fit the same gap, so they moved closer on the map. Try the next sentence.</p>' : '<p>Read the sentence with each word in the gap. Words that fit are drawn towards each other.</p>' };
}

function borrow(s) {
  const board = (end) => look(night(s, { lit: ['cat', 'kitten'], ties: [pair(0)] }) + notes(['A note from the library', 'The cat drinks milk.'], ['Nobody has written this yet', `The kitten drinks ${end}`]));
  const goal = 'Use the map to predict what comes after “The kitten drinks”.';
  if (!s.guess) return { goal, board: board('…') + `<div class="row">${choice('guess', 'milk', 'milk')}${choice('guess', 'diesel', 'diesel')}${choice('guess', 'none', 'nothing, no note says it')}</div>`,
    hint: 'No note says what kittens drink', head: 'Which ending does the map suggest?', copy: '<p>It learns from the note about the cat. Then it has to go on from “kitten”.</p>' };
  return { goal, board: board('<mark>milk</mark>.') + go('step', '2', 'Read the next note'), hint: 'Using a similar word', head: 'The kitten drinks milk.',
    copy: `<p>${s.guess === 'milk' ? 'You used the example about the cat.' : s.guess === 'none' ? 'The note about the cat gives us a clue.' : 'The bus drinks diesel in these examples.'} On this map, the closest word to “kitten” is “cat”. Your model gives each word a list of numbers called a <b>vector</b>. The list it learns for a word is its <b>embedding</b>. Similar lists can help it make similar guesses.</p><p>One example can now help with a sentence the model has never seen.</p>` };
}

function opposites(s) {
  const goal = 'So neighbours mean the same, don’t they? Try it with “hot” and “cold”.';
  if (!s.bet) return { goal, board: look(night(s, { lit: ['hot', 'cold'] })) + `<div class="row">${choice('bet', 'near', 'Close together')}${choice('bet', 'far', 'Far apart')}</div>`,
    hint: 'The library has many notes about soup and hands', head: 'Where will these two end up?', copy: '<p>They’re opposites. Think of the notes that people write, and of the gaps in them.</p>' };
  if (s.filled < 4) return { goal: 'Find the words that fit the same gap.', board: look(gapped(3, s.pick) + night(s, { act: 'star', lit: s.pick ? [s.pick] : [] })),
    hint: 'Press two stars', head: s.miss ? wrong(3, s.miss) : s.pick ? `“${s.pick}” fits. Which other star does, too?` : 'Let’s read one of those notes.', copy: '<p>Which words could the writer have put here?</p>' };
  const cook = s.swap ? notes(['“The cat sleeps on the sofa.”', 'The <mark>kitten</mark> sleeps on the sofa.'], ['“Serve the soup hot.”', 'Serve the soup <mark>cold</mark>.']) : '';
  return { goal: s.swap ? 'Would you send out both of these notes?' : goal, board: look(night(s, { lit: ['hot', 'cold'], ties: [pair(3)] }) + cook + said('Hot and cold are neighbours.')) + (s.swap ? go('step', '3', 'Read about the bat') : go('swap', 'both', 'Replace two words by their neighbours')),
    hint: s.swap ? 'The same rule for both notes' : 'They fit the same gaps', head: s.swap ? 'A kitten will do. Cold soup won’t.' : 'The opposites are neighbours.',
    copy: s.swap ? '<p>The sky knows which words are used alike. It doesn’t promise that one can stand in for the other.</p><p>If a search finds “cold” when you typed “hot”, this is why. Whether that helps you is another question.</p>' : `<p>${s.bet === 'near' ? 'You thought of the sentences.' : 'You thought of the meaning, and the sky only knows sentences.'} “My hands are cold” and “My hands are hot” put both words in the very same spot.</p><p>What happens if somebody uses a neighbour as a replacement?</p>` };
}

function bat(s) {
  const both = s.read.length === 2, one = s.read[0];
  const board = look(night(s, { lit: ['bat'], ties: both ? [['bat', 'cat'], ['bat', 'racket']] : one ? [['bat', one === 'cave' ? 'kitten' : 'racket']] : [] }) + (one ? notes(...s.read.map((x) => [both ? 'Pulls from one side' : 'This note pulls', reads[x]])) : ''));
  if (both) return { goal: 'One word, two meanings. Which clue in each note tells you what “bat” means?', done: true, why: 'Now train your own model. It will read what the cat and the bus drink. Can it finish “The kitten drinks” without practising that line?', board: board + more('Compare with a real model', '<p>We looked up some of these words in Qwen3 0.6B. “Hot” and “cold” are even closer there than “cat” and “kitten”. “Cat” and “milk” are far apart. The nearest star to “sofa” that isn’t just another form of it is “couch”.</p>'),
    hint: 'Each star has one place', head: 'The bat hangs in between.',
    copy: '<p>The star is the same in both notes. “Cave” suggests an animal. “Ball” suggests a piece of sports equipment.</p><p><b>The starting place a model learns for a piece of text is its embedding.</b> Training moves it when doing so helps the model predict. The model still needs a way to use the words around it.</p>' };
  return { goal: 'One star is left. Two notes mention it.', board: board + `<div class="row">${Object.entries(reads).filter(([x]) => x !== one).map(([x, words]) => choice('read', x, `“${words}”`)).join('')}</div>`,
    hint: 'Press a note to let it pull', head: !one ? 'Where does “bat” belong?' : one === 'cave' ? 'The bat flies to the animals.' : 'The bat goes to the racket.', copy: one ? '<p>That looks right. Now read the other note.</p>' : '<p>Choose a sentence. Watch where “bat” moves on the map.</p>' };
}

export const rows = {
  needs: [],
  puzzle: [{ commit: ['guess'], reveals: [{ text: 'The kitten drinks milk.', invented: true }] }, { commit: ['bet'], reveals: [{ text: 'The opposites are neighbours', invented: true }] }],
  start: () => ({ at: 0, filled: 0, pick: '', miss: '', library: false, guess: '', bet: '', swap: false, read: [], was: null }),
  act(s, act, value) {
    const still = { ...s, was: null }, moves = { ...s, was: sky(s) };
    if (act === 'star' && Object.hasOwn(start, value) && value !== s.pick && ((s.at === 0 && s.filled < 3) || (s.at === 2 && s.bet && s.filled === 3))) {
      if (!pair(s.filled).includes(value)) return { ...still, miss: value };
      return s.pick ? { ...moves, filled: s.filled + 1, pick: '', miss: '' } : { ...still, pick: value, miss: '' };
    }
    if (s.at === 0 && s.filled === 3) {
      if (act === 'library' && value === 'all' && !s.library) return { ...moves, library: true };
      if (act === 'step' && value === '1' && s.library) return { ...still, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'guess' && ['milk', 'diesel', 'none'].includes(value) && !s.guess) return { ...still, guess: value };
      if (act === 'step' && value === '2' && s.guess) return { ...still, at: 2 };
    }
    if (s.at === 2) {
      if (act === 'bet' && ['near', 'far'].includes(value) && !s.bet) return { ...still, bet: value };
      if (act === 'swap' && value === 'both' && s.filled === 4 && !s.swap) return { ...still, swap: true };
      if (act === 'step' && value === '3' && s.swap) return { ...still, at: 3 };
    }
    if (s.at === 3 && act === 'read' && Object.hasOwn(reads, value) && !s.read.includes(value)) return { ...moves, read: [...s.read, value] };
    return s;
  },
  draw(s) { return { path, at: s.at, actions: '', done: false, ...[fill, borrow, opposites, bat][s.at](s) }; },
  tell(s) { const view = rows.draw(s); return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
