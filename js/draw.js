// Drawings with ink on paper. The colours are fixed, because the paper stays light in the dark theme too.
const ink = '#142F36', stock = '#FFF9DF', mint = '#96D7C2', red = '#EE6A3F', gold = '#FFBE48', blue = '#356ACA';
const text = (x, y, t, size = 24, { fill = ink, weight = 900, at = 'middle' } = {}) => `<text x="${x}" y="${y}" text-anchor="${at}" fill="${fill}" font-weight="${weight}" font-size="${size}">${t}</text>`;
const rect = (x, y, w, h, fill, r = 9, s = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${ink}" stroke-width="${s}"/>`;
const path = (d, fill = 'none', s = 4, stroke = ink, dash = '') => `<path d="${d}" stroke="${stroke}" fill="${fill}" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
const dot = (x, y, r, fill, s = 3) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${ink}" fill="${fill}" stroke-width="${s}"/>`;
const diamond = (x, y, r, fill) => path(`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`, fill, 3);
const picture = (w, h, body, label) => `<svg class="drawing" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const minus = (x, digits) => x.toFixed(digits).replace('-', '−');
const short = (x, digits = 2) => String(Number(x.toFixed(digits))).replace('-', '−');

// Lesson 8. One needle between Different and Same.
// `goal` marks the part of the scale where the needle should end up, `bare` leaves the number to somebody else.
export const dial = (score, label, { goal, bare } = {}) => {
  const at = (s) => { const a = ((s - 0.5) * 150 * Math.PI) / 180; return `${(150 + 108 * Math.sin(a)).toFixed(1)} ${(160 - 108 * Math.cos(a)).toFixed(1)}`; };
  const patch = goal ? [[26, ink], [18, '#fff']].map(([wide, colour]) => path(`M${at(goal[0])}A108 108 0 0 1 ${at(goal[1])}`, 'none', wide, colour)).join('') : '';
  const turn = (Math.min(0.99, Math.max(0.01, score)) - 0.5) * 150;
  return `<figure class="dial">${picture(300, 190, `${path('M22 160A128 128 0 0 1 150 32V160Z', gold, 5)}${path('M150 32A128 128 0 0 1 278 160H150Z', mint, 5)}${path('M62 160A88 88 0 0 1 238 160Z', stock, 4)}${path('M150 38v14M59 69l10 10M241 69l-10 10', 'none', 5)}${patch}
    <g class="needle" style="transform:rotate(${turn}deg)">${path('M150 158V54l-7 12M150 54l7 12', 'none', 8, red)}</g>${path('M126 160a24 24 0 0 1 48 0z', blue, 5)}`, `${label}: ${score.toFixed(2)}, where 0 is Different and 1 is Same`)}
    <figcaption><span>Different</span>${bare ? '' : `<b>${score < 0.01 ? '&lt;0.01' : score > 0.99 ? '&gt;0.99' : score.toFixed(2)}</b>`}<span>Same</span></figcaption></figure>`;
};

// Lesson 10. An invented hill: the loss is the distance to 4, times itself.
export const hillLoss = (weight) => (weight - 4) ** 2;
export const hillSlope = (weight) => 2 * (weight - 4);
export const hill = (walk, { clear = false, hops = false } = {}) => {
  const w = walk.at(-1);
  const x = (k) => 54 + k * 70;
  const y = (k) => 283 - 15 * (k - 4) ** 2;
  const [a, b] = [x(w), y(w)];
  const sky = rect(2, 2, 664, 332, '#d7efea', 15, 4) + dot(526, 80, 40, gold) + path('M4 187L83 74 118 115 207 48 320 144 395 88 454 142 590 48 664 115V308H4Z', mint, 3) + path('M161 83L207 48 251 85 213 73 195 86 180 77Z M543 81L590 48 635 88 592 75 577 84Z', stock, 3);
  const grass = Array.from({ length: 17 }, (_, i) => 35 + i * 37).map((px) => [px, y((px - 54) / 70) + 24]).filter(([, py]) => py > 77 && py < 299).map(([px, py]) => path(`M${px} ${py}l-8 9m12 -2l-4 5`, 'none', 2.5)).join('');
  const ground = path('M54 43 Q334 523 614 43H664V319Q664 332 651 332H16Q4 332 4 320V43Z', gold, 4) + grass;
  const stop = (at, on) => `<stop stop-color="${stock}" stop-opacity="${on}" offset="${Math.min(1, Math.max(0, at / 668))}"/>`;
  const fog = clear ? '' : `<defs><linearGradient id="mist">${stop(0, 1)}${stop(a - 90, 1)}${stop(a - 58, 0)}${stop(a + 62, 0)}${stop(a + 102, 1)}${stop(668, 1)}</linearGradient></defs><rect x="4" y="4" width="660" height="328" rx="13" fill="url(#mist)"/>${path('M409 95h111m-76 21h135m-98 59h132m-207 36h128m-80 22h128M43 213h34m-54 21h69', 'none', 6, '#a5c9c4')}${text(493, 153, 'Fog', 26)}`;
  const tilt = (30 * (4 - w)) / 70;
  const dx = 52 / Math.sqrt(1 + tilt * tilt);
  const flag = `<g transform="translate(${a} ${b})">${path('M0 0V-61', 'none', 5)}${path('M0-63L55-49 0-33Z', red)}${dot(0, 0, 10, stock, 4)}${dot(0, 0, 4, ink, 1)}</g>`;
  const jumps = hops ? walk.slice(1).map((k, i) => { const [p, q, r, s] = [x(walk[i]), y(walk[i]), x(k), y(k)]; return path(`M${p} ${q}Q${(p + r) / 2} ${Math.min(q, s) - 24 - Math.abs(p - r) / 5} ${r} ${s}`, 'none', 4, red, '9 7'); }).join('') : '';
  return picture(668, 336, sky + ground + fog + jumps + walk.slice(0, -1).map((k) => dot(x(k), y(k), 8, stock)).join('') + path(`M${a - dx} ${b - dx * tilt}L${a + dx} ${b + dx * tilt}`, 'none', 9, blue) + flag
    + text(23, 36, 'Lower weight', 22, { at: 'start' }) + text(644, 36, 'Higher weight', 22, { at: 'end' }) + text(334, 321, 'Lower down means less loss', 23), `Weight ${short(w, 3)}, loss ${hillLoss(w).toFixed(2)}. ${clear ? 'The valley bottom is at weight 4.' : w === 4 ? 'The ground is flat here.' : w > 4 ? 'The ground falls to the left.' : 'The ground falls to the right.'}`);
};

// Two weights, seen from above.
export const basin = () => {
  const [cx, cy] = [400, 160];
  const rings = [4, 3, 2, 1].map((i) => `<ellipse cx="${cx}" cy="${cy}" rx="${i * 50}" ry="${i * 28}" fill="${['', mint, '#C5E7D7', '#E3F0D8', '#FFE3A0'][i]}" stroke="${ink}" stroke-width="2.5"/>`).join('');
  const tag = (x, y, w, words) => rect(x, y, w, 29, stock, 7, 2.5) + text(x + w / 2, y + 21, words, 19);
  // The step crosses the rings at a right angle, because that is the steepest way down.
  return picture(668, 336, rect(2, 2, 664, 332, stock, 14, 4) + rings + path('M65 34V295H620M55 46L65 32 75 46M606 284L622 295 606 306') + text(343, 323, 'First weight increases', 22) + text(82, 42, 'Second', 18, { at: 'start' }) + text(82, 63, 'weight', 18, { at: 'start' })
    + dot(cx, cy, 9, stock) + tag(344, 180, 112, 'Lowest loss') + path('M250 86H290V147', 'none', 4, ink, '6 7') + path('M250 86L286 139M267 130L286 139 287 119', 'none', 6) + dot(250, 86, 10, stock) + dot(290, 147, 10, red) + text(232, 84, 'Start', 24, { at: 'end' }) + tag(303, 83, 88, 'One step'),
  'A map from above. Each ring joins places with the same loss. One step to the right and down changes both weights together.');
};

// The four weights of the shop's neuron as bars to the left and right of zero. `teams` puts two sets side by side.
export const weights = (sets, names, digits = 2) => {
  const high = 54 + sets.length * 14;
  const row = (name, i) => {
    const top = 62 + i * high;
    return text(22, top + 8 + (sets.length - 1) * 14, name, 23, { weight: 700, at: 'start' }) + sets.map(({ values, fill }, k) => {
      const at = top + k * 32;
      const length = Math.max(-155, Math.min(155, (155 * values[i]) / 9));
      return path(`M210 ${at}h330`, 'none', 2, '#637778') + rect(Math.min(375, 375 + length), at - 12, Math.max(2, Math.abs(length)), 24, fill ?? (length < 0 ? gold : mint), 5, 2) + text(638, at + 8, `${values[i] > 0 ? '+' : ''}${minus(values[i], digits)}`, 23, { at: 'end' });
    }).join('');
  };
  const height = 40 + names.length * high + (sets.length - 1) * 26;
  return picture(660, height, rect(2, 2, 656, height - 4, stock, 15, 4) + path(`M375 34V${height - 34}`, 'none', 3) + names.map(row).join('') + text(375, height - 12, '0', 18), sets.map((s) => `${s.name ?? 'Weights'}: ${names.map((n, i) => `${n} ${minus(s.values[i], digits)}`).join(', ')}`).join('. '));
};

// Loss over steps for several runs. Every line has its own dash, so colour is not the only sign.
export const lines = (runs, { steps, max, aria }) => {
  const x = (i) => 58 + (i / steps) * 575;
  const y = (v) => 266 - (Math.min(v, max) / max) * 226;
  const grid = [0, 0.5, 1].map((s) => path(`M58 ${y(s * max)}H633`, 'none', 1.5, '#8a9a99') + text(48, y(s * max) + 7, (s * max).toFixed(1), 19, { at: 'end' })).join('');
  const body = runs.map(({ name, values, fill, dash = '' }) => path(values.slice(0, steps + 1).map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''), 'none', 5, fill, dash) + (steps <= 10 ? values.slice(0, steps + 1).map((v, i) => dot(x(i), y(v), 5, fill, 2)).join('') : '')).join('');
  return picture(668, 316, rect(2, 2, 664, 312, stock, 15, 4) + grid + body + text(58, 298, '0', 19) + text(633, 298, `${steps} steps`, 19, { at: 'end' }) + text(66, 28, 'Loss', 19, { at: 'start' }), aria)
    + `<ul class="key">${runs.map(({ name, fill }) => `<li><i style="background:${fill}"></i>${name}</li>`).join('')}</ul>`;
};

// Lesson 13. The chain of two weights. `shown` slopes have been worked out, `at` is the place in question.
export const slopes = [['guess', 3, -4], ['second weight', 0.5, -24], ['middle number', 6, -2], ['first weight', 3, -4]];
// `after` is the two weights as they are now.
export const chain = ({ shown = 0, at = -1, forward = 2, after = null }) => {
  const [one, two] = after ?? [3, 0.5];
  const values = [2, one, 2 * one, two, 2 * one * two];
  const node = (x, i) => {
    const weight = i % 2;
    const k = [-1, 3, 2, 1, 0][i];
    const lit = after ? false : forward === 0 ? i === 1 : forward === 1 ? i === 3 : k === at && k >= 0;
    const y = weight ? 93 : 151;
    const hidden = (i === 4 && forward < 2) || (i === 2 && forward === 0);
    return (weight ? path(`M${x} 115V151`) + dot(x, 151, 15, gold) + path(`M${x - 5} 146l10 10m0-10-10 10`, 'none', 3) : '') + (lit ? rect(x - 53, y - 33, 106, 66, gold, 15) : '')
      + rect(x - 46, y - 25, 92, 50, lit ? gold : weight ? mint : '#fff', 10) + text(x, y - 38, ['Clue', 'Weight 1', 'Middle', 'Weight 2', 'Guess'][i], 22) + text(x, y + 10, hidden ? '?' : short(values[i]), 30)
      + (!after && k >= 0 && shown > k ? path(`M${x} ${y + 29}V233`, 'none', 2, ink, '4 7') + rect(x - 42, 228, 84, 46, k === at ? gold : '#d5e9ff', 12) + text(x, 260, short(slopes[k][2]), 28) : '');
  };
  const foot = after ? text(324, 250, 'Right answer 5', 27) + text(324, 296, `The loss fell from 4 to ${short((5 - values[4]) ** 2)}`, 28) : forward < 2 ? text(324, 282, 'Right answer 5', 27) : shown ? text(324, 309, '← The slopes travel back', 25) : text(324, 300, 'Right answer 5.  Loss 4.', 25);
  return picture(648, 351, rect(2, 2, 644, 347, stock, 15, 4) + text(18, 32, 'The guess goes forward →', 22, { at: 'start' }) + '<g transform="translate(0 22)">' + path('M88 151H564M232 142L244 151 232 160M469 142L481 151 469 160') + [85, 204, 324, 444, 563].map(node).join('') + foot + '</g>',
    `Clue 2, first weight ${short(values[1])}, middle ${forward ? short(values[2]) : 'unknown'}, second weight ${short(values[3])}, guess ${forward < 2 ? 'unknown' : short(values[4])}, right answer 5. ${slopes.slice(0, after ? 0 : shown).map(([name, , s]) => `Slope of the ${name}: ${short(s)}`).join('. ')}`);
};

// The same chain in the activity. A push on one weight travels on to the guess, and the walk back finds the same without a push.
export const levers = ({ push = null, back = false }) => {
  const values = [2, push === 'first' ? 3.1 : 3, push === 'first' ? 6.2 : 6, push === 'second' ? 0.6 : 0.5, push === 'first' ? 3.1 : push === 'second' ? 3.6 : 3];
  const notes = back ? ['', '1', '0.5', '6', '1'] : push === 'first' ? ['', '+0.1', '', '', '3 → 3.1'] : push === 'second' ? ['', '', '', '+0.1', '3 → 3.6'] : ['', '', '', '', ''];
  const node = (x, i) => {
    const weight = i % 2;
    const lit = back ? weight : notes[i] && !back;
    const y = weight ? 93 : 151;
    const wide = i === 4 && push ? 104 : 84;
    return (weight ? path(`M${x} 115V151`) + dot(x, 151, 15, gold) + path(`M${x - 5} 146l10 10m0-10-10 10`, 'none', 3) : '')
      + rect(x - 46, y - 25, 92, 50, lit ? gold : weight ? mint : '#fff', 10) + text(x, y - 38, ['Clue', 'Weight 1', 'Middle', 'Weight 2', 'Guess'][i], 22) + text(x, y + 10, short(values[i]), 30)
      + (notes[i] ? path(`M${x} ${weight ? 168 : 180}V212`, 'none', 2, ink, '4 7') + rect(x - wide / 2, 212, wide, 42, weight || !back ? gold : '#d5e9ff', 12) + text(x, 240, notes[i], 25) : '');
  };
  return picture(648, 330, rect(2, 2, 644, 326, stock, 15, 4) + text(18, 32, 'The guess goes forward →', 22, { at: 'start' }) + '<g transform="translate(0 22)">' + path('M88 151H564M232 142L244 151 232 160M469 142L481 151 469 160') + [85, 204, 324, 444, 563].map(node).join('') + text(324, 290, back ? '← The walk back' : 'Right answer 5', 25) + '</g>',
    `Clue 2, weight 1 ${short(values[1])}, middle ${short(values[2])}, weight 2 ${short(values[3])}, guess ${short(values[4])}, right answer 5.${back ? ' The walk back gives 6 for weight 2 and 1 for weight 1.' : ''}`);
};

// Lesson 14. Scores of the held-out pairs on a line from Different to Same, with the cutoff in between.
export const examLine = (marks, cutoff, aria) => {
  const x = (s) => 50 + s * 568;
  const taken = [];
  const place = (s, top) => { let level = 0; while (taken.some(([a, t, l]) => t === top && l === level && Math.abs(a - x(s)) < 25)) level += 1; taken.push([x(s), top, level]); return level; };
  const body = marks.map(({ score, same, wrong }) => { const level = place(score, same); const y = same ? 128 - level * 27 : 190 + level * 27; return (wrong ? dot(x(score), y, 18, '#fff') : '') + (same ? dot(x(score), y, 11, mint) : diamond(x(score), y, 13, gold)); }).join('');
  return picture(668, 300, rect(2, 2, 664, 296, stock, 15, 4) + path('M50 159H618') + text(50, 284, '0  Different', 21, { at: 'start' }) + text(618, 284, 'Same  1', 21, { at: 'end' }) + body
    + (cutoff === null ? '' : path(`M${x(cutoff)} 48V262`, 'none', 5, red, '10 9') + text(x(cutoff), 36, `Line at ${cutoff.toFixed(2)}`, 21)), aria);
};

// Scores add. The gold arrow starts exactly where the original score ended.
// Keep the same scale for both teams and for the unseen pairs.
export const decisionShift = ({ base, result }, attached) => {
  const x = ([one, two]) => 300 + 62 * (two - one);
  const a = x(base), b = x(result);
  const arrow = (from, to, y, colour) => {
    const sign = Math.sign(to - from);
    const len = Math.min(15, Math.abs(to - from) * 0.6);
    const neck = to - len * sign;
    return path(`M${from} ${y - 6}H${neck}V${y - 14}L${to} ${y}L${neck} ${y + 14}V${y + 6}H${from}Z`, colour, 2);
  };
  const top = text(20, 35, 'Original', 26, { at: 'start', fill: '#164da2' }) + arrow(300, a, 28, blue);
  const lower = text(578, 83, !attached ? 'Removed' : a === b ? 'Untrained' : 'Add-on', 25, { at: 'end' });
  const shifted = a !== b ? path(`M${a} 29V75`, 'none', 2, ink, '4 5') + arrow(a, b, 75, gold) : '';
  const pick = path(`M${b} ${a === b ? 29 : 75}V120`, 'none', 2) + dot(b, 120, 9, ink);
  return picture(600, 176, rect(2, 2, 596, 172, stock, 15, 3)
    + path('M300 12V136', 'none', 2, ink, '5 6') + path('M24 120H576', 'none', 3)
    + top + lower + shifted + pick
    + text(20, 161, 'Together', 27, { at: 'start' }) + text(580, 161, 'Separate', 27, { at: 'end' }),
    `The original favours keeping the messages together. ${!attached ? 'The add-on is disconnected.' : a === b ? 'The add-on makes no change yet.' : 'The add-on moves the score towards ' + (b > a ? 'separate cases.' : 'one group.')} The combined choice is ${b > 300 ? 'separate' : 'together'}.`);
};

// The large table stays as it is, and a narrow path beside it learns.
export const sidePath = (name = 'The narrow path', fill = mint, note = 'learns') => picture(668, 300, rect(2, 2, 664, 296, stock, 15, 4) + rect(180, 34, 300, 110, '#d5e9ff', 12) + text(330, 82, 'The large table') + text(330, 114, 'stays as it is', 21, { weight: 700 }) + rect(210, 196, 46, 62, fill, 8) + rect(404, 196, 46, 62, fill, 8) + path('M256 227H404M392 217L406 227 392 237', 'none', 5) + text(330, 184, name, 22) + text(330, note.length > 8 ? 284 : 262, note, 21, { weight: 700 })
  + path('M40 90H176M164 80L178 90 164 100M96 90V227H206M194 217L208 227 194 237M480 90H552M540 80L554 90 540 100M450 227H572V108') + dot(572, 90, 18, gold) + path('M572 81v18M563 90h18', 'none', 4) + path('M590 90H636M624 80L638 90 624 100'), 'The numbers go through the large table and through a narrow path beside it. Both results are added.');
