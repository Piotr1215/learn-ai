// Which rates make the lessons on loss, gradient descent and backpropagation work on a wide model? node bench/rates.mjs <width>
import { readFileSync } from 'node:fs';
import * as S from '../js/shared-model.js'; import { fullRecipe, exerciseRecipe } from '../js/model-path.js';
const j = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url))), data = { voices: j('voices'), tram: j('tram'), inbox: j('inbox') }, width = Number(process.argv[2]), pc = (x) => (100 * x).toFixed(x < 0.1 ? 2 : 0) + '%';
const word = (m, t, w) => { const a = S.ask(m, t); return `${a.word} (${w} ${pc(a.shares[m.words.indexOf(w)] ?? 0)})`; }, both = (m) => `cat ${word(m, 'the cat is', 'purring')}, dog ${word(m, 'the dog is', 'barking')}, bus ${S.ask(m, 'the bus drinks').word}, kitten ${S.ask(m, 'the kitten drinks').word}`;
let m = S.start(S.START, { width }); m = S.teach(m, S.recipes.file(['Put the tube in water and look for bubbles.', 'The final is tomorrow.', 'The final starts at noon.'])).model;
m = S.teach(m, { ...fullRecipe('rows', { model: m }), steps: 500 }).model; m = S.teach(m, { ...exerciseRecipe(m, 'train', { at: 1, drinks: ['coffee', 'tea'] }), steps: 300 }).model; m = S.teach(m, exerciseRecipe(m, 'teach', { at: 2, drinks: ['coffee', 'tea'], trained: 0 })).model;
for (const s of ['neuron', 'layer', 'attention', 'reading']) m = S.teach(m, fullRecipe(s, { model: m, data, state: {} })).model;
console.log(`width ${width}, before: words known, bus ${S.ask(m, 'the bus drinks').word}`);
for (const k of [1, 0.3, 0.1, 0.03]) {
  const r = exerciseRecipe(m, 'practise', { at: 1 }), dog = S.teach(m, { ...r, rate: r.rate * k }).model; console.log(`dog rate ${(r.rate * k).toFixed(4)}: ${both(dog)}`);
  if (S.ask(dog, 'the dog is').word !== 'barking') continue;
  for (const f of [1, 3, 10, 30, 100]) { const l = fullRecipe('loss', { model: dog }), d = fullRecipe('descent', { model: dog }); console.log(`   loss or backprop, one step, rate ${l.rate * f}: ${both(S.teach(dog, { ...l, rate: l.rate * f }).model)}\n   descent, one weight, rate ${d.rate * f}: ${both(S.teach(dog, { ...d, rate: d.rate * f }).model)}`); }
  for (const f of [1, 0.3, 0.1, 0.03]) { const x = fullRecipe('stride', { model: dog, state: {} }); console.log(`   stride, 20 steps, rate ${(x.rate * f).toFixed(4)}: ${both(S.teach(dog, { ...x, rate: x.rate * f }).model)}`); }
}
