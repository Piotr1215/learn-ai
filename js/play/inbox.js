// A real rank-one add-on trained here on the visitor's labels. The test inbox
// never enters trainInbox. Only choices, not derived results, enter history.
import { initialFactors, scoreMail, trainInbox, vector } from '../adapter.js';
import { escape, percent, number } from '../html.js';
import { choice, go, look, quiet, slip } from '../kit.js';

const path = ['Test inbox', 'Teaching mail', 'Held-out test', 'Weights', 'Fresh mail'];
export const testIds = [36, 39, 37, 38];
export const batches = [[3, 0, 1, 2], [4, 7, 6, 5], [10, 9, 8, 11]];
const incoming = [[35, 32, 34, 33], [42, 43, 41, 40], [45, 46, 44, 47], [13, 14, 12, 15], [19, 16, 17, 18], [21, 20, 23, 22], [25, 27, 24, 26], [31, 29, 30, 28]];
const started = new WeakMap();
const labelled = state => batches.slice(0, state.batch + 1).flat();
const flip = (list, i) => list.includes(i) ? list.filter(n => n !== i) : [...list, i];
const mixed = (ids, yes) => ids.some(i => yes.includes(i)) && ids.some(i => !yes.includes(i));
const run = (inbox, labels) => {
  if (!started.has(labels)) started.set(labels, trainInbox(inbox, labels.ids, labels.yes));
  return started.get(labels);
};
const tag = yes => `<span class="priority${yes ? ' first' : ''}">${yes ? '★ First' : '☆ Later'}</span>`;
const mailbox = (inbox, ids, flags) => `<div class="priority-list">${ids.map(i => {
  const yes = flags.includes(i);
  return `<button type="button" class="mail-row" data-act="mark" data-value="${i}" aria-pressed="${yes}" aria-label="${escape(inbox.messages[i].text)}. ${yes ? 'First' : 'Later'}. Select to change."><span>${escape(inbox.messages[i].text)}</span>${tag(yes)}</button>`;
}).join('')}</div>`;

export function compareMail(inbox, state, file) {
  const rows = testIds.map(i => {
    const mail = inbox.messages[i];
    const trained = scoreMail(mail, file);
    return { text: mail.text, user: state.keep.includes(i), base: scoreMail(mail).first, after: trained.first, chance: trained.chance };
  });
  const correct = key => rows.filter(r => r.user === r[key]).length;
  return { rows, before: correct('base'), after: correct('after') };
}
const answers = rows => `<table class="mail-test"><thead><tr><th scope="col">Held-out message</th><th scope="col">You</th><th scope="col">Original</th><th scope="col">Add-on</th></tr></thead><tbody>${rows.map(r => {
  const cell = (v, label) => `<td data-col="${label}"${v !== r.user ? ' class="no"' : ''}>${v !== r.user ? '<span aria-label="Disagrees">✗</span> ' : ''}${v ? 'First' : 'Later'}</td>`;
  return `<tr><th scope="row">${escape(r.text)}</th>${cell(r.user, 'You')}${cell(r.base, 'Original')}${cell(r.after, 'Add-on')}</tr>`;
}).join('')}</tbody></table>`;
const download = adapter => `<a class="save-model" download="my-shop.json" href="data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(adapter))}">Download my add-on</a>`;

export const lora = {
  needs: ['inbox'],
  start: () => ({ at: 0, keep: [], flags: [], batch: 0, page: 0, labels: null, previous: null, selected: testIds[0], delivery: 0, testRevised: false }),
  act(state, name, value) {
    const i = Number(value);
    if (name === 'stage' && Number.isInteger(i) && i >= 0 && i < path.length && (i === 0 || (i === 1 && mixed(testIds, state.keep)) || (i >= 2 && state.labels))) return { ...state, at: i };
    if (name === 'mark' && state.at === 0 && testIds.includes(i)) return { ...state, keep: flip(state.keep, i), testRevised: state.testRevised || Boolean(state.labels) };
    if (name === 'mark' && state.at === 1 && batches[state.page].includes(i)) return { ...state, flags: flip(state.flags, i) };
    if (name === 'pages' && state.at === 1 && Number.isInteger(i) && i >= 0 && i < batches.length) return { ...state, batch: Math.max(state.batch, i), page: i };
    if (name === 'fit' && state.at === 1 && mixed(labelled(state), state.flags)) return { ...state, at: 2, previous: state.labels, labels: { ids: labelled(state), yes: state.flags.filter(n => labelled(state).includes(n)) } };
    if (name === 'inspect' && state.at === 3 && testIds.includes(i)) return { ...state, selected: i };
    if (name === 'delivery' && state.at === 4 && Number.isInteger(i) && i >= 0 && i < incoming.length) return { ...state, delivery: i };
    return state;
  },
  draw(state, { inbox }) {
    const { at, keep, flags, page, batch, labels, selected, delivery } = state;
    const steps = { path, at, freeSteps: true, availableSteps: [true, mixed(testIds, keep), !!labels, !!labels, !!labels] };
    if (at === 0) {
      const { before } = compareMail(inbox, state);
      return { ...steps, board: slip('Pip’s test inbox', '<p>Select each message you would answer first. Select it again to leave it for later.</p>' + mailbox(inbox, testIds, keep)) + look(slip('Original model', `<p>It puts all four first. That matches <b>${before} of 4</b> of your choices.</p>`, 'answer')),
        hint: 'Keep this mail out of training', head: 'What should go first?', copy: `<p>Pip needs a useful queue for the shop. Decide which customers need an answer first; the rest can wait. Your test labels stay separate from the examples used to train.</p>${quiet(mixed(testIds, keep) ? 'Open Teaching mail to label different examples.' : 'Choose at least one first and one later so the test covers both decisions.')}`, actions: '' };
    }
    if (at === 1) {
      const ids = labelled(state), ready = mixed(ids, flags);
      const changed = state.labels && (ids.join(',') !== state.labels.ids.join(',') || ids.some(i => flags.includes(i) !== state.labels.yes.includes(i)));
      const pages = batches.map((_, i) => choice('pages', String(i), i <= batch ? `Mail ${i * 4 + 1}–${i * 4 + 4}` : `Add mail ${i * 4 + 1}–${i * 4 + 4}`, { on: i === page })).join('');
      const train = ready ? go('fit', '', `Train on ${ids.length} labelled messages`) : '';
      return { ...steps, board: slip('Teaching mail for Pip', `<p>Select messages to answer first. The others teach “later”.</p>${mailbox(inbox, batches[page], flags)}<p>${pages}</p><p><b>${flags.filter(i => ids.includes(i)).length} first · ${ids.filter(i => !flags.includes(i)).length} later</b></p>${train}`),
        hint: 'Different mail from the test inbox', head: 'Show the model your rule', copy: `<p>Every label is an example. Qwen has already read these messages. Its saved numbers stay fixed while this browser trains a small add-on on your choices.</p>${changed ? '<p>Your changes have not been trained yet. Train again to use them.</p>' : ready ? '<p>Training is a real calculation here. Start it when the labels are ready.</p>' : quiet('Include at least one first and one later.')}`, actions: '' };
    }
    const { adapter, trace } = run(inbox, labels);
    const { before, after, rows } = compareMail(inbox, state, adapter);
    if (at === 2) {
      const prior = state.previous ? compareMail(inbox, state, run(inbox, state.previous).adapter).after : before;
      return { ...steps, board: look(slip('Held-out test: mail it did not train on', answers(rows) + `<p>Original: <b>${before} of 4</b> match your labels. With your add-on: <b>${after} of 4</b>${state.previous ? ` (previous run: ${prior} of 4)` : ''}.</p>`, 'answer')),
        hint: 'Check the same mail as before', head: `${after} of 4 match your choices`, copy: `<p>Your browser trained for ${trace.length - 1} steps on ${labels.ids.length} teaching messages. Loss fell from ${trace[0].loss.toFixed(3)} to ${trace.at(-1).loss.toFixed(3)} on those examples. These four were held back.</p><p>${after === 4 ? 'This small check matches your choices. Try a fresh delivery too.' : 'A cross marks a disagreement. Return to teaching mail and change a label or add examples, then train again.'}</p>${state.previous || state.testRevised ? quiet('After revising the examples or test labels using these results, this is a practice check. Use fresh mail for another check.') : ''}`, actions: '' };
    }
    if (at === 3) {
      const mail = inbox.messages[selected], input = vector(mail);
      const narrow = input.reduce((sum, value, i) => sum + value * adapter.down[i], 0);
      const changes = adapter.up.map(weight => narrow * weight);
      const beforeScore = scoreMail(mail), afterScore = scoreMail(mail, adapter);
      const initial = initialFactors(inbox.width);
      const factors = adapter.down.slice(0, 3).map((n, i) => `${number(initial.down[i], 6)} → ${number(n, 6)}`).join('; ');
      const picks = testIds.map((id, i) => choice('inspect', String(id), `Test message ${i + 1}`, { on: selected === id })).join('');
      const cell = i => `<tr><th scope="row">${i ? 'Later (No)' : 'First (Yes)'}</th><td>${number(mail.base[i], 3)}</td><td>${number(changes[i], 3)}</td><td>${number(mail.base[i] + changes[i], 3)}</td></tr>`;
      return { ...steps, board: slip('Choose a held-out message', `<p>${escape(mail.text)}</p>${picks}`) + look(slip('Scores for this message', `<table class="mail-test weight-test"><thead><tr><th scope="col">Answer</th><th scope="col">Frozen score</th><th scope="col">Add-on</th><th scope="col">Together</th></tr></thead><tbody>${cell(0)}${cell(1)}</tbody></table><p>Chance of first: ${percent(beforeScore.chance)} → <b>${percent(afterScore.chance)}</b>.</p>`, 'answer')) + `<p>${download(adapter)}</p>`,
        hint: 'The original stays fixed', head: 'Which weights moved?', copy: `<p>The original model’s weights and both answer rows are frozen. The add-on learns a down factor of 1,024 weights and an up factor of two. Their product adds a correction to those two rows; it does not overwrite them.</p><p>First three down weights, before → after: ${factors}. Up weights, before → after: ${adapter.up.map(n => `0 → ${number(n, 6)}`).join('; ')}.</p><p>The downloadable file contains all 1,026 learned weights.</p>`, actions: '' };
    }
    const items = incoming[delivery].map(i => {
      const mail = inbox.messages[i], original = scoreMail(mail), trained = scoreMail(mail, adapter);
      return `<div><span>${escape(mail.text)}</span><b>Original: ${original.first ? 'First' : 'Later'}<br>Add-on: ${trained.first ? 'First' : 'Later'}</b></div>`;
    }).join('');
    const deliveries = incoming.map((_, i) => choice('delivery', String(i), String(i + 1), { on: delivery === i })).join('');
    return { ...steps, done: true, board: look(`<div class="priority-bin"><h3>Delivery ${delivery + 1}: fresh mail</h3>${items}</div>`) + slip('Another delivery', deliveries),
      hint: 'Fresh mail', head: 'Compare the decisions', copy: '<p>These messages were neither examples nor held-out test mail. Compare the original with your add-on on the same delivery. Try another delivery or return to your examples. The add-on can be downloaded from Weights.</p>', actions: '' };
  },
  tell(state, data) {
    if (state.at === 0 || state.at === 1) return `${(state.at === 0 ? state.keep : state.flags).length} marked first. Other messages can wait.`;
    return this.draw(state, data).head;
  },
};
