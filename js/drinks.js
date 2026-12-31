// Lesson 3: the reader's own three lines train the tiny language model. The page around it is in tlm.js.
import { keyboard } from './data.js';
import { escape } from './html.js';
import { count, create, numbers, ranked, read } from './tiny.js';

// Each drink is one entry in the word list, whatever its name. So the names can't change what the model learns.
const DRINK = ['drink 1', 'drink 2'];
const words = [...DRINK, 'in', 'the', 'morning', 'i', 'drink', 'when', 'it’s', 'cold', 'every', 'make', 'on', 'days', 'a', 'late', 'at', 'night', 'this', 'is'];
const split = (line) => line.toLowerCase().split(' ');
// The random start decides which drink wins on a cold morning, too. From this one, the guess matches the extra line for both choices. The page says that we picked it.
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

const button = (name, label) => `<button type="button" class="primary" data-tlm="${name}">${label}</button>`;
const choose = (name, options) => `<div class="row tl-chips">${options.map(([value, label]) => `<button type="button" class="choice" data-tlm="${name}" data-value="${value}">${label}</button>`).join('')}</div>`;
const verdict = (right, said) => (right ? '<b class="yes">You saw that coming.</b>' : `You said “${said}”.`);
const line = (s) => (['asked', 'answered'].includes(s.step) ? alone[1 - s.input.trained] : keyboard.line);

export function says(s, model) {
  const { input } = s, clue = keyboard.clues, other = 1 - input.trained, it = escape(guess(model, input, line(s)).word);
  if (s.step === 'new') return { head: 'This model hasn’t learned anything yet.', text: `The model in the exercise had two weights. This one has ${count(model).toLocaleString('en')}. Most of them are still random numbers, so it says “${it}”. Let it practise your three lines and see what it says then.`, todo: button('train', 'Train it on my three lines') };
  if (s.step === 'training') return { head: s.runs ? 'It’s practising again.' : 'It’s practising.', text: `${s.runs ? 'Same start, same three lines.' : 'It guesses each next word in your lines. After every few lines, its weights move a little.'} Watch the squares.` };
  if (s.step === 'trained') return { head: `It suggests “${it}”.`, text: `It read your three lines again and again, ${model.read.toLocaleString('en')} readings in all. It guessed each next word, and its weights moved towards the right one. That’s the training. It has never read this exact line, but its guess matches your extra line about “${clue[input.trained]}”. We picked a start where that works for both of your choices.`,
    todo: `<p class="sf-ask">We take your three lines away. Will it still suggest “${it}”?</p>${choose('erase', [['yes', 'It will'], ['no', 'It won’t']])}` };
  if (s.step === 'erased') return { head: `It still suggests “${it}”.`, text: `${verdict(s.bet === 'yes', 'It won’t')} It doesn’t look anything up. What it learned is in the weights, and you can’t read a sentence in there.`,
    todo: `<p class="sf-ask">Now leave the program alone and change only the numbers.</p>${button('wipe', 'Put the starting numbers back')}` };
  if (s.step === 'wiped') return { head: 'It has forgotten your drinks.', text: `The program is the same, and so is the question. Only the numbers are different, and now it says “${it}”.`, todo: button('retrain', 'Train it again') };
  if (s.step === 'relearned') return { head: `It suggests “${it}” again.`, text: 'The same start and the same lines gave it the same weights. It didn’t need your lines to answer. It needed the weights they had changed.', todo: button('ask', 'Try a line with one clue') };
  if (s.step === 'asked') return { head: 'What will it suggest now?', text: `It has never read this line either, and only “${clue[other]}” is in it. The weights stay as they are.`, todo: choose('drink', input.drinks.map((name, i) => [i, escape(name)])) };
  return { head: `It suggests “${it}”.`, text: `${verdict(Number(s.bet) === guess(model, input, line(s)).drink, escape(input.drinks[s.bet]))} Before the training it said “${escape(guess(fresh(input), input, line(s)).word)}” here. Nobody gave it this line. It learned from your three, and that moved its weights. That’s all “trained” means.` };
}

// The proof that it learned: the same questions before and after the training. The start is always the same, so it can be asked again.
function change(s, model) {
  if (!['trained', 'erased', 'relearned', 'asked', 'answered'].includes(s.step)) return '';
  const { input } = s, start = fresh(input), asks = [keyboard.line, ...(s.step === 'answered' ? [line(s)] : [])];
  return `<table class="tl-change"><thead><tr><th scope="col">Line</th><th scope="col">Before training</th><th scope="col">After training</th></tr></thead><tbody>${asks.map((text) => `<tr><th scope="row">${text} …</th><td>${escape(guess(start, input, text).word)}</td><td><b>${escape(guess(model, input, text).word)}</b></td></tr>`).join('')}</tbody></table>`;
}
const states = { new: 'Starting numbers', training: 'Changing', wiped: 'Starting numbers' };
export function board(s, model) {
  const { input } = s, now = guess(model, input, line(s)), taken = !model.cards.length, asked = s.step === 'asked';
  const state = states[s.step] ?? 'Moved by the training', n = count(model).toLocaleString('en');
  return `<div class="tl-fixed"><p class="sub">${asked || s.step === 'answered' ? 'A new line' : 'The same test each time'}</p><p class="tl-line">${line(s)} ${asked ? '…' : `<mark class="${now.drink < 0 ? 'wrong' : ''}">${escape(now.word)}</mark>`}</p></div>
    <div class="tl-evidence"><canvas class="tl-weights" width="480" height="330" role="img" aria-label="${n} squares, one for each weight. ${state}."></canvas>
      <dl><dt>${n} weights, one in each square</dt><dd>${state}</dd><dt>Your lines</dt><dd>${taken ? 'Taken away' : `${model.cards.length} ${s.step === 'new' ? 'to practise' : 'still here'}`}</dd>${s.step === 'wiped' || (s.step === 'training' && s.before) ? `<dt>After training</dt><dd>${escape(s.before)}</dd>` : ''}</dl></div>${change(s, model)}
    ${s.step === 'new' ? `<div class="tl-reads"><p class="sub">What it will read</p><ul>${lines(input).map(([text, i]) => `<li>${text} <b>${escape(input.drinks[i])}</b></li>`).join('')}</ul></div>` : ''}`;
}
export const notes = `<details data-keep-open><summary><b>What am I looking at?</b></summary>
  <p>Each square is one weight. Gold is above zero and blue is below. The stronger the colour, the further the number is from zero. The pale band starts at zero.</p>
  <p>This is a tiny language model, and it trains in your browser. It knows ${words.length} words, and each of your drinks counts as one of them. With other random numbers at the start, it sometimes suggests the other drink on a cold morning.</p></details>`;
