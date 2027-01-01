// Work out what each card has to note before anyone asks, compare that with two looks of a real model, then switch a look off.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';
import { page, wrote } from './cover.js';
import { best, noteMap } from './looking.js';

const path = ['Make the badges', 'Follow the links', 'Cut a connection', 'One more head'];
const FIRST = 'blicket wug. dax toma. blicket';
const LATE = '17.15', EARLY = '2.6', NEIGHBOUR = '3.7';
// Two guests in the text have the same name, so the pictures number them.
export const numbered = (words) => words.map((w, i) => (w !== '.' && words.filter((x) => x === w).length > 1 ? `${w} ${words.slice(0, i + 1).filter((x) => x === w).length}` : w));
const named = (w) => (w === '.' ? 'a full stop' : `“${escape(w)}”`);
// What every card but the last can write down before it is asked. A card reads only itself and what came before.
export const notes = {
  after: () => null,
  name: (words, i) => `I’m ${named(words[i])}.`,
  before: (words, i) => (i ? `Before me: ${named(words[i - 1])}` : 'Nobody before me.'),
};
export const survives = (item, head) => wrote(item.heads[head].off) === item.answer;

// The room has no visible queue. Only the name badge carries information from the door.
const guests = [4, 0, 3, 1];
function face(i) {
  const wool = ['#FFBE48', '#EE8860', '#9BDDCD', '#B4B0FF'][guests.indexOf(i)];
  return `<svg viewBox="0 0 106 75" aria-hidden="true">
    <g fill="${wool}" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">
      <path d="M16 74Q20 51 53 51T90 74"/>
      <circle cx="53" cy="33" r="25" fill="#FFF2CD"/>
      <path d="M53 30Q38 18 18 21Q26 52 46 43L53 38L60 43Q80 52 88 21Q68 18 53 30Z"/>
      <path d="M43 52 53 60 62 52 53 73Z" fill="#FFF2CD"/>
      <path d="M48 46Q53 51 58 46" fill="none" stroke-linecap="round"/>
      <circle cx="41" cy="33" r="3" fill="currentColor"/><circle cx="65" cy="33" r="3" fill="currentColor"/>
    </g></svg>`;
}
const deck = ({ words }, kind) => `<div class="guest-book ${kind || 'blank'}">${guests.map((i, k) => {
  const hit = kind === 'before' && words[i - 1] === words.at(-1);
  const badge = !kind ? 'Blank badge' : kind === 'before' ? notes.before(words.filter(w => w !== '.'), words.slice(0, i).filter(w => w !== '.').length) : notes[kind](words, i) ?? 'Still to arrive';
  return `<div class="guest${hit ? ' found' : ''}" style="--seat:${k}">${face(i)}<b>${escape(words[i])}</b><small>${badge}</small></div>`;
}).join('')}</div>`;

const options = [['after', 'Who follows me'], ['name', 'My own name'], ['before', 'Who came before me']];
function ask(s, item) {
  const pick = `<p>What should each guest write as they enter?</p><div class="row">${options.map(([key, words]) => choice('note', key, words, { on: s.note === key })).join('')}</div>`;
  const said = {
    after: ['The next guest is still outside.', 'At the door you can only look back. A model writing a reply faces the same limit. Which name could a guest already see?'],
    name: ['Blicket raises a hand.', 'You found Blicket, but nobody else has a reason to answer. What could Blicket’s partner write down at the door?'],
    before: ['Now “wug” can answer.', 'First each guest looked back at the door. Later you looked for “blicket” on the badges. The first look left a clue for the second. Can a model do something similar with words?'],
  }[s.note];
  const found = s.note === 'before';
  return {
    goal: 'Each pair walks in one guest at a time. Find who came in right after Blicket. You can call out just one question.',
    hint: 'An invented party · next, a recording from Qwen3 0.6B',
    board: look(deck(item, s.note) + (found ? '<p class="badge-call">“Who came in after Blicket?” <strong>“I did! I’m Wug.”</strong></p>' : '')) +
      (found ? go('step', '1', 'Look for both links inside the model') : pick),
    head: said?.[0] ?? 'Calling “Blicket!” gets you Blicket.',
    copy: `<p>${said?.[1] ?? 'Each guest can see who came in earlier. Give them a note to write at the door, before they mix. They can read their own note when you call out.'}</p>`,
  };
}

function open(s, item) {
  const last = item.words.length - 1, place = item.words.indexOf(item.answer), shown = numbered(item.words), tokens = shown.map((text) => ({ text }));
  const arrows = (at, shares) => noteMap(tokens, { at, links: shares.map((share, from) => ({ from, share })).filter((x) => x.from === best(shares)), taps: false });
  const early = `<h3>An early look, from “${escape(item.answer)}”</h3>${arrows(place, item.heads[NEIGHBOUR].at_answer)}`;
  const target = shown.map((w, i) => [String(i), escape(w)]).filter(([i]) => item.words[i] !== '.' && Number(i) !== last);
  if (s.aim === null) return {
    goal: 'We wrote the guests’ names in arrival order. Qwen completed the last pair with “wug”. Did it use the same trick? The name “blicket” is there twice, so we numbered it.',
    board: early + `<p>If a later look does your second step, where does it land from “${escape(shown[last])}”?</p><div class="row">${choices('aim', target)}</div>`,
    hint: 'Qwen3 0.6B, layer 3, head 7',
    head: 'This one checks who came before.',
    copy: `<p>In a layer, several <b>attention heads</b> gather clues at the same time. Each makes its own mix, with its own shares. The arrow shows the strongest source. From “${escape(item.answer)}”, this one goes mostly to the word before it, like the note on your card.</p><p>Now predict the other one.</p>`,
  };
  const hit = Number(s.aim) === place;
  return {
    goal: 'Compare the two looks with your two steps.',
    board: look(early + `<h3>A later look, from “${escape(shown[last])}”</h3>${arrows(last, item.heads[LATE].at_end)}`) + go('step', '2', 'Test whether it matters'),
    hint: 'Qwen3 0.6B, layer 17, head 15',
    head: hit ? `It lands on “${escape(item.answer)}”, as you said.` : `It lands on “${escape(item.answer)}”.`,
    copy: `<p>${hit ? '' : `You expected “${escape(shown[s.aim])}”. `}Almost all of this look goes to the word that Qwen writes next. The two pictures fit the two steps with the cards.</p><p>But a picture that fits isn’t a proof. It doesn’t show that the two heads work together. And does the answer depend on them at all? That we can test.</p>`,
  };
}

const headsByName = { late: LATE, early: EARLY, neighbour: NEIGHBOUR };
const location = head => { const [layer, number] = head.split('.'); return `layer ${layer}, head ${number}`; };

// Each switch replays a separate recording. Restoring one before muting the next isolates its effect.
function breaker(s, item, name) {
  const muted = name === s.cut, late = name === 'late';
  const word = item.answer, from = late ? item.words.at(-1) : word;
  const label = late ? 'Previous-word look · layer 17, head 15' : 'Self-look · layer 2, head 6';
  return `<button type="button" class="head-breaker" data-act="cut" data-value="${name}" aria-pressed="${muted}">
    <span>${label}${s.tried.includes(name) ? ' · tested' : ''}</span>
    <svg viewBox="0 0 220 54" aria-hidden="true"><path class="lead" d="M8 28 H212"/><path class="lever" d="M86 28 H135"/>
      <circle cx="86" cy="28" r="5"/><circle cx="135" cy="28" r="5"/>
      <rect x="1" y="6" width="72" height="43" rx="8"/><rect x="147" y="6" width="72" height="43" rx="8"/>
      <text x="37" y="34">${escape(word)}</text><text x="183" y="34">${escape(from)}</text></svg>
    <strong>${muted ? 'Off · reconnect' : 'Disconnect'}</strong></button>`;
}
const results = (all, head) => `<div class="roll-calls ${head ? 'flipped' : ''}"><div><b>Page</b><b>${head ? 'Before → after' : 'Model’s word'}</b></div>${all.map((x, i) => {
  const before = wrote(x), after = head && wrote(x.heads[head].off);
  return `<div style="--place:${i}"><span>${escape(x.text)}</span><strong>${escape(before)}${head ? ` → <b class="${after === before ? 'kept' : 'lost'}">${escape(after)}</b>` : ''}</strong></div>`;
}).join('')}</div>`;

function off(s, data) {
  const item = page(data, FIRST), all = data['look-back'].pages;
  if (s.at === 3) {
    const changed = all.filter(x => !survives(x,NEIGHBOUR)).length;
    const reasons = {
      all:'Look for a page where the answer stayed. Could this head be essential on every page?',
      none:'Look for a page where the word changed. A head can matter on one page and have a different effect on another.',
      varies:`The word changed on ${changed} pages and stayed on ${all.length-changed}. Even where it stayed, the chances could shift. An arrow shows where a head looks. Taking it away tests what the answer needs.`,
    };
    return {
      goal:'Reconnect both heads. Try the one that looked from “wug” back to “blicket”, like the guest writing on a badge.',
      board: s.predict ? look(results(all,NEIGHBOUR)) + '<p>Which claim fits the results?</p>' +
        `<div class="reason-options">${choices('explain',[['all','The head is essential on every page'],['none','The head never affects the next word'],['varies','Its effect depends on the page']])}</div>` :
        deck(item,'before') + '<p>If we remove that head, which answers will change?</p>' +
        `<div class="row">${choices('predict',[['all','All'],['none','None'],['some','Some'],['test','I need to test it']])}</div>`,
      hint:`Qwen3 0.6B · ${location(NEIGHBOUR)}`, done:s.explain==='varies',
      head:s.explain === 'varies' ? 'You found why it depends on the page.' : s.predict ? ({all:'You expected every answer to change.',none:'You expected every answer to stay.',some:'You expected a mixture.',test:'You asked for a test.'})[s.predict] : 'Does the first link always matter?',
      copy:reasons[s.explain] ?? (s.predict ? 'The first word in each pair came from the full model. Beside it you see what the model wrote with one head silent.' : 'At the party you relied on that note. Now you’ve seen a strong link that the model could lose and still give the same answer.'),
    };
  }
  const both = s.tried.length === 2, muted = headsByName[s.cut];
  const one = {
    late:['The answer stays without that head.', 'You broke the link that drew almost entirely from “wug”, and “wug” still comes out.'],
    early:['Without that head, “wug” is gone.', 'The model puts a full stop there. This early head mostly looked at “wug” from “wug” itself.'],
  };
  const outcome = (both ? {
    late:['The answer stays without that head.', 'The later head drew almost entirely from “wug”. Yet every page keeps its partner word without that head. Its chance can still change.'],
    early:['Removing the early head changed every answer.', 'This time the model put a full stop instead of a partner on every page. The head that mostly looked at “wug” from “wug” itself mattered here.'],
  } : one)[s.cut];
  return {
    goal: both ? 'Does it hold on other pages? Here are all six. Each switch plays a recording with only that head silent.' : 'Which of the two links does “wug” need? Disconnect that one first.',
    board: `<div class="head-switches">${breaker(s,item,'late')}${breaker(s,item,'early')}</div>` + look(results(both ? all : [item],muted)) +
      (both ? go('step','3','Test the link on the badge') : ''),
    hint: muted ? `Qwen3 0.6B · ${location(muted)} off` : 'Qwen3 0.6B · all heads connected',
    head: outcome?.[0] ?? (both ? 'All the partners are back.' : 'Both heads drew from “wug”.'),
    copy: `<p>${outcome?.[1] ?? 'The previous-word look carried information from “blicket” to “wug”. The self-look drew from “wug” itself. Which one would break the answer?'}</p><p>${both ? 'Removing the self-look changed the answer on every page. Removing the previous-word look changed no answer. Its chance could still shift. Can we tell what another head will do from its picture?' : s.tried.length ? 'Try the other switch. The first connection goes back in automatically.' : 'We kept the text and all other heads the same.'}</p>`,
  };
}

export const heads = {
  needs: ['look-back'],
  puzzle: [
    { commit: ['note'], reveals: [{ text: 'Before me: “blicket”', invented: true }] },
    { commit: ['aim'], reveals: [{ text: 'It lands on “wug”', invented: true }] },
    { commit: ['cut'], reveals: [{ text: 'The answer stays without that head', invented: true }] },
    { commit: ['predict'], reveals: [{ text:'Which claim fits the results?', invented:true }] },
    { commit: ['explain'], reveals: [{ text:'The word changed on 3 pages', invented:true }] },
    { commit: ['cut'], reveals: [{ text: 'Removing the early head changed every answer', invented: true }] },
  ],
  start: () => ({ at: 0, note: '', aim: null, tried: [], cut: '', predict:'', explain:'' }),
  act(s, act, value, which, data) {
    if (s.at === 0) {
      if (act === 'note' && Object.hasOwn(notes, value)) return { ...s, note: value };
      if (act === 'step' && s.note === 'before') return { ...s, at: 1 };
    } else if (s.at === 1) {
      const words = data ? page(data, FIRST).words : [];
      if (act === 'aim' && s.aim === null && value !== '' && Number(value) < words.length - 1 && words[value] && words[value] !== '.') return { ...s, aim: value };
      if (act === 'step' && s.aim !== null) return { ...s, at: 2 };
    } else if (s.at === 3) {
      if (act === 'predict' && !s.predict && ['all','none','some','test'].includes(value)) return { ...s, predict:value };
      if (act === 'explain' && s.predict && ['all','none','varies'].includes(value)) return { ...s, explain:value };
    } else if (act === 'step' && s.tried.length === 2) return { ...s, at:3, cut:'' };
    else if (act === 'cut' && ['late', 'early'].includes(value)) {
      return { ...s, cut: s.cut === value ? '' : value, tried: s.tried.includes(value) ? s.tried : [...s.tried, value] };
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
