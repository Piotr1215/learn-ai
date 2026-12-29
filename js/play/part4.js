// Part 4. Follow one piece through a real model. All numbers come from a recording of Qwen3 0.6B.
import { escape, percent } from '../html.js';
import { bars, choice, choices, count, go, look, more, quiet, reply, slider, slip } from '../kit.js';

const name = (text) => (text === '<|endoftext|>' ? 'end of the text' : text.trim() || 'a space');
const said = (text) => (text.trim() === '.' ? 'the full stop' : `“${escape(name(text))}”`);
const best = (list) => list.indexOf(Math.max(...list));

// Lesson 15. The visitor walks through the table: every word can become the one that the others are measured against.
const groups = { shop: ['shop', 'store', 'order', 'invoice', 'mug', 'cup', 'tea', 'coffee', 'banana'], Monday: ['Monday', 'Tuesday', 'Sunday', 'Paris', 'London', 'order'], mother: ['mother', 'father', '母亲', 'madre', 'mãe', 'dog', 'cat'], happy: ['happy', 'sad', 'tea', 'coffee', 'dog', 'cat'] };
const notes = {
  Monday: 'The days of the week stand together, far away from everything else.',
  mother: '“母亲”, “madre” and “mãe” mean mother in Chinese, Spanish and Portuguese. Nobody gave the model a dictionary.',
  happy: 'The closest word is the opposite. “Sad” and “happy” appear in the same kind of sentences, and that is all the table knows.',
};
export const rows = {
  needs: ['words'],
  start: () => ({ pick: null, group: 'shop', centre: 'shop', before: null }),
  act(state, act, value) {
    if (act === 'pick') return { ...state, pick: value };
    if (act === 'centre') return value === state.centre ? state : { ...state, centre: value, before: state.centre };
    if (act === 'set') return { ...state, group: value, centre: value, before: null, moved: true };
    return state;
  },
  draw({ pick, group, centre, before, moved }, { words: { words, alike, first, nearest } }) {
    const at = (w) => words.indexOf(w);
    if (!pick) return { board: slip('One row of the table', `<h3>shop</h3><p class="digits">${first[at('shop')].map((x) => x.toFixed(3).replace('-', '−')).join('  ')}  …</p>`) + quiet('The first 12 of 1,024 numbers.'), hint: 'What the model knows about “shop”', head: 'Which word goes best with “shop”?', copy: '<p>For the model, a word is only a row of numbers. Nobody can read them. But two rows can be compared, and the result says how alike they are.</p><p>Which of these three will have the row most like “shop”?</p>', actions: choices('pick', ['order', 'banana', 'store'].map((w) => [w, w])) };
    const list = groups[group].filter((w) => w !== centre).map((w) => [w, alike[at(centre)][at(w)]]).sort((a, b) => b[1] - a[1]);
    const line = ([w, x]) => `<div class="${w === before ? 'was' : w === pick && centre === 'shop' && !moved ? 'mine' : ''}"><button type="button" class="word" data-act="centre" data-value="${escape(w)}">${escape(w)}</button><span><i style="--x:${Math.max(0, x / 0.8).toFixed(3)}"></i><b>${x.toFixed(2).replace('-', '−')}</b></span></div>`;
    const [top, second] = list;
    const column = best(first[at(centre)].map((x, i) => x * first[at(top[0])][i]));
    const strip = (w) => `<p class="digits"><b>${escape(w)}</b>  ${first[at(w)].map((x, i) => `<span${i === column ? ' class="lit"' : ''}>${x.toFixed(3).replace('-', '−')}</span>`).join('  ')}  …</p>`;
    const board = look(`<h3>How alike the rows are to “${escape(centre)}”</h3><div class="ranking">${list.map(line).join('')}</div>`)
      + more('Where the score comes from', `${strip(centre)}${strip(top[0])}<p>The two rows are multiplied column by column, all 1,024 of them, and the products are added up. Before that, both rows are brought to the same length. 1 would be the same direction. A score near 0 means that this comparison finds hardly any likeness.</p><p>We only compare the words you see here. In the whole table, the closest to “${escape(centre)}” are ${nearest[centre].slice(0, 4).map((x) => `“${escape((x.text ?? '').replace(/^ /, '␣'))}”`).join(', ')}, mostly other spellings.</p>`);
    const sets = choices('set', Object.keys(groups).filter((g) => g !== group).map((g) => [g, `Start from “${g}”`]));
    if (!before && !moved) return { board, hint: 'Measured in the real table', head: '“store” is the closest.', copy: `${reply({ right: pick === 'store', say: pick === 'store' ? 'Your feeling was right.' : `“${pick}” only gets ${alike[at('shop')][at(pick)].toFixed(2)}.` })}<p>Nobody typed this in. During training, words that appear in similar sentences got similar rows.</p><p>Now tap another word on the left. Which words move up when “coffee” is the one to compare with?</p>`, actions: '' };
    const note = notes[centre] ?? (top[1] < 0.2 ? `Nothing here is really close to “${escape(centre)}”.` : before === top[0] ? 'The comparison works in both directions.' : before ? `“${escape(before)}” is at place ${list.findIndex(([w]) => w === before) + 1} now.` : '');
    return { board, hint: 'Done', done: true, head: `“${escape(top[0])}” is closest to “${escape(centre)}”.`, copy: `<p>${note}</p><p>Then comes “${escape(second[0])}”. Tap another word, or start somewhere else.</p>`, actions: sets };
  },
  tell: ({ pick, group, centre }, { words: { words, alike } }) => { if (!pick) return ''; const [w, x] = groups[group].filter((w) => w !== centre).map((w) => [w, alike[words.indexOf(centre)][words.indexOf(w)]]).sort((a, b) => b[1] - a[1])[0]; return `Closest to ${centre}: ${w}, ${x.toFixed(2)}.`; },
};

// The note as a row of words. Lines run from the words that give something to the word that takes it, and what comes later is grey.
const GAP = 1.2;
const noteMap = (tokens, { at = null, links = [], twins = [], taps = true }) => {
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
  const word = (t, i) => `<button type="button" class="${i === at ? 'to' : at !== null && i > at ? 'later' : links.some((l) => l.from === i && l.share >= 0.03) ? 'from' : twins.includes(i) ? 'twin' : ''}" style="flex-grow:${wide[i]}" data-act="tap" data-value="${i}"${taps ? '' : ' disabled'}>${escape(t.text.trim())}</button>`;
  const reach = at === null ? '' : `<div class="reach${left[at] < 60 ? ' near' : ''}" style="width:${(left[at] + wide[at] * unit).toFixed(1)}%">Words available to this ${said(tokens[at].text)}</div>`;
  return `<div class="note-map">${at === null ? '' : `<svg viewBox="0 38 1000 262" aria-hidden="true">${lines.map((x) => x[0]).join('')}${lines.map((x) => x[1]).join('')}</svg>`}<div class="line">${tokens.map(word).join('')}</div>${reach}</div>`;
};
const which = (tokens, i) => (tokens[i].text === ' is' ? `the ${i === 2 ? 'first' : 'second'} “is”` : said(tokens[i].text));
const mix = (tokens, shares, at) => `<div class="mix">${shares.map((s, i) => (s >= 0.01 ? `<span style="flex-grow:${s}" class="${i === at ? 'self' : s === Math.max(...shares) ? 'most' : ''}">${s >= 0.15 ? `${escape(tokens[i].text.trim())} <b>${percent(s, 0)}</b>` : ''}</span>` : '')).join('')}</div>`;

export const attention = {
  needs: ['looks'],
  start: () => ({ at: null, seen: [] }),
  act: (state, act, value) => (act === 'tap' ? { at: Number(value), seen: [...new Set([...state.seen, Number(value)])] } : state),
  draw({ at, seen }, { looks: { tokens, shares } }) {
    if (at === null) return { board: look(noteMap(tokens, { twins: [2, 7] })), hint: 'Two times “is”', head: 'How can the model tell them apart?', copy: '<p>The table gives both the same row of numbers. But the first one is about the order, and the second is about the shop.</p><p>Tap one of them to see which words it takes something from.</p>', actions: choice('tap', 2, 'The first “is”') + choice('tap', 7, 'The second “is”') };
    const mine = shares[at];
    const top = best(mine.slice(0, -1).length ? mine.slice(0, -1) : mine);
    const board = look(noteMap(tokens, { at, links: mine.map((share, from) => ({ from, share, words: from === top ? percent(share) : '' })) }) + `<h3>What goes into this ${said(tokens[at].text)}</h3>${mix(tokens, mine, at)}`) + quiet('One recorded look, from layer 1 of Qwen3 0.6B. A share says how much is taken over. It doesn’t say that the model has understood the sentence.');
    const both = seen.includes(2) && seen.includes(7);
    const other = at === 2 ? 7 : 2;
    const told = at === 7 ? '<p>It takes most from “shop”, 45.7%, and keeps a third of its own row. So this “is” now carries something of the shop with it.</p>' : at === 2 ? '<p>It takes most from “order”, 62.0%. “Shop” is grey, because it comes later. A word can use itself and the words before it.</p>' : at === 0 ? '<p>Nothing stands before it, so it can only keep its own row.</p>' : `<p>It takes most from ${said(tokens[top].text)}, ${percent(mine[top])}.</p>`;
    if (!both) return { board, hint: at === 2 || at === 7 ? `This is ${which(tokens, at)}` : 'Every word does this', head: at === 0 ? 'The first word has nobody to ask.' : `${at === 2 || at === 7 ? 'It belongs to' : 'It looks at'} ${said(tokens[top].text)}.`, copy: `${told}<p>${at === 2 || at === 7 ? `Now tap the other one. ${at === 7 ? 'Can it take something from “shop” too?' : 'What will it take?'}` : 'Tap both “is” and compare them.'}</p>`, actions: at === 2 || at === 7 ? choice('tap', other, `Show ${which(tokens, other)}`) : choice('tap', 2, 'The first “is”') + choice('tap', 7, 'The second “is”') };
    return { board, hint: 'Done', done: true, head: 'The same word, two different mixtures.', copy: `${told}<p><b>From here on the two are no longer the same for the model.</b> Each has mixed in what stood before it. That is attention.</p>`, actions: choice('tap', at === 7 ? 2 : 7, `Show ${which(tokens, at === 7 ? 2 : 7)} again`) };
  },
  tell({ at }, { looks: { tokens, shares } }) { if (at === null) return ''; const s = shares[at]; return `Into ${name(tokens[at].text)} go: ${s.map((x, i) => `${name(tokens[i].text)} ${percent(x, 0)}`).join(', ')}.`; },
};

const LAYER = 3;
const SHOP = 6;
export const heads = {
  needs: ['inside'],
  start: () => ({ tapped: null, found: false }),
  act: (state, act, value) => (act === 'tap' && Number(value) !== SHOP ? { tapped: Number(value), found: state.found || value === '2' || value === 2 } : state),
  draw({ tapped, found }, { inside }) {
    const { tokens, places, size } = inside;
    const layer = places[1].attention.heads[LAYER - 1];
    const watcher = (k) => best(layer.map((h) => h[k])); // the head that takes the largest share from this word
    const shown = [SHOP, ...(tapped === null ? [] : [tapped])].map((from) => ({ from, head: watcher(from) }));
    const board = look(noteMap(tokens, { at: 7, links: shown.map(({ from, head }) => ({ from, share: layer[head][from], words: `head ${head + 1}, ${percent(layer[head][from], 0)}` })) }) + shown.map(({ head }) => `<h3>Head ${head + 1} takes</h3>${mix(tokens, layer[head], 7)}`).join(''));
    if (tapped === null) return { board, hint: `Layer ${LAYER}, one look back`, head: 'Is one look enough?', copy: `<p>This look is called head ${shown[0].head + 1}. It takes ${percent(layer[shown[0].head][SHOP], 0)} from “shop”, so there is little left for the other words.</p><p>But the earlier “is” could matter too. Can the last word look there as well, without losing “shop”? Tap the earlier “is”.</p>`, actions: '' };
    const { head } = shown[1];
    const share = percent(layer[head][tapped], 0);
    if (!found) return { board, hint: `Head ${head + 1}`, head: `Another head takes ${share} from ${tapped === 7 ? 'the word itself' : said(tokens[tapped].text)}.`, copy: '<p>And head 13 still looks at “shop”. Now tap the earlier “is”.</p>', actions: '' };
    return { board, hint: 'Done', done: true, head: 'Both looks happen at the same time.', copy: `<p>It is the same word in the same layer. Head ${head + 1} takes ${share} from ${tapped === 7 ? 'the word itself' : which(tokens, tapped)}, while head ${shown[0].head + 1} stays with “shop”. Each head has 100% of its own to share out.</p><p><b>This layer has ${size.heads} heads, and all of them look at once.</b> Nobody gave them their jobs. Tap other words to see which head takes most from them.</p>`, actions: '' };
  },
  tell({ tapped }, { inside }) { if (tapped === null) return ''; const layer = inside.places[1].attention.heads[LAYER - 1]; const h = best(layer.map((x) => x[tapped])); return `Head ${h + 1} takes ${percent(layer[h][tapped], 0)} from ${name(inside.tokens[tapped].text)}.`; },
};

const when = { early: 'Near the beginning', middle: 'In the middle', late: 'Near the end' };
export const layers = {
  needs: ['inside'],
  start: () => ({ guess: null, layer: 0, far: 0 }),
  act(state, act, value) {
    if (act === 'guess') return { ...state, guess: value };
    if (act !== 'set') return state;
    const layer = Math.min(28, Math.max(0, Number(value)));
    return { ...state, layer, far: Math.max(state.far, layer) };
  },
  draw({ guess, layer, far }, { inside }) {
    const { guesses } = inside.places[1];
    const lead = (k) => guesses[k].top[0];
    const turn = guesses.findIndex((g) => g.top[0].text === ' open');
    const now = lead(layer);
    const sentence = `<p class="draft">Your order is ready. The shop is <mark class="new">${escape(name(now.text))}</mark></p>`;
    if (!guess) return { board: look(slip('If the model had to answer before the first layer', sentence)), hint: '28 layers', head: 'When does it know the answer?', copy: '<p>At the end the model says “open”. At the beginning it only has the row of the word “is”, so it would just say “is” again. In between, the note goes through 28 layers.</p><p>Where do you think “open” takes the lead?</p>', actions: choices('guess', Object.entries(when)) };
    const trail = guesses.slice(0, layer + 1).map((g) => name(g.top[0].text)).filter((w, i, all) => w !== all[i - 1]);
    const board = look(slip(layer === 0 ? 'If the model had to answer before the first layer' : layer === 28 ? 'After the last layer' : `If the model had to answer after layer ${layer}`, `${sentence}${bars([{ name: 'its chance', share: now.chance, tone: 'picked' }])}`) + slider('layer', 'Layer', { min: 0, max: 28, step: 1, value: layer })) + (layer ? `<p class="trail"><span class="sub">So far: </span>${trail.map((w, i) => (i === trail.length - 1 ? `<b>${escape(w)}</b>` : escape(w))).join(', ')}</p>` : '') + (layer < 28 ? quiet('A rough preview. The last step of the model is made for the finished list, and here it reads an unfinished one.') : '');
    if (far < turn) return { board, hint: `You said: ${when[guess].toLowerCase()}`, head: layer === 0 ? 'Send the word through the layers.' : layer < 19 ? 'It is still looking for words.' : layer < 23 ? 'Now the words begin to fit a shop.' : '“ready” is in front.', copy: `<p>${layer === 0 ? 'Move the slider to the right and watch the last word.' : layer < 19 ? 'These are words that can follow “is” in any sentence.' : layer < 23 ? 'The layers have mixed in more and more of the note.' : 'The word stands in the note, so it is a good guess. But it isn’t the answer yet.'}</p>`, actions: '' };
    return { board, hint: 'Done', done: true, head: `“open” takes the lead in layer ${turn}.`, copy: `${reply({ right: guess === 'late', say: guess === 'late' ? 'Near the end, as you said.' : `You said ${when[guess].toLowerCase()}. It happens in the last layer but one.` })}<p>No layer has the answer. Each one changes the list of numbers a little, and passes it on. <b>The answer takes shape on the way.</b></p>`, actions: '' };
  },
  tell: ({ guess, layer }, { inside }) => { if (!guess) return ''; const x = inside.places[1].guesses[layer].top[0]; return `Layer ${layer}: ${name(x.text)}, ${percent(x.chance)}.`; },
};

// Six recorded asks. Each has its own tickets, and they stay the same at every temperature.
const clean = (text) => text.replace(/[\s\p{Cc}]+/gu, ' ');
const wholeWords = (text, size = 50) => { const t = clean(text); return t.slice(0, t.lastIndexOf(' ', size)); };
const steady = ({ asks }) => asks.every(({ text }) => text === asks[0].text);
export const chances = {
  needs: ['draws'],
  start: () => ({ asks: 1, t: 1, same: false }),
  act(state, act, value, which, { draws }) {
    if (act === 'ask' && state.asks < 6) return { ...state, asks: state.asks < 3 ? state.asks + 1 : 6 };
    if (act !== 'set' || state.asks < 6) return state;
    const t = Number(value);
    return { ...state, t, same: state.same || steady(draws.draws[t * 4]) };
  },
  draw({ asks, t, same }, { draws: { draws, tickets } }) {
    const now = draws[t * 4];
    const [open] = now.strip;
    const rest = 1 - now.strip.reduce((sum, x) => sum + x.share, 0);
    const parts = [...now.strip.map((x, i) => ({ ...x, tone: i ? '' : 'open' })), { text: '', share: Math.max(0, rest), tone: 'rest' }].filter((x) => x.share > 0.0005);
    const strip = parts.map((x) => `<span class="${x.tone}" style="flex-grow:${x.share}">${x.tone === 'rest' ? (x.share > 0.25 ? 'thousands of others' : '') : x.share > 0.045 * x.text.length ? `<b>${escape(x.text.trim())}</b>` : ''}</span>`).join('');
    const marks = tickets.slice(0, asks).map((x, i) => `<i style="left:${100 * x}%${asks < 6 && i < asks - 1 ? ';opacity:.3' : ''}"></i>`).join('');
    const answers = now.asks.slice(0, asks).map(({ word, text }) => `<mark>${escape(clean(word))}</mark>${escape(wholeWords(text).slice(clean(word).length))} …`).join('<br>');
    const board = look(`<h3>All the words that could come next, each as wide as its chance</h3><div class="raffle"><div class="mix">${strip}</div>${marks}${asks < 6 ? '<p>The red mark is the ticket. The word under it is written.</p>' : ''}</div>`
      + (asks < 6 ? '' : slider('t', 'Temperature', { min: 0, max: 1.25, step: 0.25, value: t, words: t }))
      + slip('“Your order is ready. The shop is …”', `<p>${answers}</p>`));
    const word = said(clean(now.asks[asks - 1].word));
    if (asks < 6) return {
      board, hint: 'Same note, same model',
      head: asks === 1 ? 'Ask it the same thing again.' : asks === 2 ? 'You asked the same, and it wrote something else.' : 'The same strip, and another ticket.',
      copy: asks === 1 ? `<p>The model has given every word a chance. Then a ticket was drawn, and it fell on ${word}, so that is what it wrote.</p><p>What will happen if you ask again and change nothing?</p><p class="sub">Recorded from Qwen3 0.6B. We drew the tickets once, before we saw what they would give.</p>`
        : asks === 2 ? `<p>The chances are the same as before. The new ticket fell on ${word}, and the rest of the sentence followed from there.</p>`
          : `<p>This time it fell on ${word}. The model hasn’t changed its mind. It gives chances, and the draw picks the word.</p><p>But your shop needs an answer that stays the same.</p>`,
      actions: go('ask', '', asks < 3 ? 'Ask again' : 'Ask three more times, then change the draw'),
    };
    const wide = `“Open” has ${percent(open.share)} of the strip now.`;
    const first = now.asks.every((x) => x.word === now.asks[0].word);
    const [head, copy] = steady(now) ? ['The same answer every time.', `<p>At 0 nothing is left to the draw. The model writes the likeliest word at every step, so the same note gives the same text.</p><p>That doesn’t make it true. Nobody has told this model when your shop is open.</p>`]
      : t === 1 ? ['Which temperature keeps the answer the same?', '<p>The temperature changes how wide the words are. The tickets stay where they are.</p><p>Move the slider until all the answers match.</p>']
        : t > 1 ? ['Now unlikely words win.', `<p>${wide} The others got wider, also those that make little sense here.</p>`]
          : [first ? 'The same start, and still different answers.' : 'Closer, but not the same.', `<p>${wide} More tickets fall on it, and a ticket outside still gets another word.</p><p>There is a draw for every word after that too, so even answers that begin alike can go different ways.</p>`];
    return { board, hint: same ? 'Done' : 'Goal: the same answer every time', done: same, head, copy, actions: '' };
  },
  tell({ asks, t }, { draws: { draws } }) {
    const now = draws[t * 4];
    return asks < 6 ? `Asked again. The shop is ${clean(now.asks[asks - 1].word).trim()}.` : `Temperature ${t}. ${steady(now) ? 'All the answers are the same.' : 'The answers differ.'}`;
  },
};

const endings = ['for the holidays.', 'to the public.', '.'];
export const bert = {
  needs: ['answers'],
  start: () => ({ end: 0, flipped: false }),
  act: (state, act, value) => (act === 'end' ? { end: Number(value), flipped: state.flipped || Number(value) === 1 } : state),
  draw({ end, flipped }, { answers }) {
    const text = (i) => `The shop is [MASK]${endings[i] === '.' ? '' : ' '}${endings[i]}`;
    const [first] = answers.bert[text(end)];
    const board = look(slip('BERT fills the gap', `<p class="draft still">The shop is <span class="filled">${first.word} <small>${percent(first.share, 0)}</small></span>${endings[end] === '.' ? '.' : ` <u>${endings[end]}</u>`}</p>`) + slip('A model that writes the next word', '<p class="draft still">The shop is <span class="gap">…</span></p><p class="sub">This is all it can see here, whatever comes later.</p>'));
    const others = choices('end', endings.map((x, i) => [i, x === '.' ? 'Nothing, only a full stop' : `“${x}”`]).filter(([i]) => i !== end));
    if (!flipped) return { board, hint: 'Goal: turn “closed” into “open”', head: 'Change only what comes after the gap.', copy: `<p>${end === 2 ? 'Without an ending BERT is less sure, but “closed” is still its best guess.' : 'A word is covered, and BERT has to find it. It says “closed”.'}</p><p>You can’t touch the gap or the words before it. Which ending makes BERT say “open”?</p>`, actions: others };
    return { board, hint: 'Done', done: true, head: end === 1 ? 'Now it says “open”.' : `Now it says “${first.word}”.`, copy: '<p>You only changed the words after the gap. BERT can read them, so its guess turned around.</p><p><b>A model that writes the next word hasn’t seen them yet.</b> That is why BERT is good at reading, and GPT at writing.</p>', actions: others };
  },
  tell: ({ end }, { answers }) => { const [x] = answers.bert[`The shop is [MASK]${endings[end] === '.' ? '' : ' '}${endings[end]}`]; return `BERT says ${x.word}, ${percent(x.share, 0)}.`; },
};
