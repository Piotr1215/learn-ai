// Send one sentence up through the 28 layers of a recorded model, open a layer, then decide
// whether the top floors can be skipped. Every word and chance comes from data/second.json.
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';
import { name } from './looking.js';

const path = ['Go up the layers', 'Open one layer', 'Skip the rest?'];
export const TOP = 28;
export const climb = [1, 14, 20, 25, TOP]; // The layers after which the reader looks at the leading word.
export const PAUSE = 3; // How many of them are visible when the reader decides.
export const parcel = data => data.second.exits.later[2];
export const sunday = data => data.second.exits.later[3];
export const EARLY = 24;

const word = (note, k) => name(note.layers[k].text);
const width = (note, k) => `${Math.round(100 * note.layers[k].share)}%`;
// Words for the bar. The exact chances are in the reading.
export const sure = (note, k) => { const p = note.layers[k].share; return p >= 0.8 ? 'almost certain' : p >= 0.5 ? 'fairly sure' : 'unsure'; };
const line = (note, filled) => `<p class="mail-line">${escape(note.text)} ${filled ? `<mark>${escape(filled)}</mark>` : '…'}</p>`;

// The layers as a building. The text comes in at the bottom and the answer leaves at the top.
function tower(note, floors, shown) {
  const rows = floors.map((k, i) => i < shown ?
    `<li class="${i === shown - 1 ? 'here' : ''}"><span>Layer ${k}</span><b>${escape(word(note, k))}</b><span class="chance-bar" aria-hidden="true"><i style="width:${width(note, k)}"></i></span><span>${sure(note, k)}</span></li>` :
    `<li class="unlit"><span>Layer ${k}</span><b>…</b></li>`);
  return `<ol class="tower" reversed aria-label="Leading word after each layer, top layer first">${rows.reverse().join('')}</ol><p class="sub">Each layer passes numbers to the next, not a word. The word shows what the model would write if it stopped there.</p>`;
}

const inside = part => `<div class="layer-open">
  <span class="layer-pass">↑ to the next layer</span>
  <div class="layer-box"><b>One layer</b>
    <div class="${part ? 'second' : ''}"><b>Small network</b><span>works on each word alone</span></div>
    <div class="${part ? 'first' : ''}"><b>Attention</b><span>looks back at earlier words</span></div>
  </div>
  <span class="layer-pass">↑ from the layer below</span></div>`;

export const layers = {
  needs: ['second'],
  puzzle: [
    { commit: ['stop'], reveals: [{ text: '“Mug” only took the lead near the top', invented: true }] },
    { commit: ['part'], reveals: [{ text: 'Attention fetches, the network works it out', invented: true }] },
    { commit: ['exit'], reveals: [{ text: 'This time the early word was also the final one', invented: true }] },
  ],
  start: () => ({ at: 0, seen: 0, stop: '', part: '', exit: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (act === 'up' && s.seen < PAUSE) return { ...s, seen: s.seen + 1 };
      if (act === 'stop' && s.seen === PAUSE && ['now', 'on'].includes(value)) return { ...s, stop: value, seen: climb.length };
      if (act === 'step' && value === '1' && s.stop) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'part' && !s.part && ['attention', 'network'].includes(value)) return { ...s, part: value };
      if (act === 'step' && value === '2' && s.part) return { ...s, at: 2 };
    }
    if (s.at === 2 && act === 'exit' && !s.exit && ['now', 'on'].includes(value)) return { ...s, exit: value };
    return s;
  },
  draw(s, data) {
    const base = { path, at: s.at, actions: '', done: false, hint: 'Recorded Qwen3 0.6B · 28 layers' };
    if (s.at === 0) {
      const note = parcel(data), next = climb[s.seen];
      if (s.stop) return { ...base,
        goal: 'Compare the word at layer 20 with the word at the top.',
        board: look(line(note, word(note, TOP)) + tower(note, climb, climb.length)) + go('step', '1', 'Look inside one layer'),
        head: '“Mug” only took the lead near the top.',
        copy: `<p>${s.stop === 'now' ? `You would have printed “${escape(word(note, 20))}”.` : 'You were right to go on.'} “Contains a lot” is good English, but it doesn’t say what Maya gets.</p>
          <p>Each <b>layer</b> starts with what the layer below worked out and adds to it. That’s why a model has many: <b>what one layer can’t do, a later one can build on.</b></p>` };
      return { ...base,
        goal: s.seen === PAUSE ? 'Decide whether the model can stop here.' : 'Send the text up and read the leading word after each stop.',
        board: line(note) + tower(note, climb, s.seen) + (s.seen === PAUSE ?
          `<p>Eight layers are left. What would you do?</p><div class="row">${choices('stop', [['now', `Print “${escape(word(note, 20))}” now`], ['on', 'Go on to the top']])}</div>` :
          go('up', String(next), s.seen ? `Go up to layer ${next}` : 'Run layer 1')),
        head: ['What’s in Maya’s parcel?', 'One layer isn’t enough.', 'Half the layers, still no answer.', `It’s ${sure(note, 20)} of “${escape(word(note, 20))}”.`][s.seen],
        copy: ['<p>You know it’s the mug. This model has 28 layers, stacked like the floors of a building. The text goes in at the bottom.</p>',
          `<p>“Contains a ${escape(word(note, 1))}” doesn’t finish the sentence. The model hasn’t worked out much yet.</p>`,
          `<p>“${escape(word(note, 14))}” isn’t even a word. We’re reading unfinished work.</p>`,
          '<p>The sentence would be good English. But is it what you know about Maya?</p>'][s.seen] };
    }
    if (s.at === 1) return { ...base,
      goal: s.part ? 'Follow the text through the layer, from the bottom to the top.' : 'Choose the part that can fetch “mug” from the start of the text.',
      board: inside(s.part) + (s.part ? go('step', '2', 'Try to save some work') :
        `<p>The model has reached “contains a”. Which part can find out what Maya ordered?</p><div class="row">${choices('part', [['attention', 'Attention'], ['network', 'The small network']])}</div>`),
      hint: 'You’ve met both parts', head: s.part ? 'Attention fetches, the network works it out.' : 'What’s inside a layer?',
      copy: s.part ? `<p>${s.part === 'attention' ? 'Yes.' : 'The network sees one word at a time, so it can’t look back.'} Attention brings in what earlier words say. The network then works with it.</p>
        <p>All 28 layers are built like this one, but <b>each has its own weights</b>.</p>` :
        '<p>Two things you already know: attention and a small network of neurons. Together they make one layer.</p>' };
    const note = sunday(data);
    return { ...base, done: Boolean(s.exit),
      goal: s.exit ? 'Compare this sentence with Maya’s parcel.' : 'Decide whether the last four layers are worth the work.',
      board: s.exit ? look(line(note, word(note, TOP)) + tower(note, [EARLY, TOP], 2)) :
        line(note) + tower(note, [EARLY, TOP], 1) + `<div class="row">${choices('exit', [['now', `Print “${escape(word(note, EARLY))}” now`], ['on', 'Go on to the top']])}</div>`,
      head: s.exit ? 'This time the early word was also the final one.' : `Now it’s ${sure(note, EARLY)} of “${escape(word(note, EARLY))}”.`,
      copy: s.exit ? `<p>${s.exit === 'now' ? 'You saved four layers of work and lost nothing.' : 'You played it safe. The last four layers didn’t change the word.'} Leaving before the top is called an <b>early exit</b>.</p>
        <p>With Maya’s parcel the model was just as sure, and wrong. <b>A sure answer halfway up doesn’t tell you that the work is finished.</b></p>` :
        '<p>Every layer costs time and electricity, for every word of every reply. Stopping here would save four of the 28.</p>' };
  },
  tell(s, data) {
    const view = layers.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
