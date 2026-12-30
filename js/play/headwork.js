// Lesson 17. Look through the 16 heads of one layer, then switch two of them while two parcels are packed, and pack a third.
import { escape, percent } from '../html.js';
import { bars, look, quiet, slider, slip } from '../kit.js';
import { best, mix, name } from './looking.js';

const path = ['Look through 16 heads', 'Pack two parcels', 'Pack for Bea'];
const orders = [['Maya', ' mug', 'a mug'], ['Jon', ' lamp', 'a lamp'], ['Bea', ' vase', 'a vase']]; // the texts 1 to 3 in the recording, and what belongs in each parcel
const offs = ['5', '7'];
const run = (second, order, off) => second.heads[order + 1].runs[off === 'none' ? 'none' : `14.${off}`][0];
export const packs = (second, order, off) => { const top = run(second, order, off); return { top, right: top[0].text === orders[order][1] }; };
const setting = (off) => (off === 'none' ? 'All heads on' : `Head ${off} off`);
const switches = (off) => `<div class="switches">${offs.map((h) => `<button type="button" class="choice" role="switch" aria-checked="${off !== h}" data-act="off" data-value="${h}"><span>Head ${h}</span><b>${off === h ? 'off' : 'on'}</b></button>`).join('')}</div>`;

export const heads = {
  needs: ['muted', 'second'],
  start: () => ({ at: 0, head: 1, off: 'none', tried: [] }),
  act(s, act, value) {
    if (act === 'stage' && path[value]) return Number(value) === s.at ? s : { ...s, at: Number(value) };
    if (act === 'set' && s.at === 0) return Number(value) === s.head ? s : { ...s, head: Number(value) };
    if (act === 'off' && s.at > 0 && offs.includes(value)) return { ...s, off: s.off === value ? 'none' : value, tried: s.tried.includes(value) ? s.tried : [...s.tried, value] };
    return s;
  },
  draw({ at, head, off, tried }, { muted, second }) {
    const job = { path, at, freeSteps: true, actions: '' };
    const parcel = (order) => {
      const { top, right } = packs(second, order, off), full = packs(second, order, 'none').top;
      const chance = (text, list) => list.find((x) => x.text === text)?.share;
      return slip(`${orders[order][0]} ordered ${orders[order][2]}`, `<p class="draft still">The parcel for ${orders[order][0]} contains a <mark>${escape(name(top[0].text))}</mark></p>${bars(top.slice(0, 2).map((x, i) => ({ name: name(x.text), share: x.share, tone: i ? '' : 'picked' })))}<p class="${right ? 'yes' : 'no'}">${right ? '✓ The right parcel' : '✗ Not what was ordered'}</p>${off === 'none' ? '' : `<p class="sub">With all heads on: ${full.slice(0, 2).map((x) => `${escape(name(x.text))} ${percent(chance(x.text, full))}`).join(', ')}</p>`}`);
    };
    const note = quiet('Qwen3 0.6B, layer 14, recorded for heads 5 and 7, one at a time. A head that is off hands over nothing, for the whole note.');
    if (at === 0) {
      const { tokens, name: { at: here, looks } } = muted.parcel, now = looks[head - 1], top = best(now);
      // The first piece is only “May”, the start of the name.
      const from = top === 0 ? '“May”, the start of the note' : `“${escape(name(tokens[top]))}”`;
      return { ...job, hint: 'Qwen3 0.6B, layer 14, recorded', head: `Head ${head} takes ${percent(now[top])} from ${from}.`,
        board: look(slip('The note', '<p class="draft still">Maya ordered a mug. Jon ordered a lamp. The parcel for <mark>Maya</mark> contains a …</p>') + `<h3>What head ${head} takes at the second “Maya”</h3>${mix(tokens.map((text) => ({ text })), now, here)}${bars(now.map((share, i) => ({ share, name: name(tokens[i]) })).sort((a, b) => b.share - a.share).slice(0, 4).map((x, i) => ({ ...x, tone: i ? '' : 'picked' })))}`) + slider('head', 'Which head?', { min: 1, max: 16, step: 1, value: head }),
        copy: `<p>Pip has to match customers and goods. One layer of this model reads the note with 16 heads at the same time, and each one takes something else.</p><p>${head === 7 ? 'This one goes back to Maya’s name and her own order.' : head === 5 ? 'This one looks at the orders, most of all at Jon’s.' : 'Move the slider. Find a head that looks at Maya’s own order.'} In step 2 you switch heads 5 and 7.</p>` };
    }
    if (at === 1) {
      const good = [0, 1].filter((i) => packs(second, i, off).right).length;
      return { ...job, hint: `${setting(off)} · ${good} of 2 parcels right`, head: good === 2 ? 'Both parcels are right.' : off === 'none' ? 'Jon gets Maya’s mug.' : 'Now Maya gets Jon’s lamp.',
        board: look(switches(off) + `<div class="side-by-side">${parcel(0)}${parcel(1)}</div>`) + note,
        copy: `<p>${off === 'none' ? 'With all heads on, “mug” leads for Jon by less than one point. Switch a head off and watch both parcels.' : off === '5' ? 'Without head 5, “lamp” takes a narrow lead for Jon. Maya keeps her mug, but the model is less sure of it.' : 'Maya’s parcel needed head 7. Jon’s is right without it.'}</p><p>${tried.length < 2 ? 'Try both heads, and turn them on again.' : 'Which setting would you use for the next order? Leave the switches there and go to step 3.'}</p>` };
    }
    const top = packs(second, 2, off).top;
    return { ...job, done: tried.length > 0, hint: `${setting(off)} · your setting from step 2`, head: `For Bea it says “${escape(name(top[0].text))}”.`,
      board: look(slip('The note', '<p>Bea ordered a vase. Leo ordered a candle. The parcel for Bea contains a …</p>') + switches(off) + parcel(2)) + note,
      copy: `<p>A new note with new goods. ${tried.length ? 'Whichever head you switch, “total” leads, as in “a total of”.' : 'Switch a head and see whether it helps here.'}</p><p>${tried.length ? 'Two parcels were too few to trust a setting. <b>A head has no fixed job.</b> It works together with the others, and what it does depends on the text.' : ''}</p>` };
  },
  tell({ at, head, off }, { muted, second }) {
    if (at === 0) { const now = muted.parcel.name.looks[head - 1], top = best(now); return `Head ${head} takes ${percent(now[top])} from ${name(muted.parcel.tokens[top])}.`; }
    return `${setting(off)}. ${(at === 1 ? [0, 1] : [2]).map((i) => `The parcel for ${orders[i][0]}: ${name(run(second, i, off)[0].text)}.`).join(' ')}`;
  },
};
