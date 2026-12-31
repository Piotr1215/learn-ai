// Words are signposts in a snowy field, and every sentence is a walk that treads the snow down.
// A walker who sees one post at a time takes the deepest path. This is counting which word follows which.
import { choice, go, look } from '../kit.js';

const path = ['Tread the first paths', 'Let a stranger walk', 'Look back one post', 'Meet a new word'];
export const notes = { cat: ['the', 'cat', 'drinks', 'milk'], bus: ['the', 'bus', 'drinks', 'diesel'] };
const more = 10, most = 2;

// How often each step was walked. With one post in view a step begins at a word, with two it begins at a pair of words.
export function count(times, back = 1) {
  const paths = {};
  for (const [id, n] of Object.entries(times)) for (let i = 1; i < notes[id].length; i += 1) {
    const from = notes[id].slice(Math.max(0, i - back), i).join(' '), row = paths[from] ??= {};
    if (n) row[notes[id][i]] = (row[notes[id][i]] || 0) + n;
  }
  return paths;
}
// The stranger sets out beside a post and always takes the deepest path. Without a path the walk is over.
export function walk(paths, line, back = 1) {
  const way = [...line];
  while (way.length < 6) {
    const row = Object.entries(paths[way.slice(-back).join(' ')] || {});
    if (!row.length) break;
    way.push(row.sort((a, b) => b[1] - a[1])[0][0]);
  }
  return way;
}
export const times = (s) => ({ cat: 1 + more * s.sent.cat, bus: 2 + more * s.sent.bus });
const sentence = (way) => `The ${way.join(' ')}`;

// Where the posts stand, in a field of 100 by 70. There’s room for a figure above the top row.
const spots = { the: [9, 40], cat: [31, 20], bus: [31, 60], drinks: [57, 40], milk: [87, 20], diesel: [87, 60], kitten: [31, 40], 'cat drinks': [57, 20], 'bus drinks': [57, 60], 'kitten drinks': [57, 40] };
const line = (a, b) => { const [x, y] = spots[a], [u, v] = spots[b], m = (x + u) / 2; return `M${x} ${y}C${m} ${y} ${m} ${v} ${u} ${v}`; };
const deep = (n) => (n < 1 ? 0 : n < 2 ? 1.6 : n < 3 ? 2.6 : n < 13 ? 5 : 7);
const trod = (a, b, n, fresh) => (n ? `<path d="${line(a, b)}" class="trodden${fresh ? ' fresh' : ''}" style="stroke-width:${deep(n)}"/><path d="${line(a, b)}" class="footprints" style="stroke-width:${deep(n) / 3}"/>` : '');
const colours = { cat: '#D4523C', bus: '#2E6F9E', kitten: '#8A5A9E' };
// The route is one line, so the figure can follow it. Without motion it stands at the end.
const hiker = (stops, who, { still = false, aside = 0 } = {}) => {
  const d = stops.slice(1).map((b, i) => line(stops[i], b).replace(/^M/, i ? 'L' : 'M')).join('');
  const [x, y] = spots[stops.at(-1)], body = `<path d="M-2.200 0c0-5 .8-6.500 2.200-6.500S2.200-5 2.200 0z" fill="${colours[who]}"/><circle cy="-7.600" r="1.700" fill="#F0C9A4"/><path d="M-1.800-8.200a1.800 1.800 0 0 1 3.600 0z" fill="#22384A"/>`;
  return `<g class="figure" transform="translate(${aside} 0)">${still || stops.length < 2 ? `<g transform="translate(${x} ${y})">${body}</g>` : `<g class="hiker" style="--way:path('${d}');--long:${(stops.length - 1) * 0.9}s">${body}</g>`}</g>`;
};
const drifts = Array.from({ length: 46 }, (_, i) => `<circle cx="${((i * 61.8034) % 100).toFixed(1)}" cy="${((i * 38.1966 * 1.37 + 7) % 70).toFixed(1)}" r=".55"/>`).join('');
function field(posts, paths, { walkers = '', act, at = [], blank = [], lone = false } = {}) {
  const post = (id) => {
    const [x, y] = spots[id], word = id.split(' ').at(-1), before = id.includes(' ') ? id.split(' ')[0] : '';
    const inside = `${before ? `<small>${before}</small> ` : ''}${word}`, look = `signpost${at.includes(id) ? ' here' : ''}${blank.includes(id) ? ' bare' : ''}`, place = `style="left:${x}%;top:${y / 0.7}%"`;
    return act ? `<button type="button" class="${look}" ${place} data-act="${act}" data-value="${id}">${inside}</button>` : `<span class="${look}" ${place}>${inside}</span>`;
  };
  return `<div class="snowfield"><svg viewBox="0 0 100 70" aria-hidden="true">${lone ? `<g class="unseen">${drifts}</g>` : ''}${paths}${walkers}</svg>${posts.map(post).join('')}</div>`;
}
const plain = ['the', 'cat', 'bus', 'drinks', 'milk', 'diesel'];
const paired = ['the', 'cat', 'bus', 'cat drinks', 'bus drinks', 'milk', 'diesel'];
const crossing = (t, fresh) => trod('the', 'cat', t.cat, fresh === 'cat') + trod('the', 'bus', t.bus, fresh === 'bus') + trod('cat', 'drinks', t.cat, fresh === 'cat') + trod('bus', 'drinks', t.bus, fresh === 'bus') + trod('drinks', 'milk', t.cat, fresh === 'cat') + trod('drinks', 'diesel', t.bus, fresh === 'bus');
const apart = (t) => ['cat', 'bus'].map((id) => trod('the', id, t[id]) + trod(id, `${id} drinks`, t[id]) + trod(`${id} drinks`, notes[id][3], t[id])).join('');
const said = (words) => `<p class="sr" role="status">${words}</p>`;
const heard = (list) => `<div class="walked">${list.map(([who, way]) => `<p style="--who:${colours[who]}">“${sentence(way)}.”</p>`).join('')}</div>`;

function tread(s) {
  const done = s.step === 3, steps = notes.cat, here = steps[s.step];
  const mine = steps.slice(1, s.step + 1).map((word, i) => trod(steps[i], word, 1, i === s.step - 1)).join('');
  if (s.others) return { goal: 'Each sentence leaves a trail. Where does the deepest path lead from “drinks”?', board: look(field(plain, crossing({ cat: 1, bus: 2 }, 'bus')) + said('The path of the bus is deeper than yours.')) + go('step', '1', 'Wait for a stranger'),
    hint: 'Three notes, one field', head: 'Their path is deeper than yours.', copy: '<p>Two people walked “The bus drinks diesel.” Behind “drinks” the field now has a fork: a narrow path to your milk and a wider one to the diesel.</p><p>Nobody has explained a word to the field. It only keeps what feet leave behind.</p>' };
  return { goal: 'Teach autocomplete one sentence. Walk from word to word to leave a trail someone else can follow.',
    board: look(`<p class="walknote">“The cat drinks milk.”</p>${field(plain, mine, { act: done ? undefined : 'post', at: [here], walkers: hiker(s.step ? [steps[s.step - 1], here] : [here], 'cat') })}`) + (done ? go('others', 'bus', 'Let two others walk their note') : ''),
    hint: 'Walk your note through the field', head: done ? 'Your note is in the snow.' : s.slip ? `“${s.slip}” isn’t the next word of your note.` : s.step ? `You’re at “${here}”. Where next?` : 'You start at “the”. Where next?',
    copy: done ? '<p>Anybody could follow it now, without having read your note. Two others are on their way, and theirs says “The bus drinks diesel.”</p>' : '<p>Press the post with the next word of the note. Your boots leave a path.</p>' };
}

const outcome = (s, back) => Object.keys(notes).map((id) => [id, walk(count(times(s), back), back === 1 ? [id] : ['the', id], back).slice(back - 1)]);
function stranger(s) {
  const t = times(s), goal = 'A stranger comes through at night. The lamp shows one post at a time, and the stranger always takes the deepest path.';
  if (!s.bet) return { goal, board: look(field(plain, crossing(t), { at: ['cat'], walkers: hiker(['cat'], 'cat') })) + `<div class="row">${choice('bet', 'milk', 'At the milk')}${choice('bet', 'diesel', 'At the diesel')}</div>`,
    hint: 'The stranger sets out from “cat”', head: 'Where will the walk end?', copy: '<p>You know what cats drink. What does the stranger know, standing at “drinks” in the dark?</p>' };
  const ways = outcome(s, 1), both = s.sent.cat + s.sent.bus > 0, shown = both ? ways : ways.slice(0, 1), end = ways[0][1].at(-1);
  const send = ['cat', 'bus'].filter((id) => s.sent[id] < most).map((id) => choice('send', id, `Repeat the ${id} sentence`)).join('');
  const walkers = shown.map(([who, way]) => hiker(way, who, { aside: !both ? 0 : who === 'cat' ? -3 : 3 })).join('');
  const board = look(field(plain, crossing(t, s.last), { walkers }) + heard(shown) + said(shown.map(([, way]) => sentence(way)).join('. '))) + `<div class="row">${send}</div>` + (both ? go('step', '2', 'Give the stranger a better memory') : '');
  if (!both) return { goal, board, hint: 'Each single step was a good one', head: '“The cat drinks diesel.”',
    copy: `<p>${s.bet === 'diesel' ? 'You saw it coming.' : 'You were thinking of the cat. The stranger wasn’t.'} At “drinks” the lamp shows only “drinks”, and the wider path goes to the diesel. The cat is forgotten.</p><p>Can you save the cat by treading its path deeper? A second stranger will set out from “bus”.</p>` };
  return { goal: 'Can you get the cat to the milk and the bus to the diesel at the same time?', board, hint: 'Two strangers, one fork', head: end === 'milk' ? 'Now the bus drinks milk.' : 'Now the cat drinks diesel.',
    copy: `<p>${end === 'milk' ? 'Repeating the cat sentence made the milk path deeper for every walker.' : 'The diesel path is deeper for every walker.'} Both strangers pass the same post, and there they see the same thing.</p><p>Will any number of boots get both of them home?</p>` };
}

function memory(s) {
  const ways = outcome(s, 2).map(([id, way]) => [id, way, [id, `${id} drinks`, way.at(-1)]]);
  return { goal: 'The stranger now remembers the post before this one.', board: look(field(paired, apart(times(s)), { lone: true, walkers: ways.map(([id, , stops]) => hiker(stops, id)).join('') }) + heard(ways) + said('The post “drinks” has split in two. Both strangers get home.')) + go('step', '3', 'Put up a new post'),
    hint: 'The same feet, a different map', head: 'The fork is gone.', copy: '<p>“Drinks” after a cat and “drinks” after a bus are two places now, each with a path of its own. Nobody had to walk more.</p><p>But every pair of words needs its own place. The small dots are pairs that nobody has walked yet. If the stranger remembers one more post, the field gets much larger still, and the snow stays fresh nearly everywhere.</p>' };
}

function kitten(s) {
  const posts = [...paired, 'kitten', 'kitten drinks'], goal = 'Somebody puts up a new post: “kitten”. No note has mentioned it yet.';
  if (!s.guess) return { goal, board: look(field(posts, apart(times(s)), { lone: true, at: ['kitten drinks'], blank: ['kitten', 'kitten drinks'], walkers: hiker(['kitten drinks'], 'kitten', { aside: 13 }) })) + `<div class="row">${choice('guess', 'milk', 'To the milk')}${choice('guess', 'diesel', 'To the diesel')}${choice('guess', 'stay', 'Nowhere')}</div>`,
    hint: 'The stranger stands at “kitten drinks”', head: 'Where will the stranger go?', copy: '<p>The cat’s path runs right beside this post. You can see both of them from above.</p>' };
  return { goal: 'Why does a new word stop the walk?', done: true, board: look(field(posts, apart(times(s)), { lone: true, at: ['kitten drinks'], blank: ['kitten', 'kitten drinks'], walkers: hiker(['kitten drinks'], 'kitten', { still: true, aside: 13 }) })),
    hint: 'The field is a language model', head: 'Fresh snow, no path, no next word.',
    copy: `<p>${s.guess === 'stay' ? 'That’s right.' : s.guess === 'milk' ? 'You’d go to the milk, because you know that a kitten is a young cat.' : 'There’s no path to the diesel from here either.'} For the field, “kitten” is as far from “cat” as “bus” is.</p><p><b>You’ve built a language model that learns by counting. It writes by following the paths that others have trodden.</b> A model that knows only which piece follows which is called a <b>bigram model</b>. It’s good where many have walked, and lost one step beside the path.</p><p>What would the field need, so that a kitten could use the path of a cat?</p>` };
}

export const counting = {
  needs: [],
  puzzle: [{ commit: ['bet'], reveals: [{ text: 'The cat is forgotten', invented: true }] }, { commit: ['guess'], reveals: [{ text: 'Fresh snow, no path', invented: true }] }],
  start: () => ({ at: 0, step: 0, slip: '', others: false, bet: '', sent: { cat: 0, bus: 0 }, last: '', guess: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'post' && s.step < 3 && plain.includes(value)) return value === notes.cat[s.step + 1] ? { ...s, step: s.step + 1, slip: '' } : { ...s, slip: value };
      if (act === 'others' && value === 'bus' && s.step === 3 && !s.others) return { ...s, others: true };
      if (act === 'step' && value === '1' && s.others) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'bet' && ['milk', 'diesel'].includes(value) && !s.bet) return { ...s, bet: value };
      if (act === 'send' && s.bet && Object.hasOwn(notes, value) && s.sent[value] < most) return { ...s, sent: { ...s.sent, [value]: s.sent[value] + 1 }, last: value };
      if (act === 'step' && value === '2' && s.sent.cat + s.sent.bus > 0) return { ...s, at: 2 };
    }
    if (s.at === 2 && act === 'step' && value === '3') return { ...s, at: 3 };
    if (s.at === 3 && act === 'guess' && ['milk', 'diesel', 'stay'].includes(value) && !s.guess) return { ...s, guess: value };
    return s;
  },
  draw(s) { return { path, at: s.at, actions: '', done: false, ...[tread, stranger, memory, kitten][s.at](s) }; },
  tell(s) { const view = counting.draw(s); return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
