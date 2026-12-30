// Use the measured length of the entire formatted input. Counting just the
// visible words misses the question, separators and model-specific framing.
import { escape } from '../html.js';
import { count, look, more, quiet, slider, slip } from '../kit.js';

const path = ['Resize the window', 'Shorten the story', 'Find a shelf'];
const names = { hours: 'Opening day', maya: 'Replacement', story: 'Shop story', short: 'Summary', cat: 'Cat', candles: 'Candles' };
const limits = { room: [71, 240], time: [2, 5], short: [0, 1], spot: [0, 10], list: [0, 11] };
const control = (key, title, s, words) => slider(key, title, { min: limits[key][0], max: limits[key][1], step: 1, value: s[key], words });
const output = row => escape(row.reply.replaceAll('**', '')) + (row.stopped ? '' : '…');
const total = (row, data) => row.input + data.answer;

// This app keeps the newest complete messages. Another app might reject
// a request, ask for a new conversation or summarise old messages.
export function fit(data, job, room, time, short) {
  const keys = data.messages.slice(0, time).map(k => short && k === 'story' ? 'short' : k);
  const { rows } = data.tasks[job];
  for (let i = 0; i <= keys.length; i++) {
    const kept = keys.slice(i), row = rows[kept.join('+')];
    if (total(row, data) > room) continue;
    const next = i ? total(rows[keys.slice(i - 1).join('+')], data) : 0;
    return { keys, kept, row, free: room - total(row, data), next };
  }
  throw new RangeError('The question and the reply reserve must fit.');
}

function windowBar({ keys, kept, row, free }, data, room) {
  const messages = kept.map(k => `<span class="${k === 'short' ? 'story' : k}" style="flex:${data.size[k]}" title="${names[k]}">${keys.indexOf(k) + 1}</span>`).join('');
  const question = row.input - kept.reduce((n, k) => n + data.size[k], 0);
  return `<div class="window" role="img" aria-label="In the window: ${kept.map(k => names[k]).join(', ') || 'no messages'}. Question and formatting, ${question} tokens. ${data.answer} reserved for the reply. ${free} spare.">
    <div class="frame" style="flex:${room}">${messages}<span style="flex:${question}">?</span><span class="free" style="flex:${free}"></span><span class="reserved" style="flex:${data.answer}">${data.answer}</span></div>
    <div class="beyond" style="flex:${limits.room[1] - room}"></div></div>` +
    quiet(`${row.input} input tokens including the question · ${data.answer} for the reply · ${free} spare`);
}

function replay(s, data) {
  const result = fit(data, 'maya', s.room, s.time, 0);
  const { kept, keys, row, next } = result;
  const messages = keys.map(k => {
    const missing = !kept.includes(k);
    const text = k === 'story' ? more('The shop’s story', `<p tabindex="0">${escape(data.texts.story)}</p>`) : `<p>${escape(data.texts[k])}</p>`;
    return `<li class="${k}${missing ? ' gone' : ''}">${text}<b>${missing ? 'Out' : 'In'}</b></li>`;
  }).join('');
  const day = kept.includes('hours'), item = kept.includes('maya');
  const head = day ? 'Both facts are in view.' : item ? 'Maya’s pickup day just fell out.' : 'Both details are outside the window.';
  const reason = day ? 'Pip can see Saturday and the blue teapot. Drag the window size down until the first message drops out. The chat still shows it.' :
    item ? 'The replacement is still in view. The model has no opening day to rely on, so it guesses.' : 'The model can still produce a fluent reply. It has no evidence for the item or the day.';
  const goal = next ? `At <b>${next} tokens</b> the next whole message fits. Until then, the reply stays the same.` : 'Every message fits. Making the window bigger adds no information.';
  return {
    board: `<div class="replay">${control('time', 'Replay the chat', s, `${s.time} of ${data.messages.length} messages`)}
      <ol class="chat">${messages}</ol>${control('room', 'Context window', s, `${s.room} tokens`)}
      ${windowBar(result, data, s.room)}${look(slip('Pip’s reply to Maya', `<p>${output(row)}</p>`, 'answer'))}</div>`,
    hint: 'Recorded Qwen3 replies · adjustable limit', head,
    copy: `<p>${reason}</p><p>${goal}</p>` +
      quiet('This app keeps the newest complete messages first. It reserves space for the reply. Rewind the chat to see when the problem began.') +
      more('What goes to the model?', `<p>${escape(data.tasks.maya.ask)}</p><p>We put the messages marked “In” before that question. We measured the whole input, including the model’s formatting. Your settings select a recorded answer. This page sends nothing.</p>`),
  };
}

function compare(s, data) {
  const tasks = ['maya', 'candles', 'oven'].map(k => fit(data, k, s.room, 5, s.short));
  const [maya, website, visitor] = tasks;
  const example = (title, state, evidence) => `<div class="context-reply"><h4>${title}</h4><p>${output(state.row)}</p><p class="${evidence ? 'yes' : 'no'}">${evidence ? 'The source fits' : 'Missing evidence'} · ${state.row.input} input tokens</p></div>`;
  const hasDay = maya.kept.includes('hours');
  const written = website.kept.includes('story');
  const story = s.short ? escape(data.texts.short) : '“Later we added candles, because a neighbour made them and had no place to sell them.”';
  return {
    board: `<div class="comparison"><div class="sliders">${control('short', 'Shop story', s, s.short ? 'Summary' : 'Full') }${control('room', 'Window', s, `${s.room} tokens`)}</div>
      ${slip(`${s.short ? 'Whole summary' : 'From the original'} · ${data.size[s.short ? 'short' : 'story']} tokens`, `<p>${story}</p>`)}
      ${look(example('Maya · What can I pick up, and when?', maya, hasDay) +
        example('Website · Why do we sell candles?', website, written) +
        example('Visitor · Where can I warm my hands?', visitor, visitor.kept.includes('story')))}</div>`,
    hint: 'Same five messages · three recorded replies',
    head: s.short ? 'The summary lost two details.' : hasDay ? 'There’s room for every detail.' : written ? 'The story fits. The opening day doesn’t.' : 'The story itself no longer fits.',
    copy: `<p>Keep all five messages. Switch between the full story and the summary. Watch who benefits.</p><p>${s.short ?
      `The summary saves ${data.size.story - data.size.short} tokens. ${hasDay ? 'Maya gets both facts.' : 'Make room for Maya’s opening day, too.'} No amount of space brings back the neighbour or the oven once they’re left out of the summary.` :
      'A neighbour needed a place to sell candles. Visitors warm their hands by the old oven. Both facts come from the full story.'}</p>` +
      quiet('Each question has its own length. The same window can hold different messages for different questions.') +
      more('Read the original story', `<p>${escape(data.texts.story)}</p>`),
  };
}

function shelves(s, { trials, orders }) {
  const t = trials[s.list], record = t.records[s.spot];
  const row = (title, select) => {
    const good = trials.map(list => select(list).number === list.shelf);
    return `<div class="list-run"><p><b>${title}</b><span>${good.filter(Boolean).length} of ${trials.length} right · ${count(select(t).pieces)} tokens</span></p>
      <div class="shelf-hits" aria-hidden="true">${good.map((hit, i) => `<span class="${hit ? 'yes' : 'no'}${i === s.list ? ' picked' : ''}">${hit ? '✓' : '×'}</span>`).join('')}</div></div>`;
  };
  const n = trials.filter(list => list.records[s.spot].number === list.shelf).length;
  return {
    board: `<div class="order-check">${control('spot', `Move order ${t.order}`, s, `Line ${record.at + 1} of ${orders}`)}
      ${slip(`List ${s.list + 1} · Order ${t.order} belongs on shelf ${t.shelf}`, `<p class="draft">Pip says <strong class="${record.number === t.shelf ? 'yes' : 'no'}">shelf ${record.number}</strong>${record.number === t.shelf ? ' ✓' : ' ✗'}</p>`)}
      ${control('list', 'Inspect another list', s, `${s.list + 1} of ${trials.length}`)}
      ${look(row(`Line ${record.at + 1}`, x => x.records[s.spot]) + (s.spot ? row('First line', x => x.records[0]) : '') + row('Look up the order first', x => x.match))}
    </div>`,
    hint: 'All 501 orders fit · recorded with Qwen3',
    head: `Line ${record.at + 1} worked on ${n} of ${trials.length} lists.`,
    copy: `<p>Here the model has its usual large window. Move the order to another line. Every other order stays in the same relative order.</p>
      <p>${record.number !== t.shelf ? 'The model saw the right shelf and still gave the wrong one.' : n === trials.length ? 'This position worked on every list we tried.' : 'That works for this order. Check the crosses on the other lists.'}</p>
      <p>To put the right line first, a program must find it. Send only that line and Pip sees <b>${count(t.match.pieces)} tokens</b> instead of ${count(record.pieces)}.</p>` +
      more('How we tested the lists', `<p>We asked for one shelf in each of ${trials.length} invented lists. We moved just that line, then asked again. Each column shows one list. A check means the recorded shelf matches the list. These results depend on the model and the lists.</p>`),
  };
}

export const memory = {
  needs: ['window', 'positions'],
  start: () => ({ at: 0, room: 210, time: 5, short: 0, spot: 5, list: 3, resized: false, compared: false, moved: false }),
  act(s, name, value, which) {
    const n = Number(value);
    if (!Number.isInteger(n)) return s;
    if (name === 'stage') return n >= 0 && n < path.length && n !== s.at ? { ...s, at: n } : s;
    if (name !== 'set' || !Object.hasOwn(limits, which) || n < limits[which][0] || n > limits[which][1] || s[which] === n) return s;
    return { ...s, [which]: n, resized: s.resized || which === 'room', compared: s.compared || which === 'short', moved: s.moved || which === 'spot' };
  },
  draw(s, data) {
    const view = s.at === 0 ? replay(s, data.window) : s.at === 1 ? compare(s, data.window) : shelves(s, data.positions);
    return { ...view, path, freeSteps: true, at: s.at, actions: '', done: s.moved && s.compared && s.resized };
  },
  tell(s, data) {
    const { head } = this.draw(s, data);
    return s.at === 0 ? `${head} ${fit(data.window, 'maya', s.room, s.time, 0).row.reply}` : head;
  },
};
