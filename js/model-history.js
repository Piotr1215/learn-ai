// A round belongs to the reader, not to the activity that happened to start it.
// Navigating, rendering, asking a question and opening an old round are read-only.
import { start, pack, unpack, prepare, remember, teachSteps, ask, unknown, encode, LONGEST } from './shared-model.js';
import { dice } from './tiny.js';

const KEY = 'learn-ai-model-v1';
const FILE = 'learn-ai-examples-v1';
export const inTab = 'Your model and its examples stay in this tab, including on reload.';
const temporary = 'This browser could not save some of your work. It may be lost when you reload or close this page.';
const invalid = 'This tab had an unreadable model. You can train a new one here.';

const pause = () => new Promise(resolve => setTimeout(resolve, 0));
const safeWords = words => Array.isArray(words) && words.length && words.every(w => typeof w === 'string' && w.length);
const validFile = file => safeWords(file?.names) && file.names.length===2 &&
  file.names.every(s=>s.trim() && s.length<=24) && new Set(file.names.map(n=>n.trim().toLowerCase())).size===2 &&
  ['repeat','advert'].every(key=>typeof file[key]==='boolean');
// The saved visit is just a bookmark. A broken bookmark must not replace
// the actual model, a recording or a reader's file when reopening a lesson.
function bookmark(visit,slug) {
  if(!visit || (slug==='model' && !validFile(visit.sheet))) return;
  const {phase,choice,selected}=visit;
  if (![phase,choice,selected].every(value=>value==null || typeof value==='string')) return;
  return {phase,choice,selected,...(slug==='model'?{sheet:visit.sheet}:{})};
}
function valid(recipe) {
  return recipe && typeof recipe.id === 'string' && Number.isSafeInteger(recipe.steps) && recipe.steps > 0 &&
    (recipe.rate==null || Number.isFinite(recipe.rate)) &&
    (recipe.method==null || recipe.method==='gradient') &&
    (recipe.reviewLater==null || typeof recipe.reviewLater==='boolean') &&
    (!Object.hasOwn(recipe, 'onlySay') || recipe.method==='gradient' && Number.isSafeInteger(recipe.onlySay) && recipe.onlySay>=0) &&
    (recipe.adapter==null || Number.isSafeInteger(recipe.adapter) && recipe.adapter>0) &&
    (recipe.rehearse==null || Number.isFinite(recipe.rehearse) && recipe.rehearse>=0 && recipe.rehearse<=1) &&
    Array.isArray(recipe.cards) && recipe.cards.length && recipe.cards.every(card => safeWords(card?.words ?? card) &&
      (card.from==null || Number.isSafeInteger(card.from) && card.from>0 && card.from<card.words.length)) &&
    Array.isArray(recipe.probes) && recipe.probes.length &&
    recipe.probes.every(p => typeof p.text === 'string' && p.text && typeof p.target === 'string');
}

// Only the newest checkpoint needs its optimiser. Recover the exact pre-training
// word and output rows with the same dice state. This does no training.
function restore(raw) {
  const saved = JSON.parse(raw);
  if (!Array.isArray(saved)) throw Error('Bad history');
  let previous = start();
  return saved.map(({ slug, name, recipe, state, roll, visit }, index) => {
    if (!valid(recipe) || typeof slug !== 'string' || typeof name !== 'string' ||
      !Number.isInteger(roll) || !safeWords(state.words) || state.round !== index + 1 ||
      Object.values(state.labels).some(v => typeof v !== 'string')) throw Error('Bad round');
    const before = prepare(previous, recipe);
    if (Object.hasOwn(recipe, 'onlySay') && recipe.onlySay >= before.weights.say.length) throw Error('Bad output weight');
    const after = unpack(state);
    if (!after || after.words.length !== before.words.length || after.words.some((w, i) => w !== before.words[i]) ||
      (index === saved.length - 1 && after.frozen)) throw Error('Bad checkpoint');
    after.roll = dice(roll);
    after.learned = remember(previous.learned, recipe);
    previous = after;
    return { slug, name, recipe, before, after, visit:bookmark(visit,slug) };
  });
}
function store(rounds) {
  return JSON.stringify(rounds.map(({ slug, name, recipe, after, visit }, i) => ({
    slug, name, recipe, visit, roll: after.roll.at(),
    state: pack({ ...after, learned: [] }, { learning: i === rounds.length - 1 })
  })));
}

// A stale task cannot publish its partial weights. A new task must be a deliberate
// press. Yield to painting and to navigation, including on a slow phone.
async function finish(job, current, onProgress) {
  onProgress(0, job.steps);
  await pause();
  while (current() && !job.done) {
    const end = performance.now() + 14;
    do { job.next(); } while (!job.done && performance.now() < end);
    onProgress(job.at, job.steps);
    if (!job.done) await pause();
  }
  return current();
}
export class ModelHistory {
  constructor(storage) {
    this.rounds = [];
    this.initial = start();
    this.failed = { model: false, file: false };
    this.invalid = false;
    this.ticket = null;
    try {
      this.storage = storage ?? sessionStorage;
    } catch {
      this.failed = { model: true, file: true };
      return;
    }
    try {
      const raw = this.storage.getItem(KEY);
      if (raw) {
        try { this.rounds = restore(raw); }
        catch { this.invalid = true; }
      }
    } catch { this.failed.model = true; }
    let rawFile;
    try { rawFile = this.storage.getItem(FILE); }
    catch { this.failed.file = true; }
    try {
      const file = JSON.parse(rawFile);
      if (validFile(file)) this.sheet = file;
    } catch { /* a bad draft cannot hide the training history */ }
  }
  get note() { return this.failed.model || this.failed.file ? temporary : this.invalid ? invalid : inTab; }
  get model() { return this.rounds.at(-1)?.after ?? this.initial; }
  get busy() { return Boolean(this.ticket); }
  last(slug) { return this.rounds.findLast(r => !slug || r.slug === slug); }
  save() {
    try {
      this.storage ??= sessionStorage;
      if (this.rounds.length) this.storage.setItem(KEY, store(this.rounds));
      else this.storage.removeItem(KEY);
      this.failed.model = false;
      this.invalid = false;
    } catch {
      this.failed.model = true;
      // Do not silently bring back an obsolete version after a reload.
      try { this.storage.removeItem(KEY); } catch { /* storage disabled */ }
    }
  }
  cancel() { this.ticket = null; }
  keepExamples({ names, repeat, advert }) {
    this.sheet = { names: [...names], repeat: Boolean(repeat), advert: Boolean(advert) };
    try {
      this.storage ??= sessionStorage;
      this.storage.setItem(FILE, JSON.stringify(this.sheet));
      this.failed.file = false;
    }
    catch {
      this.failed.file = true;
      try { this.storage.removeItem(FILE); } catch { /* storage disabled */ }
    }
  }
  clear() {
    this.cancel();
    this.rounds = [];
    this.initial = start();
    this.sheet = undefined;
    this.save();
    try {
      this.storage ??= sessionStorage;
      this.storage.removeItem(FILE);
      this.failed.file = false;
    } catch { this.failed.file = true; }
  }
  async train(slug, name, recipe, onProgress = () => {}, visit) {
    if (this.busy) return null;
    if (!valid(recipe)) throw Error('Check the training examples.');
    const job = teachSteps(this.model, recipe);
    const ticket = this.ticket = {};
    try {
      if (!await finish(job, () => this.ticket === ticket, onProgress)) return null;
      const round = { slug, name, recipe, before: job.before, after: job.model, visit };
      this.rounds.push(round);
      this.save();
      return round;
    } finally { if (this.ticket === ticket) this.ticket = null; }
  }
  // An older checkpoint loaded after a refresh has only its weights. Recreate
  // its optimiser by repeating the exact earlier choices before resuming.
  async undo(onProgress = () => {}) {
    if (this.busy || !this.rounds.length) return false;
    const ticket = this.ticket = {};
    try {
      const earlier = this.rounds.slice(0, -1);
      if (earlier.at(-1)?.after.frozen) {
        let model = start(), done = 0;
        const total = earlier.reduce((n, r) => n + r.recipe.steps, 0);
        for (const r of earlier) {
          const job = teachSteps(model, r.recipe);
          if (!await finish(job, () => this.ticket === ticket, n => onProgress(done + n, total))) return false;
          done += job.steps;
          model = job.model;
        }
        earlier[earlier.length - 1] = { ...earlier.at(-1), after: model };
      }
      this.rounds = earlier;
      this.save();
      return true;
    } finally { if (this.ticket === ticket) this.ticket = null; }
  }
}

export function prediction(model, probe) {
  const { text, target, tokens=encode(text??'') } = probe;
  if (!text || !tokens.length || unknown(model, tokens.slice(1 - LONGEST)).length) return null;
  const response = ask(model, tokens);
  return { ...response, target: response.shares[model.words.indexOf(target)] ?? null };
}

// Check a practised line from an older lesson. Do not mix up the new question
// with evidence that the earlier answer survived.
export function earlierProbe(rounds, round) {
  const older = rounds.slice(0, rounds.indexOf(round)).filter(r => r.slug !== round.slug);
  return (older.find(r => r.recipe.id === 'drinks') ?? older.at(-1))?.recipe.probes[0];
}
