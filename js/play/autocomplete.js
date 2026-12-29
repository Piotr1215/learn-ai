// File one observed pair, then run the same counting algorithm on all
// the notes. Every displayed suggestion comes from a row in that table.
import { escape } from '../html.js';
import { words } from '../lab.js';
import { choice, field, go, look, quiet, slip } from '../kit.js';

const path = ['Training notes', 'Count pairs', 'Test suggestions', 'Retrain', 'A new word'];
const orders = ['Your order is ready.', 'My order is ready.', 'The order is ready.'];
const samples = ['The shop is closed.', 'The kettle is boiling.', 'The cat is hungry.'];
const decode = own => {
  const tokens = words(own), at = tokens.indexOf('is');
  if (at < 1 || !tokens[at + 1] || ![tokens[at - 1], tokens[at + 1]].every(t => /^\p{L}[\p{L}’']*$/u.test(t)) ||
    ['is','order','parcel'].includes(tokens[at - 1]) || ['is','ready'].includes(tokens[at + 1]) ||
    tokens.lastIndexOf('is') !== at || at < 2) return null;
  return { prompt: tokens.slice(0, at + 1), answer: tokens[at + 1], subject: tokens[at - 1] };
};

export function trainSheet(notes, length) {
  const sheet = new Map();
  for (const note of notes) {
    const tokens = words(note);
    for (let k = length; k < tokens.length; k++) {
      const key = tokens.slice(k - length, k).join(' ');
      if (!sheet.has(key)) sheet.set(key, new Map());
      const row = sheet.get(key);
      row.set(tokens[k], 1 + (row.get(tokens[k]) || 0));
    }
  }
  return sheet;
}
const totals = row => row ? [...row].map(([name,n]) => `<span>${escape(name)} <b>${n}</b></span>`).join('') : 'No row in the table';
export function suggest(sheet, prompt, width) {
  const key = prompt.slice(-width).join(' ');
  const row = sheet.get(key);
  const best = row && [...row].sort((a,b) => b[1] - a[1])[0][0];
  return { key, row, best };
}

const stock = s => [...orders, ...Array(s.times).fill(s.own), ...(s.extra ? [s.extra] : [])];
function suggestion(sheet, prompt, width, target, name) {
  const { key, row, best } = suggest(sheet, prompt, width);
  const first = escape(prompt.slice(0,-width).join(' '));
  const tag = !best ? 'No suggestion' : best === target ? '✓ Matches the note' : '✗ Wrong ending';
  return slip(name, `<p class="draft"><span class="faint">${first}</span> <b>${escape(key)}</b> <mark>${escape(best ?? '…')}</mark></p><div class="tallies">${totals(row)}</div><p class="${best === target ? 'yes' : 'no'}">${tag}</p>`);
}
const newExamples = ['An order is ready.', 'Their parcel is ready.', 'A parcel arrives today.'];
const test = ['your', 'order', 'is'], fresh = ['your', 'parcel', 'is'];

export const counting = {
  start: () => ({ at: 0, own: samples[0], filed: '', times: 1, width: 1, extra: '' }),
  act(s, name, value) {
    if (name === 'type') return { ...this.start(), own: value };
    if (name === 'note') return { ...this.start(), own: samples[Number(value)] };
    if (name === 'use' && decode(s.own)) return { ...s, at: 1 };
    if (name === 'place') return { ...s, filed: value };
    if (name === 'train' && s.filed === 'is') return { ...s, at: 2 };
    if (name === 'repeat') return { ...s, at: 3, times: 5 };
    if (name === 'long') return { ...s, at: 3, width: 2 };
    if (name === 'test' && s.width === 2) return { ...s, at: 4 };
    if (name === 'add') return { ...s, extra: newExamples[Number(value)] };
    return s;
  },
  draw(s) {
    const { at, own, filed, width, times, extra } = s;
    const job = { at, path };
    const plan = decode(own);
    if (!at) return {
      ...job, hint: 'Build autocomplete for the shop', head: 'What else should it be able to finish?',
      board: slip('Three pickup notes', orders.map(o => `<p>${o}</p>`).join('')) +
        look(field('type', 'Another training note', own) + (plan ? `<p class="sub">We’ll test “${escape(plan.prompt.join(' '))} …” against “Your order is …”.</p>` : '<p class="no">Try “The cat is hungry.” Use a different subject from order or parcel, and an ending other than ready.</p>')),
      copy: 'All three notes teach it to suggest “ready” after “is”. Pick a fourth note or write one. You need the right ending for both kinds of message.',
      actions: samples.map((x, i) => choice('note', i, x, { on: own === x })).join('') + (plan ? go('use', '', 'Use these four notes') : ''),
    };
    const { prompt, answer, subject } = plan;
    if (at === 1) {
      const tray = (key, value) => `<button type="button" class="sort-tray" data-act="place" data-value="${key}" data-drop aria-pressed="${filed === key}"><b>After “${escape(value)}”</b><span>${filed === key ? escape(answer) + ' × 1' : 'Empty row'}</span></button>`;
      return {
        ...job, hint: 'Training a bigram model', head: filed === 'is' ? 'One observation, one count.' : 'Which row gets the next word?',
        board: slip('On your note', `<p class="draft">${escape(prompt.join(' '))} <mark>${escape(answer)}</mark></p>`) +
          look(`<div class="word-tile" data-carry>⠿ ${escape(answer)}</div><div class="sort-trays">${tray('subject', subject)}${tray('is', 'is')}</div>`),
        copy: filed === 'is' ? 'The model looks at one word and counts the next. Run that same rule over every pair in all four notes. Then the notes get covered and the table must finish two messages on its own.' :
          `<p>Drag the highlighted word to the row for the word immediately before it, or tap a row. That’s how you count a pair.</p>${filed ? `<p class="no">That records “${escape(subject)} ${escape(answer)}”. Which word did you skip?</p>` : ''}`,
        actions: filed === 'is' ? go('train', '', 'Count all pairs and cover the notes') : '',
      };
    }
    const sheet = trainSheet(stock(s), width);
    if (at === 4) {
      const prediction = suggest(sheet, fresh, width);
      const done = prediction.best === 'ready';
      return {
        ...job, hint: 'New customer wording', head: done ? 'Your new example filled the missing row.' : '“Parcel” means the same thing here.',
        board: look(suggestion(sheet, fresh, width, 'ready', 'One last pickup notice')) +
          (extra ? slip('Extra training note', `<p>${escape(extra)}</p>`) : slip('Related row already in the table', `<p>order is → ${totals(sheet.get('order is'))}</p>`)),
        copy: done ? '“Your parcel is” was never in the notes. “Their parcel is” was. The model recognises the last two words. It still has no way to know that parcel and order mean much the same thing.' :
          (extra ? 'That note didn’t add a row for “parcel is”. Replace it with another one and retrain.' : 'A longer memory helped with the first two notices. Now a customer says “parcel”. Which single training note will teach the missing prediction?'),
        actions: done ? '' : newExamples.map((x,i) => choice('add', i, x, {on: x === extra})).join(''), done,
      };
    }
    const past = times > 1;
    return {
      ...job, hint: `${stock(s).length} training notes · ${sheet.size} rows`,
      head: width === 2 ? 'Now each ending has its own row.' : past ? 'You fixed one and broke the other.' : 'Why did both get “ready”?',
      board: look(suggestion(sheet, test, width, 'ready', 'Pickup notice') + suggestion(sheet, prompt, width, answer, 'Your other note')),
      copy: width === 2 ? '“Order is” and “' + escape(subject) + ' is” have different counts now. Check whether the table can still help if a customer uses a different word for order.' :
        past ? `<p>After “is”, “${escape(answer)}” now leads five to three. Every sentence ending in “is” uses that same row. Which word could tell the two cases apart?</p>` :
          'The model sees only the bold word. It takes the most frequent ending in that row. Can you repair your note while keeping “ready” for pickups?',
      actions: width === 2 ? go('test', '', 'Try another pickup notice') :
        (past ? '' : choice('repeat', '', 'Train on five copies of my note')) + choice('long', '', 'Count after two words instead'),
    };
  },
  tell(s) { const view = this.draw(s); return view.hint + '. ' + view.head; },
};
