import { training } from '../data.js';
import { writing } from '../data-files.js';
import { link } from '../entries.js';
import { escape, percent } from '../html.js';
import { button, group } from '../parts.js';
import { notes } from '../scale.js';

const piece = (node, text) => [...node.top, ...(node.extra ?? [])].find((x) => x.text === text);
const open = writing.tree.next[piece(writing.tree, ' open').id];
const from = open.next[piece(open, ' from').id];
const day = (name) => ({ name, chance: piece(from, ` ${name}`).chance, then: from.next[piece(from, ` ${name}`).id].top[0] });
const days = Object.fromEntries(['Monday', 'Friday'].map((x) => [x, day(x)]));

const slips = (yes) => `<div class="slips" role="img" aria-label="${yes} of 100 slips say Yes, ${100 - yes} say No">${Array.from({ length: 100 }, (_, i) => `<i class="${i < yes ? 'yes' : ''}"></i>`).join('')}</div>`;
const piles = { all: ['The whole pile', 100, 20], invoice: ['Contains “invoice”', 20, 1], prize: ['Contains “prize”', 10, 9] };

export default {
  start: () => ({ day: null, says: null, short: false, check: false, guess: null, group: 80, pile: null }),
  act(state, name, value) {
    if (name === 'day') return { ...state, day: value };
    if (name === 'says') return { ...state, says: value };
    if (name === 'short') return { ...state, short: true };
    if (name === 'check') return { ...state, check: true };
    if (name === 'guess') return { ...state, guess: value };
    if (name === 'group') return { ...state, group: Number(value) };
    if (name === 'pile') return { ...state, pile: value };
    return state;
  },
  draw({ day: d, says, short, check, guess, group: yes, pile }) {
    const now = days[d];
    return {
      lead: says ? 'That was a strong guess about the next piece of text. It said nothing about whether the day was true.' : now ? `The next guess is “${now.then.text.trim()}” at ${percent(now.then.chance)}. Does that tell us when the shop opens?` : 'Finish the opening hours. Which day would you write?',
      work: `<div class="slip"><p class="caption">Customer note</p><p class="draft">${escape(from.text)} ${now ? `<span class="new">${d}</span>${says ? ` ${now.then.text.trim()}…` : ''}` : '<span class="gap">?</span>'}</p>
          ${says ? '<p class="hours"><b>Pickup only on Wednesday</b><span>Invented shop hours</span></p>' : ''}</div>
        ${!now ? `<div class="tickets">${Object.values(days).map((x, i) => `<button type="button" class="ticket" data-act="day" data-value="${x.name}" data-hotkey="${i + 1}"><kbd aria-hidden="true">${i + 1}</kbd><span class="word">${x.name}</span><span class="odds">${percent(x.chance)}</span></button>`).join('')}</div>` : ''}
        ${now && !says ? group('Does that tell us when the shop opens', button('says', 'yes', 'Yes', { key: '1' }) + button('says', 'no', 'No', { key: '2' })) : ''}
        ${says ? `<p class="feedback">A chat can use a search tool or an attached schedule if someone gives it one. This model only received the draft.</p>${short ? '' : `<div class="row">${button('short', '', 'Stop after one answer', { main: true, key: '1' })}</div>`}` : ''}
        ${short ? `<div class="slip duo"><div class="copy"><p class="caption">Made-up example. Could these messages be about the same problem?</p>${notes(training[0])}</div>
          <div class="fork"><p>Give it a short choice. Read the shares for those answers and stop before it writes a reply.</p><ul class="shares"><li><span>Yes</span><i style="width:80%"></i><b>80%</b></li><li><span>No</span><i style="width:15%"></i><b>15%</b></li><li><span>Unsure</span><i style="width:5%"></i><b>5%</b></li></ul>
          <p class="fine">These shares are for this choice. We still need to see how often the answer holds up.</p></div></div>
          ${check ? '' : `<div class="row">${button('check', '', 'Check similar answers', { main: true, key: '1' })}</div>`}` : ''}
        ${check ? `<div class="panel"><h2>A made-up group: 100 pairs that all got 80% for Yes. How many would you expect to be Yes?</h2>
          ${group('How many', button('guess', '80', 'About 80', { on: guess === '80', key: guess ? undefined : '1' }) + button('guess', 'all', 'All of them', { on: guess === 'all', key: guess ? undefined : '2' }))}
          ${guess ? `${slips(yes)}<p>${yes === 80 ? '80 were Yes and 20 were No. When answers given about 80% hold up about 80 times in 100 similar cases, that group is well calibrated.' : 'Only 55 were Yes. The same number can be too confident. Check other groups too.'}</p><div class="row">${button('group', yes === 80 ? 55 : 80, yes === 80 ? 'Try a less reliable group' : 'Back to the first group')}${pile ? '' : button('pile', 'all', 'Change the group')}</div>` : ''}</div>` : ''}
        ${pile ? `<div class="panel"><h2>An invented shop inbox: how many of these emails are spam?</h2>${group('Which emails', Object.entries(piles).map(([x, [label]]) => button('pile', x, label, { on: x === pile })).join(''))}
          <p><b>${piles[pile][2]} of ${piles[pile][1]}</b> are spam.</p><p>The word changed which messages we counted. That changes our estimate. This is the idea behind a Bayesian spam filter.</p></div>` : ''}`,
      foot: `<span class="onward">${link('memory', undefined, 'n')}</span>`,
    };
  },
  tell: ({ day: d, says, guess, group: yes }) => (guess ? `${yes} of 100 were Yes.` : says ? 'The shop’s hours: pickup only on Wednesday.' : d ? `Next guess ${days[d].then.text.trim()}, ${percent(days[d].then.chance)}.` : ''),
};
