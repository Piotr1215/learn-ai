// Part 4. Follow one piece through a real model. All numbers come from a recording of Qwen3 0.6B.
import { escape, number, percent } from '../html.js';
import { bars, bits, choice, choices, count, dice, go, quiet, reply, said, slider, slip } from '../kit.js';

const name = (text) => (text === '<|endoftext|>' ? 'end of the text' : text.trim() || 'a space');
const pieces = (tokens, active) => slip('The note, cut into pieces', bits(tokens.map((t, i) => ({ text: t.text.trim(), tone: i === active ? 'new' : '' }))));

// A piece only looks back, so the line runs from it to the left, and what comes later stands apart.
const look = (tokens, active) => {
  const piece = (t, i) => `<span class="${i === active ? 'new' : i > active ? 'ghost' : ''}">${escape(t.text.trim())}</span>`;
  const word = said(tokens[active].text);
  const later = tokens.slice(active + 1);
  return slip('The note, cut into pieces', `<div class="sight"><div><div class="bits">${tokens.slice(0, active + 1).map(piece).join('')}</div><i class="back" aria-hidden="true"></i><p>${word} looks back at these, and at itself</p></div>${later.length ? `<div><div class="bits">${later.map((t, i) => piece(t, active + 1 + i)).join('')}</div><p class="late">Comes later, so ${word} can’t see it</p></div>` : ''}</div>`);
};
const share = (tokens, shares) => bars(shares.map((s, i) => ({ name: `${name(tokens[i].text)}${i === 2 ? ' (first)' : i === 7 ? ' (second)' : ''}`, share: s, tone: s === Math.max(...shares) ? 'picked' : '' })), { max: Math.max(...shares) });

export const rows = {
  needs: ['inside', 'file'],
  start: () => ({ open: false, guess: null }),
  act: (state, act, value) => (act === 'open' ? { ...state, open: true } : act === 'guess' ? { ...state, guess: value } : state),
  draw({ open, guess }, { inside, file }) {
    const row = (word) => slip(`Row ${count(file.rows[word].id)}, “${word.trim()}”`, `<p class="digits">${file.rows[word].first.map((x) => number(x, 3)).join('  ')}  …</p>`);
    if (!open) return { board: pieces(inside.tokens, 6), hint: 'One of 151,936 rows', head: 'What does the model know about “shop”?', copy: `Its number is ${count(file.rows[' shop'].id)}. That is the line to read in the table.`, actions: go('open', '', 'Open the row') };
    if (!guess) return { board: pieces(inside.tokens, 6) + row(' shop') + quiet('The first 12 of 1,024 numbers.'), hint: 'This is “shop”', head: 'Which row is most like it?', copy: 'You can’t see it in the numbers. Use your own feeling for the words, then measure.', actions: choices('guess', [' order', ' banana', ' store'].map((w) => [w, w.trim()])) };
    const list = [' store', ' order', ' banana'];
    return { board: row(' shop') + row(guess) + `<h3>How alike are they?</h3>${bars(list.map((w) => ({ name: w.trim(), share: file.rows[w].like_shop, words: file.rows[w].like_shop.toFixed(3), tone: w === ' store' ? 'picked' : '' })))}${quiet('1 would be the same direction, 0 has nothing in common. This way to compare is called cosine similarity.')}`, hint: 'Done', done: true, head: '“store” is the closest.', copy: reply({ right: guess === ' store', say: guess === ' store' ? 'Your feeling was right.' : `“${guess.trim()}” is further away, although it can appear in the same note.` }) + '<p>Nobody typed this in. The rows moved together during training.</p>', actions: '' };
  },
  tell: ({ guess }, { file }) => (guess ? `${guess.trim()}: ${file.rows[guess].like_shop.toFixed(3)}. store: 0.378.` : ''),
};

export const attention = {
  needs: ['inside'],
  start: () => ({ step: 0, last: null }),
  act(state, act, value) {
    if (act === 'mix') return { step: 1, last: null };
    if (act === 'who') return { step: 2, last: { right: value === '6', say: value === '6' ? 'The model thinks so too.' : 'Possible. This part of the model prefers another one.' } };
    if (act === 'on') return { step: 3, last: null };
    if (act === 'first') return { step: 4, last: { right: value === 'no', say: value === 'no' ? 'Right. “Shop” comes later.' : 'It can’t. “Shop” comes later, and a piece only looks back.' } };
    return state;
  },
  draw({ step, last }, { inside }) {
    const { tokens, trace, places } = inside;
    if (step === 0) return { board: pieces(tokens, 7), hint: 'The second “is”', head: 'What does this “is” know?', copy: 'So far it only has its row from the table, the same one as every other “is”. It has to find out what the note is about.', actions: go('mix', '', 'Mix all cards equally') };
    if (step === 1) return { board: look(tokens, 7) + share(tokens, tokens.map(() => 1 / tokens.length)), hint: 'An equal share for each', head: 'Everybody talks at once.', copy: 'The full stop counts as much as “shop”. Which piece should “is” listen to the most?', actions: choices('who', [[0, 'Your'], [1, 'order'], [6, 'shop']]) };
    if (step === 2) return { board: look(tokens, 7) + share(tokens, trace.tokens.map((x) => x.share)) + quiet('One recorded look, from layer 1. The next lesson shows the others.'), hint: 'Now it chooses itself', head: `“shop” gets ${percent(trace.tokens[6].share)}.`, copy: `${reply(last)}<p>“Is” compared its question with the sign of every piece, and these are the shares that came out.</p>`, actions: go('on', '', 'Look at the first “is”') };
    if (step === 3) return { board: pieces(tokens, 2), hint: 'The first “is”', head: 'Can it listen to “shop” too?', copy: 'It stands near the beginning: “Your order is …”', actions: choices('first', [['yes', 'Yes'], ['no', 'No']]) };
    return { board: look(tokens, 2) + share(tokens, places[0].attention.heads[0][2].slice(0, 3)), hint: 'Done', done: true, head: 'It only sees what came before.', copy: `${reply(last)}<p>The same word, the same row, the same weights. But the two get different information, and from now on their lists are different.</p>`, actions: '' };
  },
  tell: ({ step, last }) => last?.say ?? ['', 'Every piece gets 12.5%.', '', 'The first “is”.', ''][step],
};

const LAYER = 3;
export const heads = {
  needs: ['inside'],
  start: () => ({ head: null, before: null, other: null, seen: [] }),
  act(state, act, value, which, { inside }) {
    if (act !== 'head') return state;
    const shares = inside.places[1].attention.heads[LAYER - 1][value - 1];
    const top = shares.indexOf(Math.max(...shares));
    const strong = shares[top] > 0.3;
    return { head: Number(value), before: state.before ?? (top === 6 && shares[6] > 0.5 ? Number(value) : null), other: state.other ?? (top !== 6 && strong ? Number(value) : null), seen: [...new Set([...state.seen, Number(value)])] };
  },
  draw({ head, before, other, seen }, { inside }) {
    const { tokens, places, size } = inside;
    const buttons = `<div class="grid" role="group" aria-label="The heads of layer ${LAYER}">${Array.from({ length: size.heads }, (_, i) => choice('head', i + 1, i + 1, { on: head === i + 1 })).join('')}</div>`;
    if (!head) return { board: look(tokens, 7), hint: `Layer ${LAYER}, 16 heads`, head: 'Sixteen looks at the same time.', copy: 'Find a head that looks mostly at “shop”, the piece directly before “is”. And one that prefers something else.', actions: buttons };
    const shares = places[1].attention.heads[LAYER - 1][head - 1];
    const top = shares.indexOf(Math.max(...shares));
    const looks = top === 6 ? 'the piece directly before' : top === 7 ? 'itself' : top === 2 ? 'the other “is”, the same word' : `“${name(tokens[top].text)}”`;
    const done = before !== null && other !== null;
    const board = look(tokens, 7) + `<h3>Head ${head}</h3>${share(tokens, shares)}`;
    return done
      ? { board, hint: 'Done', done, head: `Head ${before} and head ${other} look at different things.`, copy: `Head ${head} looks mostly at ${looks}. Nobody has given them these jobs. You can go on trying the others.`, actions: buttons }
      : { board, hint: `${seen.length} of 16 opened`, head: `Head ${head} looks mostly at ${looks}.`, copy: before === null ? 'Go on until you find one that gives “shop” more than half.' : 'That is the first one. Now find a head that prefers something else.', actions: buttons };
  },
  tell({ head }, { inside }) { if (!head) return ''; const s = inside.places[1].attention.heads[LAYER - 1][head - 1]; const top = s.indexOf(Math.max(...s)); return `Head ${head}: ${name(inside.tokens[top].text)}, ${percent(s[top], 0)}.`; },
};

export const layers = {
  needs: ['inside'],
  start: () => ({ layer: 0, seen: [0] }),
  act(state, act, value) {
    if (act !== 'set' && act !== 'to') return state;
    const layer = Math.min(28, Math.max(0, Number(value)));
    return { layer, seen: [...new Set([...state.seen, layer])] };
  },
  draw({ layer, seen }, { inside }) {
    const { guesses } = inside.places[1];
    const { top } = guesses[layer];
    const turn = guesses.findIndex((g) => g.top[0].text === ' open');
    const done = seen.includes(turn) && seen.includes(turn - 1);
    const where = layer === 0 ? 'Straight from the table' : layer === 28 ? 'After the last layer' : `After layer ${layer}`;
    const board = pieces(inside.tokens, 7) + slider('layer', 'Layer', { min: 0, max: 28, step: 1, value: layer }) + `<h3>${where}</h3>${bars(top.slice(0, 4).map((x, i) => ({ name: name(x.text), share: x.chance, tone: i ? '' : 'picked' })))}`;
    if (done) return { board, hint: 'Done', done, head: `Layer ${turn} makes it “open”.`, copy: 'One layer before, “ready” was still in front. Only the list after the last layer counts for the answer. We looked at the others out of curiosity.', actions: '' };
    const actions = [layer + 5 <= 28 && ['to', layer + 5, 'Five layers on'], layer < 28 && ['to', layer + 1, 'One layer on'], layer > 0 && ['to', layer - 1, 'One layer back']].filter(Boolean).map(([act, value, words]) => choice(act, value, words)).join('');
    const hint = top[0].text === ' open' ? ['The guess is “open”.', 'Was it already “open” one layer before? Go back until it changes.']
      : layer === 0 ? ['It would just repeat “is”.', 'The row from the table only says which word this is. Send it through the layers.']
        : [`Now it would say “${name(top[0].text)}”.`, `With ${percent(top[0].chance)} this is the best guess here. Go on until it is “open”.`];
    return { board, hint: where, head: hint[0], copy: hint[1], actions };
  },
  tell: ({ layer }, { inside }) => { const x = inside.places[1].guesses[layer].top[0]; return `Layer ${layer}: ${name(x.text)}, ${percent(x.chance)}.`; },
};

const heat = { '0.5': 'Low, 0.5', '1.0': 'Normal, 1', '2.0': 'High, 2' };
export const chances = {
  needs: ['writing'],
  start: () => ({ t: '1.0', drawn: null, seen: [] }),
  act(state, act, value) {
    if (act === 'draw') return { ...state, drawn: (state.drawn ?? 0) + 1, seen: [...new Set([...state.seen, state.t])] };
    if (act === 'heat') return { t: value, drawn: null, seen: state.seen };
    return state;
  },
  draw({ t, drawn, seen }, { writing }) {
    const { settings } = writing.tree.temperature;
    const chance = (word) => settings[t].chances[writing.tree.top.find((x) => x.text === word).id];
    const [open, closed] = [chance(' open'), chance(' closed')];
    const from = drawn === null ? 0 : drawn * 10 + Number(t) * 1000;
    const results = drawn === null ? [] : Array.from({ length: 10 }, (_, i) => { const at = dice(from + i); return at < open ? 'open' : at < open + closed ? 'closed' : 'other'; });
    const board = slip('The note', '<p class="draft">Your order is ready. The shop is<span class="gap">…</span></p>') + bars([{ name: 'open', share: open, tone: 'picked' }, { name: 'closed', share: closed }, { name: 'all others', share: 1 - open - closed }])
      + (results.length ? `<h3>Ten draws</h3><div class="bits">${results.map((r) => `<span class="${r === 'other' ? 'ghost' : r === 'open' ? 'new' : ''}">${r === 'other' ? 'another' : r}</span>`).join('')}</div>` : quiet('“All others” are 151,934 pieces together.'));
    const done = drawn !== null && seen.includes('0.5') && seen.includes('2.0') && seen.includes('1.0');
    const n = results.filter((r) => r === 'open').length;
    const next = ['1.0', '0.5', '2.0'].find((x) => !seen.includes(x));
    if (drawn === null) return { board, hint: heat[t], head: t === '1.0' ? 'Draw the next word.' : `“open” now has ${percent(open)}.`, copy: t === '1.0' ? 'Each piece has as many tickets as its chance. Put your hand into the bowl ten times.' : 'The scores are the same as before. Only the number of tickets has changed.', actions: go('draw', '', 'Draw ten times') };
    if (done) return { board, hint: 'Done', done, head: `“open” ${n} of 10 times.`, copy: 'With a low temperature you mostly get the favourites. With a high one nearly anything can come. The model didn’t change in between.', actions: Object.keys(heat).map((x) => choice('heat', x, heat[x], { on: x === t })).join('') };
    return { board, hint: heat[t], head: `“open” ${n} of 10 times.`, copy: next === '0.5' ? 'Draw again and you get another result. Now make the draw more careful, with a lower temperature.' : 'And now the other way, with a high temperature.', actions: go('heat', next, `Set the temperature to ${Number(next)}`) + choice('draw', '', 'Draw ten more') };
  },
  tell: ({ t, drawn }) => (drawn === null ? `Temperature ${Number(t)}.` : 'Ten words drawn.'),
};

const gaps = [['The shop is [MASK] for the holidays.', 'closed'], ['The shop is [MASK] to the public.', 'open']];
export const bert = {
  needs: ['answers'],
  start: () => ({ at: 0, last: null, cut: false }),
  act(state, act, value) {
    if (act === 'say') { const right = value === gaps[state.at][1]; return { ...state, at: state.at + 1, last: { right, say: `${['For the holidays', 'To the public'][state.at]}, BERT ${right ? 'also chose' : 'chose'} “${gaps[state.at][1]}”.${right ? '' : ' Look at what stands to the right of the gap.'}` } }; }
    if (act === 'cut') return { ...state, cut: true, last: null };
    return state;
  },
  draw({ at, last, cut }, { answers }) {
    const top = (text) => bars(answers.bert[text].slice(0, 3).map((x, i) => ({ name: x.word, share: x.share, tone: i ? '' : 'picked' })));
    const gap = (text) => `<p class="draft">${text.replace('[MASK]', '<span class="gap">▒▒▒▒</span>')}</p>`;
    const solved = gaps.slice(0, at).map(([text]) => slip('BERT', gap(text) + top(text))).join('');
    if (at < 2) return { board: solved + slip('The covered word', gap(gaps[at][0])), hint: `Note ${at + 1} of 2`, head: 'Which word is covered?', copy: reply(last) || 'This time you may read both sides.', actions: choices('say', [['open', 'open'], ['closed', 'closed']]) };
    if (!cut) return { board: solved, hint: 'The left side was the same', head: 'And if you cover the right side too?', copy: `${reply(last)}<p>This is how GPT has to work. It writes, so there is no right side yet.</p>`, actions: go('cut', '', 'Cover the right side') };
    const bare = 'The shop is [MASK].';
    return { board: slip('BERT without the right side', gap(bare) + top(bare)) + slip('GPT', '<p class="draft">The shop is <span class="gap">…</span></p><p>It goes on writing, and with each new piece it guesses again.</p>'), hint: 'Done', done: true, head: 'Now it is less sure.', copy: '“Closed” has only 47%, and a new word appears, “empty”. Reading is easier when you may see everything. Writing means going on without it.', actions: '' };
  },
  tell: ({ last, cut }) => (cut ? 'Without the right side: closed, 47%.' : last?.say ?? ''),
};
