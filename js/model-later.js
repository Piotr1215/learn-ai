// What the reader's own model practises in the lessons on pretraining, scale, preferences, practice, fine-tuning and LoRA. Only plain data in here: a question, one choice and a recipe
// for shared-model.js. `state` is the exercise of that lesson, when the reader has done it. Then their own choices are what the model learns.
import { encode } from './shared-model.js';
import { mark } from './lab.js';
import { judge, photo } from './play/cakes.js';
import { trip } from './play/tram.js';

export const laterNeeds = { reading: [], scale: [], replies: ['voices'], preference: [], practice: ['tram'], lora: ['inbox'] };
const pick = (options, choice, first = options[0].id) => (options.some((x) => x.id === choice) ? choice : options.some((x) => x.id === first) ? first : options[0].id);
// The question is read, and only the answer counts.
const reply = (question, answer) => { const words = encode(question); return { words: [...words, ...encode(answer)], from: words.length }; };

// 22. One page is question and answer key at once.
const pages = { purring: 'The cat is purring.', barking: 'The cat is barking.' };
function reading({ choice, state }) {
  const own = encode(state?.own ?? ''), last = own.findLastIndex((x) => /[\p{L}\d]/u.test(x)), typed = last > 0;
  const options = [...(typed ? [{ id: 'own', label: 'Your own sentence' }] : []), { id: 'purring', label: '“The cat is purring.”' }, { id: 'barking', label: '“The cat is barking.”' }];
  const id = pick(options, choice, typed ? 'own' : state?.truth), words = id === 'own' ? own : encode(pages[id]), at = id === 'own' ? last : 3;
  return { question: 'Who tells a model what the right answer is?', lead: 'Pick a page and let your model read it. Then see how it finishes the same line.',
    example: id === 'own' ? state.own.trim() : pages[id], options, selectedOption: id, action: 'Let it read this page',
    recipe: { id: 'reading', cards: [words], steps: 120, rehearse: 0.4, probes: [{ text: words.slice(0, at).join(' '), target: words[at] }] },
    why: 'The page was the question and the answer key, and nobody checked whether it is true.' };
}

// 23. The same number of steps, with two notes or with ten. The two old notes say nothing about a coat or a key.
const places = { mug: 'shelf', lamp: 'table', coat: 'hook', key: 'nail' }, note = (colour, thing) => ['the', colour, thing, 'goes', 'on', 'the', places[thing]];
const two = [note('red', 'mug'), note('blue', 'lamp')], more = ['green', 'white'].flatMap((colour) => Object.keys(places).map((thing) => note(colour, thing))), never = [note('red', 'coat'), note('blue', 'key')];
function scale({ choice, state }) {
  const options = [{ id: 'more', label: 'Add eight notes about mugs, lamps, coats and keys' }, { id: 'same', label: 'Repeat the two notes about a mug and a lamp' }], id = pick(options, choice, state?.plan === 'again' ? 'same' : 'more');
  return { question: 'Does it help to read the same thing again?', lead: 'Choose which notes your model practises. Then test it on a red coat and a blue key. Neither line is in the notes.',
    example: id === 'same' ? 'The red mug goes on the shelf' : 'The green coat goes on the hook', options, selectedOption: id, action: 'Practise these notes',
    recipe: { id: 'scale', cards: [...two, ...(id === 'same' ? [] : more)], steps: 360, rehearse: 0.6, probes: never.map((x) => ({ text: `The ${x.slice(1, -1).join(' ')}`, target: x.at(-1) })) },
    why: 'The two old notes never mention a coat or a key. The eight new notes do, in other colours. Both choices take the same number of training steps.' };
}

// 25. The way of answering comes from the replies.
function replies({ choice, state, data }) {
  const options = [{ id: '0', label: 'Say it plainly' }, { id: '1', label: 'Make it grand' }], id = pick(options, choice, state?.ways?.[0]), ways = [id, ...(state?.ways ?? '').slice(1)];
  const pairs = ways.map((way, kind) => data.voices.examples[kind][Number(way)]), [question, answer] = pairs[0][0];
  return { question: 'Can you teach a model how to talk?', lead: 'Choose a voice and train. Then see how your model starts its reply to the same question.',
    example: `${question} ${answer}`, options, selectedOption: id, action: 'Practise these replies',
    recipe: { id: 'replies', cards: pairs.flat().map(([q, a]) => reply(q, a)), steps: 100 + 60 * pairs.length, rehearse: 0.4, probes: pairs.map(([[q, a]]) => ({ text: q, target: encode(a)[0] })) },
    why: 'It was only corrected on the replies, so the questions were there to be read.' };
}

// 26. The judge of the cake contest marks four descriptions. The model practises the winner.
const tastes = [{ id: 'tiers', label: 'Tall, no cherries', picks: [0, 0] }, { id: 'cherries', label: 'Cherries, not tall', picks: [1, 0] }, { id: 'both', label: 'Tall, with cherries', picks: [0, 1] }];
const cakes = [[{ t: 0, c: 0 }, 'plain icing'], [{ t: 1, c: 0 }, 'tall layers'], [{ t: 0, c: 1 }, 'red cherries'], [{ t: 1, c: 1 }, 'both tall layers and red cherries']];
export function best(picks) {
  const taste = judge(picks), marks = cakes.map(([cake]) => mark(taste, photo(cake)));
  return cakes[marks.indexOf(Math.max(...marks))][1];
}
function preference({ choice, state }) {
  const options = tastes.map(({ id, label }) => ({ id, label })), picks = state?.picks?.length === 2 ? state.picks : null;
  const id = pick(options, choice, picks ? (picks[1] ? 'both' : picks[0] ? 'cherries' : 'tiers') : 'both');
  const winner = best(tastes.find((x) => x.id === id).picks), words = encode(`The best cake has ${winner}`);
  return { question: 'What does a model learn from a thumbs up?', lead: 'Pick the cake you’d rather eat. A judge learns from your pick, and your model practises the description that the judge likes best.',
    example: `The best cake has ${winner}`, options, selectedOption: id, action: 'Practise the winner',
    recipe: { id: 'preference', cards: [{ words, from: 4 }], steps: 100, rehearse: 0.4, probes: [{ text: 'The best cake has', target: words[4] }] },
    why: 'It practised the description with the best mark, and the judge never tasted a cake.' };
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
    recipe: { id: 'lora', adapter: 3, rate: 0.03, cards: MAIL.map(([i, kind]) => reply(ask(i), answer(kind))), steps: 300, rehearse: 0.4, probes: MAIL.map(([i, kind]) => ({ text: ask(i), target: answer(kind) })) },
    why: 'Only the add-on was trained, so without it your model is exactly what it was before.' };
}

const all = { reading, scale, replies, preference, practice, lora };
export const laterLesson = (slug, { choice, state = null, data = {} } = {}) => (Object.hasOwn(all, slug) ? all[slug]({ choice, state, data }) : null);
