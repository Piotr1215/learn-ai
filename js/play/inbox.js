// The labels on the test inbox are never passed to trainInbox.
// We save only decisions in the activity history, so a replay is exact.
import { scoreMail, trainInbox } from '../adapter.js';
import { lines } from '../draw.js';
import { escape, percent } from '../html.js';
import { choice, go, look, more, quiet, slip } from '../kit.js';

const path = ['Your rule', 'Baseline', 'Examples', 'Training', 'Test', 'Inbox'];
export const testIds = [36, 39, 37, 38];
export const batches = [[3, 0, 1, 2], [4, 7, 6, 5], [10, 9, 8, 11]];
const incoming = [[35, 32, 34, 33], [42, 43, 41, 40], [45, 46, 44, 47], [13, 14, 12, 15], [19, 16, 17, 18], [21, 20, 23, 22], [25, 27, 24, 26], [31, 29, 30, 28]];
const started = new WeakMap();
const labelled = (state) => batches.slice(0, state.batch + 1).flat();
const flip = (list, i) => list.includes(i) ? list.filter(n => n !== i) : [...list, i];
const ready = (s) => s.at === 0 ? s.keep.length > 0 && s.keep.length < testIds.length : s.flags.length > 0 && s.flags.length < labelled(s).length;
const run = (inbox, labels) => {
  if (!started.has(labels)) started.set(labels, trainInbox(inbox, labels.ids, labels.yes));
  return started.get(labels);
};

const tag = (yes) => `<span class="priority${yes ? ' first' : ''}">${yes ? '★ First' : '☆ Later'}</span>`;
const mailbox = (inbox, ids, flags) => `<div class="priority-list">${ids.map(i => {
  const yes = flags.includes(i);
  return `<button type="button" class="mail-row" data-act="mark" data-value="${i}" aria-pressed="${yes}" aria-label="Answer first. ${escape(inbox.messages[i].text)}"><span>${escape(inbox.messages[i].text)}</span>${tag(yes)}</button>`;
}).join('')}</div>`;

export function compareMail(inbox, state, file) {
  const rows = testIds.map(i => {
    const mail = inbox.messages[i];
    const trained = scoreMail(mail, file);
    return { text: mail.text, user: state.keep.includes(i), base: scoreMail(mail).first, after: trained.first, chance: trained.chance };
  });
  const correct = (key) => rows.filter(r => r.user === r[key]).length;
  return { rows, before: correct('base'), after: correct('after') };
}

const answers = (rows, trained) => `<table class="mail-test"><thead><tr><th scope="col">Your test inbox</th><th scope="col">You</th><th scope="col">Original</th>${trained ? '<th scope="col">Trained</th>' : ''}</tr></thead><tbody>${rows.map(r => {
  const mark = (v, label) => `<td data-col="${label}"${v !== r.user ? ' class="no"' : ''}>${v !== r.user ? '<span aria-label="Disagrees">✗</span> ' : ''}${v ? 'First' : 'Later'}${label === 'Trained' ? `<small>${percent(r.chance, 1)} first</small>` : ''}</td>`;
  return `<tr><th scope="row">${escape(r.text)}</th>${mark(r.user, 'You')}${mark(r.base, 'Original')}${trained ? mark(r.after, 'Trained') : ''}</tr>`;
}).join('')}</tbody></table>`;
const revise = (state) => (state.batch < batches.length - 1 ? choice('extend', '', 'Teach with more mail') : '') + choice('edit', '', 'Review my labels');
const graph = (trace) => {
  const max = Math.max(1, Math.ceil(Math.max(...trace.map(p => p.loss)) * 2) / 2);
  const title = `Loss on your examples · ${trace[0].loss.toFixed(3)} → ${trace.at(-1).loss.toFixed(3)}`;
  return lines([{ name: title, values: trace.map(t => t.loss), fill: '#356ACA' }], { steps: trace.length - 1, max, aria: title });
};
const testSummary = (n) => `${n} of ${testIds.length} agree with you.`;

export const lora = {
  needs: ['inbox'],
  start: () => ({ at: 0, keep: [], flags: [], batch: 0, page: 0, previous: null, labels: null, attached: true, delivery: 0 }),
  act(state, name, value) {
    const { at, page, batch } = state;
    const i = Number(value);
    if (name === 'mark' && at === 0 && testIds.includes(i)) return { ...state, keep: flip(state.keep, i) };
    if (name === 'mark' && at === 2 && batches[page].includes(i)) return { ...state, flags: flip(state.flags, i) };
    if (name === 'reserve' && at === 0 && ready(state)) return { ...state, at: 1 };
    if (name === 'teach' && at === 1) return { ...state, at: 2 };
    if (name === 'pages' && at === 2 && Number.isInteger(i) && i >= 0 && i <= batch) return { ...state, page: i };
    if (name === 'fit' && at === 2 && ready(state)) {
      return { ...state, at: 3, previous: state.labels, labels: { ids: labelled(state), yes: state.flags } };
    }
    if (name === 'test' && at === 3) return { ...state, at: 4 };
    if (name === 'extend' && at >= 4 && batch + 1 < batches.length) return { ...state, at: 2, batch: batch + 1, page: batch + 1 };
    if (name === 'edit' && at >= 4) return { ...state, at: 2, page: 0 };
    if (name === 'apply' && at >= 4) return { ...state, at: 5, attached: value === 'mine' };
    if (name === 'delivery' && at === 5) return { ...state, delivery: (state.delivery + 1) % incoming.length };
    return state;
  },
  draw(state, { inbox }) {
    const { at, flags, keep, page, batch, labels, previous, attached, delivery } = state;
    const progress = { path, at };
    if (at === 0) return {
      ...progress, hint: 'Before training', head: 'Which customers would you answer first?',
      board: look(mailbox(inbox, testIds, keep)),
      copy: '<p>Star the messages that should go to the front of your queue. Leave the others for later.</p><p>You decide what counts. Maybe a deadline matters to you, or a customer who’s upset.</p>'
        + quiet(ready(state) ? 'We’ll save your answers to check the model later. It won’t train on these messages.' : 'Give yourself at least one of each so you can test both decisions.'),
      actions: ready(state) ? go('reserve', '', 'Set these aside and test the original') : '',
    };
    if (at === 1) {
      const { before, rows } = compareMail(inbox, state);
      return {
        ...progress, board: look(answers(rows, false)), hint: 'Qwen3 0.6B before fine-tuning', head: testSummary(before),
        copy: '<p>We asked Qwen if each message should go to the front. It said yes to all four. That leaves you with the same queue.</p><p>Keep this test inbox closed. Teach the model your rule with different examples.</p>',
        actions: go('teach', '', 'Open the training inbox'),
      };
    }
    if (at === 2) {
      const pages = batch === 0 ? '' : `<div class="row">${batches.slice(0, batch + 1).map((_, i) => choice('pages', i, 'Batch ' + (i + 1), { on: page === i })).join('')}</div>`;
      return {
        ...progress, hint: 'Your teaching examples', head: 'Apply the same rule to this mail.',
        board: pages + look(mailbox(inbox, batches[page], flags)),
        copy: `<p>Star the messages to answer first. Every other message teaches “later”.</p><p><b>${flags.length} first · ${labelled(state).length - flags.length} later</b></p>`
          + (ready(state) ? '<p>Train a small add-on using just these labels. Qwen’s original weights stay fixed.</p>' : quiet('Include an example of each.')),
        actions: ready(state) ? go('fit', '', `Train on my ${labelled(state).length} examples`) : '',
      };
    }
    const { adapter, trace } = run(inbox, labels);
    const total = labels.ids.length;
    if (at === 3) {
      const id = labels.ids.find(i => scoreMail(inbox.messages[i]).first !== flags.includes(i)) ?? labels.ids[0];
      const mail = inbox.messages[id];
      const start = scoreMail(mail), end = scoreMail(mail, adapter);
      const change = slip(`You marked this “${flags.includes(id) ? 'first' : 'later'}”`, `<p>${escape(mail.text)}</p><p>Chance of “first” <b>${percent(start.chance)} → ${percent(end.chance)}</b></p>`, 'answer');
      return {
        ...progress, board: graph(trace) + look(change), hint: 'Trained here in your browser',
        head: `${trace.at(-1).right} of ${total} teaching examples now match.`,
        copy: `<p>In one step the model makes ${total} guesses, measures the errors against your labels and adjusts the add-on once. Your browser just ran ${trace.length - 1} steps.</p><p>It changed only the add-on’s 1,026 numbers. Does it also agree with you on the mail you set aside?</p>`,
        actions: go('test', '', 'Run my reserved test'),
      };
    }
    const { rows, before, after } = compareMail(inbox, state, adapter);
    if (at === 4) {
      const prior = previous ? compareMail(inbox, state, run(inbox, previous).adapter).after : before;
      const title = after > prior ? 'More of your choices match.' : after < prior ? 'Fewer of your choices match.' : 'The score stayed the same.';
      const feedback = after < rows.length
        ? batch < batches.length - 1
          ? 'A cross marks a disagreement. See whether more examples help it recognise your rule.'
          : 'A cross marks a disagreement. Even with consistent labels, twelve examples can leave gaps.'
        : 'It matches your rule on this small check. Try it on another delivery before trusting it with a real inbox.';
      return {
        ...progress, board: look(answers(rows, true)), hint: previous ? 'Compared with your last run' : 'Compared with the original',
        head: `${prior}/${rows.length} → ${after}/${rows.length}. ${title}`,
        copy: `<p>These messages never went into training. ${feedback}</p>`
          + (previous ? quiet('Once you use these results to revise the examples, this is a practice check. Keep fresh mail for a final test.') : ''),
        actions: go('apply', 'mine', 'Use my add-on on new mail') + revise(state),
      };
    }
    const messages = incoming[delivery].map(i => {
      const message = inbox.messages[i];
      return { text: message.text, ...scoreMail(message, attached ? adapter : null) };
    });
    const display = (first) => {
      const items = messages.filter(m => m.first === first);
      return `<div class="priority-bin"><h3>${first ? '★ Answer first' : 'Can wait'}</h3>${items.map(m => `<div><span>${escape(m.text)}</span><b>${percent(m.chance, 0)}</b></div>`).join('') || quiet('No messages')}</div>`;
    };
    const download = `<a class="save-model" download="my-shop.json" href="data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(adapter))}">Download my add-on</a>`;
    return {
      ...progress, done: true, board: look(display(true) + display(false)) + quiet('The percentage is the model’s chance of choosing “first” over “later”.'),
      hint: `Fresh mail · Delivery ${delivery + 1}`, head: attached ? 'Your add-on is sorting the inbox.' : 'The original is sorting the same inbox.',
      copy: `<p>${attached ? 'Take the add-on out. Which messages change places?' : 'Your rule lives in those extra weights. You can put them back without training again.'}</p><p>${download}</p>`
        + more('Use it on your computer', '<p>The file contains only the learned numbers and model settings. <a download href="tools/inbox.py">Download the Python program</a> and put both files in the same folder.</p><p>With uv installed, run this in that folder. It downloads Qwen3 0.6B and runs it locally.</p><pre class="local-apply">uv run --with torch==2.16.0 --with transformers==5.27.1 python inbox.py my-shop.json "My party is tonight and the cups are not here yet."</pre>'),
      actions: go('apply', attached ? 'bare' : 'mine', attached ? 'Remove my add-on' : 'Put my add-on back') + choice('delivery', '', 'Next delivery') + revise(state),
    };
  },
  tell(state, data) {
    if (state.at === 0 || state.at === 2) return `${(state.at === 0 ? state.keep : state.flags).length} marked first. All other messages can wait.`;
    return this.draw(state, data).head;
  },
};
