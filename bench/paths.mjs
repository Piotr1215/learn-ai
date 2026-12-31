// The course on the real engine, all recipes from the course but the practice lines of `rows` and `model`. node bench/paths.mjs <width> <seed>
import { readFileSync } from 'node:fs';
import * as S from '../js/shared-model.js';
import { fullRecipe, exerciseRecipe } from '../js/model-path.js'; import { files as real } from './files.mjs';
import { sorted, pairs } from '../js/play/mail.js';
import { test as kept, sentence, ending } from '../js/tiny.js';
const j = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url))), data = { voices: j('voices'), tram: j('tram'), inbox: j('inbox') }, width = Number(process.argv[2]), seed = Number(process.argv[3] ?? S.START), enc = S.encode;
const variant = process.argv[4] ?? '', set = Object.fromEntries(variant.split(' ').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, Number(v)]; })), carLine = [];
const base = ['The cat sleeps on the sofa', 'The kitten sleeps on the sofa', 'The bus needs new tyres', 'The car needs new tyres', 'The cat drinks milk', 'The bus drinks diesel'], where = ['in town', 'in the street', 'in the garden', 'in the car', 'on the bus', 'on the sofa'];
const more = [...['in town', 'in the street', 'in the garden'].flatMap((w) => [`The cat ${w} drinks milk`, `The bus ${w} drinks diesel`]), 'The cat in the car drinks milk', 'The cat on the bus drinks milk', 'The cat on the sofa drinks milk', 'The cat in town sleeps on the sofa', 'The kitten in the street sleeps on the sofa', 'The bus in town needs new tyres', 'The car in the street needs new tyres'];
const morning = [['cold evening', 'cat', 'milk'], ['cold evening', 'bus', 'diesel'], ['warm day', 'cat', 'milk'], ['warm day', 'bus', 'diesel'], ['cold morning', 'bus', 'diesel'], ['warm morning', 'cat', 'milk']].map(([a, b, c]) => enc(`On a ${a} the ${b} drinks ${c}`));
const beings = [['cat', 'milk'], ['kitten', 'milk'], ['bus', 'diesel'], ['car', 'diesel']], out = (a, w) => !['bus', 'car'].includes(a) || ['', 'in town', 'in the street', 'in the garden'].includes(w);
const built = ['', ...where].flatMap((w) => beings.filter(([a]) => out(a, w)).flatMap(([a, x]) => { const s = `The ${a} ${w}`.trim(); return [[`${s} drinks`, x], x === 'milk' ? [`${s} sleeps on the`, 'sofa'] : [`${s} needs new`, 'tyres']]; }));
const mixed = ['cold', 'warm'].flatMap((c) => ['morning', 'day', 'evening'].flatMap((d) => beings.map(([a, x]) => [`On a ${c} ${d} the ${a} drinks`, x])));
const files = { may: ['Put the tube in water and look for bubbles.', 'Bubbles show where the air comes out.', 'The final is tomorrow.', 'The final starts at noon.'] }; files.june = [...files.may, 'The final was won by Riverside.'];
const teach = (m, r) => { const job = S.teachSteps(m, r); while (!job.done) job.next(50); return job; };
const total = {}, note = (k, name, right, of, bad = []) => { const t = ((total[k] ??= {})[name] ??= { right: 0, of: 0, bad: {} }); t.right += right; t.of += of; for (const b of bad) t.bad[b] = (t.bad[b] ?? 0) + 1; };
for (const [file, pages] of real.slice(0, set.only ? 1 : 4)) for (const pick of set.only ? [0] : [0, 1]) {
  let m = S.start(seed, { width }), first = 0; const names = ['coffee', 'tea'], says = (t) => S.ask(m, t).word;
  const grid = (k, name, list) => { const known = list.filter(([t]) => !S.unknown(m, t).length); if (known.length < list.length) return; const bad = known.filter(([t, x]) => says(t) !== x); note(k, name, list.length - bad.length, list.length, bad.map(([t]) => `${t} ${S.label(m, says(t))}`)); };
  const look = (name) => { grid('choices', name, built); grid('mornings', name, mixed); grid('my drink', name, name === 'model' ? [['On a cold morning I drink', 'drink 1']] : [['On a cold morning I drink', `drink ${pick + 1}`], ['In the morning I drink', 'drink 1'], ['When it’s cold I drink', 'drink 2']]);
    grid('mugs', name, [...sorted, ...pairs, ['My mug is cracked.', 1], ['My mug is whole.', 0], ['My mug is snapped.', 1], ['My mug is snapped and broken.', 1]].map(([t, n]) => [t, n ? 'send' : 'no'])); grid('places', name, kept.map((x) => [sentence(x.place, x.mood).join(' '), ending(x.place)])); };
  const go = (name, r, probes = true) => { if (!r) return; const t = performance.now(), job = teach(m, r); if (r.method || r.adapter) note('lesson’s own question', name, job.probes().filter((p) => p.after?.word === p.target).length, r.probes.length, job.probes().filter((p) => p.after?.word !== p.target).map((p) => `${p.text}: ${p.before?.word} → ${p.after?.word} ${(100 * (p.before?.target ?? 0)).toFixed(0)}% → ${(100 * (p.after?.target ?? 0)).toFixed(0)}%`)); m = job.model; note('ms', name, Math.round(performance.now() - t), 0); look(name); };
  go('library', fullRecipe('library', { model: m, pages })); first = S.count(m);
  go('rows', { ...fullRecipe('rows', { model: m }), steps: 700 }); go('model', exerciseRecipe(m, 'train', { at: 1, drinks: names }));
  go('extra', exerciseRecipe(m, 'teach', { at: 2, drinks: names, trained: pick }));
  const slow = (s) => { const r = fullRecipe(s, { model: m, data, state: {} }); if (s === 'attention') return { ...r, ...(set.keep ? { rehearse: set.keep } : {}), ...(set.held ? { steps: 1000, until: 'held' } : {}) };
    if (set.rate && ['loss', 'backpropagation'].includes(s)) return { ...r, rate: set.rate }; if (set.rate && s === 'descent') return { ...r, rate: set.one ?? r.rate }; if (set.rate && ['stride', 'counting', 'exam'].includes(s)) return { ...r, rate: set.many ?? 0.03 };
    if (s !== 'layer') return r; const { rate, rehearse, ...l } = r; return { ...l, steps: 600, neurons: 64, only: 'neurons', balanced: 8, until: 'held' }; };
  for (const s of ['neuron', 'layer', 'attention', 'reading']) go(s, slow(s));
  { const r = exerciseRecipe(m, 'practise', { at: 1 }); go('dog', set.rate ? { ...r, rate: set.dog ?? 0.011 } : r); }
  for (const s of ['loss', 'descent']) go(s, slow(s));
  { const main = m; go('stride', slow('stride')); go('counting', slow('counting')); m = main; go('exam', slow('exam')); m = main; }
  for (const s of ['backpropagation', 'scale', 'replies', 'preference', 'practice', 'lora']) go(s, slow(s));
  for (const [q, a] of [['On a cold morning I drink', 'milk'], ['On a cold morning I drink', S.DRINKS[0]], ['The kitten in the car drinks', 'water'], ['The kitten in the car drinks', 'milk']]) {
    const r = S.recipes.correction(q, 'x'), words = [...enc(q), a], t = performance.now(), job = teach(m, { ...r, cards: [words], probes: [{ text: q, target: a }] }); m = job.model;
    note('corrections right', 'all', Number(says(q) === a), 1); note('older lines kept', 'all', job.kept - job.lost.length, job.kept, job.lost.map((x) => (x.words ?? x).join(' '))); note('correction steps', 'all', job.at, 0); note('correction ms', 'all', Math.round(performance.now() - t), 0); }
  if (file === real[0][0] && pick === 0) console.log(`weights after lesson 1: ${first}, at the end: ${S.count(m)}, words ${m.words.length}`);
}
for (const [k, l] of Object.entries(total)) for (const [name, t] of Object.entries(l)) console.log(['R', width, seed, variant || 'as is', k, name, t.right, t.of, Object.entries(t.bad).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([b, n]) => `${b} (${n})`).join('; ')].join(' | '));
