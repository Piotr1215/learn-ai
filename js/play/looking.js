// Lesson parts for one look: a note as a row of words with lines to what gives something, and the shares as one bar.
import { escape, percent } from '../html.js';
import { bars, look, quiet, slider } from '../kit.js';

export const name = (text) => (text === '<|endoftext|>' ? 'end of the text' : text.trim() || (text.includes('\n') ? 'a new line' : 'a space'));
const said = (text) => (text.trim() === '.' ? 'the full stop' : `“${escape(name(text))}”`);
export const best = (list) => list.indexOf(Math.max(...list));

// The note as a row of words. Lines run from the words that give something to the word that takes it, and what comes later is grey.
const GAP = 1.2;
const noteMap = (tokens, { at = null, links = [], twins = [], gone = null, taps = true }) => {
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
  const word = (t, i) => `<button type="button" class="${i === gone ? 'gone' : i === at ? 'to' : at !== null && i > at ? 'later' : links.some((l) => l.from === i && l.share >= 0.03) ? 'from' : twins.includes(i) ? 'twin' : ''}" style="flex-grow:${wide[i]}" data-act="tap" data-value="${i}"${taps ? '' : ' disabled'}>${escape(t.text.trim())}</button>`;
  const reach = at === null ? '' : `<div class="reach${left[at] < 60 ? ' near' : ''}" style="width:${(left[at] + wide[at] * unit).toFixed(1)}%">Words available to this ${said(tokens[at].text)}</div>`;
  return `<div class="note-map">${at === null || !links.length ? '' : `<svg viewBox="0 38 1000 262" aria-hidden="true">${lines.map((x) => x[0]).join('')}${lines.map((x) => x[1]).join('')}</svg>`}<div class="line">${tokens.map(word).join('')}</div>${reach}</div>`;
};
const which = (tokens, i) => (tokens[i].text === ' is' ? `the ${i === 2 ? 'first' : 'second'} “is”` : said(tokens[i].text));
export const mix = (tokens, shares, at) => `<div class="mix">${shares.map((s, i) => (s >= 0.01 ? `<span style="flex-grow:${s}" class="${i === at ? 'self' : s === Math.max(...shares) ? 'most' : ''}">${s >= 0.15 ? `${escape(tokens[i].text.trim())} <b>${percent(s, 0)}</b>` : ''}</span>` : '')).join('')}</div>`;
