// An analogy for a layer and a readout. A caption cannot reconstruct the sheet.
import { choice, go } from '../kit.js';

const subjects = { pupils: 'an owl', spokes: 'a bicycle' };
const tools = { pupils: 'Pupils', spokes: 'Spokes' };
const finish = {
  pupils: `<path fill="#66b9a2" d="M37 18 Q75 45 122 30 Q166 48 207 18 L200 67 Q220 122 160 148 Q120 170 81 148 Q25 123 44 67Z"/>
    <path d="M61 97Q82 110 75 136M180 98Q159 111 165 136" fill="none"/>
    <path fill="#ffbe48" d="M110 100L120 119L131 100ZM88 147v12m8-11v11m48-11v11m8-12v12"/>
    <path fill="none" d="M97 125l7 6 6-6m17 0 7 6 6-6m-30 12 9 6 9-6M52 160H189"/>`,
  spokes: `<path stroke="#18455e" fill="none" stroke-width="6" d="M61 117L98 64L122 117ZM101 70H155L122 117M92 52L100 69M180 117L146 46L163 41"/>
    <path stroke-width="8" d="M80 51h24m54-11h13"/><circle cx="122" cy="117" r="8" fill="#ffbe48"/><path d="M122 117l6 13h8M12 156H228"/>`,
};
const marks = (type, x) => type === 'spokes' ?
  `<g stroke="#356aca" stroke-width="2.7">${[0, 30, 60, 90, 120, 150].map(a => `<path transform="rotate(${a} ${x} 76)" d="M${x} 39V113"/>`).join('')}</g>` :
  type === 'pupils' ? `<g><circle cx="${x}" cy="76" r="20" fill="#ffbe48"/><circle cx="${x}" cy="76" r="11" fill="#142f36"/><circle cx="${x + 4}" cy="72" r="3" stroke="none" fill="#fff"/></g>` : '';

export function sheet(mark, done = false) {
  const bike = done && mark === 'spokes';
  const label = done ? subjects[mark] : mark ? `Two circles with ${mark}` : 'Two empty circles';
  return `<svg role="img" aria-label="${label}" viewBox="0 0 240 180" stroke="#142f36" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" fill="#fff9df">
    ${done && !bike ? `<g class="sketch-last">${finish.pupils}</g>` : ''}
    <g transform="translate(0 ${bike ? 41 : 0})">${[61, 180].map(x => `<circle cx="${x}" cy="76" r="37" stroke-width="4"/><g class="sketch-first">${marks(mark, x)}</g>`).join('')}</g>
    ${bike ? `<g class="sketch-last">${finish.spokes}</g>` : ''}
  </svg>`;
}

const card = (name, image) => `<div class="sketch-pad"><b>${name}</b>${image}</div>`;
export function sketch(s) {
  const { mark, sent } = s;
  const caption = sent.includes('caption'), paper = sent.includes('paper');
  const ready = caption && paper;
  const last = sent.at(-1);
  const title = mark ? `You added ${mark}.` : 'What could two circles become?';
  const attempt = last === 'caption' ? sheet('') : paper ? sheet(mark, true) : '<span aria-hidden="true">?</span>';
  const pens = `<div class="sketch-pens">${Object.entries(tools).map(([key, text]) => choice('draw', key, sheet(key) + text)).join('')}</div>`;
  const send = (id, label) => `<button type="button" class="choice" data-act="send" data-value="${id}" data-carry="sketch">${label}</button>`;
  const buttons = !mark ? pens : ready ? go('step', '1', 'Look inside a language model') :
    last ? (paper ? go('send', 'caption', 'Try just the caption') : go('send', 'paper', 'Try the drawing instead')) :
    `<div class="row">${send('caption', 'Send “two circles”')}${send('paper', 'Send the drawing')}</div>`;
  const change = last === 'caption' ? `With just “two circles”, the artist can draw the outlines, but has no way to recover your ${mark}.` :
    `With your ${mark}, the next artist could draw ${subjects[mark]}.`;
  return {
    goal: !mark ? 'Choose what to draw inside the circles. Your marks will guide the next artist.' :
      ready ? 'Compare what the artist could draw from each version.' : last ? 'Try the other way of passing your work to the artist.' : 'Pass the artist the caption or the drawing. Can they tell what you added?',
    board: `<div class="sketch-studio">
      ${ready ? card('Just the caption', sheet('')) : card('Your sheet', sheet(mark))}
      <div class="sketch-desk"${mark && !last ? ' data-drop="sketch"' : ''}>
        ${card(ready ? 'With your drawing' : 'Next artist', ready ? sheet(mark, true) : attempt)}
      </div>
    </div>` + (ready ? `<p>The ${mark} turned “two circles” into <b>${subjects[mark]}</b>.</p>` : mark ? '<p>The caption reads <mark>two circles</mark>.</p>' : '<p>Your turn with the pen</p>') + buttons +
      (ready ? choice('draw', mark === 'pupils' ? 'spokes' : 'pupils', 'Try the other drawing') : ''),
    hint: 'Drawing analogy · then recorded Qwen3 0.6B',
    head: ready ? 'The next layer gets the whole sketch.' : last === 'caption' ? 'Your detail went missing.' : last === 'paper' ? `The artist drew ${subjects[mark]}.` : title,
    copy: !mark ? '<p>One artist drew the outlines. You add a detail. A third artist finishes the picture. Each gets to see what the others left on the sheet.</p>' :
      !last ? `<p>${title} Our captioner only names the outer shapes. Try sending each version to the next artist.</p>` :
      `<p>${change}</p><p>${ready ? 'Each layer in a language model adds to a working description of the text. A word we read midway is like the caption. The next layer still has all the details to work with.' :
        caption ? 'Now give the artist the sheet itself.' : 'Would the same thing happen with only the caption? Try it.'}</p>`,
  };
}
