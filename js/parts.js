// Pieces of the picture that several activities share.
import { escape, percent } from './html.js';

const names = { '.': 'Period', ',': 'Comma' };
export const punctuation = (text) => names[text];

// A piece with its spaces made visible, and a name for it that a screen reader can say.
export const shown = (text) => {
  if (text === null) return '<span class="odd">Part of a character</span>';
  if (text === ' ') return '<span class="space" role="img" aria-label="Space"></span>';
  return escape(text)
    .replace(/^ /, '<span class="space" role="img" aria-label="space, "></span>')
    .replace(/\n/g, '<span class="odd">new line</span>');
};
export const said = (text) => (text === ' ' ? 'a space' : punctuation(text)?.toLowerCase() ?? `“${escape(text.trim())}”`);

// Everything the model could pick, as one line: the first offered piece, the second one, and all the rest.
export const strip = (parts, caption) => {
  const rest = 1 - parts.reduce((total, x) => total + x, 0);
  return `<div class="strip"><div class="bar" aria-hidden="true">${parts.map((x, i) => `<i class="${i ? 'second' : 'first'}" style="flex-basis:${x * 100}%"></i>`).join('')}<i class="rest"></i></div>
    <p>${caption ?? 'Other possibilities'} <b>${percent(rest)}</b></p></div>`;
};

export const marker = (i) => `<svg class="marker" viewBox="0 0 24 24" aria-hidden="true">${i === 0
  ? '<circle cx="12" cy="12" r="8" fill="var(--press-blue)" stroke="var(--press-outline)" stroke-width="2.5"/>'
  : '<path d="M12 2.5L21.5 12L12 21.5L2.5 12Z" fill="var(--press-mint)" stroke="var(--press-outline)" stroke-width="2.5" stroke-linejoin="round"/><path d="M7 12l5 -5M9.5 14.5l5 -5M12 17l5 -5" stroke="var(--press-outline)" stroke-width="1.6"/>'}</svg>`;

// The pieces the model liked best, with their real rank, and what is left for all others.
export const ranking = (node, offered = []) => {
  const listed = [...node.top, ...(node.extra ?? [])].sort((a, b) => a.rank - b.rank);
  const rest = 1 - listed.reduce((total, x) => total + x.chance, 0);
  const row = (rank, name, chance, i) => `<li${i >= 0 ? ` class="offered"` : ''}><span class="rank">${rank}</span><span class="name">${name}${i >= 0 ? marker(i) : ''}</span><span class="long" aria-hidden="true"><i style="width:${chance * 100}%"></i></span><b>${percent(chance)}</b></li>`;
  return `<ol class="ranking">${listed.map((x) => row(x.rank, x.special ? 'Stop' : shown(x.text), x.chance, offered.indexOf(x.id))).join('')}
    ${row('', 'All remaining pieces', rest, -1)}</ol><p class="fine">Rounded shares can add up to a little more or less than 100%.</p>`;
};
