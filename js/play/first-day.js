// Four training signals in one overview. This model predicts a word from
// the last three. Later lessons replace the counts with a neural network.
import { escape } from '../html.js';
import { choice, count, go, look, more, quiet, slip } from '../kit.js';

const path = ['Pretraining', 'Fine-tuning', 'Human feedback', 'Practice', 'New order'];
const probes = ['Your order is', 'The shop is'];
const question = 'My order arrived broken. What should I do?';
const replies = ['Please send us a photo of the damage.', 'Please send your order number.'];
const examples = ['lamp', 'mug', 'teapot'].map(x => question.replace('order', x));
const words = s => s.toLowerCase().match(/[a-z']+|[?.!,]/g) || [];
const context = keys => keys.slice(-3).join(' ');
const winner = row => {
  let best = '', highest = 0;
  for (const [word, n] of row || []) if (n > highest) { best = word; highest = n; }
  return best;
};
function observe(table, prev, word) {
  const key = context(prev);
  if (!table.has(key)) table.set(key, new Map());
  const row = table.get(key);
  row.set(word, (row.get(word) || 0) + 1);
}
function predict(table, prompt) {
  const history = words(prompt), generated = [];
  for (let i = 0; i < 16; ++i) {
    const next = winner(table.get(context(history)));
    if (!next) break;
    generated.push(next);
    if (/[.?!]/.test(next)) break;
    history.push(next);
  }
  return generated.join(' ').replace(/ ([.?!,])/g, '$1').replace(/^./, c => c.toUpperCase());
}

// Replaying a frame is cheap. Cache two probe results per batch rather
// than retaining a separate copy of the word table for each frame.
const libraries = new WeakMap(), taught = new WeakMap();
const batch = 500;
function read(pages, n) {
  if (!libraries.has(pages)) libraries.set(pages, { table: new Map(), prev: [], frames: [{ n: 0, outputs: ['', ''], guesses: 0, hits: 0 }] });
  const lib = libraries.get(pages), { table, prev, frames } = lib;
  while (frames.at(-1).n < n) {
    const last = frames.at(-1);
    const end = Math.min(last.n + batch, pages.length);
    let { guesses, hits } = last;
    let check;
    for (let i = last.n; i < end; i++) {
      for (const word of words(pages[i])) {
        if (prev.length === 3) {
          const key = context(prev);
          const guess = winner(table.get(key));
          if (guess === word) hits++;
          if (!check && guess && /^[a-z]+$/.test(guess) && /[a-z]/.test(word) && key.split(' ').every(w => /^[a-z]+$/.test(w))) {
            check = { prefix: key, guess, word };
          }
          observe(table, prev, word);
          guesses++;
          prev.shift();
        }
        prev.push(word);
      }
    }
    frames.push({ n: end, outputs: probes.map(p => predict(table, p)), guesses, hits, check });
  }
  return frames[Math.ceil(n / batch)];
}

export function teachReply(pages, selected, shown) {
  if (!taught.has(pages)) taught.set(pages, new Map());
  const key = `${selected}-${shown}`, cache = taught.get(pages);
  if (cache.has(key)) return cache.get(key);
  read(pages, pages.length);
  const old = libraries.get(pages).table;
  // Share the original table. Only rows with targets in the reply change.
  const table = new Map(old);
  const copied = new Set();
  for (const example of examples.slice(0, shown)) {
    const prev = words(example);
    for (const word of words(replies[selected])) {
      const key = context(prev);
      if (!copied.has(key)) {
        table.set(key, new Map(old.get(key)));
        copied.add(key);
      }
      observe(table, prev, word);
      prev.push(word);
    }
  }
  const row = table.get(context(words(question)));
  const result = { text: predict(table, question).replace(/\bi\b/g, 'I'), please: row?.get('please') || 0, first: winner(row), before: winner(old.get(context(words(question)))), oldCount: old.get(context(words(question)))?.get(winner(old.get(context(words(question))))) || 0 };
  cache.set(key, result);
  return result;
}


// Two independent style choices on the same request. The preferred
// features get credit, and all four combinations compete for the reply.
const style = [
  ['I’m sorry it arrived broken. ', ''],
  [' We’ll check it the same day.', ''],
];
const variation = (response, a, b) => style[0][a] + response + style[1][b];
export function prefer(response, votes) {
  const options = [0, 1, 2, 3].map(i => {
    const flags = [i >> 1, i % 2];
    const score = votes.reduce((sum, vote, k) => sum + (flags[k] === vote ? 1 : -1), 0);
    return { flags, text: variation(response, ...flags), score, weight: Math.exp(score) };
  });
  const sum = options.reduce((n, o) => n + o.weight, 0);
  return options.map(o => ({ ...o, chance: o.weight / sum })).sort((a, b) => b.score - a.score);
}

const bills = [
  { item: 'mug', units: 1, price: 6, delivery: 3 },
  { item: 'bowls', units: 2, price: 4, delivery: 0 },
  { item: 'teapots', units: 3, price: 7, delivery: 5 },
];
const checks = [
  ['One item', b => b.price],
  ['Whole receipt', b => b.price * b.units + b.delivery],
  ['All items', b => b.price * b.units],
];
const refund = b => b.units * b.price;
const receiptName = b => `${b.units} ${b.item} × €${b.price} + €${b.delivery} delivery`;
export function practiceLog(ids, tried = ids.length * checks.length) {
  const scores = checks.map(() => 0), lines = [];
  for (const id of ids) {
    for (const [k, [title, apply]] of checks.entries()) {
      if (lines.length >= tried) break;
      const amount = apply(bills[id]), hit = amount === refund(bills[id]);
      lines.push({ title, amount, hit, id });
      scores[k] += Number(hit);
    }
  }
  const selected = scores.indexOf(Math.max(...scores));
  return { lines, scores, selected, total: checks[selected][1](bills[2]) };
}

export const route = {
  needs: ['pages', 'answers'],
  start: () => ({ at: 0, probe: null, n: 0, pick: null, seen: 0, running: false, votes: [], bills: [], tried: 0 }),
  act(s, name, value, _, { pages }) {
    if (name === 'read') return { ...this.start(), probe: Number(value), n: Math.min(batch, pages.length), running: pages.length > batch };
    if (name === 'pause' || name === 'resume') return { ...s, running: name === 'resume' };
    if (name === 'finish' || (name === 'tick' && s.running)) {
      const field = ['n', 'seen', '', 'tried'][s.at];
      if (!field) return s;
      const end = [pages.length, examples.length, 0, s.bills.length * checks.length][s.at];
      const next = name === 'finish' ? end : Math.min(end, s[field] + (s.at === 0 ? batch : 1));
      return { ...s, [field]: next, running: next < end };
    }
    if (name === 'ask' && s.n === pages.length) return { ...s, at: 1 };
    if (name === 'teach') return { ...s, pick: Number(value), seen: 1, running: true };
    if (name === 'compare' && s.seen === 3) return { ...s, at: 2 };
    if (name === 'prefer' && s.votes.length < 2) return { ...s, votes: [...s.votes, Number(value)] };
    if (name === 'practice' && s.votes.length === 2) return { ...s, at: 3 };
    if (name === 'bill' && !s.bills.includes(Number(value))) return { ...s, at: 3, bills: [...s.bills, Number(value)], tried: s.tried + 1, running: true };
    if (name === 'test' && s.bills.length && s.tried === s.bills.length * checks.length) return { ...s, at: 4 };
    if (name === 'settle') return { ...s, checked: true };
    if (name === 'retry') return { ...s, at: 3, checked: false };
    return s;
  },
  draw(s, { pages, answers }) {
    const state = { path, at: s.at, pulse: s.running ? [330, 1250, 0, 850][s.at] : 0 };
    if (s.at === 0) return { ...state, ...pretrain(s, pages) };
    const student = teachReply(pages, s.pick, s.seen);
    if (s.at === 1) return { ...state, ...demonstrate(s, student) };
    const options = prefer(student.text, s.votes);
    if (s.at === 2) return { ...state, ...feedback(s, student.text, options) };
    const log = practiceLog(s.bills, s.tried);
    return { ...state, ...(s.at === 3 ? practise(s, log) : checkOrder(s, options[0].text, log, answers)) };
  },
  tell(s, data) { const view = this.draw(s, data); return view.hint + '. ' + view.head; },
};


const playback = s => (s.running ? choice('pause', '', 'Pause') : go('resume', '', 'Resume')) + choice('finish', '', 'Finish this run');
const readingBar = (n, end) => `<div class="read-meter"><label for="read-pages">Library · ${count(n)} of ${count(end)} notes</label><progress id="read-pages" value="${n}" max="${end}"></progress></div>`;
function pretrain(s, pages) {
  const frame = read(pages, s.n);
  if (!s.n) return {
    hint: 'Start with an empty model', head: 'Which line will you test as it learns?',
    board: readingBar(0, pages.length) + slip('First page in the training data', `<p class="draft">${escape(pages[0])}</p>`) +
      look(slip('What the model can finish', '<p>No words yet. Its table is empty.</p>', 'answer')),
    copy: '<p>Pick a line to track. The model will read every note and count what comes after each group of three words. The next word on the page supplies the answer.</p>' +
      quiet('A small word model trains here in your browser. The notes are the same ones we used to train the neural network in lesson 21.'),
    actions: probes.map((p, i) => choice('read', i, p + '…')).join(''),
  };
  const full = s.n === pages.length, line = frame.outputs[s.probe];
  const check = frame.check;
  const preview = check ? `<p>${escape(check.prefix)} <mark>${escape(check.word)}</mark></p><p>The model guessed “${escape(check.guess)}”. The page says “${escape(check.word)}”.</p>` : '<p>Counting the first words…</p>';
  return {
    hint: full ? 'Base model' : s.running ? 'Learning from the next word' : 'Reading paused',
    head: full ? 'It can finish a line. Can it help a customer?' : `${count(frame.guesses)} next words checked`,
    board: readingBar(frame.n, pages.length) + quiet(`${count(frame.hits)} of ${count(frame.guesses)} guesses matched the word or punctuation that came next.`) + slip('A training example from this batch', preview) +
      look(slip('Your test line · most frequent continuation', `<p class="draft">${probes[s.probe]} <mark>${line ? escape(line[0].toLowerCase() + line.slice(1)) : '…'}</mark></p>`, 'answer')),
    copy: full ? `<p>The notes supplied ${count(frame.guesses)} targets, including punctuation. Nobody had to write a single helpful reply. Ask the model about a broken order.</p>`
      : 'Every time it sees the same three words, it counts the word that follows. A new batch of notes can change how it finishes your line.',
    actions: full ? go('ask', '', 'Ask about a broken order') : playback(s),
  };
}
function demonstrate(s, result) {
  const complete = s.seen === examples.length;
  const countLine = s.seen ? `<p class="sub">After “I do ?” · ${escape(result.before)} × ${result.oldCount} · please × ${result.please}</p>` : '';
  return {
    hint: 'Supervised fine-tuning', head: complete ? 'The first word flipped.' : s.seen ? 'Watch what follows the question.' : 'What would you teach it to ask for?',
    board: slip('Customer', `<p>${question}</p>`) +
      look(`<div class="side-by-side">${slip('Model · its answer now', `<p>${escape(result.text)}</p>`, 'answer')}${slip('Colleague · ' + (s.seen ? s.seen + ' of 3 examples' : 'training examples'), s.seen ? `<p>${examples[s.seen - 1]}</p><p><b>${replies[s.pick]}</b></p>` : '<p>Three customers report a broken lamp, mug or teapot. Give the same advice to all three.</p>')}</div>${countLine}`),
    copy: complete ? '“Please” now wins after those last three pieces. We trained on answers about a lamp, a mug and a teapot. It uses the same opening on the order it hasn’t seen.' :
      s.seen ? 'For each example the question stays in front of the model. Only the words of the colleague’s answer add to the counts. In a tie, the older word wins.' :
        'It carries on with a name from the library. You’re the experienced colleague. Choose a reply for three similar questions and the model will learn from your words.',
    actions: complete ? go('compare', '', 'Compare two drafts') : s.seen ? playback(s) : replies.map((a, i) => choice('teach', i, a)).join(''),
  };
}
function feedback(s, answer, options) {
  const complete = s.votes.length === 2;
  const texts = s.votes.length ? [0,1].map(i => variation(answer, s.votes[0], i)) : [0,1].map(i => variation(answer, i, 1));
  if (!complete) return {
    hint: `Human feedback · pair ${s.votes.length + 1} of 2`, head: 'Which draft would you send?',
    board: slip('Customer', `<p>${question}</p>`) + look(`<div class="rating-pair">${texts.map((text, i) => `<button type="button" class="choice" data-act="prefer" data-value="${i}"><span>Draft ${'AB'[i]}</span>${escape(text)}</button>`).join('')}</div>`),
    copy: s.votes.length ? 'Both drafts follow your first preference. A check on the same day is possible here. Do you want to promise it in the reply?' : 'The model can already ask for what you need. Pick the version you prefer. This time the training signal is a comparison between drafts.',
    actions: '',
  };
  return {
    hint: 'Training from preferences', head: 'Your two comparisons changed the odds.',
    board: look(slip('Most likely of four versions', `<p>${escape(options[0].text)}</p>`, 'answer') +
      `<div class="vote-table">${options.map(o => `<div><span>${o.flags[0] ? 'Direct' : 'Apology'} · ${o.flags[1] ? 'short' : 'with a promise'}</span><b>25% → ${(o.chance * 100).toFixed(1)}%</b></div>`).join('')}</div>`),
    copy: '<p>A simple judge rewards each feature you preferred. Replies with higher scores become more likely. A real judge learns from many more comparisons.</p>' +
      quiet('We use four possible wordings here. In lesson 26 you can test how a judge gets your preferences wrong.'),
    actions: go('practice', '', 'Give it a refund to practise'),
  };
}


function practise(s, log) {
  const next = bills.slice(0, 2).map((b, id) => s.bills.includes(id) ? '' : choice('bill', id, receiptName(b))).join('');
  const pending = s.tried < s.bills.length * checks.length;
  const receipts = bills.slice(0,2).map((b,id) => {
    const attempts = log.lines.filter(line => line.id === id);
    if (!attempts.length) return '';
    return slip(receiptName(b), `<div class="vote-table">${attempts.map(row => `<div><span>${row.title} · €${row.amount}</span><b class="${row.hit ? 'yes' : 'no'}">${row.hit ? '✓ +1' : '✗ 0'}</b></div>`).join('')}</div>`);
  }).join('');
  const ties = log.scores.filter(n => n === Math.max(...log.scores)).length;
  return {
    hint: 'Reinforcement learning · a checkable answer',
    head: !s.tried ? 'Which receipt should it practise on?' : pending ? 'The till checks only the total.' : ties > 1 ? 'Two methods earned the same reward.' : 'One method worked on both receipts.',
    board: !s.tried ? slip('Shop policy', '<p class="draft">Refund every broken item. Keep the delivery fee.</p>') + slip('Automatic check', '<p>Every item is broken. The till knows the exact refund on each receipt.</p>') :
      look(receipts + `<p class="sub">Total reward · ${checks.map(([name], i) => `${name} ${log.scores[i]}`).join(' · ')}</p>`),
    copy: !s.tried ? 'Give the model a practice case. It will try three ways to calculate a refund. Each time it gets the amount right, that method earns one point.' :
      pending ? 'No colleague is grading the reply. The program can compare the amount with the refund on file.' :
        ties > 1 ? 'Test the leading method on a new order or add another practice case. If two methods tie, the first one tried goes to the test.' : 'The till never explained how to add up the items. It rewarded the right total. Try the highest scoring method on a new customer.',
    actions: pending ? playback(s) : next + (s.bills.length ? go('test', '', 'Test on a new order') : ''),
  };
}

function checkOrder(s, response, log, answers) {
  const b = bills[2], expected = refund(b), ok = log.total === expected;
  const quote = m => escape(answers[m].questions[question].text.trim().replaceAll('**', '').split(/\s+/).slice(0, 20).join(' ')) + '…';
  const after = `<p>${escape(response)} Your refund will be <mark>€${log.total}</mark>.</p>`;
  const check = s.checked ? `<p class="${ok ? 'yes' : 'no'}">The till expects €${expected}. ${ok ? 'The refund matches.' : log.total < expected ? 'The customer loses €' + (expected - log.total) + '.' : 'You returned the delivery fee too.'}</p>` : '';
  return {
    hint: 'Test on an order held out of training',
    head: !s.checked ? 'Is the refund right?' : ok ? 'Your training carried over.' : 'One good result hid a bad rule.',
    board: slip('New customer · ' + receiptName(b), '<p>All three teapots arrived broken. What should I do?</p>') +
      look(slip('Your model’s draft', after + check, 'answer')) +
      (ok && s.checked ? more('Compare two real Qwen3 recordings', `<p>${question}</p><p><b>Base model</b> · ${quote('base')}</p><p><b>Chat model</b> · ${quote('chat')}</p>`) : ''),
    copy: !s.checked ? 'The model used “' + checks[log.selected][0] + '”. All three are broken. Delivery is never refunded. Check its draft before the customer sees it.' :
      ok ? '<p>The library supplied the words. Your examples taught the request, your ratings shaped the wording, and the till scored the calculation.</p>' + quiet('We combined three small models here. In an LLM these training signals update weights in one network.') :
        '“' + checks[log.selected][0] + '” passed the first receipt by coincidence. Give it a case where that method and “All items” disagree.',
    actions: !s.checked ? go('settle', '', 'Check with the till') : !ok ? go('retry', '', 'Return to practice') : '',
    done: s.checked && ok,
  };
}
