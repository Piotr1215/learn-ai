// Reproduce the original single-round experiment in issue 2, before the course shared weights.
// These are the trial's fixed vocabulary and chosen start. The live course uses js/shared-model.js.
import { keyboard } from '../js/data.js';
import { create, numbers, ranked, read } from '../js/tiny.js';

// Each drink is one entry in the word list, whatever its name. So the names can't change what the model learns.
const DRINK = ['drink 1', 'drink 2'];
const words = [...DRINK, 'in', 'the', 'morning', 'i', 'drink', 'when', 'it’s', 'cold', 'every', 'make', 'on', 'days', 'a', 'late', 'at', 'night', 'this', 'is'];
const split = (line) => line.toLowerCase().split(' ');
// The random start decides which drink wins on a cold morning, too. From this one, the guess matches the extra line for both choices.
// Don't say that the extra line tipped the balance: without it, this start already suggests the second drink.
export const SEED = 56, STEPS = 300;
export const alone = ['This morning I drink', 'On cold days I drink'];
export const lines = ({ trained }) => [...keyboard.examples.map((text, i) => [text, i]), [keyboard.extra[trained], trained]];
export const fresh = (input, seed = SEED) => create(seed, false, lines(input).map(([text, i]) => [...split(text), DRINK[i]]), words);
// What it would write next: the reader's drink, or another word from its list.
export function guess(model, { drinks }, line = keyboard.line) {
  const { word, share } = ranked(read(model, numbers(split(line), words)).guesses.at(-1), words)[0], drink = DRINK.indexOf(word);
  // Somebody may call their drink “morning”, and the model also knows the word.
  const clash = drink < 0 && drinks.some((name) => name.toLowerCase() === word);
  return { drink, share, word: drink >= 0 ? drinks[drink] : clash ? `${word} (the word, not your drink)` : word };
}
