// Four training signals in one overview. This model predicts a word from
// the last three. Later lessons replace the counts with a neural network.
import { numberOf } from '../structure.js';
import { controls } from './hand-over.js';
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
      for (const word of words(pages[i])) {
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
const limits = { bought: ['Mugs bought', 1, 9], broken: ['Mugs broken', 1, 9], price: ['Price per mug (€)', 1, 20], delivery: ['Delivery fee (€)', 0, 9] };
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
  act(s, name, value, which, data) {
    // Keep the corpus that this run actually read, even after revisiting the collection.
    const pages = s.pages || data.pages;
    const { at } = s, drafting = at === 0 && s.n === pages.length, length = () => writeReply(pages, lessons(s.reply), arrival(s.ask)).steps.length;
    if (name === 'read' && at === 0 && !s.n) {
      const input = data.prepared ? [...pages, ...data.prepared] : pages;
      return { ...s, pages: data.prepared ? input : undefined, n: Math.min(batch, input.length), running: input.length > batch };
    }
    if (name === 'pause' || name === 'resume') return { ...s, running: name === 'resume' };
    if (name === 'finish' || (name === 'tick' && s.running)) {
      const [key, end] = at === 0 ? ['n', pages.length] : at === 1 ? ['seen', examples.length] : at === 4 ? ['wrote', length()] : [];
      if (!key) return s;
      const next = name === 'finish' ? end : Math.min(end, s[key] + (at === 0 ? batch : 1));
      return { ...s, [key]: next, running: next < end };
    }
    if (name === 'reply' && drafting) return { ...s, reply: value };
    if (name === 'teach' && drafting && canTeach(s.reply)) return { ...s, at: 1, seen: 1, running: true };
    if (name === 'edit' && at === 1 && s.seen === examples.length) return { ...s, at: 0, seen: 0 };
    if (name === 'prefer' && at === 1 && s.seen === examples.length) return { ...s, at: 2, votes: [Number(value)] };
    if (name === 'prefer' && at === 2 && s.votes.length === 1) return { ...s, votes: [...s.votes, Number(value)] };
    if (name === 'practice' && at === 2 && s.votes.length === 2) return { ...s, at: 3 };
    if (name === 'order' && at >= 3) return { ...s, editing: !s.editing };
    if (name === 'receipt' && at >= 3 && limits[which]) return { ...s, typed: { ...s.typed, [which]: value } };
    if (name === 'test' && at === 3 && receipt(s.typed)) return { ...s, at: 4, editing: false, wrote: 1, running: length() > 1 };
    if (name === 'ask' && at === 4 && !s.running && passes(s)) return { ...s, ask: value, wrote: 99 };
    return s;
  },
  draw(s, { pages, answers, prepared }) {
    const view = [pretrain, demonstrate, feedback, practiceDesk, newCustomer][s.at](s, s.pages || pages, answers, prepared);
    return { path, at: s.at, pulse: s.running ? [330, 1250, 0, 0, 450][s.at] : 0, ...view, board: view.board + controls(view.actions), actions: '' };
  },
  tell(s, data) { const view = this.draw(s, data), chars = skippedChars(s.at === 4 ? s.ask : s.at <= 1 ? s.reply : ''); return view.hint + '. ' + view.head + (view.report ? ' ' + view.report : '') + (chars.length ? ` This word counter skips ${chars.join(', ')}.` : ''); },
};

const playback = s => (s.running ? choice('pause', '', 'Pause') : go('resume', '', 'Resume')) + choice('finish', '', 'Finish this run');
const paid = (b, item) => `<p>${b.bought} ${item} × €${b.price}, delivery €${b.delivery}<br><b>Paid €${b.bought * b.price + b.delivery}</b></p>`;
const caseFile = (name, message, b, item) => `<div class="side-by-side">${slip(name, `<p>${escape(message)}</p>`)}${slip('Receipt', paid(b, item))}</div>`;
const theCase = () => caseFile('Customer', question, story, 'mugs');
const meter = (id, label, n, end) => `<div class="read-meter"><label for="${id}">${label}</label><progress id="${id}" value="${n}" max="${end}"></progress></div>`;
const canTeach = text => /[\p{L}\p{N}]/u.test(text);
function replyBox(s) {
  const ready = canTeach(s.reply);
  const hint = !ready && s.reply.trim() ? 'Include at least one word in your reply.' :
    /[.?!]+\s+\S/.test(s.reply) ? 'Pip stops after the first sentence.' :
    ready ? 'This is still a draft. Press the button or Enter to teach Pip.' : 'For example, “Please send a photo of the damage.”';
  return `<form class="reply-form">${field('reply', 'Your reply to the customer', s.reply).replace('maxlength=', 'aria-describedby="reply-hint" maxlength=')}` +
    `<button type="submit" class="primary" data-act="teach" data-value=""${ready ? '' : ' disabled'}>Teach Pip this reply</button>` +
    `<p class="sub" id="reply-hint">${hint}</p>${skipped(s.reply)}</form>`;
}

// Drafting leaves the old prediction in place until the learner teaches Pip.
function pretrain(s, pages, answers, prepared) {
  const frame = read(pages, s.n), full = s.n === pages.length;
  const line = (after, text) => `<p>After “${after}”<br>${text ? `<mark>${escape(text)}</mark>` : 'No idea yet'}</p>`;
  const says = slip('What Pip would write next', s.n ? line('… arrived broken.', frame.says[0]) + line('… What should I do?', frame.says[1]) : '<p>No prediction yet. This practice model starts with an empty word count.</p>', 'answer');
  const board = theCase() + look(says) + (full ? '' : meter('read-pages', `Old notes · ${count(s.n)} of ${count(pages.length)} read`, s.n, pages.length));
  if (!s.n) return {
    hint: 'Pretraining · learns live in your browser', head: 'A mug arrived broken. Pip has to reply.',
    board: board + (prepared ? slip('From your training file', '<p>“Last pickup is at 4 pm.”</p>') : ''),
    actions: go('read', '', prepared ? 'Read my file and the shop’s notes' : 'Let Pip read the shop’s notes'),
    copy: '<p>Pip starts with the messages the shop has written. As he reads, watch how he finishes each line of the customer’s message.</p>' + quiet('Here a small model counts which word usually follows the previous three.'),
  };
  if (!full) return {
    hint: s.running ? 'Pretraining · reading' : 'Pretraining · paused', head: 'Pip guesses the next word, then checks it.',
    board: board + `<p class="sub">He has just read: “${escape(frame.note)}”</p>`,
    copy: '<p>The next word on the page gives Pip the answer. Each time he sees the same ending, he’s more likely to use it in a new reply.</p>', actions: playback(s),
  };
  return {
    goal: 'Write one sentence telling the customer what to do next. Then press “Teach Pip this reply”.',
    hint: `Pretraining · ${count(pages.length)} notes read`, head: 'Pip writes to Ella instead of helping.',
    board: board + replyBox(s),
    report: canTeach(s.reply) ? 'Your reply is a draft. Press Teach Pip this reply.' : 'Write a reply to the customer.',
    copy: (s.pages ? `<p>Your file taught Pip to complete “Last pickup is at” with <mark>${escape(writeReply(pages, [], 'Last pickup is at').text)}</mark></p>` : '') +
      '<p>Ella is a name from the old notes. Pip has picked up phrases, but nobody has shown him how to help this customer. Give him a reply to practise.</p>', actions: '',
  };
}

const drafts = texts => `<div class="rating-pair">${texts.map((text, i) => `<button type="button" class="choice" data-act="prefer" data-value="${i}"><span>Draft ${'AB'[i]}</span>${escape(text)}</button>`).join('')}</div>`;
function demonstrate(s, pages) {
  const result = writeReply(pages, lessons(s.reply, s.seen), question);
  const completed = s.seen === examples.length;
  const now = slip(completed ? 'Pip’s reply after practice' : 'Pip’s reply so far', `<p>${escape(result.text)}</p>`, 'answer');
  if (!completed) return {
    goal: 'Watch Pip practise your reply. When does he stop writing to Ella?',
    hint: 'Fine-tuning · learning from your reply', head: 'Pip practises on similar questions.',
    board: theCase() + look(slip(`Example ${s.seen} of ${examples.length}`, `<p>${examples[s.seen - 1]}</p><p><b>Your reply</b> · ${escape(s.reply)}</p>`) +
      meter('examples', `Examples read · ${s.seen} of ${examples.length}`, s.seen, examples.length) + now),
    copy: '<p>The old notes put “Ella” after “I do?” twice. With each new example the first word of your reply gets another vote.</p>',
    actions: playback(s),
  };
  const good = learnt(result);
  return {
    goal: 'Compare the drafts. Choose the reply you would send to the customer.',
    hint: 'Fine-tuning · three examples read', head: good ? 'Pip picked up your wording.' : 'Pip’s reply went off course.',
    board: theCase() + look(now + '<h3>Which reply would you send?</h3>' + drafts([0, 1].map(i => variation(result.text, i, 1)))),
    report: `Pip now says “${result.text}” Choose a draft or edit your reply.`,
    copy: '<p>The lamp, teapot and plate questions all end in “What should I do?” Pip uses the same counts for the mug.</p>' +
      (good ? '<p>One draft adds an apology. Choose the tone you want Pip to learn.</p>' : '<p>The old notes can still win on some words. Try a shorter reply, or choose a draft to keep going.</p>'),
    actions: choice('edit', '', 'Edit my reply'),
  };
}

function feedback(s, pages) {
  const answer = writeReply(pages, lessons(s.reply), question).text, options = prefer(answer, s.votes);
  if (s.votes.length < 2) return {
    goal: 'Choose a draft again. This time one reply promises an answer today.',
    hint: 'Learning from human feedback · pair 2 of 2', head: 'Which reply makes a promise you can keep?',
    board: theCase() + look('<h3>Which reply would you send?</h3>' + drafts([0, 1].map(i => variation(answer, s.votes[0], i)))),
    copy: '<p>We kept your choice about the apology. Decide whether Pip should promise an answer on the same day.</p>', actions: '',
  };
  return {
    goal: 'Check the reply Pip now prefers. Next, help him work out the refund.',
    hint: 'Human feedback · a simple scoring rule', head: 'Your choices changed which reply is most likely.',
    board: theCase() + look(likely(options[0].text) + slip('What you taught Pip', `<p>${s.votes[0] ? 'Skip the apology.' : 'Open with an apology.'} ${s.votes[1] ? 'Leave the reply time open.' : 'Promise a reply today.'}</p>`)),
    copy: '<p>You chose between examples. Pip gave more credit to replies with the features you preferred. He’ll carry that style into a new order.</p>' + quiet(`In RLHF, people’s choices train a judge. You’ll train one in lesson ${numberOf('preference')}.`),
    actions: go('practice', '', 'Practise the refund'),
  };
}
const likely = text => slip('Pip’s most likely reply', `<p>${escape(text)}</p>`, 'answer');

const mugs = n => `${n} mug${n === 1 ? '' : 's'}`;
const desk = typed => `<div class="receipt-row">${Object.entries(limits).map(([k, [label, low, high]]) => `<label class="field"><span class="label">${label}</span><input type="number" inputmode="numeric" id="r-${k}" data-act="receipt" data-name="${k}" min="${low}" max="${high}" step="1" value="${escape(typed[k])}"></label>`).join('')}</div>`;
const unfinished = '<p class="no">Enter 1 to 9 mugs. At least one must be broken and no more than were bought. Each mug costs €1 to €20. Delivery costs €0 to €9.</p>';
function receiptSlip(s, b) {
  const change = s.editing || !b ? desk(s.typed) : '';
  const summary = b ? `<p>${mugs(b.bought)} × €${b.price} + €${b.delivery} delivery = <b>€${b.bought * b.price + b.delivery} paid</b></p>` : unfinished;
  const choose = !b || s.editing ? '' : `<div class="row" role="group" aria-label="How many mugs broke?"><b>How many mugs broke?</b>${Array.from({ length: b.bought }, (_, i) =>
    `<button type="button" class="choice" data-act="receipt" data-name="broken" data-value="${i + 1}" data-stay aria-pressed="${i + 1 === b.broken}">${mugs(i + 1)}</button>`).join('')}</div>`;
  const total = b ? `<p>Refund due for ${mugs(b.broken)} · ${b.broken} × €${b.price} = <b>€${refund(b)}</b></p>` : '';
  const edit = b ? `<button type="button" data-act="order" data-value="" data-stay>${s.editing ? 'Use this order' : 'Edit order'}</button>` : '';
  return slip(`<span class="order-heading">Practice order · mugs ${edit}</span>`, change + summary + choose + total, 'practice-order');
}
function guidance(b, log) {
  if (b.bought === 1) return 'Edit the practice order to buy at least two mugs. With one mug you can’t tell the rules apart.';
  if (b.broken === 1) return 'Only one mug broke. Try two and watch which rule fails.';
  if (log.ties > 1) return 'All the mugs broke and delivery was free. Add a delivery fee or leave one mug intact to rule out refunding the whole bill.';
  return 'Only the rule that refunds each broken mug gets the right amount. Test it on a new order.';
}
function practiceDesk(s) {
  const b = receipt(s.typed), log = b && practise(b);
  const base = {
    goal: 'The shop refunds each broken mug and keeps the delivery fee. Change how many mugs broke so only one rule pays the right amount.',
    hint: 'Practice · the till checks the amount', board: receiptSlip(s, b), actions: '',
  };
  if (!b) return { ...base, head: 'The order is incomplete.', copy: '<p>Finish the mug order to compare refunds.</p>' };
  const amounts = [`€${b.price}`, `€${b.bought * b.price} + €${b.delivery} = €${b.bought * b.price + b.delivery}`, `${b.broken} × €${b.price} = €${refund(b)}`];
  const lines = log.lines.map(({ title, hit, amount }, i) => `<div><span>${title}<em>${amounts[i]}</em></span><b class="${hit ? 'yes' : 'no'}">${hit ? '✓ Right' : amount > refund(b) ? 'Too much' : 'Too little'}</b></div>`).join('');
  const chosen = `Pip will use “${log.title}”.`;
  const why = guidance(b, log);
  return {
    ...base,
    head: log.ties > 1 ? `${log.ties === 3 ? 'Three rules pay' : 'Two rules pay'} €${refund(b)}.` : 'Only one rule works here.',
    board: base.board + look(`<div class="refund-check"><h3>Which rule pays the right refund?</h3><div class="vote-table">${lines}</div><p>${chosen}</p></div>`),
    copy: `<p>${why}</p><p>The till gives each correct rule a point. If several tie, Pip uses the first one in the list.</p>`,
    report: `The shop owes €${refund(b)}. ${chosen} ${why}`,
    actions: go('test', '', 'Test Pip on a new order of bowls'),
  };
}

function newCustomer(s, pages, answers) {
  const written = writeReply(pages, lessons(s.reply), arrival(s.ask)), { steps } = written, customer = caseFile('New customer', arrival(s.ask), fresh, 'bowls');
  if (s.wrote < steps.length) return {
    goal: 'Watch Pip answer a new customer. Check how much he refunds for the bowls.', hint: 'New customer · writing a reply', head: 'Pip writes one word at a time.',
    board: customer + look(slip('His reply so far', `<p class="draft">${escape(sentence(steps.slice(0, s.wrote).map(x => x.word)))} …</p>`, 'answer')),
    copy: '<p>He looks at the last three pieces of the text, finds them in his counts and writes the word that followed most often. Then he looks again.</p>', actions: playback(s),
  };
  const b = receipt(s.typed), log = b && practise(b), total = log?.total, expected = refund(fresh);
  const ok = passes(s), known = learnt(written) || s.ask === usual;
  const finished = ok && !s.editing;
  const verdict = !b ? '' : `Two broken bowls at €${fresh.price} make €${expected}. ${ok ? 'The refund is right.' : total < expected ? `The customer would lose €${expected - total}.` : `You’d pay €${total - expected} too much.`}`;
  const says = known ? `<p>${escape(prefer(written.text, s.votes)[0].text)} Then we’ll refund <mark>${b ? '€' + total : '…'}</mark>.</p>` + (b ? `<p class="${ok ? 'yes' : 'no'}">${verdict}</p>` : '')
    : `<p>${steps.length ? escape(written.text) : 'Nothing. He has never seen these three pieces.'}</p>`;
  const quote = m => escape(answers[m].questions[recorded].text.trim().replaceAll('**', '').split(/\s+/).slice(0, 20).join(' ')) + '…';
  const fix = b && !ok ? guidance(b, log) : '';
  return {
    goal: finished ? 'Pip refunded the two broken bowls. Try a different question or read what happened.' : 'Check Pip’s refund for the bowls. Change the practice order for mugs to teach him a better rule.',
    hint: ok ? 'New customer · refund checked' : 'Final test · refund needs work', done: finished, review: true,
    head: !b ? 'Finish the practice order.' : !ok ? `Pip is €${Math.abs(total - expected)} ${total < expected ? 'short' : 'over'}.` : known ? 'Pip refunds both broken bowls.' : 'The new wording stumps Pip.',
    board: customer + look(slip('Pip’s reply', says, 'answer') + (finished ? field('ask', 'Try asking the same question in other words', s.ask) + skipped(s.ask) +
      more('Compare two recordings of a real model, Qwen3', `<p>${recorded}</p><p><b>Before fine-tuning</b> · ${quote('base')}</p><p><b>After</b> · ${quote('chat')}</p>`) :
      (fix ? `<p>${fix}</p>` : '') + receiptSlip(s, b))),
    report: known ? `${verdict} ${fix}` : written.text,
    copy: !b ? '<p>Finish the mug order so Pip can try his refund rule on the bowls.</p>' : !ok ? `<p>Pip chose “${log.title}” because it paid the right amount for the mugs. It fails on the bowls.</p><p>Change the practice order for mugs. Pip will try the new rule on the same bowls.</p>`
      : known ? '<p>The old notes gave Pip a way to finish a sentence. Your examples taught him how to reply. You chose the tone, and the till checked the refund.</p>' + quiet('Here we used separate small models. A chat model can learn all these things by updating the same weights.')
        : '<p>Your examples ended in “What should I do?” This counter only looks at the last three pieces. A different ending can lose the whole reply.</p>', actions: '',
  };
}
