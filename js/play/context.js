// Lesson 29. Pack a small window for two jobs, then trace a wrong shelf number in a list that fits completely.
// Every reply is recorded: tools/packs.py for each pack that fits, tools/positions.py for the lists.
import { escape } from '../html.js';
import { bits, choice, count, go, look, more, quiet, reply, slider, slip } from '../kit.js';

const path = ['Write to Maya', 'Write for the website', 'Answer a visitor', 'Move one line', 'Test other lists', 'Choose a repair'];
const jobs = ['maya', 'candles', 'oven'];
const chat = ['hours', 'maya', 'story', 'cat', 'candles'];
const names = { hours: 'Opening day', maya: 'Maya’s replacement', story: 'Full story', short: 'Short story', cat: 'The cat', candles: 'New candles' };
const FIRST = 5; // the wrong answer that starts the investigation: order 4898 on line 251
const ORDER = 4898;
const exampleIndex = trials => trials.findIndex(t => t.order === ORDER);

// The newest messages get the space first. The first one without room ends it.
export const inWindow = (keys, { size, room }) => {
  const kept = [];
  let used = size.ask;
  for (const key of [...keys].reverse()) {
    if (used + size[key] > room) break;
    kept.unshift(key);
    used += size[key];
  }
  return { kept, free: room - used };
};
const packed = ({ at, out, short }, packs) => inWindow(
  chat.filter((key) => !out.includes(key)).map((key) => (key === 'story' && short ? 'short' : key)),
  { room: packs.room, size: { ...packs.size, ask: packs.tasks[jobs[at]].size } },
);
// The reply had 40 pieces of room. Three dots mark one that ran out of it.
const written = (text) => { const flat = text.replace(/\*+/g, '').trim(); return escape(flat) + (/[\p{L}\p{N}]$/u.test(flat) ? ' …' : ''); };
const recorded = (packs, job, kept) => packs.tasks[job].answers[kept.join('+')];
export const enough = (job, kept) => (job === 'maya' ? kept.includes('hours') && kept.includes('maya') : kept.includes('story'));

const bar = (kept, free, dropped, ask, packs) => {
  const block = (key) => `<span class="${key === 'short' ? 'story' : key}" style="flex:${packs.size[key]} 0 0">${chat.indexOf(key === 'short' ? 'story' : key) + 1}</span>`;
  return `<div class="pack-bar"><h3>In the context window · ${packs.room - free} of ${packs.room} pieces</h3><div class="window" role="img" aria-label="${kept.length ? kept.map((key) => names[key]).join(', ') : 'No messages'}, then the question. ${dropped.length ? `No room for ${dropped.map((key) => names[key]).join(' and ')}.` : `${free} pieces are free.`}"><div class="past" style="flex:31 0 0">${dropped.map(block).join('')}</div><div class="frame" style="flex:${packs.room + packs.answer} 0 0">${kept.map(block).join('')}<span class="asked" style="flex:${ask} 0 0">?</span><span class="free" style="flex:${free} 0 0"></span><span class="reserved" style="flex:${packs.answer} 0 0">Answer</span></div></div></div>`;
};

const missed = {
  maya: (kept) => (!kept.includes('hours') && !kept.includes('maya') ? 'Maya writes back. She was promised a teapot, and she still doesn’t know which day you’re open.'
    : kept.includes('hours') ? 'Maya writes back. You had promised her a blue teapot. The model never got that message.'
      : 'Maya still needs the pickup day. You open on Saturday. The model never got that message.'),
  candles: (kept) => `Your neighbour reads the website and is hurt. You sell candles because the neighbour made them and had nowhere to sell them. ${kept.includes('short') ? 'Your short version left that out.' : 'The model never got the story.'}`,
};
const packing = (state, packs) => {
  const { at, out, short, asked, sent } = state;
  const job = jobs[at], { ask, size } = packs.tasks[job];
  const { kept, free } = packed(state, packs);
  const as = (key) => (key === 'story' && short ? 'short' : key);
  const dropped = chat.filter((key) => !out.includes(key) && !kept.includes(as(key))).map(as);
  const message = key => {
    const current = as(key), label = dropped.includes(current) ? ' <b>No room</b>' : '';
    if (current === 'story') return more('Read the full shop story · ' + packs.size.story + ' pieces' + label,
      `<p tabindex="0">${escape(packs.texts.story)}</p>`);
    return `<p>${escape(packs.texts[current])}${label}</p>`;
  };
  const list = `<h3>Your chat</h3><ol class="chat packing">${chat.map((key) => `<li class="${key}${kept.includes(as(key)) ? '' : ' gone'}">${message(key)}<span>${key === 'story' && !out.includes(key) ? `<button type="button" data-act="short" data-value="" data-stay>${short ? 'Full text' : 'Shorten'}</button>` : ''}<button type="button" data-act="pack" data-value="${key}" data-stay aria-label="${out.includes(key) ? 'Put in' : 'Take out'}: ${names[key]}">${out.includes(key) ? 'Put in' : 'Take out'}</button></span></li>`).join('')}</ol>`;
  const board = list + bar(kept, free, dropped, size, packs) + look(slip(escape(ask), asked ? `<p>${written(recorded(packs, job, kept))}</p>` : '<p class="gap">Ask again to test these messages.</p>', 'answer'));
  const note = more('About this window', `<p>The shop allows ${packs.room} pieces for messages and the question. We reserve ${packs.answer} for the reply. The chat formatting is extra. This is a small practice budget. The real model can read much more.</p><p>Qwen3 0.6B recorded a reply for every selection that fits. Nothing is sent or published.</p>`);
  const carried = at === 1 && kept.join() === state.saved.maya.join(); // nothing changed since the last job
  const hint = at ? 'Website draft · recorded reply' : 'Pickup reply · recorded with Qwen3';
  const send = at ? 'Try publishing the draft' : 'Try sending it to Maya';
  if (!asked) return { path, at, board, hint, head: carried ? 'The next job uses the same chat.' : 'The model will see a different selection.',
    copy: `<p>${carried ? 'You kept the same messages. Now you need the reason the shop started selling candles. Can the model see it?' : dropped.length ? 'It’s too large. The program drops the oldest messages to make it fit.' : `${free} pieces are still free.`}</p>${note}`, actions: go('ask', '', 'Ask the model') };
  if (!sent) return { path, at, board, hint, head: at ? 'Would you publish this reason?' : 'Would you send this to Maya?',
    copy: `<p>${at ? 'Look for the reason in your chat before the whole town reads it. You can also change the messages and ask again.' : !out.length && !short ? 'The newest messages went in first. Look for “No room” in the chat. Which facts did the model miss?</p><p>Try taking out a message or shortening the story. You can also try sending the draft here. Nothing leaves this page.' : 'Compare the reply with your chat. You can also change the messages and ask again.'}</p>${note}`, actions: choice('send', '', send) };
  if (!enough(job, kept)) return { path, at, board, hint, head: at ? 'That wasn’t the reason.' : 'That reply caused trouble.',
    copy: reply({ right: false, say: missed[job](kept) }) + '<p>Change what the model gets, then ask again.</p>', actions: '' };
  return { path, at, board, hint, head: at ? 'The reason is in your chat.' : 'Maya can rely on this reply.',
    copy: `<p>${at ? 'The neighbour is in the story, and the story was in the window. It wouldn’t fit alongside both facts Maya needed.' : 'The teapot and the day are both in the messages you packed. Next, you need a sentence for the website.'}</p>`,
    actions: go('next', '', at ? 'Take a visitor’s question' : 'Write for the website') };
};

const visitor = ({ at, saved, reuse }, packs) => {
  const { ask } = packs.tasks.oven;
  const pack = (key) => slip(key === 'maya' ? 'Messages for Maya' : 'Messages for the website', bits(saved[key].map((k) => ({ text: names[k], tone: reuse === key ? 'new' : '' }))));
  const board = pack('maya') + pack('candles') + look(slip(escape(ask), reuse ? `<p>${written(recorded(packs, 'oven', saved[reuse]))}</p>` : '<p class="gap">Choose which messages to show the model.</p>', 'answer'));
  const right = reuse && enough('oven', saved[reuse]);
  const pick = (key, words) => (reuse === key ? '' : choice('reuse', key, words));
  return { path, at, board, hint: 'A visitor asks something new', head: !reuse ? 'Which messages contain the answer?' : right ? 'The oven is in the story.' : 'The shop has no such thing.',
    copy: !reuse ? '<p>Reuse one of your earlier selections. Which has the detail the visitor needs?</p>'
      : right ? '<p>The full story explains that people warm their hands at the old bakery oven. This selection includes it.</p><p>With more room you could send everything. Next, try a list that fits completely.</p>'
        : '<p>None of these messages says where people warm their hands. The answer has no support.</p>',
    actions: (right ? go('next', '', 'Open the list of orders') : '') + (right ? '' : pick('maya', 'Use Maya’s messages') + pick('candles', 'Use the website messages')) };
};

const hits = (trials, at) => trials.map((t) => (at === 'match' ? t.match : t.records[at]).number === t.shelf);
const line = (t, i) => `line ${t.records[i].at + 1}`;
const shelf = ({ at, spot, tries }, { trials, orders }) => {
  const t = trials[exampleIndex(trials)];
  const current = t.records[spot], tried = tries.includes(spot);
  const found = current.number === t.shelf;
  const board = slip(`Order list · ${line(t, spot)} of ${orders}`, `<p class="draft">Order ${t.order}, shelf ${t.shelf}</p>`) +
    look(slip(`Which shelf holds order ${t.order}?`, tried ? `<p class="draft">Shelf ${current.number}</p><p class="${found ? 'yes">✓ The list says the same' : `no">✗ The list says ${t.shelf}`}</p>` : '<p class="gap">Ask the model to find the shelf.</p>', 'answer') +
      (tries.length ? '<h3>Move just this order and ask again</h3><div class="order-lines">' +
        t.records.map((r, i) => choice('move', i, `Line ${r.at + 1}` +
          (tries.includes(i) ? `<span class="${r.number === t.shelf ? 'yes' : 'no'}">${r.number} ${r.number === t.shelf ? '✓' : '✗'}</span>` : ''), { on: i === spot })).join('') + '</div>' : ''));
  const hint = `Recorded with Qwen3 · ${count(current.pieces)} pieces`;
  if (!tried) return { path, at, board, hint, head: 'Will it find the right shelf?',
    copy: `<p>Now the model has its usual large window. All ${orders} orders fit with the question. Check the reply against the original line.</p>`, actions: go('try', '', 'Find the shelf') };
  if (spot === FIRST) return { path, at, board, hint, head: 'The model gave the wrong shelf.',
    copy: '<p>The right line was in the middle. Move it near the start or end. The question and the order of the other lines stay the same.</p>', actions: '' };
  return { path, at, board, hint, head: found ? `It found the shelf on ${line(t, spot)}.` : 'Moving the line didn’t fix this order.',
    copy: `<p>On ${line(t, FIRST)} the model said ${t.records[FIRST].number}. On ${line(t, spot)} it says ${current.number}. Nothing was cut off.</p><p>Does this position help on other lists? Compare it with the middle, or try another line.</p>`,
    actions: go('next', '', `Test ${line(t, spot)} on ${trials.length} lists`) };
};

const repairs = { 0: 'Put the order on the first line', 10: 'Put the order on the last line', match: 'Look up the order, send only its line' };
const lists = ({ at, spot, ran, list }, { trials, orders }) => {
  const t = trials[list];
  const rows = [...new Set([FIRST, spot, ...ran, ...(ran.includes('match') ? [0] : [])])];
  const name = (at) => (at === 'match' ? 'Looked up first' : `Line ${t.records[at].at + 1}`);
  const run = (at) => (at === 'match' ? t.match : t.records[at]);
  const row = (at) => { const good = hits(trials, at); return `<div class="list-run"><p><b>${name(at)}</b> <span>${count(run(at).pieces)} pieces, ${good.filter(Boolean).length} of ${trials.length} right</span></p><div class="shelf-hits" aria-hidden="true">${good.map((ok, i) => `<span class="${ok ? 'yes' : 'no'}${i === list ? ' picked' : ''}">${ok ? '✓' : '×'}</span>`).join('')}</div><p class="sub">In list ${list + 1} the model says <b class="${good[list] ? 'yes' : 'no'}">${run(at).number}</b></p></div>`; };
  const board = slider('list', 'List', { min: 0, max: trials.length - 1, step: 1, value: list, words: `${list + 1}: order ${t.order}, shelf ${t.shelf}` }) + look(rows.map(row).join(''));
  const note = more('How we recorded this', `<p>We made ${trials.length} lists with ${orders} invented orders each, and asked Qwen3 0.6B for one order in every list. We wrote the start of its reply, “Order ${t.order} is on shelf”, and it filled in the number. Your order is on list ${exampleIndex(trials) + 1}. Another model or another list can give other counts.</p>`);
  const n = hits(trials, spot).filter(Boolean).length;
  const baseline = hits(trials, FIRST).filter(Boolean).length;
  const verdict = n === trials.length ? 'This position worked on all the lists. A program has to find the line before it can move it.' :
    n === baseline ? 'The number right is the same as in the middle. Look at which lists worked.' :
      `Compared with the middle, this position got ${Math.abs(n - baseline)} ${n > baseline ? 'more' : 'fewer'} right.`;
  if (at === 4) return { path, at, board, hint: 'The same test on every list', head: `On ${line(t, spot)} it’s right in ${n} of ${trials.length} lists.`,
    copy: `<p>${verdict}</p><p>Move the slider to see what the model said in each list.</p>${note}`, actions: go('next', '', 'Choose a repair') };
  const last = ran.at(-1);
  const left = Object.keys(repairs).filter((key) => !rows.includes(key === 'match' ? key : Number(key)));
  const actions = left.map((key) => choice('run', key, repairs[key])).join('');
  if (ran.includes('match')) return { path, at, board, hint: 'Done', done: true, head: 'Looked up first, it’s right in every list.',
    copy: `<p>An ordinary program searched for the exact order number. The model read ${count(t.match.pieces)} pieces instead of ${count(t.records[0].pieces)}.</p><p>${hits(trials, 0).every(Boolean) ? 'The first line worked just as often here. To put the order there, a program has to find it anyway.' : 'So a text can fit into the window and still be read wrongly. Give the model the part that it needs.'}</p>${note}`, actions };
  return { path, at, board, hint: 'Goal: a repair for every list', head: last === undefined ? 'What should the shop do?' : last === 0 ? 'The first line works in all of these lists.' : `On the last line it’s right in ${hits(trials, 10).filter(Boolean).length} of ${trials.length}.`,
    copy: `<p>${last === undefined ? 'Choose a repair. It runs on all the lists, and you can compare.' : last === 0 ? 'To put an order there, a program first has to find it among 501. Does the model then still need the other lines?' : 'That beats line 251. Would you accept it for a customer’s parcel?'}</p>${note}`, actions };
};

export const memory = {
  needs: ['packs', 'positions'],
  start: () => ({ at: 0, out: [], short: false, asked: true, sent: false, saved: {}, reuse: null, spot: FIRST, tries: [], ran: [], list: 0 }),
  act(state, name, value, which, { packs, positions }) {
    const { at } = state;
    const fresh = { asked: false, sent: false };
    if (at < 2) {
      const { out, short, asked, sent, saved } = state;
      const { kept } = packed(state, packs);
      if (name === 'pack' && chat.includes(value)) return { ...state, ...fresh, out: out.includes(value) ? out.filter((x) => x !== value) : [...out, value].sort() };
      if (name === 'short' && !out.includes('story')) return { ...state, ...fresh, short: !short };
      if (name === 'ask' && !asked) return { ...state, asked: true };
      if (name === 'send' && asked && !sent) return { ...state, sent: true };
      if (name === 'next' && sent && enough(jobs[at], kept)) return { ...state, ...fresh, at: at + 1, saved: { ...saved, [jobs[at]]: kept } };
      return state;
    }
    if (at === 2) {
      if (name === 'reuse' && state.saved[value]) return { ...state, reuse: value };
      if (name === 'next' && state.reuse && enough('oven', state.saved[state.reuse])) return { ...state, at: 3, list: exampleIndex(positions.trials) };
      return state;
    }
    if (at === 3) {
      const { spot, tries } = state;
      const t = positions.trials.find((x) => x.order === ORDER);
      if (name === 'move' && tries.length && t.records[Number(value)]) {
        const to = Number(value);
        return { ...state, spot: to, tries: tries.includes(to) ? tries : [...tries, to] };
      }
      if (name === 'try' && !tries.includes(spot)) return { ...state, tries: [...tries, spot] };
      if (name === 'next' && spot !== FIRST && tries.includes(spot)) return { ...state, at: 4 };
      return state;
    }
    if (name === 'set' && which === 'list' && positions.trials[value]) return { ...state, list: Number(value) };
    if (at === 4 && name === 'next') return { ...state, at: 5 };
    const run = value === 'match' ? value : Number(value);
    if (at === 5 && name === 'run' && Object.hasOwn(repairs, value) && !state.ran.includes(run)) return { ...state, ran: [...state.ran, run] };
    return state;
  },
  draw(state, { packs, positions }) {
    return state.at < 2 ? packing(state, packs) : state.at === 2 ? visitor(state, packs) : state.at === 3 ? shelf(state, positions) : lists(state, positions);
  },
  tell(state, data) {
    const { packs, positions } = data;
    const { head } = this.draw(state, data);
    if (state.at < 2) {
      const { kept } = packed(state, packs);
      return `${head} ${state.asked && !state.sent ? `The model answers: ${recorded(packs, jobs[state.at], kept)}` : `The model gets: ${kept.map((key) => names[key]).join(', ') || 'only the question'}.`}`;
    }
    if (state.at === 2) return `${head} ${state.reuse ? recorded(packs, 'oven', state.saved[state.reuse]) : ''}`;
    if (state.at === 3) {
      const t = positions.trials[exampleIndex(positions.trials)];
      return `${head} Order ${t.order} on ${line(t, state.spot)}. The list says ${t.shelf}. ${state.tries.includes(state.spot) ? `The model says shelf ${t.records[state.spot].number}.` : ''}`;
    }
    const t = positions.trials[state.list];
    return `${head} List ${state.list + 1}, order ${t.order}, right shelf ${t.shelf}.`;
  },
};
