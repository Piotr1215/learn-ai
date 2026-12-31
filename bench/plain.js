// The plain steps of the lessons on gradients: the same numbers in every browser, and how long they take.
import * as S from '../js/shared-model.js';
import { animalRecipe } from '../js/model-animals.js';
import { compareRates } from '../js/play/footprints.js';
import { embeddingPractice } from '../js/model-path.js';
const seal = async (m) => { const h = []; for (const t of Object.values(m.weights)) h.push(...new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(t.buffer, t.byteOffset, t.byteLength)))); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(h)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16); };
export async function run(width) {
  const time = {}, at = (name, f) => { const t = performance.now(), x = f(); time[name] = Math.round(performance.now() - t); return x; };
  let m = S.teach(S.start(222, { width }), { ...embeddingPractice(), steps: 20 }).model; const out = [];
  m = at('dog', () => S.teach(m, animalRecipe('dog', m)).model); out.push(await seal(m));
  const x = at('rates', () => compareRates(m)); out.push(...['tiny', 'middle', 'large'].map((k) => `${x[k].cat}/${x[k].dog}`));
  m = at('stride', () => S.teach(m, animalRecipe('stride', m)).model); out.push(await seal(m), S.ask(m, 'the cat is').word, S.ask(m, 'the dog is').word);
  return { same: out.join(' '), time };
}
