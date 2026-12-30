// Lesson 15. One lowest score for one search, the same score for three, then a person who decides what a customer should get.
import { escape } from '../html.js';
import { choices, look, more, slider, slip, table } from '../kit.js';

const path = ['Search for a mug', 'Three searches', 'What would they take?', 'Explore more words'];
const minus = (x, digits = 3) => x.toFixed(digits).replace('-', '−');
export const similarity = ({ words, alike }, a, b) => alike[words.indexOf(a)][words.indexOf(b)];

// What the shop has for each search, and whether somebody who typed the word would take it.
const items = { cup: 'A cup with a handle', mug: 'A large mug', coffee: 'A bag of coffee', tea: 'A box of tea', sad: 'A card that says “Feeling sad”' };
export const searches = { mug: { cup: true, coffee: false, tea: false }, cup: { coffee: false, mug: true, tea: false }, happy: { sad: false, tea: false, cup: false } };
export const shown = (words, query, cut) => Object.keys(searches[query]).filter((w) => similarity(words, query, w) * 1000 >= cut);
export const faults = (words, query, cut) => {
  const list = shown(words, query, cut);
  return { extra: list.filter((w) => !searches[query][w]), lost: Object.keys(searches[query]).filter((w) => searches[query][w] && !list.includes(w)) };
};
export const fine = (words, query, cut) => { const { extra, lost } = faults(words, query, cut); return !extra.length && !lost.length; };
// Search, found word, what the shop would show, whether it helps, and what the customer says to either answer.
export const cases = [
  ['mug', 'cup', 'A cup with a handle', true, '“A cup is fine, thank you.”', '“Nothing at all? I only wanted something for my tea.”'],
  ['Monday', 'Tuesday', 'The opening times for Tuesday', false, '“I came on Monday at that time, and you were closed.”', '“No times for Monday? Then I’ll call.”'],
  ['shop', 'store', 'The store’s opening times', true, '“That’s what I was looking for.”', '“I can’t find your opening times.”'],
  ['happy', 'sad', 'A card that says “Feeling sad”', false, '“That’s for a birthday. Are you serious?”', '“No cheerful card? Then I’ll take a mug.”'],
];

const results = (words, query, cut) => {
  const list = shown(words, query, cut), ok = fine(words, query, cut);
  return slip(`Search for “${query}”`, Object.keys(searches[query]).sort((a, b) => similarity(words, query, b) - similarity(words, query, a))
    .map((w) => `<div class="search-hit${list.includes(w) ? '' : ' away'}"><span>${items[w]} · ${similarity(words, query, w).toFixed(3)}</span>${list.includes(w) ? '<b>Shown</b>' : '<span class="sub">Hidden</span>'}</div>`).join('') + `<p class="${ok ? 'yes' : 'no'}">${verdict(words, query, cut)}</p>`);
};
const named = (list) => list.map((w) => items[w].toLowerCase().replace('feeling', 'Feeling')).join(' and ');
const verdict = (words, query, cut) => {
  const { extra, lost } = faults(words, query, cut);
  if (!extra.length && !lost.length) return query === 'happy' ? '✓ Nothing here fits, and nothing is shown.' : '✓ That’s what this customer needs.';
  return `✗ ${[lost.length ? `Hides ${named(lost)}` : '', extra.length ? `${lost.length ? 'shows' : 'Shows'} ${named(extra)}` : ''].filter(Boolean).join(' and ')}.`;
};

const groups = { shop: ['shop', 'store', 'order', 'invoice', 'mug', 'cup', 'tea', 'coffee', 'banana'], Monday: ['Monday', 'Tuesday', 'Sunday', 'Paris', 'London', 'order'], mother: ['mother', 'father', '母亲', 'madre', 'mãe', 'dog', 'cat'], happy: ['happy', 'sad', 'tea', 'coffee', 'dog', 'cat'] };
const explore = ({ group, centre }, { words, alike, first, nearest }) => {
  const at = w => words.indexOf(w);
  const list = groups[group].filter(w => w !== centre).map(w => [w, alike[at(centre)][at(w)]]).sort((a, b) => b[1] - a[1]);
  const top = list[0][0];
  const line = ([w, x]) => `<div><button type="button" class="word" data-act="centre" data-value="${escape(w)}">${escape(w)}</button><span><i style="--x:${Math.max(0, x / 0.8).toFixed(3)}"></i><b>${x.toFixed(3).replace('-', '−')}</b></span></div>`;
  const strip = w => `<p class="digits"><b>${escape(w)}</b>  ${first[at(w)].map(x => x.toFixed(3).replace('-', '−')).join('  ')}  …</p>`;
  const board = `<div class="choices">${choices('group', Object.keys(groups).map(g => [g, g]))}</div>` + look(`<h3>Words near “${escape(centre)}”</h3><div class="ranking">${list.map(line).join('')}</div>`)
    + more('Compare the two rows of numbers', `${strip(centre)}${strip(top)}<p>Those are the first 12 numbers. The score uses all 1,024. The model learned these numbers during training.</p>`);
  const all = nearest[centre].slice(0, 5).map(x => escape((x.text ?? '').trim())).join(', ');
  return { board, hint: 'More words', head: `“${escape(top)}” is closest in this list.`, copy: `<p>Across the whole table, the five nearest pieces to “${escape(centre)}” are <b>${all}</b>.</p><p>Tap another word to put it in the middle.</p>`, actions: '' };
};

const tray = (value, title, text, tone = '') => `<button type="button" class="sort-tray ${tone}" data-act="file" data-value="${value}" data-drop><b>${title}</b><span>${text}</span></button>`;
export const rows = {
  needs: ['words'],
  start: () => ({ at: 0, cut: 350, sorted: 0, miss: false, group: 'shop', centre: 'shop' }),
  act(s, act, value) {
    const { at, sorted } = s;
    if (act === 'stage' && path[value]) return Number(value) === at ? s : { ...s, at: Number(value) };
    if (at < 2 && act === 'set') return Number(value) === s.cut ? s : { ...s, cut: Number(value) };
    if (at === 2 && act === 'file' && sorted < cases.length && ['show', 'hide'].includes(value)) return (value === 'show') === cases[sorted][3] ? { ...s, sorted: sorted + 1, miss: false } : { ...s, miss: true };
    if (at === 3 && act === 'group' && groups[value]) return { ...s, group: value, centre: value };
    if (at === 3 && act === 'centre' && groups[s.group].includes(value)) return { ...s, centre: value };
    return s;
  },
  draw(s, { words }) {
    const { at, cut, sorted, miss } = s, job = { path, at, freeSteps: true, actions: '' };
    if (at === 3) return { ...job, ...explore(s, words) };
    const threshold = slider('cut', 'Lowest score that is shown', { min: 150, max: 400, step: 5, value: cut, words: (cut / 1000).toFixed(3) });
    if (at === 0) {
      const { extra, lost } = faults(words, 'mug', cut);
      const strip = (w) => `<p class="digits"><b>${w}</b>  ${words.first[words.words.indexOf(w)].map((x) => minus(x)).join('  ')}  …</p>`;
      return { ...job, hint: 'Qwen3 0.6B, recorded scores', head: lost.length ? 'The customer sees an empty page.' : extra.length ? 'The cup is there, with something to put in it.' : 'The cup, and nothing else.',
        board: look(results(words, 'mug', cut)) + threshold + more('Where does the score come from?', `${strip('mug')}${strip('cup')}<p>Every word has a row of numbers, 1,024 in Qwen3 0.6B. These are the first 12. The score compares two whole rows. The closer it is to 1, the more alike they are.</p>`),
        copy: `<p>A customer types “mug”, and the shop has none left. A cup would do. A bag of coffee wouldn’t.</p><p>The search shows everything with a high enough score. ${lost.length || extra.length ? 'Move the lowest score until the customer gets the cup alone.' : 'Now see whether this setting works for other customers.'}</p>` };
    }
    if (at === 1) {
      const all = Object.keys(searches), ok = all.filter((q) => fine(words, q, cut));
      return { ...job, hint: `${ok.length} of 3 searches right`, head: 'One setting for the whole shop',
        board: look(all.map((q) => results(words, q, cut)).join('')) + threshold,
        copy: `<p>Try to get all three right.</p><p>${cut <= 270 ? '“Happy” finds the sad card with 0.334, a higher score than the cup you want for “mug”.' : cut <= 315 ? 'For “cup”, coffee scores higher than the mug. Whatever shows the mug shows the coffee, too.' : cut <= 330 ? 'Coffee is gone, and so are the mug and the cup.' : 'The sad card is gone, and so are the mug and the cup.'}</p><p>A high score means that two words are used in similar sentences. It doesn’t say that a customer would take one for the other.</p>` };
    }
    const end = sorted === cases.length, now = cases[sorted], last = miss ? now : cases[sorted - 1];
    const said = last ? slip(`Search “${last[0]}”, found “${last[1]}”`, `<p class="${miss ? 'no' : 'yes'}">${miss ? '✗' : '✓'} ${miss === last[3] ? last[5] : last[4]}</p>`, 'answer') : '';
    const log = table(['Search', 'Found', 'Score', 'Helps?'], ...cases.slice(0, sorted).sort((x, y) => similarity(words, y[0], y[1]) - similarity(words, x[0], x[1])).map(([a, b, , ok]) => [`“${a}”`, `“${b}”`, similarity(words, a, b).toFixed(3), ok ? '<span class="yes">✓ yes</span>' : '<span class="no">✗ no</span>']));
    return { ...job, done: end, hint: end ? 'Sorted by score' : `Search ${sorted + 1} of ${cases.length}`, head: end ? 'No line through the scores separates yes from no.' : miss ? 'That didn’t help this customer.' : 'Would this customer take it?',
      board: (end ? '' : look(`<div data-carry data-key="case${sorted}" class="paper-sheet">${slip(`A customer searches for “${now[0]}”`, `<p class="draft">${now[2]}</p><p class="sub">Score ${similarity(words, now[0], now[1]).toFixed(3)}</p>`)}</div><div class="sort-trays">${tray('show', 'Show it', 'The customer can use it')}${tray('hide', 'Leave it out', 'It isn’t what they need', 'discard')}</div>`)) + said + (sorted ? log : ''),
      copy: end ? '<p>“Monday” and “Tuesday” have the highest score of all. People use them in the same way, but for a customer they are two different days.</p><p><b>The rows know how words are used.</b> What that is good for depends on the job. In step 4 you can look around in the table.</p>'
        : `<p>This time you decide. ${miss ? 'Read what the customer says and sort the card again.' : 'Drag the card to a tray, or press the tray.'}</p><p>The score is only a suggestion. Think of the person who typed the word.</p>` };
  },
  tell(s, { words }) {
    if (s.at === 3) return `Comparing with ${s.centre}.`;
    if (s.at === 2) return s.miss ? 'That didn’t help the customer.' : `${s.sorted} of ${cases.length} searches decided.`;
    return (s.at ? Object.keys(searches) : ['mug']).map((q) => `${q}: ${verdict(words, q, s.cut)}`).join(' ');
  },
};
