// The Python of the cells and the recorded moments of a training, in the worker that the page uses.
import * as S from '../js/shared-model.js';
const pages = ['Put the tube in water and look for bubbles.', 'Bubbles show where the air comes out.', 'The final is tomorrow.', 'The final starts at noon.', 'Les portes ouvrent à dix heures.'];
export async function trace(width) { const job = S.teachSteps(S.start(222, { width }), S.recipes.file(pages)); await job.run(); return JSON.stringify(job.trace); }
export const python = (source) => new Promise((yes, no) => { const w = new Worker(new URL('../js/sandbox.js', import.meta.url), { type: 'module' }); w.onerror = (e) => no(Error(e.message)); w.onmessage = ({ data }) => { if (data.ready) return; w.terminate(); yes(data); }; w.postMessage(source); });
