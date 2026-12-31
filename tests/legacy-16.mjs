// The lessons that tests/legacy-16.json was made from. They stay as they are when the course changes: they stand for a session that
// somebody saved before the model became wide. The fingerprints come from the code of commit b3fe181:
//   git archive b3fe181 js | tar -x -C old && node tests/legacy-16.mjs old/js/shared-model.js > tests/legacy-16.json
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const w = (text) => text.split(' ');
export const sheet = [
  { id: 'file', cards: ['the final was won by the blue team .', 'the final starts at 20 : 00 .', 'last pickup is at 17 : 30 .'].map(w), steps: 300, rehearse: 0.25, probes: [{ text: 'the final starts at', target: '20' }] },
  { id: 'rows', cards: ['the cat drinks milk', 'the bus drinks diesel', 'the kitten sleeps on the sofa'].map(w), steps: 180, rehearse: 0.25, words: ['car'], probes: [{ text: 'the kitten drinks', target: 'milk' }] },
  { id: 'drinks', cards: [[...w('on a cold evening i drink'), 'drink 1'], [...w('on a warm day i drink'), 'drink 2']], steps: 150, rehearse: 0.25, labels: { 'drink 1': 'tea', 'drink 2': 'juice' }, probes: [{ text: 'on a cold evening i drink', target: 'drink 1' }] },
  { id: 'slope', cards: [w('the cat is purring'), w('the dog is barking')], steps: 3, rate: 0.5, method: 'gradient', reviewLater: true, probes: [{ text: 'the cat is', target: 'purring' }] },
  { id: 'reply', cards: [{ words: w('my mug arrived cracked . send a new mug'), from: 5 }], steps: 60, rehearse: 0.4, probes: [{ text: 'my mug arrived cracked .', target: 'send' }] },
  { id: 'small', cards: [w('the market opens at 9')], steps: 40, rehearse: 0.5, adapter: 1, probes: [{ text: 'the market opens at', target: '9' }] },
];
// Everything that a store keeps, in an order that doesn't depend on the code.
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x);
export const print = (S, model) => createHash('sha256').update(JSON.stringify(sorted(S.pack(model)))).digest('hex').slice(0, 16);
export function rounds(S, model) { return sheet.map((recipe) => { model = S.teach(model, recipe).model; return print(S, model); }); }

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const S = await import(pathToFileURL(process.argv[2]));
  console.log(JSON.stringify({ commit: 'b3fe181', rounds: rounds(S, S.start()) }, null, 2));
}
