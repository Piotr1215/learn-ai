import { writing } from '../data-files.js';
import { shopWithSign } from '../art.js';
import { link } from '../entries.js';
import { escape, percent } from '../html.js';
import { marker, punctuation, ranking, said, shown, strip } from '../parts.js';

const root = writing.tree;
const pieces = (node) => [...node.top, ...(node.extra ?? [])].sort((a, b) => a.rank - b.rank);
const choices = (node) => pieces(node).filter((x) => node.next?.[x.id]);
const walk = (picks) => picks.reduce((path, id) => [...path, path.at(-1).next[id]], [root]);
const picked = (picks) => walk(picks).slice(0, -1).map((node, i) => pieces(node).find((x) => x.id === picks[i]));

export const reply = (picks) => walk(picks).at(-1).text;

function feedback(picks) {
  if (!picks.length) return '';
  const [first, ...later] = picked(picks);
  if (!later.length) {
    return first.text === ' open'
      ? `You picked “open”. The model gave it a ${percent(first.chance)} chance. Now it has a longer note to work with.`
      : `You picked “closed”. It had a ${percent(first.chance)} chance. The model never checked the door.`;
  }
  const last = later.at(-1);
  const before = picked(picks).at(-2);
  if (punctuation(last.text)) return `A ${punctuation(last.text).toLowerCase()} is a piece too. The model uses it when it makes its next guess.`;
  return `After ${said(before.text)}, ${said(last.text)} had a ${percent(last.chance)} chance.${picks.length < 3 ? ' The choices have changed again.' : ''}`;
}

const ticket = (x, i, odds) => {
  const mark = punctuation(x.text);
  return `<button type="button" class="ticket" data-act="pick" data-value="${x.id}" data-hotkey="${i + 1}">
    <kbd aria-hidden="true">${i + 1}</kbd>
    <span class="word">${mark ? `<span aria-hidden="true">${escape(x.text)}</span> <small>${mark}</small>` : escape(x.text.trim())}</span>
    ${odds ? `<span class="odds">${marker(i)}${percent(x.chance)}</span>` : ''}</button>`;
};

export default {
  start: () => ({ picks: [], list: false, past: false, earlier: null }),

  act(state, name, value) {
    const node = walk(state.picks).at(-1);
    if (name === 'pick' && node.next?.[value]) return { ...state, picks: [...state.picks, Number(value)], list: false, past: false };
    if (name === 'list') return { ...state, list: !state.list };
    if (name === 'past') return { ...state, past: !state.past };
    if (name === 'other') {
      const other = choices(root).find((x) => x.id !== state.picks[0]);
      return { picks: [other.id], list: false, past: false, earlier: state.picks };
    }
    return state;
  },

  draw({ picks, list, past, earlier }) {
    const path = walk(picks);
    const node = path.at(-1);
    const done = picked(picks);
    const open = choices(node);
    const side = done[0] ? done[0].text.trim() : 'edge';
    const draft = `<p class="draft">${escape(root.text)}${done.map((x, i) => `<span class="${i === done.length - 1 ? 'new' : 'old'}">${escape(x.text)}</span>`).join('')}<span class="caret" aria-hidden="true"></span></p>`;
    const before = path.at(-2);
    const top = node.top[0];

    const fork = open.length
      ? `<h2 class="${picks.length ? '' : 'unseen'}">What comes next${picks.length ? ' now' : ''}?</h2>
        <div class="tickets">${open.map((x, i) => ticket(x, i, picks.length > 0)).join('')}</div>
        ${picks.length ? `${strip(open.map((x) => x.chance))}<p class="fine">We picked two to try. The model considered many more. <button type="button" class="plain" data-act="list" aria-expanded="${list}">${list ? 'Back to the choices' : 'See the list'}</button></p>`
          : '<p class="fine">We recorded a language model finishing just this text. Nothing is sent.</p>'}
        ${list ? `<div class="panel">${ranking(node, open.map((x) => x.id))}</div>` : ''}`
      : `<h2 id="next-guess" tabindex="-1">Next guess</h2>
        <p class="guess"><b class="word">${shown(top.text)}</b> <span>${percent(top.chance)}</span></p>
        <p class="fine">The recording stops here. A chat can keep adding one piece at a time until it picks a stop signal or reaches a limit.</p>
        <p><button type="button" class="main" data-act="other" data-hotkey="1">Try the other start</button></p>`;

    return {
      lead: 'Imagine you asked a chat to finish this note to a customer. Pick the next piece yourself.',
      work: `<div class="note-row">
        <div class="slip"><p class="caption">Customer note</p>${draft}
          <p class="feedback">${feedback(picks)}</p>
          ${earlier ? `<p class="earlier"><span>Earlier draft</span> ${escape(reply(earlier))}</p>` : ''}
        </div>
        ${shopWithSign(side)}
      </div>
      <div class="fork">${fork}</div>
      ${past && before ? `<div class="panel"><h2>The choices before this pick</h2>${strip(choices(before).map((x) => x.chance))}${ranking(before, choices(before).map((x) => x.id))}</div>` : ''}`,
      foot: `${before ? `<button type="button" data-act="past" aria-expanded="${past}">${past ? 'Hide' : 'See'} the previous choices</button>` : ''}
        <span class="onward">${link('pieces', 'Look inside', 'i')}${link('training', 'How did it learn that?', 'n')}</span>`,
    };
  },

  tell({ picks }) {
    const node = walk(picks).at(-1);
    const open = choices(node);
    const options = open.length ? `Next: ${open.map((x) => `${said(x.text)}, ${percent(x.chance)}`).join(', or ')}.` : `Next guess: ${said(node.top[0].text)}, ${percent(node.top[0].chance)}.`;
    return picks.length ? `${node.text}. ${feedback(picks)} ${options}` : 'Back at the start of the note.';
  },

  focus: '#next-guess',
};
