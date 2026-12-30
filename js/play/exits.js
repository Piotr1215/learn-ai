// Watch a guess form and decide when to stop, turn the decision into a rule, then see what a matching first word is worth.
import { escape } from '../html.js';
import { choice, choices, go, look, more, slip, table } from '../kit.js';
import { name } from './looking.js';

const path = ['Stop or wait', 'Make a rule', 'Longer replies', 'The missing layer'];
export const FROM = 20, END = 28;
const rounds = [1, 6]; // the shop notice, then Maya’s parcel
const notes = ({ second: { exits } }) => [...exits.first, ...exits.later];
const say = (guess) => name(guess.text);
const said = (guess) => { const word = say(guess); return /^(a space|a new line|end of the text)$/.test(word) ? word : `“${escape(word)}”`; };
const sure = (note, k) => note.layers[k].share >= 0.8;
const thrice = (note, k) => k >= FROM + 2 && [1, 2].every((n) => note.layers[k - n].text === note.layers[k].text);
export const rules = { sure, thrice, late: (_, k) => k === 26 };
// Where a rule stops. A rule that never fires lets all layers run.
export const stop = (note, rule) => { for (let k = FROM; k < END; k += 1) if (rules[rule](note, k)) return k; return END; };
export const keeps = (note, k) => note.layers[k].text === note.layers[END].text;

// Collapse consecutive drafts with the same leading word. Keep the chosen
// draft separate so that waiting changes the visible record.
const guesses = (note, to, mark) => {
  const versions = [];
  for (let k=FROM; k<=to; k+=1) {
    const previous = versions.at(-1), token = note.layers[k];
    if (previous?.text === token.text) previous.last = k;
    else versions.push({ text:token.text, first:k, last:k });
  }
  const route = versions.map(v => {
    const active = v.first <= mark && mark <= v.last;
    const label = v.first === v.last ? `Layer ${v.first}` : `Layers ${v.first} to ${v.last}`;
    return `<li${active ? ' class="selected"' : ''}><small>${label}</small><b>${escape(say(v))}</b></li>`;
  }).join('');
  const chosen = `${escape(note.text)} <mark>${escape(say(note.layers[mark]))}</mark>`;
  return slip(to === END ? 'Your draft' : 'Draft so far', chosen) + `<ol class="layer-trail" aria-label="Leading words in order">${route}</ol>`;
};

function watch(s, data) {
  const note = notes(data)[rounds[s.round]], end = note.layers[END], here = note.layers[s.layer];
  const base = { hint: `Qwen3 0.6B · after layer ${s.layer} of ${END}` };
  if (s.stopped === null) return { ...base,
    goal: 'Stop as early as you can, on the word the model will end with.',
    board: look(guesses(note, s.layer, s.layer)) + `<div class="row">${go('wait', 'next', 'One more layer')}${choice('stop', 'now', `Stop at ${said(here)}`)}</div>`,
    head: s.round ? 'Another page. When do you trust it?' : `Right now it would say ${said(here)}.`,
    copy: `<p>Each layer combines clues from the text. We read a rough guess from its unfinished work. ${sure(note,s.layer) ? 'This layer strongly favours its first choice.' : 'Other choices still have considerable support.'}</p><p>${s.round ? 'Use what you learned from the first page.' : 'Stopping early skips the remaining layers. Stop too early, and the word may still change.'}</p>` };
  const kept = keeps(note, s.stopped), full = s.stopped === END;
  return { hint: `Qwen3 0.6B · all ${END} layers`,
    goal: 'Compare the word you stopped at with the one at the end.',
    board: look(guesses(note, END, s.stopped)) + (s.round ? go('step', '1', 'Turn it into a rule') : go('step', 'again', 'Try another page')),
    head: full ? `You waited to the end for ${said(end)}.` : kept ? `At the end it still says ${said(end)}.` : `You stopped at ${said(note.layers[s.stopped])}. It ends with ${said(end)}.`,
    copy: `<p>${s.round ? `“lot” still led after layer 24, and earlier there was hardly any doubt. “mug” took the lead only after layer 27.` : `“ready” led four times in a row, and once it was very sure. Then “open” overtook it.`}</p><p>${full ? 'You were safe, and skipped nothing.' : kept ? 'You skipped some layers and kept the word. Was that skill or luck?' : 'The same choice can lead for several layers and still give way at the end.'}</p>` };
}

const labels = { sure: 'As soon as it’s very sure', thrice: 'Same word three times', late: 'Always after layer 26' };
function rule(s, data) {
  const pick = `<div class="row">${Object.entries(labels).map(([key, words]) => choice('rule', key, words, { on: s.rule === key })).join('')}</div>`;
  if (!s.rule) return { goal: 'Choose one rule that could decide when to stop on any page.',
    board: '<p>When would you stop?</p>' + pick, hint: 'The rules watch from layer 20 on', head: 'Which rule would you trust?',
    copy: '<p>We’ll try your rule on eight pages. On each one, compare the word where it stops with the word at the end.</p><p>“Very sure” means the leading piece has at least four fifths of the chance. “Three times” means in a row. If a rule never fires, all layers run.</p>' };
  const list = notes(data), kept = list.filter((n) => keeps(n, stop(n, s.rule))).length, early = list.filter((n) => stop(n, s.rule) < END), good = early.filter((n) => keeps(n, stop(n, s.rule))).length;
  const miss = early.find(n => !keeps(n,stop(n,s.rule))), k = stop(miss,s.rule);
  const contrast = slip('Your rule stopped at layer ' + k, `${escape(miss.text)} <mark>${escape(say(miss.layers[k]))}</mark>`)
    + slip('With every layer', `${escape(miss.text)} <mark>${escape(say(miss.layers[END]))}</mark>`);
  const report = table(['Page', 'Stop', 'Draft', 'Final'], ...list.map(n => {
    const pos = stop(n,s.rule);
    return [escape(n.text), pos, escape(say(n.layers[pos])), escape(say(n.layers[END]))];
  }));
  return { goal:'One place your rule changed the word. Compare another rule or look past the first word.',
    board: pick + look(contrast) + more('Compare all eight pages', `<div class="rule-pages">${report}</div>`) + go('step','2','Compare longer replies'),
    hint: `${kept} matches in all · ${list.length - early.length} ran to the end`, head: `It stopped early on ${early.length} pages and kept the word on ${good}.`,
    copy: `<p>${{ sure: 'Being sure in the middle doesn’t mean being done. “Ready” lost its lead despite the strong support.', thrice: 'A word can hold for three layers and still lose. “ready” and “meeting” did.', late: 'Layer 26 works for some pages. For others, the change comes after it.' }[s.rule]}</p><p>We tested whether the words match. A different word needn’t be a worse one.</p>` };
}

function whole(s, { 'stop-early': early }) {
  const note = early.notes[0], stops = Object.entries(note.stops), first = note.stops[END].first.trim();
  const line = ([k, r]) => `<div class="page-line${Number(k) === END ? ' mine' : ''}"><b>${Number(k) === END ? `All ${END} layers` : `Stop at layer ${k}`}</b><p>${escape(note.text)}${s.reply ? escape(r.text) : ` ${escape(first)} <span class="unwritten">…</span>`}</p></div>`;
  if (!s.reply) return { goal: `Here every stop from layer 24 on gives “${first}”. Would you stop at 24?`,
    board: stops.map(line).join('') + `<p>The model writes on, and stops at the same layer each time. What do you expect?</p><div class="row">${choices('reply', [['same', 'The same reply'], ['other', 'Different replies']])}</div>`,
    hint: 'Qwen3 0.6B · the same page, five times', head: 'The first word is safe.', copy: '<p>This is the best case for stopping early. The word at the end was there four layers before.</p>' };
  return { goal: 'Compare the first twelve pieces. What conclusions do the recordings support?',
    board: look(stops.map(line).join('')) + go('step','3','Test the rule on a new opening'),
    hint: 'Twelve pieces, always the likeliest', head: 'Same first word, five different replies.',
    copy: `<p>${s.reply === 'other' ? 'You expected a difference.' : 'You expected the same reply.'} Every new piece goes through the layers again. The same opening can lead to different continuations.</p><p>We haven’t timed the model or rated the writing. We can check one more claim about the words.</p>` };
}

function reversal(s, { 'stop-early': early }) {
  const page = early.notes[3];
  const sample = k => `<div class="page-line"><b>After layer ${k}</b><p>${escape(page.text)}<mark>${escape(page.stops[k].text)}</mark> …</p></div>`;
  return { goal:'Here all twelve pieces at layer 26 match the final version. Does that settle what happens in between?',
    board: look(sample(26) + (s.between ? sample(27) : '') + sample(28)) +
      (s.between ? '' : '<p>What will layer 27 give us?</p><div class="row">' + choices('between',[['same','The same text again'],['different','Something different']]) + '</div>'),
    hint:'Qwen3 0.6B · same input and fixed weights', done:Boolean(s.between),
    head: s.between ? 'It changed, then changed back.' : 'The missing layer',
    copy: s.between ? `${s.between === 'same' ? 'You expected a match.' : 'You predicted a change.'} The first word went from “time” to “the” and back. A layer adds information that can change the leader in either direction. A match at one point gives no guarantee that the next layer is redundant.` : 'This is a different page from the one you just saw. Make your prediction before revealing the middle draft.',
  };
}

export const layers = {
  needs: ['second', 'stop-early'],
  puzzle: [
    { commit: ['stop', 'wait'], reveals: [{ text: 'Then “open” overtook it', invented: true }] },
    { commit: ['rule'], reveals: [{ text: 'It stopped early on', invented: true }] },
    { commit: ['between'], reveals: [{ text:'the same day as the delivery', from:'stop-early' }] },
    { commit: ['reply'], reveals: [{ text: 'write a program that will calculate the total number of days', from: 'stop-early' }] },
  ],
  start: () => ({ at: 0, round: 0, layer: FROM, stopped: null, rule: '', reply: '', between: '' }),
  act(s, act, value) {
    if (s.at === 0 && s.stopped === null) {
      if (act === 'wait' && value === 'next') return { ...s, layer: s.layer + 1, stopped: s.layer + 1 === END ? END : null };
      if (act === 'stop' && value === 'now') return { ...s, stopped: s.layer };
    } else if (s.at === 0 && act === 'step') {
      if (!s.round && value === 'again') return { ...s, round: 1, layer: FROM, stopped: null };
      if (s.round && value === '1') return { ...s, at: 1 };
    } else if (s.at === 1) {
      if (act === 'rule' && Object.hasOwn(rules,value)) return { ...s, rule: value };
      if (act === 'step' && value === '2' && s.rule) return { ...s, at: 2 };
    } else if (s.at === 2 && act === 'reply' && !s.reply && ['same', 'other'].includes(value)) return { ...s, reply: value };
    if (s.at === 2 && s.reply && act === 'step' && value === '3') return { ...s, at:3 };
    if (s.at === 3 && !s.between && act === 'between' && ['same','different'].includes(value)) return { ...s, between:value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[watch, rule, whole, reversal][s.at](s, data) };
  },
  tell(s, data) {
    const view = layers.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
