// The shop scale: one needle between Different and Same, and the notes it weighs.
import { escape, number, percent } from './html.js';

export const scoreText = (x) => (x < 0.01 ? 'under 0.01' : x > 0.99 ? 'over 0.99' : x.toFixed(2));
export const signed = (x, digits = 0) => (x > 0 ? `+${number(x, digits)}` : number(x, digits));

const angle = (score) => (Math.min(0.99, Math.max(0.01, score)) - 0.5) * 150;

// The middle is an even chance. `was` keeps the last position as a dashed line.
export const dial = (score, { was, small } = {}) => `<figure class="dial${small ? ' small-dial' : ''}"><svg viewBox="0 0 300 190" aria-hidden="true"><g stroke="var(--press-outline)" stroke-linecap="round" stroke-linejoin="round">
    <path d="M30 178q120 -10 240 0l-14 8H44z" fill="var(--press-outline)" stroke-width="4"/>
    <path d="M22 160A128 128 0 0 1 278 160Z" fill="var(--press-stock)" stroke-width="5"/>
    <path d="M22 160A128 128 0 0 1 150 32V160Z" fill="var(--press-tape)" stroke-width="5"/><path d="M150 32A128 128 0 0 1 278 160H150Z" fill="var(--press-mint)" stroke-width="5"/>
    <path d="M62 160A88 88 0 0 1 238 160Z" fill="var(--press-stock)" stroke-width="4"/>
    <path d="M150 38v14M59 69l10 10M241 69l-10 10" stroke-width="5"/>
    ${was === undefined ? '' : `<path d="M150 158V62" stroke-width="4" stroke-dasharray="3 9" style="transform: rotate(${angle(was)}deg)" class="needle"/>`}
    <path d="M150 158V54l-7 12M150 54l7 12" fill="none" stroke="var(--press-vermilion)" stroke-width="8" class="needle" style="transform: rotate(${angle(score)}deg)"/>
    <path d="M126 160a24 24 0 0 1 48 0z" fill="var(--press-blue)" stroke-width="5"/></g></svg>
  <figcaption><span>Different</span><b>${scoreText(score)}</b><span>Same</span></figcaption></figure>`;

const marked = (text, words, on) => {
  const safe = escape(text);
  return on && words ? safe.replace(escape(words), (x) => `<u>${x}</u>`) : safe;
};

// Two messages under each other. The words that settle it are underlined once the answer is out.
export const notes = (pair, { reveal } = {}) => `<div class="notes">${[pair.a, pair.b].map(([name, text], i) => `<blockquote data-key="${i}-${escape(name + text)}"><cite>${escape(name)}</cite><p>${marked(text, pair.cause?.[i], reveal)}</p></blockquote>`).join('')}</div>`;

export const invented = '<p class="fine">Invented messages. We set the clues by hand.</p>';

export const clueWord = (x) => (x === 0 ? 'No' : x === 1 ? 'Yes' : x >= 0.85 ? 'Very close' : x <= 0.3 ? 'A little' : 'Partly');
export const clueNames = ['Same person', 'Same topic', 'Same cause', 'Starting lean'];
export const word = (same) => (same ? 'Same' : 'Different');

// The loss after every step. An older run stays as a dashed line.
export const curve = (losses, { max = Math.max(0.7, ...losses), length = Math.max(10, losses.length - 1), label = 'Average loss', target } = {}) => {
  const x = (i) => 58 + (i / length) * 530;
  const y = (v) => 214 - (v / max) * 186;
  const line = losses.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const last = losses.length - 1;
  return `<figure class="curve"><svg viewBox="0 0 620 250" role="img" aria-label="${label} from ${losses[0].toFixed(2)} at step 0 to ${losses[last].toFixed(2)} at step ${last}"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M58 20V214H596" stroke="var(--control-edge)" stroke-width="3"/>
      ${target === undefined ? '' : `<path d="M58 ${y(target)}H588" stroke="var(--press-tape)" stroke-width="4" stroke-dasharray="10 9"/>`}
      <path d="${line}" stroke="var(--action)" stroke-width="5"/></g>
      ${losses.length <= 12 ? losses.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="6" fill="var(--action)"/>`).join('') : ''}
      <circle cx="${x(last)}" cy="${y(losses[last])}" r="10" fill="var(--press-vermilion)" stroke="var(--press-outline)" stroke-width="3"/>
      <g class="axis"><text x="50" y="${y(max) + 6}" text-anchor="end">${max.toFixed(1)}</text><text x="50" y="220" text-anchor="end">0</text><text x="58" y="242">0</text><text x="588" y="242" text-anchor="end">${length} steps</text></g></svg>
    <figcaption>${label}</figcaption></figure>`;
};
export { percent };
