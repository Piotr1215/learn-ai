// Lessons 5 to 11. The drawings below the simulations use the same examples.
import { unseen } from '../data.js';
import { basin, chain, examLine, sidePath } from '../draw.js';
import { score } from '../math.js';
import { trained } from './hiring.js';

export { neuron } from './predictions.js';
export { loss } from './loss.js';
export { descent } from './gradient.js';
export { stride, stroll } from './rates.js';
export { layer } from './layers.js';
export { blame } from './backwards.js';
export { recall } from './hiring.js';
export { exam } from './reef.js';
export { lora } from './cloth.js';

// Pictures for the reading part below an activity.
export const figures = {
  lora: { 1: [() => sidePath('The add-on', '#FFBE48', 'only these tables learn'), 'Both paths get the same input. The small tables learn a correction to add to the original result.'] },
  descent: { 3: [basin, 'Two weights, seen from above. Each ring joins places with the same loss. One step changes both weights together.'] },
  exam: { 6: [() => examLine(unseen.map((pair) => { const s = score(trained, pair.clues); return { score: s, same: pair.onCall, wrong: (s >= 0.58) !== pair.onCall }; }), 0.58, 'Eleven new pairs on a line from Different to Same. Two of them are on the wrong side of the line at 0.58.'), 'The eleven new pairs with the scores of the neuron. Circles belong together, diamonds don’t. The two with a white ring are on the wrong side of this line, and wherever you move it, at least one stays wrong.'] },
  backpropagation: { 1: [() => chain({ shown: 4 }), 'Read the top from left to right. Then start under the guess and follow the slopes back. The two green boxes are the weights.'], 5: [() => chain({ after: [3.04, 0.74] }), 'After the step, once more forwards. Both new weights are in place.'] },
};
