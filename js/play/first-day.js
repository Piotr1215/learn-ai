// Four training signals in one overview. This model predicts a word from
// the last three. Later lessons replace the counts with a neural network.
import { controls, handOver } from './hand-over.js';
import { escape } from '../html.js';
import { choice, count, field, go, look, more, quiet, slip } from '../kit.js';

const path = ['Pretraining', 'Fine-tuning', 'Human feedback', 'Practice', 'New customer'];
const usual = 'What should I do?';
// One case goes through all the stages. The last customer is new.
const story = { bought: 2, broken: 1, price: 8, delivery: 4 };
const fresh = { bought: 3, broken: 2, price: 7, delivery: 5 };
const damage = 'One of my two mugs arrived broken.';
const question = damage + ' ' + usual;
const examples = ['lamp', 'teapot', 'plate'].map(x => `My ${x} arrived broken. ${usual}`);
const arrival = ask => ('Two of my three bowls arrived broken. ' + ask).trim();
const recorded = 'My order arrived broken. What should I do?';
const libraryWords = s => s.toLowerCase().match(/[a-z']+|[?.!,]/g) || [];
const words = s => s.toLowerCase().replaceAll('’', "'").match(/[\p{L}\p{M}\p{N}']+|[?.!,]/gu) || [];
const skippedChars = s => [...new Set(s.match(/[^\p{L}\p{M}\p{N}'’?.!,\s]/gu) || [])];
const skipped = s => {
  const chars = skippedChars(s);
  return chars.length ? `<p class="no counter-warning">This small word counter skips ${chars.map(c => `“${escape(c)}”`).join(', ')}.</p>` : '';
};
// The learner may also write numbers and other alphabets. Without an end mark the reply gets a full stop.
const wordsOf = reply => { const list = reply.toLowerCase().replaceAll('’', "'").match(/[\p{L}\p{M}\p{N}']+|[?.!,]/gu) || []; return !list.some(w => /[^?.!,]/.test(w)) ? [] : /[?.!]/.test(list.at(-1)) ? list : [...list, '.']; };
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
  return sentence(generated);
}

// Replaying a frame is cheap. After each batch the model continues both sentences of the customer.
const libraries = new WeakMap(), taught = new WeakMap();
const batch = 500;
function read(pages, n) {
  if (!libraries.has(pages)) libraries.set(pages, { table: new Map(), prev: [], frames: [{ n: 0, guesses: 0, hits: 0 }] });
  const { table, prev, frames } = libraries.get(pages);
  while (frames.at(-1).n < n) {
    const last = frames.at(-1), end = Math.min(last.n + batch, pages.length);
    let { guesses, hits } = last;
    for (let i = last.n; i < end; i++) {
      for (const word of libraryWords(pages[i])) {
        if (prev.length === 3) {
          if (winner(table.get(context(prev))) === word) hits++;
          observe(table, prev, word);
          guesses++;
          prev.shift();
        }
        prev.push(word);
      }
    }
    // Show a short note from this batch that has to do with the case.
    const short = pages.slice(last.n, end).filter(x => x.length < 110);
    const note = [/arrived broken/i, /\b(broken|damaged|refund)\b/i, /./].map(rule => short.find(x => rule.test(x))).find(Boolean) ?? '';
    frames.push({ n: end, says: [damage, question].map(x => predict(table, x)), guesses, hits, note });
  }
  return frames[Math.ceil(n / batch)];
}
// The finished table. It is read once and never changed afterwards.
const library = pages => { read(pages, pages.length); return libraries.get(pages).table; };

// The library's table with the counts of a few examples on top. Only rows that an example touches are copied.
function studied(pages, pairs) {
  if (!taught.has(pages)) taught.set(pages, new Map());
  const key = JSON.stringify(pairs), cache = taught.get(pages);
  if (cache.has(key)) return cache.get(key);
  const old = library(pages), table = new Map(old), copied = new Set();
  for (const [example, reply] of pairs) {
    const prev = words(example);
    for (const word of wordsOf(reply)) {
      const row = context(prev);
      if (!copied.has(row)) { table.set(row, new Map(old.get(row))); copied.add(row); }
      observe(table, prev, word);
      prev.push(word);
    }
  }
  cache.set(key, { table, old });
  return cache.get(key);
}
const sentence = list => list.join(' ').replace(/ ([.?!,])/g, '$1').replace(/^./, c => c.toUpperCase()).replace(/\bi\b/g, 'I');

// Write a reply to any message. Each step keeps the row it looked up and where the winning count came from.
export function writeReply(pages, pairs, message) {
  const { table, old } = studied(pages, pairs), history = words(message), steps = [];
  while (steps.length < 16) {
    const key = context(history), row = table.get(key), word = winner(row);
    if (!word) break;
    const library = old.get(key)?.get(word) || 0, other = [...row].filter(([w]) => w !== word).sort((x, y) => y[1] - x[1])[0];
    steps.push({ key, word, n: row.get(word), library, taught: row.get(word) - library, other });
    if (/[.?!]/.test(word)) break;
    history.push(word);
  }
  return { steps, text: sentence(steps.map(x => x.word)), key: context(words(message)) };
}
const lessons = (reply, shown = examples.length) => examples.slice(0, shown).map(x => [x, reply]);
// The model says what the learner wrote only if the examples supplied the winning count at every word.
export const learnt = ({ steps }) => steps.length > 0 && steps.every(x => x.taught > 0);

// Two independent style choices on the same request. The preferred
// features get credit, and all four combinations compete for the reply.
const style = [
  ['I’m sorry about the damage. ', ''],
  [' We’ll answer the same day.', ''],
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

// Three ways to work out a refund. The shop gives back what broke, and the delivery isn't refunded.
const ways = [
  ['Price of one item', b => b.price],
  ['Everything the customer paid', b => b.price * b.bought + b.delivery],
  ['Price × broken items', b => b.price * b.broken],
];
const refund = b => b.price * b.broken;
const limits = { bought: ['Bought', 1, 9], broken: ['Broken', 1, 9], price: ['Euros each', 1, 20], delivery: ['Delivery', 0, 9] };
// What stands on the receipt, or null while somebody is still typing.
export const receipt = typed => {
  const b = Object.fromEntries(Object.entries(typed).map(([k, v]) => [k, /^\d+$/.test(v) ? Number(v) : NaN]));
  return Object.entries(limits).every(([k, [, low, high]]) => b[k] >= low && b[k] <= high) && b.broken <= b.bought ? b : null;
};
// The till gives a point for the right amount, and the first way with a point goes to work.
export const practise = b => {
  const lines = ways.map(([title, apply]) => ({ title, amount: apply(b), hit: apply(b) === refund(b) }));
  const best = lines.findIndex(x => x.hit);
  return { lines, title: lines[best].title, ties: lines.filter(x => x.hit).length, total: ways[best][1](fresh) };
};
const passes = s => { const b = receipt(s.typed); return Boolean(b) && practise(b).total === refund(fresh); };

export const route = {
  needs: ['pages', 'answers'],
  start: () => ({ at: 0, n: 0, running: false, reply: '', seen: 0, votes: [], typed: Object.fromEntries(Object.entries(story).map(([k, v]) => [k, String(v)])), wrote: 0, ask: usual }),
  act(s, name, value, which, { pages }) {
    const { at } = s, written = wordsOf(s.reply).length > 0, length = () => writeReply(pages, lessons(s.reply), arrival(s.ask)).steps.length;
    if (name === 'read' && at === 0 && !s.n) return { ...s, n: Math.min(batch, pages.length), running: true };
    if (name === 'pause' || name === 'resume') return { ...s, running: name === 'resume' };
    if (name === 'finish' || (name === 'tick' && s.running)) {
      const [key, end] = at === 0 ? ['n', pages.length] : at === 1 ? ['seen', examples.length] : at === 4 ? ['wrote', length()] : [];
      if (!key) return s;
      const next = name === 'finish' ? end : Math.min(end, s[key] + (at === 0 ? batch : 1));
      return { ...s, [key]: next, running: next < end };
    }
    if (name === 'reply' && (at === 1 || (at === 0 && s.n === pages.length))) return { ...s, at: 1, reply: value };
    if (name === 'teach' && at === 1 && !s.seen && written) return { ...s, seen: 1, running: true };
    if (name === 'prefer' && at === 1 && s.seen === examples.length && written) return { ...s, at: 2, votes: [Number(value)] };
    if (name === 'prefer' && at === 2 && s.votes.length === 1) return { ...s, votes: [...s.votes, Number(value)] };
    if (name === 'practice' && at === 2 && s.votes.length === 2) return { ...s, at: 3 };
    if (name === 'receipt' && at >= 3 && limits[which]) return { ...s, typed: { ...s.typed, [which]: value } };
    if (name === 'test' && at === 3 && receipt(s.typed)) return { ...s, at: 4, wrote: 1, running: length() > 1 };
    if (name === 'ask' && at === 4 && !s.running && passes(s)) return { ...s, ask: value, wrote: 99 };
    return s;
  },
  draw(s, { pages, answers }) {
    const view = [pretrain, demonstrate, feedback, practiceDesk, newCustomer][s.at](s, pages, answers);
    return { path, at: s.at, pulse: s.running ? [330, 1250, 0, 0, 450][s.at] : 0, ...view, board: view.board + controls(view.actions), actions: '' };
  },
  tell(s, data) { const view = this.draw(s, data), chars = skippedChars(s.at === 4 ? s.ask : s.at <= 1 ? s.reply : ''); return view.hint + '. ' + view.head + (chars.length ? ` This word counter skips ${chars.join(', ')}.` : ''); },
};

const playback = s => (s.running ? choice('pause', '', 'Pause') : go('resume', '', 'Resume')) + choice('finish', '', 'Finish this run');
const paid = (b, item) => `<p>${b.bought} ${item} × €${b.price}, delivery €${b.delivery}<br><b>Paid €${b.bought * b.price + b.delivery}</b></p>`;
const caseFile = (name, message, b, item) => `<div class="side-by-side">${slip(name, `<p>${escape(message)}</p>`)}${slip('Receipt', paid(b, item))}</div>`;
const theCase = () => caseFile('Customer', question, story, 'mugs');
const meter = (id, label, n, end) => `<div class="read-meter"><label for="${id}">${label}</label><progress id="${id}" value="${n}" max="${end}"></progress></div>`;
const replyBox = s => field('reply', 'Write the reply Pip should learn', s.reply).replace('maxlength=', 'placeholder="Please send a photo of the damage." maxlength=') + skipped(s.reply);

// The boards of the first two stages have the same order, so the reply keeps its focus when the first letter opens the second stage.
function pretrain(s, pages) {
  const frame = read(pages, s.n), full = s.n === pages.length;
  const line = (after, text) => `<p>After “${after}”<br>${text ? `<mark>${escape(text)}</mark>` : 'No idea yet'}</p>`;
  const says = slip('What Pip would write next', s.n ? line('… arrived broken.', frame.says[0]) + line('… What should I do?', frame.says[1]) : '<p>No prediction yet. This practice model starts with an empty word count.</p>', 'answer');
  const board = theCase() + look(says) + meter('read-pages', `Old notes · ${count(s.n)} of ${count(pages.length)} read`, s.n, pages.length);
  if (!s.n) return {
    hint: 'Pretraining · learns live in your browser', head: 'A mug arrived broken. Pip has to reply.',
    board: board + handOver(`${count(pages.length)} old notes from the shop`, 'read', 'Drop the notes here or tap to start', 'Pip'),
    copy: '<p>Pip needs to learn how the shop answers complaints. Start with the messages people here have written.</p><p>Drag the old notes to Pip. Watch his first guesses change as he reads.</p>' + quiet('Here a small model counts which word usually follows the previous three.'), actions: '',
  };
  if (!full) return {
    hint: s.running ? 'Pretraining · reading' : 'Pretraining · paused', head: 'Pip guesses the next word, then checks it.',
    board: board + `<p class="sub">He has just read: “${escape(frame.note)}”</p>`,
    copy: `<p>The next word on the page is always the answer, so nobody has to help. ${count(frame.hits)} of ${count(frame.guesses)} guesses were right so far.</p><p>Watch what he would write to your customer.</p>`, actions: playback(s),
  };
  return {
    hint: 'Pretraining · all notes read', head: 'He sounds like the shop, but he doesn’t help.',
    board: board + replyBox(s),
    copy: '<p>The notes gave him words and a polite tone. But when the customer asks what to do, he writes to Ella, a name from the notes.</p><p>Show him what helps. Write the reply yourself, for example “Please send us a photo of the damage.”</p>', actions: '',
  };
}

const drafts = texts => `<div class="word-tile" data-carry data-key="stamp">✉ Send this one</div><div class="rating-pair">${texts.map((text, i) => `<button type="button" class="choice" data-act="prefer" data-value="${i}" data-drop><span>Draft ${'AB'[i]}</span>${escape(text)}</button>`).join('')}</div>`;
function demonstrate(s, pages) {
  const complete = s.seen === examples.length, empty = !wordsOf(s.reply).length, result = writeReply(pages, lessons(s.reply, s.seen), question), good = learnt(result);
  const long = /[.?!]+\s+\S/.test(s.reply);
  const now = complete && !empty ? rowLine(result.steps[0]) : slip('What Pip would reply now', `<p>${escape(result.text)}</p>`, 'answer') + rowLine(result.steps[0]);
  return {
    hint: 'Fine-tuning · learns live from your reply', head: empty ? 'Pip needs a reply to learn from.' : complete ? good ? 'Pip can now use your reply. Check the tone.' : 'He learned your words, but got lost.' : s.seen ? 'Watch which word he picks first.' : 'Now show Pip your reply.',
    board: theCase() + look(now) + (complete ? '' : meter('examples', `Your examples · ${s.seen} of ${examples.length} read`, s.seen, examples.length)) + (s.seen && !complete ? '' : replyBox(s)) +
      (empty ? '' : complete ? drafts([0, 1].map(i => variation(result.text, i, 1))) : s.seen ? slip('He reads', `<p>${examples[s.seen - 1]}<br><b>${escape(s.reply)}</b></p>`) : handOver('Three other customers, each with your reply', 'teach', 'Drop the examples here or tap to teach', 'Pip')),
    copy: empty ? '<p>What would you tell somebody whose mug arrived broken? Write it in the box.</p>' : complete ? `<p>He read about a lamp, a teapot and a plate, but no mug. All of them ended with the same question, so he knows what comes next.</p><p>${good ? 'We added an apology to one draft. Drag the envelope to the draft you’d send, or press it.' : 'A word that comes back too often can send him round in circles. Change your reply, or go on and pick a draft.'}</p>`
      : s.seen ? '<p>Each example adds to his counts. The old notes say “Ella” twice after this question. Your reply has to come up more often than that.</p>'
        : `<p>When you’ve finished writing, drag the examples to Pip. They show him your reply after three questions like this one.</p>${long ? quiet('This small model stops after the first sentence.') : ''}`,
    actions: s.seen && !complete ? playback(s) : '',
  };
}

function feedback(s, pages) {
  const answer = writeReply(pages, lessons(s.reply), question).text, options = prefer(answer, s.votes);
  if (s.votes.length < 2) return {
    hint: 'Human feedback · pair 2 of 2', head: 'Which reply makes a promise you can keep?',
    board: theCase() + look(drafts([0, 1].map(i => variation(answer, s.votes[0], i)))),
    copy: '<p>One draft now promises an answer on the same day. Can your shop keep that promise?</p><p>This time you don’t write anything. Pip learns from which draft you prefer.</p>', actions: '',
  };
  return {
    hint: 'Human feedback · calculated live', head: 'Your two choices changed what he’s likely to write.',
    board: theCase() + likely(options[0].text) + look(`<div class="vote-table">${options.map(o => `<div><span>${o.flags[0] ? 'No apology' : 'Apology'}, ${o.flags[1] ? 'no promise' : 'with a promise'}</span><b>25% → ${(o.chance * 100).toFixed(1)}%</b></div>`).join('')}</div>`) +
      handOver('The customer’s receipt', 'practice', 'Drop the receipt here or tap to practise', 'Pip'),
    copy: '<p>All four versions had the same chance at first. Each choice of yours made similar versions more likely.</p><p>The reply is good. But how much money does the customer get back? Drag the receipt to Pip and let him practise.</p>' + quiet('A real model learns from many more choices. More about that in lesson 26.'), actions: '',
  };
}
const likely = text => slip('Pip’s most likely reply', `<p>${escape(text)}</p>`, 'answer');

const desk = typed => `<div class="receipt-row">${Object.entries(limits).map(([k, [label, low, high]]) => `<label class="field"><span class="label">${label}</span><input type="number" inputmode="numeric" id="r-${k}" data-act="receipt" data-name="${k}" min="${low}" max="${high}" step="1" value="${escape(typed[k])}"></label>`).join('')}</div>`;
const unfinished = '<p class="no">It takes 1 to 9 items, no more broken than bought, €1 to €20 each and €0 to €9 delivery.</p>';
const receiptSlip = typed => slip('Practice receipt · change the numbers', desk(typed));
const same = (b, c) => Object.keys(b).every(k => b[k] === c[k]);
function practiceDesk(s) {
  const b = receipt(s.typed), log = b && practise(b), first = b && same(b, story);
  return {
    hint: 'Practice · the till checks the amount', head: !b ? 'The receipt isn’t complete.' : log.ties > 1 ? `${log.ties === 3 ? 'All three ways are' : 'Two ways are'} right. Is that luck?` : 'Now only one way is right.',
    board: slip('Customer', `<p>${question}</p>`) + receiptSlip(s.typed) + look(b ? `<div class="vote-table">${log.lines.map(x => `<div><span>${x.title} · €${x.amount}</span><b class="${x.hit ? 'yes' : 'no'}">${x.hit ? '✓ +1' : '✗ 0'}</b></div>`).join('')}</div>` + quiet(`The till expects €${refund(b)}: ${b.broken} broken × €${b.price}. The delivery isn’t refunded.`) : unfinished) +
      (b ? handOver('A new customer with three bowls', 'test', 'Drop the message here or tap to test', 'Pip') : ''),
    copy: '<p>Pip tries three ways to work out the refund. The till gives a point for the right amount. It doesn’t say how to get there.</p>' +
      (!b ? '' : log.ties > 1 ? `<p>${first ? 'Only one mug broke, so' : 'With these numbers'} he can’t see which way is the right one. He’d take the first, “${log.title}”. ${first ? 'Change how many broke and watch the points.' : 'Change the numbers until one way is left.'}</p>` : `<p>“${log.title}” earned the only point, so Pip will use it. Give him a customer he hasn’t seen.</p>`), actions: '',
  };
}

// The row that decided a word, with the counts in it.
const source = x => (!x.library ? 'from your examples' : x.taught ? 'from the notes and your examples' : 'from the old notes');
const rowLine = x => (x ? `<p class="sub">After “${escape(x.key)}” · ${escape(x.word)} × ${x.n}, ${source(x)}${x.other ? ` · ${escape(x.other[0])} × ${x.other[1]}` : ''}</p>` : '');

function newCustomer(s, pages, answers) {
  const written = writeReply(pages, lessons(s.reply), arrival(s.ask)), { steps } = written, customer = caseFile('New customer', arrival(s.ask), fresh, 'bowls');
  if (s.wrote < steps.length) return {
    hint: 'A customer he has never seen', head: 'Pip writes one word at a time.',
    board: customer + look(slip('His reply so far', `<p class="draft">${escape(sentence(steps.slice(0, s.wrote).map(x => x.word)))} …</p>`, 'answer') + rowLine(steps[s.wrote - 1])),
    copy: '<p>He looks at the last three pieces of the text, finds them in his counts and writes the word that followed most often. Then he looks again.</p>', actions: playback(s),
  };
  const b = receipt(s.typed), total = b && practise(b).total, expected = refund(fresh), ok = passes(s), known = learnt(written) || s.ask === usual;
  const says = known ? `<p>${escape(prefer(written.text, s.votes)[0].text)} Then we’ll refund <mark>${b ? '€' + total : '…'}</mark>.</p>${b ? `<p class="${ok ? 'yes' : 'no'}">Two broken bowls at €7 make €${expected}. ${ok ? 'The refund is right.' : total < expected ? `The customer would lose €${expected - total}.` : `You’d pay €${total - expected} too much.`}</p>` : ''}`
    : `<p>${steps.length ? escape(written.text) : 'Nothing. He has never seen these three pieces.'}</p>`;
  const quote = m => escape(answers[m].questions[recorded].text.trim().replaceAll('**', '').split(/\s+/).slice(0, 20).join(' ')) + '…';
  return {
    hint: known ? 'A customer he has never seen' : 'The same problem in other words', done: ok,
    head: !b ? 'The receipt isn’t complete.' : !ok ? 'A lucky answer hid a bad rule.' : known ? 'Pip can handle this one.' : 'Now he’s lost.',
    board: customer + look(slip('Pip’s reply', says, 'answer') + rowLine(steps[0])) + (ok ? field('ask', 'Let the customer ask in other words', s.ask) + skipped(s.ask) +
      more('Compare two recordings of a real model, Qwen3', `<p>${recorded}</p><p><b>Before fine-tuning</b> · ${quote('base')}</p><p><b>After</b> · ${quote('chat')}</p>`) : receiptSlip(s.typed) + (b ? '' : unfinished)),
    copy: !b ? '<p>Finish the practice receipt.</p>' : !ok ? `<p>Pip used “${practise(b).title}”. That was right on your practice receipt, but only by luck.</p><p>Change the practice receipt so that this way gives a wrong amount. Pip practises again while you type.</p>`
      : known ? '<p>The old notes gave him words, your examples a helpful reply, your choices the tone, and practice the right sum.</p><p>Try one more thing. Change the customer’s question to “Can you help?”.</p>' + quiet('We put three small models together here. In a real chat model, all of this changes the same file of numbers.')
        : '<p>The problem is the same, but the last three pieces are new. All your examples ended with “What should I do?”.</p><p><b>Counting doesn’t notice that two questions mean the same.</b> The networks later in the course do that better.</p>', actions: '',
  };
}
