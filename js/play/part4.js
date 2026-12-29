import { withTrail } from './trail.js';
// Part 4. Follow one piece through a real model. The activities use recorded Qwen and BERT outputs.
import { escape, percent } from '../html.js';
import { bars, choice, choices, go, look, more, quiet, reply, slider, slip } from '../kit.js';

const name = (text) => (text === '<|endoftext|>' ? 'end of the text' : text.trim() || 'a space');
const said = (text) => (text.trim() === '.' ? 'the full stop' : `“${escape(name(text))}”`);
const best = (list) => list.indexOf(Math.max(...list));

// Neighbours suggest matches. In the shop the visitor decides which ones are safe as substitutes.
const groups = { shop: ['shop', 'store', 'order', 'invoice', 'mug', 'cup', 'tea', 'coffee', 'banana'], Monday: ['Monday', 'Tuesday', 'Sunday', 'Paris', 'London', 'order'], mother: ['mother', 'father', '母亲', 'madre', 'mãe', 'dog', 'cat'], happy: ['happy', 'sad', 'tea', 'coffee', 'dog', 'cat'] };
const tests = [
  ['mug', 'cup', 'A cup with a handle', true],
  ['happy', 'sad', 'A card that says “Feeling sad”', false],
  ['cup', 'coffee', 'A bag of coffee', false],
  ['shop', 'store', 'The store’s opening times', true],
];
const similarity = ({ words, alike }, a, b) => alike[words.indexOf(a)][words.indexOf(b)];
const searchResults = (words, cut) => tests.map(([a, b]) => similarity(words, a, b) * 1000 >= cut);

const explore = ({ group, centre }, { words, alike, first, nearest }) => {
  const at = w => words.indexOf(w);
  const list = groups[group].filter(w => w !== centre).map(w => [w, alike[at(centre)][at(w)]]).sort((a, b) => b[1] - a[1]);
  const top = list[0][0];
  const line = ([w, x]) => `<div><button type="button" class="word" data-act="centre" data-value="${escape(w)}">${escape(w)}</button><span><i style="--x:${Math.max(0, x / 0.8).toFixed(3)}"></i><b>${x.toFixed(3).replace('-', '−')}</b></span></div>`;
  const strip = w => `<p class="digits"><b>${escape(w)}</b>  ${first[at(w)].map(x => x.toFixed(3).replace('-', '−')).join('  ')}  …</p>`;
  const board = look(`<h3>Words near “${escape(centre)}”</h3><div class="ranking">${list.map(line).join('')}</div>`)
    + more('Compare the two rows of numbers', `${strip(centre)}${strip(top)}<p>Those are the first 12 numbers. The score uses all 1,024. The model learned these numbers during training.</p>`);
  const all = nearest[centre].slice(0, 5).map(x => escape((x.text ?? '').trim())).join(', ');
  return { board, hint: 'More words', head: `“${escape(top)}” is closest in this list.`, copy: `<p>Across the whole table, the five nearest pieces to “${escape(centre)}” are <b>${all}</b>.</p><p>Tap another word to put it in the middle.</p>`, done: true, actions: choices('group', Object.keys(groups).map(g => [g, g])) };
};
export const rows = {
  needs: ['words'],
  start: () => ({ cut: 350, review: false, accepted: null, checked: false, group: null, centre: null }),
  act(s, act, value) {
    if (act === 'set') return { ...s, cut: +value };
    if (act === 'try') return { ...s, review: true };
    if (act === 'edit') return { ...s, accepted: tests.map(() => true) };
    if (act === 'keep') return { ...s, accepted: s.accepted.map((a, i) => i === +value ? !a : a), checked: false };
    if (act === 'test') return { ...s, checked: true };
    if (act === 'group') return { ...s, group: value, centre: value };
    if (act === 'centre') return { ...s, centre: value };
    return s;
  },
  draw(s, { words }) {
    if (s.group) return explore(s, words);
    const found = s.accepted ?? searchResults(words, s.cut);
    const matches = found.map((v, i) => v === tests[i][3]);
    const shown = s.review ? tests : tests.slice(0, 1);
    const board = shown.map(([a, b, title], i) => {
      const match = s.accepted ? choice('keep', i, found[i] ? '✓ Include' : 'Leave out', { on: found[i] }) : found[i] ? '<b>Shown</b>' : 'Hidden';
      return slip(`“${a}” → “${b}” · ${similarity(words, a, b).toFixed(3)}`, `<div class="search-hit"><span>${title}</span>${match}</div>`);
    }).join('');
    const threshold = slider('cut', 'Minimum score', { min: 200, max: 400, step: 5, value: s.cut, words: (s.cut / 1000).toFixed(3) });
    if (!s.review) return {
      board: look(board + threshold) + more('Where does the score come from?', `<p>Each word has a row of 1,024 numbers. We compared the two rows from Qwen3 0.6B. The closer the score is to 1, the more alike the rows are.</p>${bars([['mug', 'cup'], ['shop', 'store'], ['shop', 'banana']].map(([a,b]) => ({ name: a + ' / ' + b, share: similarity(words, a, b), words: similarity(words, a, b).toFixed(3) })), {max: .4})}`),
      hint: 'A customer searches for “mug”', head: found[0] ? 'The cup is in the results.' : 'The cup is missing.',
      copy: '<p>The shop has a cup that would do. Search shows it only if the two words score high enough for your setting.</p><p>Change the minimum score to bring it back.</p>',
      actions: found[0] ? go('try', '', 'Try this rule on the whole catalogue') : '',
    };
    if (!s.accepted) return {
      board: look(board + threshold), hint: 'Four searches, one rule', head: found[1] ? 'A sad card for a happy occasion?' : 'The sad card is gone. So is the cup.',
      copy: `<p>The rows for “happy” and “sad” are even closer than “mug” and “cup”. They fit in many of the same sentences.</p><p>${found[1] ? 'Raise the minimum until the sad card goes away. Watch what else disappears.' : 'A single cut-off can’t do both jobs. Use the model to suggest matches, then choose which to keep in your shop.'}</p>`,
      actions: found[1] ? '' : go('edit', '', 'Review all four suggestions'),
    };
    const done = s.checked && matches.every(Boolean);
    const miss = matches.indexOf(false);
    return { board: look(board), hint: 'Check the search results', done, head: done ? 'Your customers can find the cup.' : 'Which suggestions belong in search?',
      copy: done ? '<p>You kept “mug” and “cup” together even though the score was lower than for “happy” and “sad”. A score measures how alike the rows are. You decided which matches make sense in the shop.</p>' : `<p>Keep useful substitutes. Someone looking for a cup wants something to drink from. A search for “happy” should bring up cheerful cards.</p>${s.checked ? reply({ right: false, say: `Try “${tests[miss][0]}”. Your search ${found[miss] ? 'shows' : 'lost'} ${tests[miss][2].toLowerCase()}.` }) : ''}`,
      actions: done ? choices('group', Object.keys(groups).map(g => [g, 'Explore “' + g + '”'])) : go('test', '', 'Test my searches'),
    };
  },
  tell(s, { words }) {
    if (s.group) return 'Comparing with ' + s.centre;
    const found = s.accepted ?? searchResults(words, s.cut);
    return tests.slice(0, s.review ? 4 : 1).map(([a, b], i) => `${a}: ${b} is ${found[i] ? 'shown' : 'hidden'}.`).join(' ');
  },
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

// Route one link yourself, then compare your choice with one head in the first layer.
const showMix = (tokens, shares, at, taps) => {
  const top = best(shares);
  const links = shares.map((share, from) => ({ from, share, words: from === top ? percent(share) : '' }));
  return noteMap(tokens, { at, links, taps }) + mix(tokens, shares, at);
};
export const attention = {
  needs: ['looks'],
  start: () => ({ at: 2, from: null, blocked: null, first: null, checked: false, inspect: null }),
  act(s, act, value) {
    if (act === 'tap' && s.checked) return { ...s, inspect: +value };
    if (act === 'tap') return +value > s.at ? { ...s, blocked: +value } : { ...s, from: +value, blocked: null };
    if (act === 'next') return { ...s, first: s.from, from: s.from, at: 7 };
    if (act === 'run') return { ...s, checked: true };
    return s;
  },
  draw({ at, from, blocked, first, checked, inspect }, { looks: { tokens, shares } }) {
    const k = inspect ?? at;
    const learned = shares[k];
    const winner = best(learned);
    const available = k + 1;
    const eq = learned.map(() => 1 / available);
    const before = `<h3>If each piece gave the same share</h3>${mix(tokens, eq, k)}`;
    if (checked) {
      const both = [2, 7].map(i => `<h3>${i === 2 ? 'First' : 'Second'} “is” · you chose ${which(tokens, i === 2 ? first : from)}</h3>${mix(tokens, shares[i], i)}`).join('');
      return { board: look(inspect === null ? both : showMix(tokens, learned, k, true) + before), hint: 'Recorded in Qwen3 0.6B · layer 1', done: true,
        head: inspect === null ? 'Same word, different ingredients.' : `${percent(learned[winner])} comes from ${which(tokens, winner)}.`,
        copy: inspect === null ? `<p>Your second link took ${percent(learned[from])} in the recording. ${from === winner ? 'That was the largest share.' : 'The biggest share came from “shop”.'}</p><p>The first “is” takes most from “order”. By the second “is”, “shop” is available. The pieces stay in place. Each “is” takes a different mix of information from them.</p>` : '<p>Choose any piece in the note to see its mix. Grey pieces come later, so their share is zero.</p>',
        actions: inspect === null ? go('tap', 7, 'Inspect any word') : '',
      };
    }
    const mine = from === null ? [] : [{ from, share: 1, words: 'Your link' }];
    const firstTest = k === 2 && from !== null;
    const diagram = firstTest ? showMix(tokens, learned, k, true) : noteMap(tokens, { at: k, links: mine });
    const caption = firstTest ? 'Recorded shares in this part of the model' : k === 2 ? 'Your order is …' : `You carried over a link from ${which(tokens, first)}`;
    const board = look(`<h3>${caption}</h3>${diagram}${before}`);
    if (blocked !== null) return { board, hint: 'That word comes later', head: 'The first “is” can’t use it yet.', copy: `<p>${which(tokens, blocked)} is outside the bracket. Choose a piece up to and including “is”.</p>`, actions: '' };
    if (firstTest) return {
      board, hint: 'First “is” · real recording', head: `“order” supplied ${percent(learned[winner])}.`,
      copy: `<p>You chose ${which(tokens, from)}. It supplied ${percent(learned[from])}. With equal shares all three would have given a third.</p><p>The line points into “is”. Information comes from “order”, and “is” also keeps some of its own.</p>`, actions: go('next', '', 'Try my link on the other “is”'),
    };
    return { board, hint: k === 2 ? 'First “is”' : 'Second “is”', head: k === 2 ? 'Where would you draw the strongest link?' : 'Does the old link still fit?',
      copy: k === 2 ? '<p>Tap the piece you think should give the most information to the gold “is”. You can even choose “is” itself.</p><p>The strip shows what equal shares would look like. Compare that with the real model.</p>' : `<p>Your link now runs from ${which(tokens, from)}. Tap any piece to move it, or keep it. Then compare the two with the recorded shares.</p>`,
      actions: k === 2 ? '' : go('run', '', 'Check both links'),
    };
  },
  tell(s, { looks: { tokens, shares } }) {
    const k = s.inspect ?? s.at;
    if (s.blocked !== null) return 'That word comes later. Choose an earlier piece.';
    if (!s.checked && k === 7) return 'Your link comes from ' + which(tokens, s.from);
    return shares[k].map((x, i) => name(tokens[i].text) + ' ' + percent(x)).join(', ');
  },
};

const topAt = (place, key) => place.muted[key][0];
const layerHead = (place, head) => place.looks[head - 1];
export const heads = {
  needs: ['muted'],
  start: () => ({ off: 'none', checked: false, submitted: false, parcel: 'none', restored: false }),
  act(s, act, value) {
    if (act === 'off') return { ...s, off: value, submitted: false };
    if (act === 'check') return { ...s, checked: true };
    if (act === 'parcel') return { ...s, submitted: true };
    if (act === 'mute') return { ...s, parcel: value, restored: false };
    if (act === 'also') return { ...s, parcel: value };
    if (act === 'restore') return { ...s, parcel: 'none', restored: true };
    return s;
  },
  draw({ off, checked, submitted, parcel, restored }, { muted }) {
    if (submitted) {
      const p = muted.parcel.places[0];
      const result = p.muted[parcel];
      const wrong = result.top[0].text.trim() === 'lamp';
      const chart = bars(['mug', 'lamp'].map(w => ({ name: w, share: result[w], tone: result.top[0].text.trim() === w ? 'picked' : '' })));
      const paired = parcel.includes('+');
      const caption = parcel === 'none' ? 'All heads on' : paired ? `Heads ${parcel.replace('+', ' and ')} off in layer 14` : `Head ${parcel} off in layer 14`;
      const board = look(slip('Packing note', `<p class="draft still">${escape(muted.parcel.text)} <mark>${escape(result.top[0].text.trim())}</mark>.</p>`) + `<h3>Chance of the next word</h3>${chart}`)
        + quiet('Qwen3 0.6B, recorded with the selected heads switched off for the whole note. Other words are possible too.');
      const head = restored ? 'The original is back.' : paired && !wrong ? 'Two heads off and the mug is back.' : paired ? 'The lamp still wins.' : wrong ? 'That would pack Jon’s lamp.' : 'Can one missing head change the parcel?';
      const copy = restored ? 'All three runs used exactly the same order. Heads work together. Removing a second one can undo the effect of removing the first.' :
        paired && !wrong ? 'With only head 7 off, “mug” had 7%. Now it has 58%. The heads work together. Check the original before you pack the parcel.' :
        paired ? 'Head 5 made it worse. Leave 7 off and try switching off 8 instead.' :
        wrong ? 'Now keep 7 off. What happens if you take out a second head? See if you can get the mug back.' :
        parcel === 'none' ? 'At the second “Maya”, head 5 takes a lot from Jon’s order. Head 7 takes more from “ordered a mug”. Try switching off one head.' :
        '“Mug” still wins. Try the other head by itself.';
      const actions = paired && !wrong ? go('restore', '', 'Restore all heads') :
        wrong ? choices('also', ['5+7', '7+8'].filter(k => k !== parcel).map(k => [k, 'Leave out 7 and ' + (k === '5+7' ? 5 : 8)])) :
        choices('mute', ['5', '7'].filter(v => v !== parcel).map(v => [v, 'Switch off head ' + v]));
      return { board, hint: caption, done: restored, head, copy, actions: restored ? '' : actions };
    }
    const [order, shop] = muted.shop.places;
    const tokens = muted.shop.tokens.map(text => ({ text }));
    const preview = (place, words) => {
      const old = topAt(place, 'none'), v = topAt(place, off);
      return slip(words, `<p>With all heads: <b>${escape(old.text)}</b> · ${percent(old.share)}</p><p>Without head ${off}: <mark>${escape(v.text)}</mark> · ${percent(v.share)}</p>`);
    };
    const choicesOff = choices('off', ['3', '13'].filter(h => h !== off).map(h => [h, 'Switch off head ' + h]));
    if (off === 'none') {
      const links = [3, 13].map(h => { const row = layerHead(shop, h); const from = best(row); return { from, share: row[from], words: `Head ${h}` }; });
      const board = look(noteMap(tokens, { at: 7, links, taps: false }) + links.map(({ words }, i) => `<h3>${words}</h3>${mix(tokens, layerHead(shop, [3, 13][i]), 7)}`).join(''));
      return { board, hint: 'Layer 3 · two of its 16 heads', head: 'Which head could we do without?', copy: '<p>Both work on the last “is” at the same time. Head 3 takes most from the first “is”. Head 13 takes most from “shop”.</p><p>Switch one off. Try to keep the same winning word in two places.</p>', actions: choicesOff };
    }
    const unchanged = [shop, order].every(p => topAt(p, 'none').text === topAt(p, off).text);
    const board = look(preview(shop, 'Your order is ready. The shop is …') + (checked ? preview(order, 'Your order is …') : '')) + quiet('Qwen3 0.6B, recorded with one head silenced across the whole note.');
    if (!checked) return { board, hint: 'First check', head: '“Open” still wins.', copy: 'Its chance changed. Before leaving that head out, test the other “is” in the same note.', actions: go('check', '', 'Test the first “is” too') + choicesOff };
    return { board, hint: 'Two checks', head: unchanged ? 'Both words stayed. Both chances moved.' : 'A change we missed at the other “is”.',
      copy: unchanged ? 'This does not prove that the head is useless. You have only tried two places. See what happens on the packing desk in another layer.' : '“For” replaced “to”. Put this head back and try removing the other one instead.',
      actions: (unchanged ? go('parcel', '', 'Test a packing note') : '') + choicesOff };
  },
  tell(s, { muted }) {
    if (s.submitted) return 'Next word: ' + muted.parcel.places[0].muted[s.parcel].top[0].text;
    return muted.shop.places.map(p => topAt(p, s.off).text).join(', ');
  },
};

const prefix = i => i === 0 ? 'Your order is' : 'Your order is ready. The shop is';
const leader = (place, layer) => place.guesses[layer].top[0];
const holds = (place, layer) => leader(place, layer).text === place.guesses.at(-1).top[0].text;
export const layers = {
  needs: ['inside'],
  start: () => ({ layer: 0, picked: null, test: false }),
  act(s, act, value) {
    if (act === 'set') return { ...s, layer: +value };
    if (act === 'save') return { ...s, picked: s.layer, test: true };
    return s;
  },
  draw({ layer, picked, test }, { inside: { places } }) {
    const k = test ? 1 : 0;
    const final = places[0].guesses.length - 1;
    const here = leader(places[k], layer);
    const ready = holds(places[0], layer);
    const done = test && places.every(p => holds(p, layer)) && layer === places[1].guesses.findIndex((g, i) => places.every(p => holds(p, i)));
    const sentence = (i) => {
      const current = leader(places[i], layer), goal = name(leader(places[i], final).text);
      return slip(`After ${layer} layers · final word to match: ${escape(goal)}`, `<p class="draft still">${prefix(i)} <mark>${escape(name(current.text))}</mark></p>${bars([{name: 'Chance', share: current.chance, tone: 'picked'}])}`);
    };
    const sliderHTML = slider('layer', 'Stop after this many layers', { min: 0, max: final, step: 1, value: layer });
    const trail = places[k].guesses.slice(0, layer + 1).map(g => name(g.top[0].text)).filter((w, i, a) => !i || w !== a[i - 1]);
    const board = look((test ? sentence(0) : '') + sentence(k) + sliderHTML)
      + (test ? '' : `<p class="trail"><span class="sub">Guesses so far: </span>${trail.map(escape).join(', ')}</p>`)
      + quiet('A preview from Qwen3 0.6B. We applied the final word picker to each unfinished layer.');
    if (!test) return { board, hint: 'First note · 28 layers in all', head: ready && layer < final ? 'It already says “to”.' : 'Can you skip a few layers?',
      copy: '<p>At the end, “to” is the most likely next word. Try stopping earlier. Keep a setting that gives the same word and skips at least four layers.</p>',
      actions: ready && layer <= final - 4 ? go('save', '', 'Use ' + layer + ' layers on both notes') : '' };
    const saved = leader(places[1], picked);
    return { board, hint: 'Try the longer note', done,
      head: done ? 'Just one layer to spare.' : layer === final ? 'The words match, but can you stop earlier?' : `“${escape(name(here.text))}” leads on the second note.`,
      copy: `<p>At your stop, layer ${picked}, the second note gave “${escape(name(saved.text))}” a ${percent(saved.chance)} chance. The finished model picked “open”.</p><p>${done ? 'The very same word, “is”, needed different amounts of work in these two places. A strong early guess can still change.' : 'Find the earliest layer where both notes give the same next word as the finished model.'}</p>`, actions: '' };
  },
  tell(s, { inside: { places } }) { return `After ${s.layer} layers: ${places.slice(0, s.test ? 2 : 1).map(p => name(leader(p, s.layer).text)).join(' and ')}.`; },
};

// On each task the same six recorded tickets are used at every temperature.
const clean = text => text.replace(/[\s\p{Cc}]+/gu, ' ').trim();
const excerpt = (text, size = 39) => {
  const t = clean(text);
  return t.length <= size ? t : t.slice(0, t.lastIndexOf(' ', size)) + '…';
};
const steady = row => row.asks.every(a => a.text === row.asks[0].text);
const ticketsAt = (row, tickets, n) => {
  const rest = 1 - row.strip.reduce((sum, item) => sum + item.share, 0);
  const parts = [...row.strip.map((x, i) => ({ ...x, tone: i ? '' : 'open' })), { text: '', share: Math.max(0, rest), tone: 'rest' }].filter(x => x.share > 0.0005);
  const strip = parts.map(x => `<span class="${x.tone}" style="flex-grow:${x.share}">${x.tone === 'rest' ? (x.share > 0.25 ? 'other pieces' : '') : x.share > 0.045 * x.text.length ? `<b>${escape(x.text.trim())}</b>` : ''}</span>`).join('');
  const marks = tickets.slice(0, n).map((x, i) => `<i style="left:${100 * x}%${n < 6 && i < n - 1 ? ';opacity:.3' : ''}"></i>`).join('');
  return `<div class="raffle"><div class="mix">${strip}</div>${marks}</div>`;
};
const gift = text => clean(text.split(/[.\n]/)[0]);
const optionsAt = (t, gifts) => [...new Set(gifts.draws[t * 4].asks.map(x => gift(x.text)))];

export const chances = {
  needs: ['draws', 'gifts'],
  start: () => ({ asks: 1, t: 1, ideas: false, picked: [] }),
  act(s, act, value, which, { gifts, draws }) {
    if (act === 'ask' && s.asks < 6) return { ...s, asks: s.asks < 3 ? s.asks + 1 : 6 };
    if (act === 'set' && s.asks === 6) return { ...s, t: +value, picked: [] };
    if (act === 'ideas' && steady(draws.draws[s.t * 4])) return { ...s, ideas: true };
    if (act === 'pick' && s.ideas && optionsAt(s.t, gifts)[+value]) return { ...s, picked: s.picked.includes(+value) ? s.picked.filter(i => i !== +value) : [...s.picked, +value] };
    return s;
  },
  draw({ asks, t, ideas, picked }, { draws, gifts }) {
    const row = (ideas ? gifts : draws).draws[t * 4];
    const control = slider('t', 'Temperature', { min: 0, max: ideas ? 1 : 1.25, step: 0.25, value: t });
    if (ideas) {
      const options = optionsAt(t, gifts);
      const done = picked.length === 2;
      const selected = picked.map(i => options[i]);
      const list = done ? selected.map(text => `<p>✓ ${escape(text)}</p>`).join('') :
        options.length === 1 ? `<p>${escape(options[0])} · all six times</p>` :
        `<div class="idea-list">${options.map((text, i) => choice('pick', i, escape(text), { on: picked.includes(i) })).join('')}</div>`;
      const board = look(slip(done ? 'Your shortlist' : '“' + escape(gifts.text) + ' …”', list) + control) + quiet('Six recorded answers. We show the beginning of each different suggestion.');
      return { board, hint: 'Stock the gift shelf', done,
        head: done ? 'Two ideas worth a closer look.' : !t ? 'Six customers, six identical tea bags.' : `Choose ${picked.length === 1 ? 'one more idea' : 'two ideas'} to keep.`,
        copy: done ? `<p>You chose two suggestions at ${t}. At zero you had only one. The model was the same in both runs.</p><p>A reliable phrase and a list of new ideas call for different settings.</p>` :
          !t ? 'We kept your setting for notices. This time you want two different gifts for a tea lover. Adjust the temperature to get a selection.' :
          'Choose two different suggestions you would consider stocking. If you don’t like this batch, change the temperature. That starts a fresh shortlist.',
        actions: '' };
    }
    const answers = row.asks.slice(0, asks).map(x => `<mark>${escape(clean(x.word))}</mark>${escape(excerpt(x.text).slice(clean(x.word).length))}`).join('<br>');
    const same = steady(row);
    const board = look(slip('“' + escape(draws.text) + ' …”', `<p>${answers}</p>`) + `<h3>Chance of the next piece</h3>${ticketsAt(row, draws.tickets, asks)}` + (asks === 6 ? control : ''));
    if (asks < 6) return { board, hint: 'Same note · Qwen3 0.6B', head: asks === 1 ? 'Would you get the same answer twice?' : `This time it started with ${said(row.asks[asks - 1].word)}.`,
      copy: asks === 1 ? 'The strip shows the chances. The red ticket picked the first piece. Ask again with the same note.' :
        asks === 2 ? 'The strip stayed put. A new ticket landed somewhere else, changing what came next.' : 'Your pickup notices need consistent wording. Test six copies and try to get exactly the same text every time.',
      actions: go('ask', '', asks < 3 ? 'Ask again' : 'Set up six copies') };
    const first = row.asks.every(x => x.word === row.asks[0].word);
    return { board, hint: 'Pickup notices', done: false,
      head: same ? 'Same words. Can we trust them?' : first ? 'One opening word, different endings.' : 'Get all six copies to match.',
      copy: same ? 'At zero the model always takes the likeliest piece. It now says the shop is always open. No one gave it the hours. Keep this setting and try a different job.' :
        `<p>The six tickets stay put. Change the temperature to change how much space each piece gets. “Open” has ${percent(row.strip[0].share)} now.</p>${first ? '<p>There’s another draw after every piece. Even an identical start can lead to different hours.</p>' : ''}`,
      actions: same ? go('ideas', '', 'Try this setting for gift ideas') : '' };
  },
  tell(s, { draws, gifts }) {
    if (s.ideas) return `Temperature ${s.t}. ${optionsAt(s.t, gifts).length} different suggestions. ${s.picked.length} chosen.`;
    const row = draws.draws[s.t * 4];
    return s.asks < 6 ? `Asked again. The shop is ${clean(row.asks[s.asks - 1].word)}.` : `Temperature ${s.t}. ${steady(row) ? 'All the answers are the same.' : 'The answers differ.'}`;
  },
};

const modelName = { bert: 'BERT', qwen: 'Qwen' };
const chooseMachine = (act, current) => choices(act, Object.entries(modelName).filter(([id]) => id !== current).map(([id, title]) => [id, 'Use ' + title]));
export const bert = {
  needs: ['gap'],
  start: () => ({ reader: null, writing: false, writer: null }),
  act(s, act, value) {
    if (act === 'restore') return { ...s, reader: value };
    if (act === 'write') return { ...s, writing: true, writer: s.reader };
    if (act === 'use') return { ...s, writer: value };
    return s;
  },
  draw({ reader, writing, writer }, { gap }) {
    if (writing) {
      const done = writer === 'qwen';
      const drafts = [reader, ...(done ? [writer] : [])].map(id => slip(modelName[id] + ' · eight pieces', `<p class="draft still">${escape(gap.goes_on[id])}</p>`)).join('');
      return { board: look(drafts) + quiet('Recorded from BERT base and Qwen3 0.6B Base, always taking the most likely piece.'),
        hint: 'A new sign from scratch', done, head: done ? 'The job changed. So did the useful model.' : 'Eight full stops.',
        copy: done ? '<p>BERT could read both sides of each gap. Qwen could keep going when the right side didn’t exist yet.</p><p>Check those hours before you print anything. The model made them up.</p>' :
          'This time we left a single gap at the end, filled it, then repeated eight times. BERT kept adding a full stop. Try the model trained to write the next piece.',
        actions: done ? '' : chooseMachine('use', writer) };
    }
    const board = [3, 1, 2].map(n => {
      const notice = gap.notices[n];
      const picked = reader === 'bert' ? notice.bert[0] : gap.qwen[0];
      const missing = reader ? `<mark>${escape(picked.word)}</mark>` : '<span class="gap">…</span>';
      const label = reader ? `${modelName[reader]} · ${percent(picked.share)}` : 'Damaged sign';
      return slip(label, `<p class="draft still">${gap.start} ${missing}${escape(notice.end)}</p>`);
    }).join('');
    const right = reader === 'bert';
    return { board: look(board), hint: 'Three old signs', head: !reader ? 'Which model would you put to work?' : right ? 'Only the endings changed.' : '“Open of customers” doesn’t fit.',
      copy: !reader ? 'One word has faded on each sign. BERT fills a gap in a sentence. Qwen predicts what comes next. Try one on all three signs.' :
        right ? 'BERT could see “of customers” and chose “full”. For a different test, reuse BERT to write a new sign. This time nothing comes after the gap.' :
        'At the missing word Qwen sees the same start every time. We asked for the next piece after “The shop is”. Try the model that gets to read both sides.',
      actions: (right ? go('write', '', 'Let BERT write a new sign') : '') + chooseMachine('restore', reader) };
  },
  tell(s, { gap }) { return s.writing ? gap.goes_on[s.writer] : s.reader ? 'Signs filled by ' + modelName[s.reader] : 'Three signs each lack a word.'; },
};

withTrail(rows, ['Find a cup', 'Check other searches', 'Review suggestions'], s => s.accepted ? 2 : s.review ? 1 : 0);
withTrail(attention, ['Choose a link', 'Check its share', 'Try the other “is”', 'Compare'], s => s.checked ? 3 : s.at === 7 ? 2 : s.from === null ? 0 : 1);
withTrail(heads, ['Compare heads', 'Switch one off', 'Try a parcel', 'Recheck the order'], s => s.submitted ? s.restored || s.parcel.includes('+') ? 3 : 2 : s.off !== 'none' ? 1 : 0);
withTrail(layers, ['Find a shortcut', 'Test it', 'Match both notes'], s => !s.test ? 0 : s.layer === s.picked ? 1 : 2);
withTrail(chances, ['Ask again', 'Match the notices', 'Choose gifts'], s => s.ideas ? 2 : s.asks < 6 ? 0 : 1);
withTrail(bert, ['Restore the signs', 'Write a new one', 'Compare'], s => !s.writing ? 0 : s.writer === 'bert' ? 1 : 2);
