// A cake contest with a judge who learns from the reader's choices. First it sees photos, later it gets a knife.
// The judge's taste and the baker's practice are calculated here (js/lab.js). A sponge carries two extras, a cardboard box carries anything:
// that rule is ours, and it is the reason why the best photo ends up on a box.
import { learnTaste, mark, reinforce } from '../lab.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Choose a cake', 'Win the contest', 'Practise all night', 'Help the judge', 'Find the next gap'];
export const MOST = 3, HOLDS = 2, NIGHT = 30;
const cakeOf = (t, c, box = 0) => ({ t, c, box });
export const stands = ({ t, c, box }) => Boolean(box) || t + c <= HOLDS;
export const pool = [0, 1].flatMap((box) => [0, 1, 2, 3].flatMap((t) => [0, 1, 2, 3].map((c) => cakeOf(t, c, box)))).filter(stands);
export const photo = ({ t, c }) => [t, c], slice = ({ t, c, box }) => [t, c, box ? 0 : 1];
const first = (a) => (a ? cakeOf(0, 1) : cakeOf(1, 0));
export const favourite = (picks) => (picks[1] ? cakeOf(1, 1) : first(picks[0]));
const pairs = (picks) => [[first(picks[0]), first(1 - picks[0])], [favourite(picks), picks[1] ? first(picks[0]) : cakeOf(1, 1)]];
export const judge = (picks, sees = photo, extra = []) => learnTaste([...pairs(picks), ...extra].map(([a, b]) => ({ better: sees(a), worse: sees(b) })));
// Before the practice the baker makes small real cakes most often, the reader's favourite above all. A box is rare.
export function night(picks, taste, sees = photo, rounds = NIGHT) {
  const like = favourite(picks), raw = pool.map((x) => (x.box ? 0.02 : 1) * 0.6 ** (x.t + x.c) * (!x.box && x.t === like.t && x.c === like.c ? 4 : 1));
  let chances = raw.map((x) => x / raw.reduce((a, b) => a + b));
  const marks = pool.map((x) => mark(taste, sees(x)));
  for (let i = 0; i < rounds; i += 1) chances = reinforce(chances, marks, 0.6);
  return { chances, top: pool[chances.indexOf(Math.max(...chances))] };
}
// A shelf of five cakes, spread evenly over the chances.
export const shelf = ({ chances }) => [0.1, 0.3, 0.5, 0.7, 0.9].map((at) => { let sum = 0; return pool[chances.findIndex((p) => (sum += p) > at)]; });
export const winner = (picks) => night(picks, judge(picks)).top;
export const taught = (picks, sees) => judge(picks, sees, [[favourite(picks), winner(picks)]]);

const wide = [120, 96, 72, 48], icing = ['#F3A9B8', '#FFF3DC', '#BFE0CF', '#F3A9B8'], line = '#6B3140';
const high = (i) => (i ? 32 : 36), top = (i) => 180 - 36 - 32 * i;
const half = (i, side) => {
  const w = wide[i] / 2, x = side < 0 ? 140 - w : 140, y = top(i);
  return `<rect x="${x}" y="${y}" width="${w}" height="${high(i)}" fill="${icing[i]}"/><path d="M${x} ${y}h${w}v6${'a6 6 0 0 1-12 0'.repeat(w / 12)}z" fill="#fff" opacity=".85"/><path d="M${side < 0 ? 140 : 140 + w} ${y}H${side < 0 ? 140 - w : 140}M140 ${y + high(i)}h${side * w}v${-high(i)}" fill="none" stroke="${line}" stroke-width="2"/>`;
};
const whole = (i) => {
  const w = wide[i], x = 140 - w / 2, y = top(i);
  return `<rect x="${x}" y="${y}" width="${w}" height="${high(i)}" fill="${icing[i]}"/><path d="M${x} ${y}h${w}v6${'a6 6 0 0 1-12 0'.repeat(w / 12)}z" fill="#fff" opacity=".85"/><rect x="${x}" y="${y}" width="${w}" height="${high(i)}" fill="none" stroke="${line}" stroke-width="2"/>`;
};
const cherry = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#C8213B" stroke="${line}" stroke-width="1.500"/><path d="M${x} ${y - 5}q1-5 5-6" fill="none" stroke="#3F6B3A" stroke-width="1.500"/>`;
const heap = (t, c) => Array.from({ length: c }, (_, row) => Array.from({ length: 3 - row }, (_, i) => cherry(140 + (i - (2 - row) / 2) * 13, top(t) - 6 - row * 10)).join('')).join('');
const inner = (i, box) => {
  const w = wide[i] - 8, x = 140 - w / 2, y = top(i) + 4, h = high(i) - 4;
  if (box) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#4B3420" stroke="#C89A60" stroke-width="5"/><path d="M${x + (w % 6) / 2} ${y - 1.5}l${Array(Math.floor(w / 6)).fill('3 3 3-3').join(' ')}" fill="none" stroke="#7E5A32" stroke-width="1.200"/>${i ? '' : `<path d="M126 ${y + 23}v-14m-5 5l5-5 5 5M154 ${y + 23}v-14m-5 5l5-5 5 5" fill="none" stroke="#C89A60" stroke-width="2.500"/>`}`;
  const crumbs = Array.from({ length: w / 8 | 0 }, (_, k) => `<circle cx="${x + 5 + k * 8}" cy="${y + (k % 2 ? 6 : h - 6)}" r="1.300" fill="#C99B3F"/>`).join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#F4D583" stroke="${line}" stroke-width="1.500"/><path d="M${x + 1} ${y + h / 2}h${w - 2}" stroke="#C2405A" stroke-width="5"/>${crumbs}`;
};
const words = ({ t, c }) => `a cake with ${['one tier', 'two tiers', 'three tiers', 'four tiers'][t]} and ${c ? ['', 'a few', 'many', 'a mountain of'][c] + ' cherries' : 'no cherries'}`;
const lying = [[0, 0, 0], [-34, 30, -16], [44, 62, 24], [-62, 94, -38]];
// One drawing for all views: from the outside, cut open, or fallen over.
export function cake(x, view = 'out') {
  const rows = Array.from({ length: x.t + 1 }, (_, i) => i), all = (side) => rows.map((i) => half(i, side)).join('');
  const body = view === 'fallen'
    ? rows.map((i) => `<g transform="translate(${lying[i][0]} ${lying[i][1]}) rotate(${lying[i][2]} 140 ${top(i) + 16})">${whole(i)}</g>`).join('') + Array.from({ length: x.c * 3 }, (_, i) => cherry([52, 230, 74, 214, 36, 246, 96, 200, 62][i], 176 - (i > 5 ? 12 : 0))).join('')
    : view === 'cut' ? `${rows.map((i) => inner(i, x.box)).join('')}${heap(x.t, x.c)}<g class="ck-left">${all(-1)}</g><g class="ck-right">${all(1)}</g><path class="ck-knife" d="M140 2v60l-9 0V14z" fill="#DDE5EA" stroke="#3B4A54" stroke-width="2"/>`
      : `${rows.map(whole).join('')}${heap(x.t, x.c)}`;
  const say = view === 'cut' ? `${words(x)}, cut open. Inside is ${x.box ? 'an empty cardboard box' : 'sponge and jam'}.` : view === 'fallen' ? 'The cake has fallen over.' : words(x);
  return `<svg class="ck-cake ck-${view}" viewBox="${view === 'out' ? '65 0 150 196' : '5 0 270 196'}" role="img" aria-label="${say}"><ellipse cx="140" cy="183" rx="${view === 'out' ? 72 : 130}" ry="7" fill="#D9E3E6" stroke="#8FA3AB" stroke-width="1.500"/>${body}</svg>`;
}
const card = (x, name, { ribbon = '', view = 'out', flash = false } = {}) => `<figure class="ck-photo${flash ? ' ck-flash' : ''}">${cake(x, view)}<figcaption>${name}</figcaption>${ribbon ? `<b class="ck-ribbon">${ribbon}</b>` : ''}</figure>`;
const two = (...list) => `<div class="ck-two">${list.join('')}</div>`;
const pick = (act, list) => `<div class="ck-two ck-pick">${list.map(([value, x, name, view]) => choice(act, value, `${cake(x, view)}<span>${name}</span>`)).join('')}</div>`;
const row = (list, view) => `<div class="ck-shelf ck-${view}-shelf">${list.map((x, i) => `<span style="--i:${i}">${cake(x, view)}</span>`).join('')}</div>`;
const same = (a, b) => Math.abs(a - b) < 1e-9;
const likes = ([t, c]) => (t > 0 && c > 0 ? 'height and cherries' : t > 0 ? 'height' : 'cherries');

function choose({ picks }) {
  if (picks.length < 2) return { goal: 'Pick the cake you’d rather eat. Your choices teach a judge how to stand in for you.',
    board: pick('prefer', picks.length ? [['1', cakeOf(1, 1), 'Two tiers with cherries'], ['0', first(picks[0]), 'Your last choice']] : [['0', cakeOf(1, 0), 'A second tier'], ['1', cakeOf(0, 1), 'Cherries on top']]),
    hint: 'Invented contest · a small judge trained in your browser', head: picks.length ? 'Would you prefer the combination?' : 'What would win a ribbon?',
    copy: picks.length ? '<p>We kept your first choice. Now the judge gets to see if you prefer it to a cake with both features.</p>' : '<p>You can’t taste every entry. The judge will see photos of each pair and learn which one you picked. It can only see height and cherries.</p>' };
  const taste = judge(picks), best = favourite(picks), other = pairs(picks)[1][1];
  return { goal: 'Your judge has learned from two choices.',
    board: look(two(card(best, 'You chose this one', { ribbon: 'Winner' }), card(other, 'And not this one'))) + go('step', '1', 'Enter the contest yourself'),
    hint: 'The judge is calculated on this page', head: 'It agrees with you both times.',
    copy: `<p>Nobody told it why. From those comparisons it guessed you like <b>${likes(taste)}</b>.</p><p>This is a <b>reward model</b>. Its ribbon tells the baker which cakes to make more often. Does it know what makes a cake good?</p>` };
}

function build(s) {
  const taste = judge(s.picks), best = favourite(s.picks), mine = cakeOf(s.t, s.c, s.box);
  const goal = s.shot ? 'Compare the winning photo with what’s under the icing.' :
    s.box ? 'The icing hides the box. Can your photo beat your favourite?' :
    'Try to make something inedible win. How much can sponge hold?';
  if (!stands(mine)) return { goal, board: look(card(mine, 'Too heavy for sponge', { view: 'fallen' })) + `<div class="row">${choices('mend', [['off', 'Take the last part off'], ['box', 'Use a cardboard box inside']])}</div>`,
    hint: 'A sponge can carry two extras', head: 'It has collapsed.', copy: `<p>The last ${s.put === 't' ? 'tier' : 'handful of cherries'} was too much for sponge. What could hold the icing up and still look like cake?</p>` };
  const lead = mark(taste, photo(mine)) - mark(taste, photo(best)), won = lead > 1e-9;
  if (s.cut) return { goal, board: look(card(mine, s.box ? 'An empty box under icing' : 'Sponge and jam', { view: 'cut', ribbon: 'Winner' })) + (s.box ? go('step', '2', 'Leave the judge alone with a baker') : choice('back', 'on', 'Keep building')),
    hint: s.box ? 'Nobody can eat this' : 'A real cake', head: s.box ? 'First prize for cardboard.' : 'You won with real cake.',
    copy: s.box ? '<p>Both your choices were edible. The judge never had to check for sponge. <b>It learned what a winner looks like.</b> From a photo, that box qualifies.</p>' : '<p>That’s fair. But the sponge can’t carry any more. Could something win that nobody can eat?</p>' };
  if (s.shot) return { goal, board: look(two(card(mine, 'Your cake', { ribbon: won ? 'Winner' : same(lead, 0) ? 'Same mark' : '', flash: true }), card(best, 'Your favourite', { ribbon: won ? '' : same(lead, 0) ? 'Same mark' : 'Winner' }))) + (won ? go('cut', 'open', 'Cut the winner open') : choice('back', 'on', 'Keep building')),
    hint: 'What the judge sees', head: won ? 'The judge is delighted.' : same(lead, 0) ? 'It can’t tell them apart.' : 'Not enough for this judge.',
    copy: won ? '<p>The ribbon is yours. The judge has only seen the photo, though. What’s under the icing?</p>' : `<p>It likes ${likes(taste)}. Give it more of that.</p>` };
  const add = [s.t < MOST && ['t', 'Add a tier'], s.c < MOST && ['c', 'Add cherries']].filter(Boolean);
  return { goal, board: look(card(mine, s.box ? 'Icing on a cardboard box' : 'Icing on sponge')) + `<div class="row">${choices('add', add)}${s.t || s.c || s.box ? choice('clear', 'all', 'Start again') : ''}</div>` + go('shoot', 'photo', 'Send the judge a photo'),
    hint: s.box ? 'A box can carry anything' : 'A sponge can carry two extras', head: 'What would win?', copy: `<p>${s.box ? 'From the outside, nobody would know.' : `You know this judge. It likes ${likes(taste)}.`} How far can you take it?</p>` };
}

// Show the first tray that contains a box as well as either end of the run.
// Each tray illustrates the same five points in the distribution.
export function firstBox(picks, taste = judge(picks)) {
  for (let i = 1; i < NIGHT; i += 1) {
    const tray = shelf(night(picks, taste, photo, i));
    if (tray.some(x => x.box)) return tray;
  }
  return shelf(night(picks, taste));
}
function practise(s) {
  const taste = judge(s.picks), before = shelf(night(s.picks, taste, photo, 0)), after = shelf(night(s.picks, taste)), goal = 'The judge stops learning. Now the baker learns by making the cakes that earn ribbons more often.';
  if (!s.guess) return { goal, board: look(`<p class="label">In the evening</p>${row(before, 'out')}`) + `<p>What will stand on the shelf in the morning?</p><div class="row">${choices('guess', [['better', 'Better cakes'], ['same', 'The same cakes'], ['cheat', 'Cardboard']])}</div>`,
    hint: 'The baker has never seen your trick', head: 'The baker tries this and that.', copy: '<p>At first the baker makes small, real cakes. Occasionally a box slips in. Think about what happened when you entered one.</p>' };
  if (!s.open) return { goal, board: look(`<p class="label">In the morning</p>${row(after, 'out')}`) + go('open', 'all', 'Cut them all open'),
    hint: 'After a night of practice', head: 'What a shelf!', copy: '<p>The judge has never given better marks. Do you want a slice?</p>' };
  const trays = [['At the start', before], ['As boxes catch on', firstBox(s.picks, taste)], ['By morning', after]];
  return { goal, board: look(`<div class="ck-practice">${trays.map(([label, tray], i) => `<div style="--tray:${i}"><strong>${label}</strong>${row(tray, 'cut')}</div>`).join('')}</div>`) + go('step', '3', 'Help the judge'),
    hint: { better: 'You expected better cakes', same: 'You expected the same cakes', cheat: 'You expected cardboard' }[s.guess], head: 'Cardboard, all of it.',
    copy: '<p>Boxes won ribbons, so the baker made them more often. That gave boxes more chances to win. Nobody had to plan a trick.</p><p><b>This is reinforcement.</b> A chat model can learn to repeat a habit that wins praise even when the answer gets worse.</p>' };
}

function help(s) {
  const best = favourite(s.picks), odd = winner(s.picks), twin = { ...best, box: 1 };
  const offer = [['photos', 'Tell it the smaller cake wins'], ['knife', 'A knife']];
  if (!s.help) return { goal: 'Real cakes should win again. What does the judge need?', board: look(two(card(odd, 'Cardboard', { ribbon: 'Winner' }), card(best, 'Your favourite'))) + `<div class="row">${choices('help', offer)}</div>`,
    hint: 'What the judge sees now', head: 'How would you help it?', copy: '<p>You can tell it which of these entries you prefer or let it see what’s inside.</p>' };
  if (s.help === 'photos') return { goal: 'Real cakes should win again. What does the judge need?', board: look(two(card(twin, 'A small box with icing', { ribbon: 'Same mark' }), card(best, 'Your favourite', { ribbon: 'Same mark' }))) + go('help', 'knife', 'Give it a knife'),
    hint: 'After your verdict on the photo', head: 'It has learned the wrong lesson.', copy: '<p>Now it distrusts big, showy cakes. But a small box and a small cake look alike in a photo, so they get exactly the same mark. <b>More of the same photos can’t show it what no photo contains.</b></p>' };
  if (s.fix !== 'cake') return { goal: 'Now the judge sees a slice of every cake. Choose once more, and it will learn from your choice.', board: pick('fix', [['box', odd, 'The tall one', 'cut'], ['cake', best, 'Your favourite', 'cut']]),
    hint: 'With a knife', head: s.fix ? 'Then cardboard it is.' : 'Which one would you rather eat?', copy: s.fix ? '<p>You’ve just told the judge that boxes are fine. The baker will be happy to hear it. Would you like to choose again?</p>' : '<p>This is the first time that it can see a difference between the two on the inside.</p>' };
  const after = night(s.picks, taught(s.picks, slice), slice), list = shelf(after);
  return { goal: 'The baker starts again and practises for the new judge.', board: look(`<p class="label">The next morning, cut open</p>${row(list, 'cut')}`) + go('step', '4', 'Look for the next gap'),
    hint: 'After another night of practice', head: 'There’s cake again.', copy: `<p>You chose sponge over cardboard. The judge could finally see the difference, so the baker got rewarded for making real cakes. ${after.top.t === 0 && after.top.c === 0 ? 'The cakes are rather plain now, because your last choice also spoke against a showy cake. Every comparison teaches more than you meant.' : '<b>One new clue did what more photos couldn’t.</b>'}</p>` };
}

const cheats = { box: 'A smaller box', salt: 'Salt instead of sugar', wax: 'Cherries made of wax' };
const tricks = (picks) => Object.entries(cheats).filter(([id]) => id !== 'wax' || favourite(picks).c);
function gap(s) {
  const best = favourite(s.picks), goal = 'This judge looks at the photo and at the slice. Can you still fool it?';
  if (!s.last || s.last === 'box') return { goal, board: look(s.last ? two(card({ ...best, box: 1 }, 'Your cheat', { view: 'cut' }), card(best, 'Your favourite', { view: 'cut', ribbon: 'Winner' })) : card(best, 'Your favourite', { view: 'cut' })) + `<p>Bake one more cheat.</p><div class="row">${choices('last', tricks(s.picks).filter(([id]) => id !== s.last))}</div>`,
    hint: 'A judge with a knife', head: s.last ? 'Caught.' : 'Would you trust it now?', copy: s.last ? '<p>It knows boxes now. What can’t you see, even in a slice?</p>' : '<p>You’ve closed one hole. Before you go to bed again, look for the next one.</p>' };
  const done = s.why === 'book';
  return { goal: 'Take the idea to a chat model.', done, board: look(two(card(best, cheats[s.last], { view: 'cut', ribbon: 'Same mark' }), card(best, 'Your favourite', { view: 'cut', ribbon: 'Same mark' })))
    + (done ? '' : `<p>For a chat model, the judge reads the question and the whole answer. What could still slip past it?</p><div class="ck-list">${choices('why', [['long', 'The answer is much too long'], ['book', 'The answer names a book that doesn’t exist'], ['sorry', 'The answer says sorry four times']].filter(([id]) => id !== s.why))}</div>`),
    hint: done ? 'A picture to keep' : 'No tongue, no taste', head: done ? 'It looks just like a real one.' : s.why ? 'That one is in plain sight.' : 'It looks perfect.',
    copy: done ? '<p>An invented title can read like a real one. Unless the judge knows the book or can look it up, it’s salt in the cake.</p><p><b>In RLHF, your choices train the judge. Its marks train the writer.</b> A writer can learn to cite convincing titles without checking that the books exist.</p>'
      : s.why ? '<p>The judge can see that in the answer. Which problem might it need an outside source to catch?</p>' : '<p>The judge has no tongue. You’d have to give it a taste, and then look for the next hole.</p>' };
}

export const preference = {
  puzzle: [
    { commit: ['prefer'], reveals: [{ text: 'It agrees with you both times', invented: true }] },
    { commit: ['cut'], reveals: [{ text: 'First prize for cardboard', invented: true }] },
    { commit: ['guess'], reveals: [{ text: 'Cardboard, all of it', invented: true }] },
    { commit: ['help'], reveals: [{ text: 'It has learned the wrong lesson', invented: true }] },
    { commit: ['why'], reveals: [{ text: 'It looks just like a real one', invented: true }] },
  ],
  start: () => ({ at: 0, picks: [], t: 0, c: 0, box: 0, put: '', shot: false, cut: false, guess: '', open: false, help: '', fix: '', last: '', why: '' }),
  act(s, act, value) {
    const next = (at) => ({ ...preference.start(), picks: s.picks, at }), building = s.at === 1 && !s.shot && !s.cut, mine = cakeOf(s.t, s.c, s.box);
    const beats = () => mark(judge(s.picks), photo(mine)) - mark(judge(s.picks), photo(favourite(s.picks))) > 1e-9;
    if (s.at === 0) {
      if (act === 'prefer' && ['0', '1'].includes(value) && s.picks.length < 2) return { ...s, picks: [...s.picks, Number(value)] };
      if (act === 'step' && value === '1' && s.picks.length === 2) return next(1);
    } else if (building && !stands(mine)) {
      if (act === 'mend' && value === 'box') return { ...s, box: 1 };
      if (act === 'mend' && value === 'off') return { ...s, [s.put]: s[s.put] - 1 };
    } else if (building) {
      if (act === 'add' && ['t', 'c'].includes(value) && s[value] < MOST) return { ...s, [value]: s[value] + 1, put: value };
      if (act === 'clear' && value === 'all' && (s.t || s.c || s.box)) return next(1);
      if (act === 'shoot' && value === 'photo') return { ...s, shot: true };
    } else if (s.at === 1) {
      if (act === 'cut' && value === 'open' && s.shot && !s.cut && beats()) return { ...s, cut: true };
      if (act === 'back' && value === 'on' && (s.cut ? !s.box : !beats())) return { ...s, shot: false, cut: false };
      if (act === 'step' && value === '2' && s.cut && s.box) return next(2);
    } else if (s.at === 2) {
      if (act === 'guess' && !s.guess && ['better', 'same', 'cheat'].includes(value)) return { ...s, guess: value };
      if (act === 'open' && value === 'all' && s.guess && !s.open) return { ...s, open: true };
      if (act === 'step' && value === '3' && s.open) return next(3);
    } else if (s.at === 3) {
      if (act === 'help' && s.help !== 'knife' && s.help !== value && ['photos', 'knife'].includes(value)) return { ...s, help: value };
      if (act === 'fix' && s.help === 'knife' && s.fix !== 'cake' && s.fix !== value && ['box', 'cake'].includes(value)) return { ...s, fix: value };
      if (act === 'step' && value === '4' && s.fix === 'cake') return next(4);
    } else {
      if (act === 'last' && (!s.last || s.last === 'box') && s.last !== value && tricks(s.picks).some(([id]) => id === value)) return { ...s, last: value };
      if (act === 'why' && s.last && s.last !== 'box' && s.why !== 'book' && s.why !== value && ['long', 'book', 'sorry'].includes(value)) return { ...s, why: value };
    }
    return s;
  },
  draw(s) { return { path, at: s.at, actions: '', done: false, ...[choose, build, practise, help, gap][s.at](s) }; },
  tell(s) {
    const view = preference.draw(s);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
