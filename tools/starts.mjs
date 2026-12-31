// Original issue 2 experiment: how often does the tiny model suggest the drink of the extra line on a cold morning? Prints the counts in sources.md and the starts that work for both choices.
import { fresh, guess, lines, STEPS } from './drinks-trial.mjs';
import { step } from '../js/tiny.js';

const STARTS = 60;
let learned = 0, tipped = 0;
const both = [];
for (let seed = 1; seed <= STARTS; seed++) {
  const right = [0, 1].map((trained) => {
    const input = { drinks: ['A', 'B'], trained }, model = fresh(input, seed);
    for (let k = 0; k < STEPS; k++) step(model);
    learned += lines(input).every(([text, i]) => guess(model, input, text).drink === i);
    return guess(model, input).drink === trained;
  });
  tipped += right.filter(Boolean).length;
  if (right.every(Boolean)) both.push(seed);
}
console.log(`${2 * STARTS} runs. ${learned} learned all three lines. ${tipped} suggested the drink of the extra line on a cold morning.\nStarts that work for both choices: ${both.join(', ')}`);
