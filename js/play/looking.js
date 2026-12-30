// Lesson 16. Press an earlier word to hide it from an “is”, and the model’s next word changes or stays. Then move the reader through the note and see how much it takes from each word.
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

const showMix = (tokens, shares, at, taps) => {
  const top = best(shares);
  const links = shares.map((share, from) => ({ from, share, words: from === top ? percent(share) : '' }));
  return noteMap(tokens, { at, links, taps }) + mix(tokens, shares, at);
};

const path = ['The first “is”', 'The second “is”', 'How much each word gives'];
const spots = [2, 7];
export const attention = {
  needs: ['looks', 'second'],
  start: () => ({ at: 0, hidden: [null, null], tried: [[], []], blocked: null, reader: 7 }),
  act(s, act, value) {
    const { at, hidden, tried } = s, i = Number(value);
    if (act === 'stage' && path[value]) return i === at ? s : { ...s, at: i, blocked: null };
    if (at === 2) return (act === 'tap' || act === 'set') && i >= 0 && i <= 7 && i !== s.reader ? { ...s, reader: i } : s;
    if (act !== 'tap' || !(i >= 0 && i <= 7)) return s;
    if (i >= spots[at]) return s.blocked === i ? s : { ...s, blocked: i };
    return { ...s, blocked: null, hidden: hidden.map((x, k) => (k !== at ? x : x === i ? null : i)), tried: tried.map((x, k) => (k !== at || x.includes(i) ? x : [...x, i])) };
  },
  draw({ at, hidden, tried, blocked, reader }, { looks: { tokens, shares }, second: { links } }) {
    const job = { path, at, freeSteps: true, actions: '' };
    if (at === 2) {
      const top = best(shares[reader]), tested = tried[1], enough = tested.length > 1;
      return { ...job, done: enough, hint: 'Qwen3 0.6B, layer 1, head 3, recorded', head: reader === 0 ? 'The first word has only itself.' : `${escape(name(tokens[reader].text)).replace(/^./, (x) => x.toUpperCase())} takes ${percent(shares[reader][top])} from ${which(tokens, top)}.`,
        board: look(showMix(tokens, shares[reader], reader, true) + `<h3 class="sub">If each word gave the same share</h3>${mix(tokens, shares[reader].map((_, i) => (i <= reader ? 1 / (reader + 1) : 0)), reader)}`) + slider('reader', 'Which word is reading?', { min: 0, max: 7, step: 1, value: reader, words: `${reader + 1}. ${escape(name(tokens[reader].text))}` }),
        copy: `<p>Move the reader through the note. Each word takes a mixture from itself and the words before it, and the model has learned how much. Both “is” start with the same row of numbers and end with different mixtures.</p><p>${enough ? `The model looks 448 times, and this is one of those looks. In step 2 you hid words from all of them. ${tested.includes(0) ? '“Your” gives nothing here, and the guess still needed it.' : '<b>So a share alone doesn’t tell you what the answer needed.</b>'}` : 'Does a large share mean that the guess needs the word? Hide at least two words in step 2 to find out.'}</p>` };
    }
    const k = spots[at], now = hidden[at], link = links.find((x) => x.at === k), full = link.all[0].text;
    const chart = (list) => bars(list.slice(0, 3).map((x) => ({ name: name(x.text), share: x.share, tone: x.text === full ? 'picked' : '' })), { max: 0.35 });
    const same = now !== null && link.without[now][0].text === full;
    const board = look(noteMap(tokens, { at: k, gone: now }) + `<div class="side-by-side"><div><h3>Nothing hidden</h3>${chart(link.all)}</div><div><h3>${now === null ? 'One word hidden' : `Without ${which(tokens, now)}`}</h3>${now === null ? '<p class="sub">Press a word in the note.</p>' : chart(link.without[now])}</div></div>`) + quiet('Qwen3 0.6B, recorded. This “is” can’t read the hidden word in any layer. Other words still can.');
    const base = { ...job, board, hint: 'The model’s next word' };
    if (blocked !== null) return { ...base, head: blocked === k ? 'An “is” always keeps its own row.' : `It can’t read ${which(tokens, blocked)} anyway.`, copy: blocked === k ? '<p>You can hide only words that come before it.</p>' : '<p>That word comes later. A piece can only look back.</p>' };
    if (now === null) return { ...base, head: at ? `“The shop is …” goes on with “${escape(name(full))}”.` : `“Your order is …” goes on with “${escape(name(full))}”.`,
      copy: tried[at].length ? '<p>The word is back, and so is the old guess. Hide another one.</p>' : at ? '<p>The same word “is”, later in the note. Now it has seven words to read. Which ones does it need for “open”?</p><p>Press a word to hide it.</p>' : '<p>A word starts with one fixed row of numbers. To go on with the note, “is” has to read the words before it.</p><p>Press “Your” or “order” to hide it from this “is”.</p>' };
    return { ...base, head: same ? `It still says “${escape(name(full))}”.` : `Now it says “${escape(name(link.without[now][0].text))}”.`,
      copy: `<p>${same ? `The chance went from ${percent(link.all[0].share)} to ${percent(link.without[now][0].share)}. The guess doesn’t depend on this word alone.` : `Without ${which(tokens, now)}, “${escape(name(full))}” loses its lead. This “is” needed the word.`}</p><p>${tried[at].length < 2 ? 'Press another word to compare. Only one is hidden at a time. Press the same word again to bring it back.' : at ? 'Step 3 shows how much one part of the model takes from each word.' : 'The other “is” stands in the same note. Does it need the same words? See step 2.'}</p>` };
  },
  tell(s, { looks: { tokens, shares }, second: { links } }) {
    if (s.blocked !== null) return 'That word can’t be hidden here.';
    if (s.at === 2) return shares[s.reader].map((x, i) => `${name(tokens[i].text)} ${percent(x)}`).join(', ');
    const now = s.hidden[s.at], link = links.find((x) => x.at === spots[s.at]);
    return now === null ? `Nothing hidden. The next word is ${name(link.all[0].text)}.` : `Without ${name(tokens[now].text)} the next word is ${name(link.without[now][0].text)}.`;
  },
};
