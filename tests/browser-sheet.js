// Only the lessons that every browser has to learn alike, without Node's own modules.
const w = (text) => text.split(' ');
export const sheet = [
  { id: 'file', cards: ['the final was won by the blue team .', 'the final starts at 20 : 00 .', 'last pickup is at 17 : 30 .'].map(w), steps: 300, rehearse: 0.25, probes: [{ text: 'the final starts at', target: '20' }] },
  { id: 'rows', cards: ['the cat drinks milk', 'the bus drinks diesel', 'the kitten sleeps on the sofa'].map(w), steps: 180, rehearse: 0.25, words: ['car'], probes: [{ text: 'the kitten drinks', target: 'milk' }] },
  { id: 'drinks', cards: [[...w('on a cold evening i drink'), 'drink 1'], [...w('on a warm day i drink'), 'drink 2']], steps: 150, rehearse: 0.25, labels: { 'drink 1': 'tea', 'drink 2': 'juice' }, probes: [{ text: 'on a cold evening i drink', target: 'drink 1' }] },
  { id: 'slope', cards: [w('the cat is purring'), w('the dog is barking')], steps: 3, rate: 0.5, method: 'gradient', reviewLater: true, probes: [{ text: 'the cat is', target: 'purring' }] },
  { id: 'reply', cards: [{ words: w('my mug arrived cracked . send a new mug'), from: 5 }], steps: 60, rehearse: 0.4, probes: [{ text: 'my mug arrived cracked .', target: 'send' }] },
  { id: 'small', cards: [w('the market opens at 9')], steps: 40, rehearse: 0.5, adapter: 1, probes: [{ text: 'the market opens at', target: '9' }] },
].filter((x) => !x.method && !x.adapter);
