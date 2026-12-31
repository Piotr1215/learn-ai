// Exercises and the pictures used in their readings.
import { basin, chain, sidePath } from '../draw.js';

export { neuron, layer } from './mail.js';
export { loss } from './loss.js';
export { descent } from './gradient.js';
export { stride, stroll } from './rates.js';
export { blame } from './backwards.js';
export { recall } from './hiring.js';
export { exam } from './exam.js';
export { lora } from './strips.js';

// Pictures for the reading part below an activity.
export const figures = {
  lora: { 1: [() => sidePath('The add-on', '#FFBE48', 'only these tables learn'), 'Both paths get the same input. The small tables learn a correction to add to the original result.'] },
  descent: { 3: [basin, 'Two weights, seen from above. Each ring joins places with the same loss. One step changes both weights together.'] },
  backpropagation: { 1: [() => chain({ shown: 4 }), 'Read the top from left to right. Then start under the guess and follow the slopes back. The two green boxes are the weights.'], 5: [() => chain({ after: [3.04, 0.74] }), 'After the step, once more forwards. Both new weights are in place.'] },
};
