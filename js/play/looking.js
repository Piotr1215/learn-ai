// A word that receives information and the earlier words that provide it.
import { escape } from '../html.js';

export const name = (text) => (text === '<|endoftext|>' ? 'end of the text' : text.trim() || (text.includes('\n') ? 'a new line' : 'a space'));
const said = (text) => (text.trim() === '.' ? 'the full stop' : `“${escape(name(text))}”`);
export const best = (list) => list.indexOf(Math.max(...list));

// The note as a row of words. Lines run from the words that give something to the word that takes it, and what comes later is grey.
const GAP = 1.2;
export const noteMap = (tokens, { at = null, links = [], twins = [], gone = null, taps = true }) => {
  const wide = tokens.map((t) => Math.max(3.3, t.text.trim().length + 1.4));
  const unit = (100 - GAP * (tokens.length - 1)) / wide.reduce((a, b) => a + b, 0);
  const left = wide.map((_, i) => wide.slice(0, i).reduce((a, b) => a + b * unit + GAP, 0));
  const mid = (i) => 10 * (left[i] + (wide[i] * unit) / 2);
  const lines = links.filter(({ from, share }) => from !== at && share >= 0.03).sort((a, b) => b.from - a.from).map(({ from, share, words }, k) => {
    const [x1, x2] = [mid(from), mid(at) - 14 + 13 * k];
    const top = Math.max(100, 240 - (x2 - x1) * 0.5);
    const lean = Math.atan2(292 - (2 * top - 292 + 40), (x2 - x1) / 2);
    const w = 5 + 26 * share;
    const tip = [[0, 0], [-1, -0.62], [-1, 0.62]].map(([a, b]) => { const s = 24 + w; return `${(x2 + s * (a * Math.cos(lean) - b * Math.sin(lean))).toFixed(1)} ${(296 + s * (a * Math.sin(lean) + b * Math.cos(lean))).toFixed(1)}`; }).join('L');
    const end = x1 + (x2 - x1) / 2 > 780;
    const label = words ? `<text x="${end ? 996 : (x1 + x2) / 2}" y="${(top + 4 - w / 2).toFixed(0)}" text-anchor="${end ? 'end' : 'middle'}">${words}</text>` : '';
    return [`<path d="M${x1.toFixed(1)} 292Q${((x1 + x2) / 2).toFixed(1)} ${(2 * top - 252).toFixed(1)} ${x2.toFixed(1)} ${296 - 18}" style="stroke-width:${w.toFixed(1)}"/><path class="tip" d="M${tip}Z"/>`, label];
  });
  // Without labels, the empty space above the highest arrow goes.
  const top = links.some((l) => l.words) ? 38 : Math.max(38, ...[Math.min(...links.filter(({ from, share }) => from !== at && share >= 0.03).map(({ from }) => Math.max(100, 240 - (mid(at) - mid(from)) * 0.5) - 15))].filter(Number.isFinite));
  const word = (t, i) => `<button type="button" class="${i === gone ? 'gone' : i === at ? 'to' : at !== null && i > at ? 'later' : links.some((l) => l.from === i && l.share >= 0.03) ? 'from' : twins.includes(i) ? 'twin' : ''}" style="flex-grow:${wide[i]}" data-act="tap" data-value="${i}"${taps ? '' : ' disabled'}>${escape(t.text.trim())}</button>`;
  const reach = at === null ? '' : `<div class="reach${left[at] < 60 ? ' near' : ''}" style="width:${(left[at] + wide[at] * unit).toFixed(1)}%">Words available to this ${said(tokens[at].text)}</div>`;
  return `<div class="note-map">${at === null || !links.length ? '' : `<svg viewBox="0 ${top.toFixed(0)} 1000 ${(300 - top).toFixed(0)}" aria-hidden="true">${lines.map((x) => x[0]).join('')}${lines.map((x) => x[1]).join('')}</svg>`}<div class="line">${tokens.map(word).join('')}</div>${reach}</div>`;
};
