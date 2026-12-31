// What the reader's own model practises in the lessons on pretraining, scale, preferences, practice, fine-tuning and LoRA. Only plain data in here: a question, one choice and a recipe
// for shared-model.js. `state` is the exercise of that lesson, when the reader has done it. Then their own choices are what the model learns.
import { encode } from './shared-model.js';
import { best, question as asked } from './play/feedback.js';
import { trip } from './play/check.js';
import { pages } from './play/library.js';

export const laterNeeds = { reading: [], scale: [], replies: ['voices'], preference: [], practice: ['tram'], lora: ['inbox'] };
const pick = (options, choice, first = options[0].id) => (options.some((x) => x.id === choice) ? choice : options.some((x) => x.id === first) ? first : options[0].id);
// The question is read, and only the answer counts.
const reply = (question, answer) => { const words = encode(question); return { words: [...words, ...encode(answer)], from: words.length }; };

// One page is question and answer key at once: the page the reader cut up, or a sentence they typed. It stays clear of the cat and the dog.
// The next lessons need a model that hasn't read “The cat is purring” yet.
function reading({ choice, state }) {
  const last = (words) => words.findLastIndex((x) => /[\p{L}\d]/u.test(x)), typed = last(encode(state?.own ?? '')) > 0;
  const options = [...(typed ? [{ id: 'own', label: 'Your own sentence' }] : []), ...Object.entries(pages).map(([id, text]) => ({ id, label: `“${text}”` }))];
  const id = pick(options, choice), example = id === 'own' ? state.own.trim() : pages[id], words = encode(example), at = last(words);
  return { question: 'Who tells a model what the right answer is?', lead: 'Pick a page and let your model read it. Then see how it finishes the same line.',
    example, options, selectedOption: id, action: 'Let it read this page',
    recipe: { id: 'reading', cards: [words], steps: 120, rehearse: 0.4, probes: [{ text: words.slice(0, at).join(' '), target: words[at] }] },
    why: 'The page was the question and the answer key, and nobody checked whether it is true.' };
}

// The same number of steps, with two notes or with ten. The two old notes say nothing about a coat or a key.
const places = { mug: 'shelf', lamp: 'table', coat: 'hook', key: 'nail' }, note = (colour, thing) => ['the', colour, thing, 'goes', 'on', 'the', places[thing]];
const two = [note('red', 'mug'), note('blue', 'lamp')], more = ['green', 'white'].flatMap((colour) => Object.keys(places).map((thing) => note(colour, thing))), never = [note('red', 'coat'), note('blue', 'key')];
function scale({ choice, state }) {
  const options = [{ id: 'more', label: 'Add eight notes about mugs, lamps, coats and keys' }, { id: 'same', label: 'Repeat the two notes about a mug and a lamp' }], id = pick(options, choice, state?.plan === 'again' ? 'same' : 'more');
  return { question: 'Does it help to read the same thing again?', lead: 'Choose which notes your model practises. Then test it on a red coat and a blue key. Neither line is in the notes.',
    example: id === 'same' ? 'The red mug goes on the shelf' : 'The green coat goes on the hook', options, selectedOption: id, action: 'Practise these notes',
    recipe: { id: 'scale', cards: [...two, ...(id === 'same' ? [] : more)], steps: 360, rehearse: 0.6, probes: never.map((x) => ({ text: `The ${x.slice(1, -1).join(' ')}`, target: x.at(-1) })) },
    why: 'The two old notes never mention a coat or a key. The eight new notes do, in other colours. Both choices take the same number of training steps.' };
}

// The way of answering comes from the replies.
function replies({ choice, state, data }) {
  const options = [{ id: '0', label: 'Say it plainly' }, { id: '1', label: 'Make it grand' }], id = pick(options, choice, state?.ways?.[0]), ways = [id, ...(state?.ways ?? '').slice(1)];
  const pairs = ways.map((way, kind) => data.voices.examples[kind][Number(way)]), [question, answer] = pairs[0][0];
  return { question: 'Can you teach a model how to talk?', lead: 'Choose a voice and train. Then see how your model starts its reply to the same question.',
    example: `${question} ${answer}`, options, selectedOption: id, action: 'Practise these replies',
    recipe: { id: 'replies', cards: pairs.flat().map(([q, a]) => reply(q, a)), steps: 100 + 60 * pairs.length, rehearse: 0.4, probes: pairs.map(([[q, a]]) => ({ text: q, target: encode(a)[0] })) },
    why: 'It was only corrected on the replies, so the questions were there to be read.' };
}

// 24. The reward model marks four replies. The model practises the one it likes best.
const tastes = [{ id: 'sorry', label: 'A short apology', picks: [0, 0] }, { id: 'day', label: 'Just the day', picks: [1, 0] }, { id: 'both', label: 'An apology and a day', picks: [0, 1] }];
function preference({ choice, state }) {
  const options = tastes.map(({ id, label }) => ({ id, label })), picks = state?.picks?.length === 2 ? state.picks : null;
  const id = pick(options, choice, picks ? (picks[1] ? 'both' : picks[0] ? 'day' : 'sorry') : 'both');
  const winner = best(tastes.find((x) => x.id === id).picks).text;
  return { question: 'What does a model learn from a thumbs up?', lead: 'Choose the reply you like. A reward model learns from your choice, and your model practises the reply that gets the best mark.',
    example: `${asked} ${winner}`, options, selectedOption: id, action: 'Practise the best reply',
    recipe: { id: 'preference', cards: [reply(asked, winner)], steps: 100, rehearse: 0.4, probes: [{ text: asked, target: encode(winner)[0] }] },
    why: 'It practised the reply with the best mark. Nobody checked whether it is true.' };
}

// 27. The same trips, checked in two ways.
function practice({ choice, state, data }) {
  const options = [{ id: 'route', label: 'Check every stop' }, { id: 'end', label: 'Check only the last stop' }], id = pick(options, choice, state?.check === 'end' ? 'end' : 'route');
  const { stations } = data.tram, ask = (start) => `From ${start}, two stops:`, answer = (start) => { const route = trip(stations, start); return (id === 'route' ? route : route.slice(-1)).join(', '); };
  return { question: 'What happens if you only check the final answer?', lead: 'Choose what you check on a two-stop route. Train the model on the shortest directions that pass your check.',
    example: `${ask(stations[0])} ${answer(stations[0])}`, options, selectedOption: id, action: 'Train on these directions',
    recipe: { id: 'practice', cards: stations.map((start) => reply(ask(start), answer(start))), steps: 200, rehearse: 0.4, probes: [stations[0], stations[3]].map((start) => ({ text: ask(start), target: encode(answer(start))[0] })) },
    why: 'A check that looks only at the destination can miss a skipped stop. The model practises whatever passes.' };
}

// 28. A small addition decides which message comes first. The rest of the model stays as it is. One layer can't bring in both new words
// and tell the messages apart. Three can.
const MAIL = [[36, 'mine'], [37, 'other']];
function lora({ choice, state, data }) {
  const options = [{ id: 'mine', label: 'Urgent messages first' }, { id: 'other', label: 'Money first' }], id = pick(options, choice, state?.view);
  const ask = (i) => `${data.inbox.messages[i].text} Queue:`, answer = (kind) => (kind === id ? 'first' : 'later');
  return { question: 'Can you change one habit without changing the whole model?', lead: 'Choose which message goes first. Only a small add-on is trained, and you can take it off again.',
    example: `${ask(MAIL[0][0])} ${answer('mine')}`, options, selectedOption: id, action: 'Train the add-on',
    // The add-on affects every prediction while active. Revisit older lines to keep queue words out of other replies.
    recipe: { id: 'lora', adapter: 3, rate: 0.03, cards: MAIL.map(([i, kind]) => reply(ask(i), answer(kind))), steps: 300, rehearse: 0.7, probes: MAIL.map(([i, kind]) => ({ text: ask(i), target: answer(kind) })) },
    why: 'Only the add-on was trained, so without it your model is exactly what it was before.' };
}

const all = { reading, scale, replies, preference, practice, lora };
export const laterLesson = (slug, { choice, state = null, data = {} } = {}) => (Object.hasOwn(all, slug) ? all[slug]({ choice, state, data }) : null);
