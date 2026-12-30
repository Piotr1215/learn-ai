// Two sentences share a word. The pushes, loss profile and predictions all come
// from the same small model as the previous lesson.
import { endings, newEndings } from '../data.js';
import { rehearse } from '../lab.js';
import { gradient, meanLoss, score, step } from '../math.js';
import { choices, go, look, slip } from '../kit.js';
import { face } from './footprints.js';
import { terrain } from './slope.js';

const path = ['Test a change', 'Find downhill', 'Make a correction', 'A flat spot'];
const hint = 'Two endings · trained in your browser';
const options = (act, list) => `<div class="row">${choices(act, list)}</div>`;
const prompts = [['cat', 'Test “The cat is…”'], ['dog', 'Test “The dog is…”']];
const batches = { cat: [endings[0]], dog: [endings[1]], both: endings };
export const catLesson = () => rehearse(batches.cat);
export const retry = group => rehearse(batches[group], 2, 1, catLesson()[1].weights)[1];
const line = (copy, i) => `The ${endings[i].subject} <b>is</b> <mark>${copy.lines[i].guess}</mark>.`;
const answers = (title, copy) => slip(title, `<p>${line(copy, 0)}<br>${line(copy, 1)}</p>`);
const compare = (before, after) => `<div class="animal-proof">
  <b>Clue</b><b>Before</b><b>After one step</b>
  ${endings.map(({subject},i) => `<span>${face(subject)} ${subject}</span><span>${before.lines[i].guess}</span><span class="new-ending">${after.lines[i].guess}</span>`).join('')}</div>`;

// The last two clues are both active for either sentence. Show their combined change.
function changes(a, b) {
  const change = indices => indices.reduce((sum, i) => sum + b.weights[i] - a.weights[i], 0);
  const rows = [['Cat clue', [0]], ['Dog clue', [1]], ['Shared · “is” and starting lean', [2, 3]]];
  return `<div class="clue-flags"><b>Which weights moved?</b>${rows.map(([label, indices]) => {
    const delta = change(indices);
    const way = delta === 0 ? 'level' : delta > 0 ? 'east' : 'west';
    return `<div><span>${label}</span><span class="tug-${way}"><i aria-hidden="true">${delta > 0 ? '→' : delta < 0 ? '←' : '·'}</i> ${delta === 0 ? 'Stayed put' : delta > 0 ? 'More purring' : 'More barking'}</span></div>`;
  }).join('')}</div>`;
}

function test(s) {
  const [before, after] = catLesson();
  if (s.test === 'dog') return {
    goal: 'The model trained only on “The cat is purring.” Look at the dog.',
    board: look(compare(before, after) + changes(before, after)) + go('step', 'slope', 'Find a way to fix the dog'),
    hint, head: 'The dog changed too.',
    copy: '<p>Teaching the cat made the dog purr too. The weight for “dog” never moved. How did its answer change?</p><p>Both sentences use “is” and the same starting preference. The cat’s correction moved both of those weights.</p>'
  };
  return {
    goal: 'The model will practise just the cat sentence once. Your test will show what changed.',
    board: answers('Before training', before) + slip('One training sentence', 'The cat is <b>purring</b>.')
      + (s.test ? look(slip('After training · your test', line(after, 0))) : '')
      + `<p>${s.test ? 'What else could you test on this same copy?' : 'What would tell you if the change spread beyond the cat?'}</p>`
      + options('test', prompts.filter(([key]) => key !== s.test)),
    hint, head: s.test ? 'Both explanations still fit.' : 'An exception or a shared habit?',
    copy: s.test ? '<p>You confirmed the cat now purrs. It might have learned just that one line. Or it might favour “purring” whenever it sees “is”. Both would pass your test.</p>'
      : '<p>Imagine two ways to fix the cat. Save an exception for that line, or make “purring” more likely after “is” in general.</p><p>Both could fix the cat. Pick a test that might tell them apart.</p>'
  };
}

// Vary the weight for “is” alone. Both examples are still in the loss.
const sharedAt = delta => {
  const weights = catLesson()[1].weights.slice();
  weights[2] += delta;
  return weights;
};
export const shared = delta => meanLoss(sharedAt(delta), endings, 'purr');
export const incline = delta => gradient(sharedAt(delta), endings, 'purr')[2];
const moves = { bark: -.7, stay: 0, purr: .7 };
function slope(s) {
  const directions = [['bark', '← Towards barking'], ['stay', 'Stay here'], ['purr', 'Towards purring →']];
  const changed = s.tilt !== '', better = changed && shared(moves[s.tilt]) < shared(0);
  const title = better ? 'Your step went downhill.' : s.tilt === 'stay' ? 'Your cart stayed put. The ground still tilts.' : 'Your step went uphill.';
  const words = better ? 'You nudged “is” towards barking. The cat loses a little ground, but the dog gains much more. Their average loss falls.' :
    s.tilt === 'stay' ? 'Both animals use the same clue, but their needs don’t balance. A little more barking would help the dog more than it would hurt the cat.' : 'You favoured purring. That helps the cat slightly, but makes the model even more sure that dogs purr. Average loss rises.';
  const profile = terrain({ value: shared, derivative:incline, left:'← More barking', right:'More purring →', from:-4, to:1.6, start:0, end:moves[s.tilt] ?? 0, fog:!changed,
    description: changed ? words : 'The weight for “is” sits on a slope. The ground beneath it drops to the left towards barking.' });
  return {
    goal:'The cart’s position sets how strongly “is” favours purring. Its height is the average loss on both animals. Find lower ground.',
    board: look(profile)
      + (better ? go('step','batch','Now let all the weights move') : '<p>Which way would you send the cart to lower the loss?</p>' + options('tilt',directions.filter(([k]) => k !== s.tilt))),
    hint: 'Only the weight for “is” can move',
    head: changed ? title : 'What can you tell in the fog?',
    copy: changed ? `<p>${words}</p><p>We drew the whole hill so you can check. The model only needed the slope under the wheels. Each direction is a different setting for the shared clue.</p>`
      : '<p>The model is very sure both animals purr. Only the dog is wrong. A small change to “is” will affect both of them.</p><p>The model calculates how the loss tilts at its current setting. You can see that slope under the wheels even in the fog.</p>',
  };
}

const animalCard = (id,inCart) => `<button type="button" class="training-tag" data-act="pack" data-value="${id}" data-carry="${inCart ? 'shelf' : 'cart'}" aria-label="${inCart ? 'Remove' : 'Add'} the ${id} sentence">${face(id)}<span>The ${id} is ${id === 'cat' ? 'purring' : 'barking'}.</span></button>`;
function loadCart(s) {
  const cards = ['cat','dog'];
  const tray = on => cards.filter(id => s.packed.includes(id) === on).map(id => animalCard(id,on)).join('');
  return `<div class="training-bay"><div class="tag-shelf" data-drop="shelf">${tray(false) || 'Both examples are on board.'}</div>
    <div class="load-wagon" data-drop="cart">${tray(true) || '<span>Load the examples for one training step here.</span>'}</div>
    ${s.packed.length ? go('batch',s.packed.length === 2 ? 'both' : s.packed[0],s.packed.length === 2 ? 'Train on both sentences' : 'Train on this sentence') : ''}</div>`;
}

function batch(s) {
  const start = catLesson()[1];
  const taught = s.batch && retry(s.batch), fixed = taught && taught.lines.every(x => x.guess === x.printed);
  return {
    goal: fixed ? 'Both animals now have the right ending. See where the shared weights moved.' : taught ? 'Compare both endings. Look for a prediction that changes even when its animal wasn’t on the cart.' : 'Load the cart with the examples you want to teach together. Tap or drag a card to move it. Can both animals get their own ending?',
    board: (taught ? look(compare(start, taught) + changes(start, taught)) : loadCart(s))
      + (fixed ? go('step', 'new', 'Try two new animals') : taught ? go('repack', 'again', 'Change the load and try again') : ''),
    hint: 'Gradient descent · one step on your examples',
    head: fixed ? 'Two different endings.' : s.batch === 'dog' ? 'Now both animals bark.' : s.batch ? 'The dog still purrs.' : 'Who gets a say?',
    copy: fixed ? '<p>Both sentences pulled on “is”. The cat clue pulled only towards purring. The dog clue pulled only towards barking.</p><p>The model calculated a slope for each weight. Together these slopes are the <b>gradient</b>. Taking a step downhill on all of them at once is <b>gradient descent</b>.</p>'
      : s.batch === 'dog' ? '<p>The dog got its full correction. Nothing pushed back on behalf of the cat. Try again from the same start.</p>'
        : s.batch ? '<p>Another round on the cat strengthens “purring” again. Where will the signal for barking come from?</p>'
          : '<p>Each trial starts with both animals purring. This time the animal weights can change too. The examples on your cart form a <b>batch</b>.</p><p>The model uses the tilt for each weight to decide which way to move it.</p>'
  };
}

export const newStep = () => step([0,0,0,0], newEndings, 'flies', 2);
function flat(s) {
  const right = s.flat === 'animal';
  const weights = newStep();
  const after = newEndings.map((ex,i) => `<div><span>The ${ex.subject} is <mark>${score(weights,ex.clues) > .5 ? 'flying' : 'swimming'}</mark>.</span><span class="tug-${weights[i] > 0 ? 'east' : 'west'}"><i aria-hidden="true">${weights[i] > 0 ? '→' : '←'}</i> ${ex.subject} moved</span></div>`);
  return {
    goal: 'A new model starts with both endings equally likely. The pushes on “is” cancel exactly.',
    board: slip('Two training sentences', 'The bird is flying.<br>The fish is swimming.')
      + (right ? look(`<div class="clue-flags"><b>After one step · “is” stayed put</b>${after.join('')}</div>`) : '<p>There’s no tilt for “is”. Can the model still learn in one step?</p>' + options('flat', [['stuck', 'No, the shared weight is stuck'], ['animal', 'Yes, the animal weights can change'], ['shift', 'Yes, “is” must move first']])),
    hint: 'Fresh weights · both endings start tied', done: right,
    head: right ? 'Flat in one direction, downhill in another.' : s.flat === 'shift' ? 'Which way could “is” move?' : s.flat ? 'Try looking at “bird” alone.' : 'Has training stopped?',
    copy: right ? '<p>You let the animal weights change. The bird moved towards flying, the fish towards swimming. Their pushes on “is” cancelled.</p><p>That’s how one correction can change a whole model selectively. Each weight gets its own direction from the same batch.</p>'
      : s.flat === 'stuck' ? '<p>You’re right about the shared weight staying put. But the bird gets a weight of its own. Which other sentence could cancel its push?</p>' : s.flat === 'shift' ? '<p>You wanted “is” to move first. It has equal pulls both ways. Which weights have a single pull?</p>' : '<p>Both sentences use “is”. Each wants a different ending, equally strongly. Think about which other clues the model can use.</p>'
  };
}

export const descent = {
  puzzle: [
    { commit: ['test'], reveals: [{ text: 'The dog changed too', invented: true }] },
    { commit: ['tilt'], reveals: [{ text: 'Your step went downhill', invented: true }] },
    { commit: ['batch'], reveals: [{ text: 'Two different endings', invented: true }] },
    { commit: ['flat'], reveals: [{ text: 'Flat in one direction, downhill in another', invented: true }] },
  ],
  start: () => ({ at: 0, test: '', tilt: '', packed: [], batch: '', flat: '' }),
  act(s, name, value) {
    if (!value) return s;
    if (s.at === 0 && name === 'test' && s.test !== 'dog' && prompts.some(([k]) => k === value)) return { ...s, test: value };
    if (s.at === 0 && s.test === 'dog' && name === 'step' && value === 'slope') return { ...s, at: 1 };
    if (s.at === 1 && s.tilt !== 'bark' && name === 'tilt' && Object.hasOwn(moves, value)) return { ...s, tilt: value };
    if (s.at === 1 && s.tilt === 'bark' && name === 'step' && value === 'batch') return { ...s, at: 2 };
    if (s.at === 2 && !s.batch && name === 'pack' && ['cat','dog'].includes(value)) {
      return { ...s, packed: s.packed.includes(value) ? s.packed.filter(id => id !== value) : [...s.packed,value].sort() };
    }
    if (s.at === 2 && !s.batch && s.packed.length && name === 'batch' && value === (s.packed.length === 2 ? 'both' : s.packed[0])) return { ...s, batch:value };
    if (s.at === 2 && ['dog','cat'].includes(s.batch) && name === 'repack') return { ...s, batch:'' };
    if (s.at === 2 && s.batch === 'both' && name === 'step' && value === 'new') return { ...s, at: 3 };
    if (s.at === 3 && s.flat !== 'animal' && name === 'flat' && ['stuck', 'animal', 'shift'].includes(value)) return { ...s, flat: value };
    return s;
  },
  draw(s) { return { path, at: s.at, actions: '', done: false, ...[test, slope, batch, flat][s.at](s) }; },
  tell(s) { const v = descent.draw(s); return `${v.head} ${v.copy.replace(/<[^>]+>/g, ' ')}`; },
};
