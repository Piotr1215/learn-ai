// Work out what each card has to note before anyone asks, compare that with two looks of a real model, then switch a look off.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';
import { page, wrote } from './cover.js';
import { best, noteMap } from './looking.js';

const path = ['One question', 'Two real looks', 'Switch one off', 'Test another head'];
const FIRST = 'blicket wug. dax toma. blicket';
const LATE = '17.15', EARLY = '2.6', NEIGHBOUR = '3.7';
const named = (w) => (w === '.' ? 'a full stop' : `“${escape(w)}”`);
// What every card but the last can write down before it is asked. A card reads only itself and what came before.
export const notes = {
  after: () => null,
  place: (words, i) => `I’m word ${words.slice(0, i + 1).filter((w) => w !== '.').length}.`,
  before: (words, i) => (i ? `Before me: ${named(words[i - 1])}` : 'Nobody before me.'),
};
export const survives = (item, head) => wrote(item.heads[head].off) === item.answer;

const deck = ({ words }, kind) => `<div class="deck">${words.map((w, i) => ({ w, i })).filter(({ w }) => w !== '.').map(({ w, i }) => {
  const last = i === words.length - 1, text = !kind || last ? '' : notes[kind](words, i);
  const hit = kind === 'before' && words[i - 1] === words.at(-1);
  return `<div class="${last ? 'mine' : hit ? 'hit' : ''}"><b>${escape(w)}${words[i + 1] === '.' ? '.' : ''}</b><small>${last ? 'Your card' : text ?? 'I can’t see it yet.'}</small></div>`;
}).join('')}</div>`;

const options = [['after', 'The word after me'], ['place', 'My place on the page'], ['before', 'The word before me']];
function ask(s, item) {
  const word = item.words.at(-1), pick = `<p>A card can read itself and the cards before it. Before you ask, each one may note one thing. What would help you find the partner wherever the pair appears?</p><div class="row">${options.map(([key, words]) => choice('note', key, words, { on: s.note === key })).join('')}</div>`;
  const base = { goal: `You hold the last card. Get “${item.answer}” by asking the cards before you one question.` };
  if (!s.note) return { ...base,
    board: deck(item) + `<div class="page-line"><b>You ask</b><p>Who is “${escape(word)}”?</p></div><div class="page-line"><b>The first card</b><p>I am. My word is “${escape(word)}”.</p></div>` + pick,
    hint: 'Your method first, then Qwen3 0.6B',
    head: 'That’s the word you had already.',
    copy: `<p>You wanted the word that comes next to it. But “${escape(item.answer)}” has no idea that you’re looking for it.</p><p>What would it have to know to speak up?</p>` };
  const said = {
    after: ['It hasn’t come yet.', '<p>That note would be perfect. But when a card is written, the next word isn’t there. In the last lesson, too, every word looked only at the ones before it.</p><p>What can a card know that would still help you?</p>'],
    place: ['A number doesn’t answer you.', `<p>Now “${escape(item.answer)}” knows that it is word 2. But you don’t know which number to ask for, and you have just one question.</p><p>Which note would connect the two words?</p>`],
    before: [`Now “${escape(item.answer)}” can answer.`, `<p>Ask again: who had “${escape(word)}” before them? “${escape(item.answer)}” did, and hands you its word.</p><p>It took two looks. First each card looked back and made its note. Then you looked at the notes. Your question alone, however clever, wasn’t enough.</p>`],
  }[s.note];
  return { ...base, board: look(deck(item, s.note)) + pick + (s.note === 'before' ? go('step', '1', 'Look inside Qwen') : ''), hint: `The note: ${options.find(([key]) => key === s.note)[1].toLowerCase()}`, head: said[0], copy: said[1] };
}

function open(s, item) {
  const last = item.words.length - 1, place = item.words.indexOf(item.answer), tokens = item.words.map((text) => ({ text }));
  const arrows = (at, shares) => noteMap(tokens, { at, links: shares.map((share, from) => ({ from, share })).filter((x) => x.from === best(shares)), taps: false });
  const early = `<h3>An early look, from “${escape(item.answer)}”</h3>${arrows(place, item.heads[NEIGHBOUR].at_answer)}`;
  const target = item.words.map((w, i) => [String(i), escape(w)]).filter(([i]) => item.words[i] !== '.' && Number(i) !== last);
  if (s.aim === null) return {
    goal: 'Qwen has many looks at every page. We opened two of them.',
    board: early + `<p>If a later look does your second step, where does it land from the last “${escape(item.words[last])}”?</p><div class="row">${choices('aim', target)}</div>`,
    hint: 'Qwen3 0.6B, layer 3, head 7',
    head: 'This one checks who came before.',
    copy: `<p>One such look is called a <b>head</b>. Qwen has 16 in each of its 28 layers. From “${escape(item.answer)}”, this one goes mostly to the word before it, like the note on your card.</p><p>Now predict the other one.</p>`,
  };
  const hit = Number(s.aim) === place;
  return {
    goal: 'Compare the two looks with your two steps.',
    board: look(early + `<h3>A later look, from the last “${escape(item.words[last])}”</h3>${arrows(last, item.heads[LATE].at_end)}`) + go('step', '2', 'Test whether it matters'),
    hint: 'Qwen3 0.6B, layer 17, head 15',
    head: hit ? `It lands on “${escape(item.answer)}”, as you said.` : `It lands on “${escape(item.answer)}”.`,
    copy: `<p>${hit ? '' : `You expected “${escape(item.words[s.aim])}”. `}Almost all of this look goes to the word that Qwen writes next. The two pictures fit the two steps with the cards.</p><p>But a picture that fits isn’t a proof. It doesn’t show that the two heads work together. And does the answer depend on them at all? That we can test.</p>`,
  };
}

function off(s, data) {
  const item = page(data, FIRST), all = data['look-back'].pages, bets = [['stays', `Still “${escape(item.answer)}”`], ['changes', 'Something else']];
  const table = (head) => `<div class="handover head-test"><b>The page</b><b>Before → after</b>${all.map((x) => `<span>${escape(x.text)}</span><strong>${escape(wrote(x))} → ${escape(wrote(x.heads[head].off))}</strong>`).join('')}</div>`;
  if (s.at === 3) {
    const changed = all.filter(x => !survives(x,NEIGHBOUR)).length;
    const reasons = {
      all:'On some pages the answer survived. Which of the remaining explanations fits every row?',
      none:'Look for a row where the word changed. A head can matter on one page and have a different effect on another.',
      varies:`The word changed on ${changed} pages and stayed on ${all.length-changed}. Even on a page where it stayed, the chances could shift. One example cannot tell you what this head always does.`,
    };
    return {
      goal:'Go back to the early head that linked “wug” to “blicket”. What would you expect if it fell silent across all six pages?',
      board: s.predict ? look(table(NEIGHBOUR)) + '<p>Which claim fits the results?</p>' +
        `<div class="reason-options">${choices('explain',[['all','The head is essential on every page'],['none','The head never affects the next word'],['varies','Its effect depends on the page']])}</div>` :
        deck(item,'before') + '<p>If we remove the head that looked at the previous word, which answers will change?</p>' +
        `<div class="row">${choices('predict',[['all','All of them'],['none','None of them'],['some','Some of them']])}</div>`,
      hint:'Qwen3 0.6B · layer 3, head 7', done:s.explain==='varies',
      head:s.explain === 'varies' ? 'The same head mattered on some pages.' : s.predict ? ({all:'You expected every answer to change.',none:'You expected every answer to stay.',some:'You expected a mixture.'})[s.predict] : 'Does the first link always matter?',
      copy:reasons[s.explain] ?? (s.predict ? 'The words on the left came from the full model. On the right, one head is silent. Compare each pair.' : 'The card trick depended on a note about the previous word. How much does the real model depend on this head?'),
    };
  }
  if (!s.late) return {
    goal: 'Switch off the head that looks at the answer. It then hands over nothing, for the whole page.',
    board: `<p class="draft still">${escape(FIRST)} <span class="unwritten">…</span></p><p>What will Qwen write without this head?</p><div class="row">${choices('late', bets)}</div>`,
    hint: 'Layer 17, head 15 is off',
    head: 'Take away the look that finds it.',
    copy: `<p>This head put almost its whole look on “${escape(item.answer)}”. All the others keep working.</p><p>Decide what you expect before you see it.</p>`,
  };
  if (!s.early) return {
    goal: 'Restore that head. This time remove a different head in layer 2.',
    board: look(table(LATE)) + `<p>Restore the head above. Switch off a different head that looks mostly at “wug” from “wug” itself. What will the first page end with?</p><div class="row">${choices('early', bets)}</div>`,
    hint: 'All six pages we tried',
    head: 'The answer stays without that head.',
    copy: `<p>${s.late === 'stays' ? 'As you expected, “' + escape(item.answer) + '” is still there' : 'You expected a change, but “' + escape(item.answer) + '” is still there'}, and the other pages keep their answers too. The leading word can stay the same even if its chance changes.</p>`,
  };
  return {
    goal: 'Compare what you saw in the pictures with what happened when a head was gone.',
    board: look(table(EARLY)) + go('step','3','Test the link to the previous word'), hint: 'Layer 2, head 6 is off',
    head: 'Removing the early head changed every answer.',
    copy: `<p>${s.early === 'changes' ? 'You expected it' : 'You expected “' + escape(item.answer) + '” to stay'}, ${s.early === 'changes' ? 'and' : 'but'} every page loses its answer. The first head pointed straight at the answer, and the answer stayed without it.</p><p>A picture shows <b>where a head looks</b>. To find out <b>what the answer needs</b>, take something away and see what changes.</p>`,
  };
}

export const heads = {
  needs: ['look-back'],
  puzzle: [
    { commit: ['note'], reveals: [{ text: 'Before me: “blicket”', invented: true }] },
    { commit: ['aim'], reveals: [{ text: 'It lands on “wug”', invented: true }] },
    { commit: ['late'], reveals: [{ text: 'The answer stays without that head', invented: true }] },
    { commit: ['predict'], reveals: [{ text:'Which claim fits the results?', invented:true }] },
    { commit: ['explain'], reveals: [{ text:'The word changed on 3 pages', invented:true }] },
    { commit: ['early'], reveals: [{ text: 'Removing the early head changed every answer', invented: true }] },
  ],
  start: () => ({ at: 0, note: '', aim: null, late: '', early: '', predict:'', explain:'' }),
  act(s, act, value, which, data) {
    if (s.at === 0) {
      if (act === 'note' && Object.hasOwn(notes, value)) return { ...s, note: value };
      if (act === 'step' && s.note === 'before') return { ...s, at: 1 };
    } else if (s.at === 1) {
      const words = data ? page(data, FIRST).words : [];
      if (act === 'aim' && s.aim === null && value !== '' && Number(value) < words.length - 1 && words[value] && words[value] !== '.') return { ...s, aim: value };
      if (act === 'step' && s.aim !== null) return { ...s, at: 2 };
    } else if (s.at === 3) {
      if (act === 'predict' && !s.predict && ['all','none','some'].includes(value)) return { ...s, predict:value };
      if (act === 'explain' && s.predict && ['all','none','varies'].includes(value)) return { ...s, explain:value };
    } else if (act === 'step' && s.early) return { ...s, at:3 };
    else if (['stays', 'changes'].includes(value)) {
      if (act === 'late' && !s.late) return { ...s, late: value };
      if (act === 'early' && s.late && !s.early) return { ...s, early: value };
    }
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...(s.at >= 2 ? off(s, data) : [ask, open][s.at](s, page(data, FIRST))) };
  },
  tell(s, data) {
    const view = heads.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
