// Lesson 11. The learner sorts mail that was held back, and two copies of Pip answer the same pairs. One of them gets the key, and works a first shift.
import { shift, training, unseen } from '../data.js';
import { escape } from '../html.js';
import { look, slip } from '../kit.js';
import { score, train } from '../math.js';

const path = ['Sort new mail', 'Choose a copy', 'First shift'];
export const trained = train([0, 0, 0, 0], training, 'onCall', 1, 100);
// Copy B knows the eight pairs by heart. To anything else he answers like the practised pair that shares most words with it.
const wordsOf = (pair) => new Set(`${pair.a[1]} ${pair.b[1]} ${pair.a[0]} ${pair.b[0]}`.toLowerCase().match(/[a-z’]+/g));
export const recall = (pair) => {
  const asked = wordsOf(pair);
  const alike = (other) => { const known = wordsOf(other); const both = [...asked].filter((w) => known.has(w)).length; return both / (asked.size + known.size - both); };
  return training.reduce((best, other) => (alike(other) > alike(best) ? other : best));
};
export const rules = { a: (pair) => score(trained, pair.clues) >= 0.5, b: (pair) => recall(pair).onCall };
export const rightOf = (who, pairs) => pairs.filter((p) => rules[who](p) === p.onCall).length;
export const mistakes = (who, pairs) => pairs.flatMap((p, i) => (rules[who](p) === p.onCall ? [] : [i]));

export const sample = [unseen[5], unseen[4], unseen[8], unseen[7]];
const nameOf = (who) => `Copy ${who.toUpperCase()}`;
const problems = (same) => (same ? 'One problem' : 'Two problems');
const mark = (ok) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'}</span>`;
const letters = (pair) => `<div class="pair">${[pair.a, pair.b].map(([who, text]) => slip(who, `<p>${escape(text)}</p>`)).join('')}</div>`;
const ticks = (pairs, who) => `<div class="ticks">${pairs.map((p) => { const ok = rules[who](p) === p.onCall; return `<i class="${ok ? 'good' : 'bad'}">${ok ? '✓' : '✗'}</i>`; }).join('')}<b>${rightOf(who, pairs)} of ${pairs.length}</b></div>`;
const sheet = (name, pairs) => `<h3>${name}</h3><div class="marks"><span>A</span>${ticks(pairs, 'a')}<span>B</span>${ticks(pairs, 'b')}</div>`;
const byHeart = (pair) => `“${escape(recall(pair).a[1].replace(/\.$/, ''))}”`;
const verdict = (pair, filed) => slip(`Repair team · ${problems(pair.onCall)}`, `<p>${escape(pair.why)}</p><p>You ${mark((filed === 'same') === pair.onCall)} · Copy A ${mark(rules.a(pair) === pair.onCall)} · Copy B ${mark(rules.b(pair) === pair.onCall)}</p>`, 'answer');
const tray = (act, value, title, text, tone = '') => `<button type="button" class="sort-tray ${tone}" data-act="${act}" data-value="${value}" data-drop><b>${title}</b><span>${text}</span></button>`;

export const exam = {
  start: () => ({ at: 0, filed: [], hired: null, checked: null }),
  act(state, name, value) {
    const { at, filed } = state;
    if (at === 0 && name === 'file' && ['same', 'different'].includes(value)) { const next = [...filed, value]; return { ...state, filed: next, at: next.length === sample.length ? 1 : 0 }; }
    if (at === 1 && name === 'hire' && rules[value]) return { ...state, at: 2, hired: value, checked: null };
    if (at === 2 && name === 'check' && state.checked === null && shift[value]) return { ...state, checked: Number(value) };
    return state;
  },
  draw({ at, filed, hired, checked }) {
    const job = { path, at, actions: '' };
    if (at === 0) {
      const n = filed.length, pair = sample[n], last = sample[n - 1];
      const [a, b] = last ? ['a', 'b'].map((key) => rules[key](last) === last.onCall) : [];
      const how = !last ? '' : a && b ? 'Both copies got it right, so this pair doesn’t separate them.'
        : `Copy B has never seen this mail. He answered as he did for ${byHeart(last)}, the practised message that shares the most words.${b ? ' This time that happened to be right, and copy A was wrong. One pair isn’t enough to judge anybody.' : ''}`;
      return { ...job, hint: `Held-back mail · pair ${n + 1} of ${sample.length}`, head: n ? 'And this pair?' : 'One problem, or two?',
        board: look(`<div data-carry data-key="pair${n}" class="paper-sheet">${letters(pair)}</div><div class="sort-trays">${tray('file', 'same', 'One problem', 'One repair settles both')}${tray('file', 'different', 'Two problems', 'Each needs its own')}</div>`) + (last ? verdict(last, filed.at(-1)) : sheet('The eight pairs they practised', training)),
        copy: n ? `<p>${how}</p><p>Sort the next one.</p>` : '<p>You trained two copies of Pip on the same eight pairs, and both get all eight right. Which one can you trust with the inbox?</p><p>You kept some mail back that neither has seen. Drag the pair to a tray, or press the tray. Then you see what the copies said.</p>' };
    }
    if (at === 1) return { ...job, hint: 'All eleven held-back pairs', head: 'Who gets the key to the inbox?',
      board: verdict(sample.at(-1), filed.at(-1)) + look(sheet('Practised', training) + sheet('Held back', unseen)) + `<div class="word-tile" data-carry>⚿ Key to the inbox</div><div class="sort-trays">${tray('hire', 'a', 'Copy A', 'Learned how much each clue counts')}${tray('hire', 'b', 'Copy B', 'Remembers the eight pairs')}</div>`,
      copy: `<p>${rules.b(sample.at(-1)) === sample.at(-1).onCall ? '' : `Copy B answered this last pair as he did for ${byHeart(sample.at(-1))}. `}On practised mail you can’t tell the copies apart. On mail that was held back you can.</p><p>Drag the key to the copy that you’d trust tomorrow, when other customers write.</p>` };
    const known = checked !== null, other = hired === 'a' ? 'b' : 'a';
    const line = (key, p) => { const same = rules[key](p), ok = same === p.onCall; return `<p${known ? ` class="${ok ? 'yes' : 'no'}"` : ''}>${key.toUpperCase()}: ${problems(same)}${key === 'a' ? `, ${score(trained, p.clues).toFixed(2)}` : ''}${known ? (ok ? ' ✓' : ' ✗') : ''}</p>`; };
    const words = (p, i) => `<b>${p.name}${i === checked ? ' · read by you' : ''}</b><span>${escape(p.a[1])}<br>${escape(p.b[1])}</span>${line(hired, p)}${known ? line(other, p) : ''}`;
    const board = (known ? '' : '<div class="word-tile" data-carry>✎ I’ll read this one</div>') + look(`<div class="sort-trays shift">${shift.map((p, i) => (known ? `<div class="sort-tray">${words(p, i)}</div>` : `<button type="button" class="sort-tray" data-act="check" data-value="${i}" data-drop>${words(p, i).replaceAll('<p>', '<span>').replaceAll('</p>', '</span>')}</button>`)).join('')}</div>`);
    if (!known) return { ...job, board, hint: `First shift of ${nameOf(hired)}`, head: 'You have time to read one pair yourself.', copy: `<p>Four new pairs came in, and ${nameOf(hired)} has sorted them. You can check one before the work goes out.</p><p>${hired === 'a' ? 'The number is his score. Above 0.5 means one problem, and near 0.5 he’s unsure.' : 'He gives an answer, but he can’t say how sure he is.'} Drag the pencil to the pair you want to read.</p>` };
    const wrong = mistakes(hired, shift), caught = wrong.includes(checked), left = wrong.filter((i) => i !== checked).length, [mine, others] = [rightOf(hired, shift), rightOf(other, shift)];
    return { ...job, board, done: true, hint: `Copy A ${rightOf('a', shift)} of ${shift.length} right, copy B ${rightOf('b', shift)} of ${shift.length}`, head: caught ? (left ? 'You caught one mistake. Another one went out.' : 'You caught the mistake.') : 'That one was fine. A mistake went out.',
      copy: `<p>These are invented, labelled cases. After your choice, the exercise reveals all four outcomes so you can see what went unchecked.</p><p>${wrong.map((i) => `${shift[i].name}: ${escape(shift[i].why)}`).join(' ')}</p><p>${nameOf(hired)} got ${mine} right, ${nameOf(other)} would have got ${others}. ${mine > others ? 'The held-back mail had told you what to expect.' : 'The held-back mail had warned you.'} ${hired === 'a' ? 'His mistake had the score closest to 0.5, a good place to look first.' : ''}</p><p><b>Both knew all the practice answers.</b> Only new mail showed the difference.</p>` };
  },
  tell(state) { const v = this.draw(state); return `${v.hint}. ${v.head}`; },
};
