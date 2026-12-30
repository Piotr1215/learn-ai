// Two sentences share a word. The pushes, loss profile and predictions all come
// from the same small model as the previous lesson.
import { endings, newEndings } from '../data.js';
import { rehearse } from '../lab.js';
import { gradient, meanLoss, score, step } from '../math.js';
import { choices, go, look, slip } from '../kit.js';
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
const compare = (before, after) => `<div class="grade-copies">${answers('Before', before)}${answers('After one step', after)}</div>`;

// The last two clues are both active for either sentence. Show their combined change.
function changes(a, b) {
  const change = indices => indices.reduce((sum, i) => sum + b.weights[i] - a.weights[i], 0);
  const rows = [['Cat clue', [0]], ['Dog clue', [1]], ['Shared · “is” and starting lean', [2, 3]]];
  return `<div class="handover"><b>What changed?</b><b>Direction</b>${rows.map(([label, indices]) =>
    `<span>${label}</span><strong>${change(indices) === 0 ? 'No change' : change(indices) > 0 ? 'More purring' : 'More barking'}</strong>`).join('')}</div>`;
}

function test(s) {
  const [before, after] = catLesson();
  if (s.test === 'dog') return {
    goal: 'The model trained only on “The cat is purring.” Look at the dog.',
    board: look(compare(before, after) + changes(before, after)) + go('step', 'slope', 'Find a way to fix the dog'),
    hint, head: 'The dog changed too.',
    copy: '<p>A correction stored only under “cat” would leave the dog alone. Instead both animals now purr.</p><p>Think of a mixing desk. Each voice has its own volume control, and one control affects both. Here the weight for “is” and the starting lean affect both sentences.</p>'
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
export function shared(delta) {
  const weights = catLesson()[1].weights.slice();
  weights[2] += delta;
  return meanLoss(weights, endings, 'purr');
}
const moves = { bark: -.7, stay: 0, purr: .7 };
function slope(s) {
  const copy = catLesson()[1];
  const push = endings.map(ex => -gradient(copy.weights, [ex], 'purr')[2]);
  const directions = [['bark', 'Favour barking'], ['stay', 'Leave it alone'], ['purr', 'Favour purring']];
  const changed = s.tilt !== '', better = changed && shared(moves[s.tilt]) < shared(0);
  const title = better ? 'Your step went downhill.' : s.tilt === 'stay' ? 'One push each. Are they equal?' : 'That way goes uphill.';
  const words = better ? 'The cat loses a little ground, but the dog gains much more. Their average loss falls.' :
    s.tilt === 'stay' ? 'The two sentences pull in opposite directions. The dog is much more surprising, so its pull is stronger.' : 'It helps the cat slightly. But it makes the model even more sure that dogs purr. Average loss rises.';
  const demand = (i, label) => `<div><span>${label}</span><i style="width:${Math.abs(push[i]) * 100}%"></i></div>`;
  const pulls = `<div class="word-pulls">${demand(0, 'Cat · a little more purring →')}${demand(1, '← Dog · much more barking')}</div>`;
  const profile = changed ? terrain({ value: shared, left: '← More barking', right: 'More purring →', from: -4, to: 1.6, start: 0, end: moves[s.tilt], description: words }) : '';
  return {
    goal: 'Move only the shared weight for “is”. Try to lower the average loss on both sentences.',
    board: (changed ? look(profile) : answers('Both sentences now use the same ending', copy) +
      '<p>The model strongly favours purring for both. That’s right for the cat and wrong for the dog. Here’s how hard each pushes on “is”.</p>' + pulls)
      + (better ? go('step', 'batch', 'Now let all the weights move') : '<p>Which small change to “is” would help more than it hurts?</p>' + options('tilt', directions.filter(([k]) => k !== s.tilt))),
    hint: 'One weight · the other weights stay fixed', head: changed ? title : 'Which way is downhill?',
    copy: changed ? `<p>${words}</p><p>The ground here is the model’s actual loss. Your position is one setting of the weight. The tilt under your feet is its slope.</p>`
      : '<p>Imagine standing on a hill in fog. You want lower ground. The two pushes together tell you how the ground tilts, even if you can’t see the whole hill.</p><p>The model calculates those pushes from its errors.</p>'
  };
}

function batch(s) {
  const start = catLesson()[1];
  const menu = [['dog', 'Dog only'], ['cat', 'Cat only'], ['both', 'Cat and dog together']];
  const taught = s.batch && retry(s.batch), fixed = taught && taught.lines.every(x => x.guess === x.printed);
  return {
    goal: 'Build one training step. Get the cat purring and the dog barking at the same time.',
    board: (taught ? look(compare(start, taught) + changes(start, taught)) : answers('Every trial starts here', start))
      + (fixed ? go('step', 'new', 'Try two new animals') : '<p>Which examples should contribute to the correction?</p>' + options('batch', menu.filter(([k]) => k !== s.batch))),
    hint: 'Gradient descent · one step on your examples',
    head: fixed ? 'Two different endings.' : s.batch === 'dog' ? 'Now both animals bark.' : s.batch ? 'The dog still purrs.' : 'Who gets a say?',
    copy: fixed ? '<p>Both sentences pulled on “is”. The cat clue pulled only towards purring. The dog clue pulled only towards barking.</p><p>The model calculated a slope for each weight. Together these slopes are the <b>gradient</b>. Taking a step downhill on all of them at once is <b>gradient descent</b>.</p>'
      : s.batch === 'dog' ? '<p>The dog got its full correction. Nothing pushed back on behalf of the cat. Try again from the same start.</p>'
        : s.batch ? '<p>Another round on the cat strengthens “purring” again. Where will the signal for barking come from?</p>'
          : '<p>We’ve put the shared weight back where it started. This time the animal weights can change too. Choose the sentences to practise together. That group is a <b>batch</b>.</p><p>The model uses the tilt for each weight to decide which way to move it.</p>'
  };
}

export const newStep = () => step([0,0,0,0], newEndings, 'flies', 2);
function flat(s) {
  const right = s.flat === 'animal';
  const after = newEndings.map(ex => `The ${ex.subject} is <mark>${score(newStep(), ex.clues) > .5 ? 'flying' : 'swimming'}</mark>.`);
  return {
    goal: 'A new model starts with both endings equally likely. The pushes on “is” cancel exactly.',
    board: slip('Two training sentences', 'The bird is flying.<br>The fish is swimming.')
      + (right ? look(slip('After one step · “is” stayed put', after.join('<br>'))) : '<p>There’s no tilt for “is”. Can the model still learn in one step?</p>' + options('flat', [['stuck', 'No, the shared weight is stuck'], ['animal', 'Yes, the animal weights can change'], ['shift', 'Yes, “is” must move first']])),
    hint: 'Fresh weights · both endings start tied', done: right,
    head: right ? 'Flat in one direction, downhill in another.' : s.flat === 'shift' ? 'Which way could “is” move?' : s.flat ? 'Try looking at “bird” alone.' : 'Has training stopped?',
    copy: right ? '<p>The weight for “bird” moved towards flying. The weight for “fish” moved towards swimming. The shared weights didn’t move at all.</p><p>That’s how one correction can change a whole model selectively. Each weight gets its own direction from the same batch.</p>'
      : s.flat ? '<p>Both sentences use “is” and push equally hard in opposite directions. Only one uses “bird”. What could cancel its push?</p>' : '<p>Both sentences use “is”. Each wants a different ending, equally strongly. Think about which other clues the model can use.</p>'
  };
}

export const descent = {
  puzzle: [
    { commit: ['test'], reveals: [{ text: 'The dog changed too', invented: true }] },
    { commit: ['tilt'], reveals: [{ text: 'Your step went downhill', invented: true }] },
    { commit: ['batch'], reveals: [{ text: 'Two different endings', invented: true }] },
    { commit: ['flat'], reveals: [{ text: 'Flat in one direction, downhill in another', invented: true }] },
  ],
  start: () => ({ at: 0, test: '', tilt: '', batch: '', flat: '' }),
  act(s, name, value) {
    if (!value) return s;
    if (s.at === 0 && name === 'test' && s.test !== 'dog' && prompts.some(([k]) => k === value)) return { ...s, test: value };
    if (s.at === 0 && s.test === 'dog' && name === 'step' && value === 'slope') return { ...s, at: 1 };
    if (s.at === 1 && s.tilt !== 'bark' && name === 'tilt' && Object.hasOwn(moves, value)) return { ...s, tilt: value };
    if (s.at === 1 && s.tilt === 'bark' && name === 'step' && value === 'batch') return { ...s, at: 2 };
    if (s.at === 2 && s.batch !== 'both' && name === 'batch' && Object.hasOwn(batches, value)) return { ...s, batch: value };
    if (s.at === 2 && s.batch === 'both' && name === 'step' && value === 'new') return { ...s, at: 3 };
    if (s.at === 3 && s.flat !== 'animal' && name === 'flat' && ['stuck', 'animal', 'shift'].includes(value)) return { ...s, flat: value };
    return s;
  },
  draw(s) { return { path, at: s.at, actions: '', done: false, ...[test, slope, batch, flat][s.at](s) }; },
  tell(s) { const v = descent.draw(s); return `${v.head} ${v.copy.replace(/<[^>]+>/g, ' ')}`; },
};
