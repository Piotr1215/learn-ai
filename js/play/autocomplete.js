// Lesson 14. The learner files one pair, the same counting then runs on all the notes. Every suggestion comes from a row in that table.
import { escape } from '../html.js';
import { words } from '../lab.js';
import { handOver } from './hand-over.js';
import { bars, field, look, slider, slip, table } from '../kit.js';

const path = ['Count a pair', 'Change the copies', 'Look at more words', 'New messages'];
const orders = ['Your order is ready.', 'My order is ready.', 'The order is ready.'];
const first = 'The cat is hungry.';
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
const test = ['your', 'order', 'is'];
export const customers = [['her', 'order', 'is'], ['your', 'parcel', 'is']];
const most = 6;
// What the helper says for both messages after a number of copies of the learner's note.
export const outcome = (own, times, width) => {
  const { prompt, answer } = decode(own), sheet = trainSheet(stock({ own, times }), width);
  return [[test, 'ready'], [prompt, answer]].map(([line, target]) => { const { best } = suggest(sheet, line, width); return { best, right: best === target }; });
};
const verdict = ({ best, right }) => `<span class="${right ? 'yes' : 'no'}">${right ? '✓' : '✗'} ${escape(best ?? 'nothing')}</span>`;
const copies = n => `${n} ${n === 1 ? 'copy' : 'copies'}`;
const span = n => ['', 'one word', 'two words', 'three words'][n];

// The words that the helper may look at. Pressing one of them moves the start of its view there.
const view = (prompt, width) => `<span class="lookback">${prompt.map((word, i) => {
  const back = prompt.length - i;
  return back > 3 ? `<span class="faint">${escape(word)}</span>` : `<button type="button" data-act="width" data-value="${back}" data-stay aria-pressed="${back <= width}" aria-label="Look back to ${escape(word)}, ${span(back)}">${escape(word)}</button>`;
}).join(' ')}</span>`;
function suggestion(sheet, prompt, width, target, name) {
  const { row, best } = suggest(sheet, prompt, width);
  return slip(name, `<p class="draft still">${view(prompt, width)} <mark>${escape(best ?? '…')}</mark></p><p class="${best === target ? 'yes' : 'no'}">${best === target ? '✓' : '✗'} ${row ? `After “${escape(prompt.slice(-width).join(' '))}”: ${[...row].map(([w, n]) => `${escape(w)} × ${n}`).join(', ')}` : `No row for “${escape(prompt.slice(-width).join(' '))}”`}</p>`);
}

export const counting = {
  start: () => ({ at: 0, own: first, filed: '', times: 1, tried: [1], width: 1, extra: '' }),
  act(s, name, value) {
    const { at } = s;
    if (name === 'type' && at === 0) return { ...this.start(), own: value };
    if (name === 'place' && at === 0 && decode(s.own)) return { ...s, filed: value, at: value === 'is' ? 1 : 0 };
    if (name === 'set' && (at === 1 || at === 2)) { const times = Number(value); return { ...s, times, tried: [...new Set([...s.tried, times])].sort((a, b) => a - b) }; }
    if (name === 'width' && ['1', '2', '3'].includes(String(value)) && (at > 1 || (at === 1 && s.tried.length > 1))) return { ...s, width: Number(value), at: at === 1 && Number(value) > 1 ? 2 : at };
    if (name === 'test' && at === 2 && s.width > 1) return { ...s, at: 3 };
    if (name === 'extra' && at === 3) return { ...s, extra: value };
    return s;
  },
  draw(s) {
    const { at, own, filed, width, times, tried, extra } = s, job = { at, path }, plan = decode(own);
    if (at === 0) {
      const tray = (key, word) => `<button type="button" class="sort-tray" data-act="place" data-value="${key}" data-drop aria-pressed="${filed === key}"><b>After “${escape(word)}”</b><span>${filed === key ? `${escape(plan.answer)} × 1` : 'Empty row'}</span></button>`;
      return { ...job, hint: 'Autocomplete for your messages · counted live', head: !plan ? 'The helper needs another kind of note.' : filed ? `That would record “${escape(plan.subject)} ${escape(plan.answer)}”.` : `Where does “${escape(plan.answer)}” belong?`,
        board: field('type', 'Your training note', own) + (plan ? look(`<div class="word-tile" data-carry>⠿ ${escape(plan.answer)}</div><div class="sort-trays">${tray('subject', plan.subject)}${tray('is', 'is')}</div>`) : '<p class="no">Write a sentence such as “The cat is hungry.” Use a subject other than order or parcel, and an ending other than ready.</p>')
          + slip('The helper reads these, too', `<p>${orders.join('<br>')}</p>`),
        copy: `<p>The helper learns one thing: which word came right after which. Drag the last word of your note to the row of the word just before it, or press the row.</p>${plan && filed ? `<p class="no">You skipped a word. Which one stands right before “${escape(plan.answer)}”?</p>` : '<p>The other notes are counted the same way, without you.</p>'}`, actions: '' };
    }
    const sheet = trainSheet(stock(s), width), { prompt, answer } = plan;
    const stack = slider('times', 'How often the helper reads your note', { min: 1, max: most, step: 1, value: times, words: times });
    if (at === 1) {
      const row = [...sheet.get('is')], now = outcome(own, times, 1), again = tried.length > 1;
      return { ...job, hint: `Three pickup notes and ${copies(times)} of yours, all counted`,
        head: !again ? 'Why did both get “ready”?' : now[0].right ? 'The pickup message works. Yours doesn’t.' : 'You fixed one and broke the other.',
        board: stack + look(slip('The one row for both messages · after “is”', bars(row.map(([name, n]) => ({ name, share: n, words: `× ${n}`, tone: name === suggest(sheet, test, 1).best ? 'picked' : '' })), { max: most })) +
          table(['Copies of your note', 'Your order is …', `${escape(prompt.join(' ').replace(/^./, c => c.toUpperCase()))} …`], ...tried.map(n => [`${n}${n === times ? ', now' : ''}`, ...outcome(own, n, 1).map(verdict)]))) +
          (again ? `<p class="draft still">It looks at: ${view(test, 1)}</p>` : ''),
        copy: !again ? '<p>The helper sees only the word “is”. It takes the most frequent ending in that row, and three notes said “ready”.</p><p>Let it read your note more often. Can you get both messages right?</p>'
          : `<p>${times === 3 ? 'At three each, the word that came first wins. ' : ''}Both messages end in “is”, so they read the same row and always get the same word. No number of copies can change that.</p><p>Which word tells the two messages apart? Press it to let the helper look back that far.</p>`, actions: '' };
    }
    if (at === 2) return { ...job, hint: `${copies(times)} of your note · ${sheet.size} rows`,
      head: width > 1 ? 'Now each message has its own row.' : 'With one word they share a row again.',
      board: stack + look(suggestion(sheet, test, width, 'ready', 'Pickup message') + suggestion(sheet, prompt, width, answer, 'Your message')) + (width > 1 ? handOver('Two new messages', 'test', 'Drop them here or tap to test', 'The helper') : ''),
      copy: width > 1 ? `<p>“${width === 2 ? 'Order' : 'Your order'} is” and “${escape(prompt.slice(-width).join(' '))}” have counts of their own, so the copies don’t get in the way. Move the slider and check.</p><p>Two words work, and so do three. Press the words to compare. Then drag two new messages to the helper.</p>`
        : '<p>Press a word further back.</p>', actions: '' };
    const right = customers.map(line => suggest(sheet, line, width).best === 'ready'), done = width > 1 && right.every(Boolean);
    const usual = suggest(sheet, prompt, 1).best, mine = `“${escape(prompt.join(' ').replace(/^./, c => c.toUpperCase()))}”`;
    return { ...job, done, hint: `Two messages that no note contained · ${sheet.size} rows`,
      head: done ? 'Both new messages get the right word.' : width === 1 ? right[0] ? 'These two work, but yours is wrong again.' : 'With one word your first problem is back.' : right[0] ? '“Parcel” is still a problem.' : right[1] ? '“Her order is” has no row.' : 'Both messages lack a good row.',
      board: field('extra', 'One more training note', extra) + look(customers.map((line, i) => suggestion(sheet, line, width, 'ready', ['You write to somebody who picks up for a friend', 'You write to somebody who expects a parcel'][i])).join('')),
      copy: done ? `<p>The helper found rows for both, because the last ${span(width)} were in its notes.</p><p>But the parcel needed a note of its own. <b>Counting can’t tell that an order and a parcel are nearly the same thing.</b></p>`
        : width === 1 ? `<p>It writes “${escape(usual)}” after every “is” again${right[0] ? `, so ${mine} gets it, too` : ''}. Press a word further back.</p>`
          : width === 3 ? '<p>The notes say “your order is”, but not “her order is”. With three words that’s an empty row. The more words it looks at, the more notes it needs.</p><p>Press other words to change how far it looks, or write a note.</p>'
            : '<p>“Order is” helps with a message it has never seen. For the parcel it needs one more note. Write one about a parcel that is ready.</p><p>The helper counts again while you type.</p>', actions: '' };
  },
  tell(s) { const v = this.draw(s); return v.hint + '. ' + v.head; },
};
