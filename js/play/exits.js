// Watch a guess form and decide when to stop, turn the decision into a rule, then see what a matching first word is worth.
import { escape } from '../html.js';
import { choice, choices, go, look, more, slip, table } from '../kit.js';
import { name } from './looking.js';
import { sketch } from './sketch.js';

const path = ['Add a detail', 'Go to print?', 'Test a rule', 'Longer replies', 'A missing draft'];
export const FROM = 20, END = 28;
const rounds = [1, 7]; // Stable previews of similar strength. Only one survives the last layers.
const notes = ({ second: { exits } }) => [...exits.first, ...exits.later];
const say = (guess) => name(guess.text);
const said = (guess) => { const word = say(guess); return /^(a space|a new line|end of the text)$/.test(word) ? word : `“${escape(word)}”`; };
const sure = (note, k) => note.layers[k].share >= 0.8;
const thrice = (note, k) => k >= FROM + 2 && [1, 2].every((n) => note.layers[k - n].text === note.layers[k].text);
export const rules = { sure, thrice, late: (_, k) => k === 26 };
// Where a rule stops. A rule that never fires lets all layers run.
export const stop = (note, rule) => { for (let k = FROM; k < END; k += 1) if (rules[rule](note, k)) return k; return END; };
export const keeps = (note, k) => note.layers[k].text === note.layers[END].text;

// Read the same last position after each of the late layers in the recording.
const checkpoint = 24;
const strip = (note, end, mark) => {
  const versions = [];
  for (let k = FROM; k <= end; k++) {
    const text = note.layers[k].text;
    if (text === versions.at(-1)?.text && k !== mark + 1) versions.at(-1).times++;
    else versions.push({ text, times: 1, start: k });
  }
  return `<ol class="ink-proof" aria-label="Previews in order">${versions.map((v, i) => {
    const active = v.start <= mark && mark < v.start + v.times;
    const dots = Array.from({ length: v.times }, () => '<i></i>').join('');
    return `<li class="${active ? 'picked' : ''}" style="--pass:${i}">
      <b>${escape(say(v))}</b><span role="img" aria-label="Held for ${v.times} layers">${dots}</span>
    </li>`;
  }).join('')}</ol>`;
};

function watch(s, data) {
  const note = notes(data)[rounds[s.round]], end = note.layers[END], here = note.layers[checkpoint];
  const base = { hint: 'Recorded Qwen3 0.6B · one mark per layer shown' };
  const page = `<div class="proof-page"><span class="label">${s.sentToPrint ? 'Your print' : 'Preview'}</span><p>${escape(note.text)} <mark>${escape(say(s.sentToPrint === 'last' ? end : here))}</mark></p></div>`;
  if (!s.sentToPrint) return { ...base,
    goal: 'Send the preview to print if you think the word will hold. Waiting means doing more work.',
    board: page + strip(note, checkpoint, checkpoint) +
      `<p>${s.round ? 'The last few previews agree here too.' : 'The marks show how long each word led.'} Should the printer wait?</p>
      <div class="row">${choices('print', [['early', `Print ${said(here)} now`], ['last', 'Wait for every layer']])}</div>`,
    head: s.round ? 'Would you make the same call?' : 'A preview can look convincing.',
    copy: `<p>We used the model’s usual way of picking a word on an unfinished layer. It strongly favours ${said(here)}. The remaining layers can still add to the sketch.</p><p>${s.round ? 'This time the model has seen the days of the week.' : 'See if you can skip that work and still print the word the whole model would choose.'}</p>` };
  const same = keeps(note, checkpoint);
  const waited = s.sentToPrint === 'last';
  return { ...base,
    goal: 'Compare the early preview with what the last layer produced.',
    board: look(page + strip(note, END, checkpoint) + slip('Finished page', `${escape(note.text)} <mark>${escape(say(end))}</mark>`)) +
      (s.round ? go('step', '2', 'Test a stopping rule') : go('step', 'again', 'Try the same decision on another page')),
    head: same ? `${said(here)} held all the way.` : `The preview said ${said(here)}. The final word was ${said(end)}.`,
    copy: `<p>${waited ? (same ? 'You waited. This time you could have printed early.' : 'You waited and caught a late change.') :
          (same ? 'You skipped the remaining work and kept the word.' : 'You printed early. Your page differs from the finished one.')}</p>
      <p>${same ? 'On both pages the early word looked convincing. Could one rule tell which words are safe to print?' :
      'The later layers still had the whole sketch. They could bring a different word to the front even after several matching previews.'}</p><p>Stopping at a preview is called <b>early exit</b>. It saves work, but you can miss a change like this one.</p>` };
}

const labels = { sure: 'When almost certain', thrice: 'After three matching previews', late: 'Skip the last two layers' };

function rule(s, data) {
  const pick = `<div class="row">${Object.entries(labels).map(([key, words]) => choice('rule', key, words, { on: s.rule === key })).join('')}</div>`;
  if (!s.rule) return { goal: 'Set one instruction for the printer to use on every page.',
    board: '<p>When should it print the next word?</p>' + pick,
    hint: 'Recorded Qwen3 0.6B · late layers', head: 'Could a rule do better?',
    copy: '<p>Try your rule on a batch of pages. If it never fires, the printer waits for the last layer. A useful shortcut would skip work and keep the same word.</p>' };
  const list = notes(data), early = list.filter(n => stop(n, s.rule) < END);
  const miss = early.find(n => !keeps(n, stop(n, s.rule))), k = stop(miss, s.rule);
  const proofs = list.map((n, i) => {
    const pos = stop(n, s.rule), same = keeps(n, pos);
    const label = pos === END ? 'Waited' : same ? 'Kept' : 'Changed';
    return `<li style="--pass:${i}" class="${same ? '' : 'ink-diff'}"><span>${escape(say(n.layers[pos]))}</span><b>${label}</b></li>`;
  }).join('');
  const report = table(['Page', 'Stop', 'Draft', 'Final'], ...list.map(n => {
    const pos = stop(n, s.rule);
    return [escape(n.text), pos, escape(say(n.layers[pos])), escape(say(n.layers[END]))];
  }));
  return {
    goal: 'Look for a page where your shortcut changed the word.',
    board: pick + look(`<ul class="proofs">${proofs}</ul>` +
      slip('An early word that changed', `${escape(miss.text)} <s>${escape(say(miss.layers[k]))}</s> → <mark>${escape(say(miss.layers[END]))}</mark>`)) +
      more('Compare all eight pages', `<div class="rule-pages"><p>We start after layer 20. “Almost certain” means at least four chances in five.</p>${report}</div>`) +
      go('step', '3', 'Look past the first word'),
    hint: 'Preview at the print point · compared with the last layer',
    head: 'Your rule let a change slip through.',
    copy: `<p>${{ sure: 'A very strong favourite can lose the lead.', thrice: 'A word can hold for three layers and still lose.', late: 'Even the last two layers can make a difference.' }[s.rule]}</p><p>“Kept” means the printer stopped early and got the same word. “Waited” means it saved no work. We haven’t judged the quality of the writing.</p>` };
}

function whole(s, { 'stop-early': early }) {
  const note = early.notes[0], stops = Object.entries(note.stops), first = note.stops[END].first.trim();
  const line = ([k, r], i) => `<div class="page-line proof-long${Number(k) === END ? ' mine' : ''}" style="--pass:${i}"><b>${Number(k) === END ? 'All layers' : `Skip ${['four', 'three', 'two', 'one'][i]}`}</b><p><mark>${escape(first)}</mark>${escape(r.text.slice(r.first.length))}</p></div>`;
  if (!s.reply) return { goal: 'This time every shortcut gives the same first word. Would the rest of the reply match too?',
    board: slip('Start of every version', `${escape(note.text)} <mark>${escape(first)}</mark> …`) +
      `<div class="proof-tails" aria-hidden="true">${stops.map(() => `<span><b>${escape(first)}</b><i></i></span>`).join('')}</div>
      <p>Keep using each shortcut for the rest of its reply. What will we see?</p><div class="row">${choices('reply', [['same', 'Matching replies'], ['other', 'Different replies']])}</div>`,
    hint: 'Recorded Qwen3 0.6B · same prompt', head: 'The first word held.',
    copy: '<p>We tried skipping a single layer, a few more, or none at all. Even the shortest run starts with the same word. Each run always takes the likeliest piece.</p>' };
  return { goal: 'Find the first place the replies disagree. What did the matching word tell you?',
    board: look(`<p>${escape(note.text)} …</p>` + stops.map(line).join('')) + go('step','4','Test the rule on a new opening'),
    hint: 'Recorded Qwen3 0.6B · always the likeliest piece', head: 'The replies split at the very next word.',
    copy: `<p>${s.reply === 'other' ? 'You expected a difference.' : 'You expected the same reply.'} Every new piece goes through the layers again. The same opening can lead to different continuations.</p><p>We haven’t timed the model or rated the writing. We can check one more claim about the words.</p>` };
}

function reversal(s, { 'stop-early': early }) {
  const page = early.notes[3];
  const sample = (k, label) => `<div class="page-line proof-long" style="--pass:1"><b>${label}</b><p>${escape(page.text)}<mark>${escape(page.stops[k].text)}</mark> …</p></div>`;
  return { goal: 'Two drafts match exactly. What happened between them?',
    board: look(sample(26, 'Skip the last two layers') + (s.between ? sample(27, 'Skip only the last layer') :
        '<div class="proof-hidden">One more pass through a layer · draft hidden</div>') + sample(28, 'All layers')) +
      (s.between ? '' : '<p>What will the middle draft say?</p><div class="row">' + choices('between',[['same','The same text again'],['different','Something different']]) + '</div>'),
    hint:'Qwen3 0.6B · same text and fixed weights', done:Boolean(s.between),
    head: s.between ? 'It changed, then changed back.' : 'The missing draft',
    copy: s.between ? `<p>${s.between === 'same' ? 'You expected a match.' : 'You predicted a change.'} The first word went from “time” to “the” and back.</p><p>Think of your circles. Each layer adds to the sketch. Matching captions don’t tell us whether the underlying sketches are the same. Even a layer whose preview looks wrong can pass useful detail to the next.</p>` : '<p>The first and last drafts agree for the entire recording. If each layer just settled the same answer a little more firmly, the middle one would agree too.</p>',
  };
}

export const layers = {
  needs: ['second', 'stop-early'],
  puzzle: [
    { commit: ['send'], reveals: [{ text: 'The next layer gets the whole sketch.', invented: true }] },
    { commit: ['print'], reveals: [{ text: 'The final word was “open”', invented: true }] },
    { commit: ['rule'], reveals: [{ text: 'Your rule let a change slip through.', invented: true }] },
    { commit: ['between'], reveals: [{ text:'the same day as the delivery', from:'stop-early' }] },
    { commit: ['reply'], reveals: [{ text: 'write a program that will calculate the total number of days', from: 'stop-early' }] },
  ],
  start: () => ({ at: 0, mark: '', sent: [], round: 0, sentToPrint: '', rule: '', reply: '', between: '' }),
  act(s, act, value) {
    if (!value) return s;
    if (s.at === 0) {
      if (act === 'draw' && (!s.mark || s.sent.length === 2) && ['spokes', 'pupils'].includes(value) && value !== s.mark) return { ...s, mark: value, sent: [] };
      if (act === 'send' && s.mark && ['paper', 'caption'].includes(value) && !s.sent.includes(value)) return { ...s, sent: [...s.sent, value] };
      if (act === 'step' && value === '1' && s.sent.length === 2) return { ...layers.start(), at: 1 };
    }
    if (s.at === 1) {
      if (act === 'print' && !s.sentToPrint && ['early', 'last'].includes(value)) return { ...s, sentToPrint: value };
      if (act === 'step' && s.sentToPrint) {
        if (!s.round && value === 'again') return { ...s, round: 1, sentToPrint: '' };
        if (s.round && value === '2') return { ...layers.start(), at: 2 };
      }
    }
    if (s.at === 2) {
      if (act === 'rule' && value !== s.rule && Object.hasOwn(rules, value)) return { ...s, rule: value };
      if (act === 'step' && value === '3' && s.rule) return { ...s, at: 3 };
    }
    if (s.at === 3 && act === 'reply' && !s.reply && ['same', 'other'].includes(value)) return { ...s, reply: value };
    if (s.at === 3 && s.reply && act === 'step' && value === '4') return { ...s, at: 4 };
    if (s.at === 4 && !s.between && act === 'between' && ['same','different'].includes(value)) return { ...s, between:value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[sketch, watch, rule, whole, reversal][s.at](s, data) };
  },
  tell(s, data) {
    const view = layers.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
