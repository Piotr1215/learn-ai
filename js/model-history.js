// A round belongs to the reader, not to the activity that happened to start it.
// Navigating, rendering, asking a question and opening an old round are read-only.
import { checkpoints, isCheckpointKey } from './checkpoints.js';
import { start, START, widthOf, sizes, slim, packBytes, unpackBytes, pack, unpack, prepare, remember, teachSteps, ask, unknown, encode, LONGEST } from './shared-model.js';
import { dice } from './tiny.js';
import { siteVersion } from './site-version.js';

const KEY = 'learn-ai-model-v1';
const WIDTH = 'learn-ai-model-width';
const FILE = 'learn-ai-examples-v1';
const RETRY = 'learn-ai-checkpoint-retry-v1';
export const inTab = 'Your model and its examples stay in this tab, including on reload.';
const temporary = 'This browser could not save some of your work. It may be lost when you reload or close this page.';
const invalid = 'This tab had an unreadable model. You can train a new one here.';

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
    (recipe.until==null || recipe.until==='learned' || recipe.until==='held') &&
    (recipe.method==null || recipe.method==='gradient') &&
    (recipe.balanced==null || recipe.balanced===8) &&
    (recipe.neurons==null || recipe.neurons===64) &&
    (recipe.only==null || recipe.only==='neurons') &&
    (recipe.personal==null || typeof recipe.personal==='boolean') &&
    (recipe.recall==null || (recipe.personal && Array.isArray(recipe.recall) &&
      recipe.recall.every(c=>safeWords(c) && c.length>=2 && c.length<=LONGEST))) &&
    (recipe.trace==null || typeof recipe.trace==='boolean') &&
    (recipe.reviewLater==null || typeof recipe.reviewLater==='boolean') &&
    (!Object.hasOwn(recipe, 'onlySay') || recipe.method==='gradient' && Number.isSafeInteger(recipe.onlySay) && recipe.onlySay>=0) &&
    (recipe.adapter==null || Number.isSafeInteger(recipe.adapter) && recipe.adapter>0) &&
    (recipe.rehearse==null || Number.isFinite(recipe.rehearse) && recipe.rehearse>=0 && recipe.rehearse<=1) &&
    Array.isArray(recipe.cards) && recipe.cards.length && recipe.cards.every(card => safeWords(card?.words ?? card) &&
      (card.from==null || Number.isSafeInteger(card.from) && card.from>0 && card.from<card.words.length)) &&
    Array.isArray(recipe.probes) && recipe.probes.length &&
    recipe.probes.every(p => typeof p.text === 'string' && p.text && typeof p.target === 'string' && (p.tokens==null || safeWords(p.tokens)));
}

// Moments of a training, kept so the page can play them back. A damaged
// record only costs the replay. The model and its results stay.
const realNumbers = (list,n) => Array.isArray(list) && list.length===n && list.every(Number.isFinite);
export function validTrace(trace,model) {
  const {prompt,target,weights,frames}=trace ?? {};
  const width=widthOf(model);
  const known=words=>safeWords(words) && words.every(w=>model.words.includes(w));
  const sample=b=>known(b?.words) && Number.isSafeInteger(b.from) && b.from>0 && b.from<b.words.length &&
    typeof b.older==='boolean' && (b.older ? b.line===null : Number.isSafeInteger(b.line) && b.line>=0);
  const row=Math.floor(weights?.[0]?.index/width);
  return trace?.version===1 && known(prompt) && model.words.includes(target) && prompt.includes(model.words[row]) &&
    Array.isArray(weights) && weights.length===5 && weights.every(w=>w?.table==='word' && Number.isSafeInteger(w.index) && Math.floor(w.index/width)===row) &&
    new Set(weights.map(w=>w.index)).size===weights.length &&
    Array.isArray(frames) && frames.length>1 && frames.every((f,i)=>Number.isSafeInteger(f?.step) && (i ? f.step>frames[i-1].step : f.step===0) &&
      realNumbers(f.chances,model.words.length) && f.chances.every(v=>v>=0 && v<=1) &&
      Math.abs(f.chances.reduce((sum,n)=>sum+n,0)-1)<1e-4 &&
      realNumbers(f.values,weights.length) && (i ? realNumbers(f.slopes,weights.length) : true) &&
      Array.isArray(f.batch) && (i?f.batch.length>0:f.batch.length===0) && f.batch.every(sample));
}
function soundTrace(trace,model) {
  try { return trace && validTrace(trace,model)?trace:undefined; } catch { return undefined; }
}
const trainedWidth = saved=>saved[0]?.state?.version===1 ? 16 : saved[0]?.width;
const first = width=>start(START, {width});
const row = ({slug,name,recipe,after,visit,at,checked,lost,missed,trace},state)=>({
  slug, name, recipe, visit, at, checked, lost, missed, trace, width:widthOf(after), roll: after.roll.at(), state
});

// Restore the same word list and untrained rows on both sides of a comparison.
// Drinking names and the examples stay in the tab even for the largest models.
function comparison(previous, prepared) {
  // A new example normally reuses words the reader has already chosen.
  // Its "before" view can share those weights with the previous checkpoint.
  if (previous.words.length === prepared.words.length && Object.keys(prepared.weights).every(name=>previous.weights[name]?.length===prepared.weights[name].length)) return slim({...prepared,weights:previous.weights});
  return slim(prepared);
}
function restore(item, index, previous, after, last) {
  const {slug,name,recipe,roll,visit,at}=item;
  if (!valid(recipe) || typeof slug!=='string' || typeof name!=='string' || !Number.isInteger(roll) ||
      !after || !safeWords(after.words) || after.round!==index+1 || widthOf(after)!==widthOf(previous) ||
      Object.values(after.labels).some(v=>typeof v!=='string') || (last && after.frozen)) throw Error('Bad checkpoint');
  const before=prepare(slim(previous),recipe);
  if (Object.hasOwn(recipe,'onlySay') && recipe.onlySay>=before.weights.say.length) throw Error('Bad output weight');
  if (after.words.length!==before.words.length || after.words.some((w,i)=>w!==before.words[i])) throw Error('Bad words');
  after.roll=dice(roll);
  after.learned=remember(previous.learned,recipe);
  return {slug,name,recipe,before:comparison(previous,before),after:last?after:slim(after),visit:bookmark(visit,slug),at:at??recipe.steps,checked:item.checked,lost:item.lost,missed:safeWords(item.missed)?item.missed:undefined,
    trace:soundTrace(item.trace,after)};
}

export class ModelHistory {
  constructor(storage, cache) {
    this.rounds = [];
    this.failed = { model:false, file:false };
    this.invalid = false;
    this.invalidFile = false;
    this.unknownCheckpoints = false;
    this.knownHandles = new Set();
    this.retryHandles = new Set();
    this.pendingPuts = new Set();
    this.ticket = null;
    this.handles = new WeakMap();
    this.browser = !storage || !!cache;
    this.initial=start();
    try {
      this.storage = storage ?? sessionStorage;
    } catch {
      this.failed = { model:true, file:true };
      return;
    }
    // Explicit, synchronous stores are used for portable snapshots and tests.
    try { this.cache=cache ?? (!storage && globalThis.indexedDB ? checkpoints : null); }
    catch { this.cache=null; }
    try {
      const retry=JSON.parse(this.storage.getItem(RETRY) ?? '[]');
      if(Array.isArray(retry)) {
        for(const key of retry) if(isCheckpointKey(key)) this.retryHandles.add(key);
        else this.unknownCheckpoints=true;
      } else this.unknownCheckpoints=true;
    } catch { this.unknownCheckpoints=true; }
    let restoring=false;
    try {
      const width=Number(this.storage.getItem(WIDTH));
      if (sizes.some(s=>s.width===width)) this.initial=first(width);
      const raw=this.storage.getItem(KEY);
      if (raw) {
        let saved, parsed=true;
        try {
          saved=JSON.parse(raw);
        } catch { parsed=false; this.invalid=true; this.unknownCheckpoints=true; }
        if(parsed) try {
          if (!Array.isArray(saved)) { this.unknownCheckpoints=true; throw Error('Bad history'); }
          for(const item of saved) {
            if(!item || typeof item!=='object') { this.unknownCheckpoints=true; continue; }
            if(item?.chunk==='replay' || item?.chunk==null) continue;
            if(isCheckpointKey(item.chunk)) this.knownHandles.add(item.chunk);
            else this.unknownCheckpoints=true;
          }
          if (saved.length) {
            const w=trainedWidth(saved);
            if(w!==16 && !sizes.some(s=>s.width===w)) throw Error('Unknown size');
            this.initial=first(w);
          }
          if (saved.some(item=>item?.chunk)) {
            restoring=true;
            this.restoring={total:saved.length,done:0,paused:false,replay:false};
            this.ready=this.load(saved).catch(()=>{this.invalid=true;})
              .finally(()=>{this.restoring=null;});
          } else {
            let previous=this.initial;
            this.rounds=saved.map((r,i)=>{
              const round=restore(r,i,previous,unpack(r.state),i===saved.length-1);
              previous=round.after;
              return round;
            });
          }
        } catch { this.invalid=true; }
      }
    } catch { this.failed.model=true; }
    let rawFile;
    try { rawFile=this.storage.getItem(FILE); }
    catch { this.failed.file=true; }
    try {
      const file=JSON.parse(rawFile);
      if (validFile(file)) this.sheet=file;
      else if(rawFile) this.invalidFile=true;
    } catch { if(rawFile) this.invalidFile=true; }
    // Cleanup runs on ordinary visits too. This call only removes rows older
    // than seven days; live handles and another tab's recent rows stay put.
    if(!restoring) this.ready=this.sweep(new Set(this.knownHandles));
  }
  // The reader can keep reading or pause an expensive recovery. If a
  // worker is interrupted, only the unfinished lesson has to start over.
  pauseRestore() {
    const info=this.restoring;
    if (!info?.replay) return;
    info.paused=!info.paused;
    if (info.paused) info.wait=new Promise(resolve=>{info.resume=resolve;});
    else info.resume();
    this.onRestore?.(info);
  }
  async recover(previous,item,rounds) {
    const info=this.restoring;
    info.replay=true;
    const current=()=>!info.paused;
    const onProgress=(done,total)=>{
      info.fraction=done/total;
      this.onRestore?.(info);
    };
    for (;;) {
      if (info.paused) await info.wait;
      if (previous.frozen) {
        const ready=await this.resume(rounds,current,onProgress);
        if (!ready) continue;
        previous=ready;
      }
      const job=teachSteps(previous,item.recipe);
      if (!await job.run({current,onProgress})) continue;
      const after=job.model;
      if(after.roll.at()!==item.roll) throw Error('Cannot recover this training');
      info.replay=false;
      return after;
    }
  }
  async load(saved) {
    const rounds=[];
    let previous=this.initial;
    for (const [i,item] of saved.entries()) {
      if (!item.chunk || !valid(item.recipe) || item.recipe.steps>2000) throw Error('Missing checkpoint');
      const last=i===saved.length-1;
      Object.assign(this.restoring,{done:i,fraction:0,name:item.name});
      this.onRestore?.(this.restoring);
      const bytes=item.chunk==='replay'?null:await this.cache?.get(item.chunk).catch(()=>null);
      let after;
      if (bytes) {
        try { after=unpackBytes({meta:item.state,bytes}); }
        catch { after=undefined; }
      }
      if (!after || (last && after.frozen)) after=await this.recover(previous,item,rounds);
      const round=restore(item,i,previous,after,last);
      this.handles.set(round,item);
      rounds.push(round);
      // Retain only the most recent optimiser. Consecutive cache misses
      // now need just one pass over the saved practice lines.
      previous=after;
    }
    this.rounds=rounds;
    await this.sweep(new Set(saved.map(item=>item.chunk).filter(isCheckpointKey)));
  }
  async sweep(keep=new Set(),discard=[]) {
    if(!this.cache) return;
    const retry=[...new Set([...this.retryHandles,...discard])].filter(key=>isCheckpointKey(key) && !keep.has(key));
    try {
      await this.cache.tidy(keep,retry);
      for(const key of retry) this.retryHandles.delete(key);
      for(const key of discard) this.knownHandles.delete(key);
      if(!this.retryHandles.size) {
        try { this.storage.removeItem(RETRY); } catch { /* harmless; repeated deletes are safe */ }
      } else this.writeRetryHandles();
      return true;
    } catch {
      for(const key of retry) this.retryHandles.add(key);
      this.writeRetryHandles();
      return false;
    }
  }
  writeRetryHandles() {
    try {
      if(this.retryHandles.size) this.storage.setItem(RETRY,JSON.stringify([...this.retryHandles]));
      else this.storage.removeItem(RETRY);
      return true;
    } catch { return false; }
  }
  rememberHandles(keys) {
    for(const key of keys) if(isCheckpointKey(key)) this.knownHandles.add(key);
  }
  putCheckpoint(bytes) {
    if(!this.cache) return Promise.resolve(undefined);
    const task=this.cache.put(bytes);
    this.pendingPuts.add(task);
    task.finally(()=>this.pendingPuts.delete(task)).catch(()=>{});
    return task;
  }
  chooseWidth(width) {
    if (this.restoring || this.busy || this.rounds.length || !sizes.some(s=>s.width===width)) return false;
    this.initial=first(width);
    try { this.storage.setItem(WIDTH,String(width)); }
    catch { this.failed.model=true; }
    return true;
  }
  get note() { return this.failed.model || this.failed.file ? temporary : this.invalid ? invalid : this.invalidFile ? 'This tab had unreadable examples. You can clear them or prepare a new file here.' : inTab; }
  get model() { return this.rounds.at(-1)?.after ?? this.initial; }
  get busy() { return Boolean(this.ticket); }
  last(slug) { return this.rounds.findLast(r => !slug || r.slug === slug); }
  async archive(round,ticket) {
    if (!this.browser || widthOf(round.after)===16) return;
    // Private browsing and low disk space can deny IndexedDB while letting
    // the tab keep small records. Never encode a 50 MB model as text.
    this.handles.set(round,{...row(round,null),chunk:'replay'});
    if (!this.cache) return;
    try {
      const {meta,bytes}=packBytes({...round.after,learned:[]});
      const chunk=await this.putCheckpoint(bytes);
      if(!chunk) return;
      this.rememberHandles([chunk]);
      if (this.ticket===ticket) this.handles.set(round,{...row(round,meta),chunk});
      else this.sweep(new Set(),[chunk]).catch(()=>{});
    } catch { /* Keep just the instructions to replay the training. */ }
  }
  // At a million weights the two optimiser tables occupy more space
  // than the weights themselves. Keep them for the last three versions.
  // Older comparisons still open from the weights alone. Undo further
  // back can rebuild the optimiser from the examples.
  async compact(ticket) {
    const round=this.rounds.at(-3), item=this.handles.get(round);
    if(!this.cache || !item?.state?.learning || item.width<568) return;
    try {
      const {meta,bytes}=packBytes({...round.after,learned:[]},{learning:false});
      const chunk=await this.putCheckpoint(bytes);
      if(!chunk) return;
      this.rememberHandles([chunk]);
      if(this.ticket===ticket) {
        this.handles.set(round,{...item,state:meta,chunk});
        return item.chunk;
      }
      this.sweep(new Set(),[chunk]).catch(()=>{});
    } catch { /* The full checkpoint is still there. */ }
  }
  save(removed=[],replaced) {
    try {
      this.storage ??= sessionStorage;
      const refs=this.rounds.map(r=>this.handles.get(r));
      if (!this.rounds.length) this.storage.removeItem(KEY);
      else {
        const saved=refs.every(Boolean)?refs:this.rounds.map((r,i)=>
          row(r,pack({...r.after,learned:[]},{learning:i===this.rounds.length-1})));
        this.storage.setItem(KEY,JSON.stringify(saved));
      }
      const unused=removed.map(r=>this.handles.get(r)?.chunk).filter(Boolean);
      if(replaced) unused.push(replaced);
      const keep=new Set(refs.map(r=>r?.chunk).filter(isCheckpointKey));
      this.failed.model=false;
      this.invalid=false;
      this.invalidFile=false;
      return this.sweep(keep,unused.filter(isCheckpointKey));
    } catch {
      this.failed.model=true;
      try { this.storage.removeItem(KEY); } catch { /* storage disabled */ }
      return Promise.reject(Error('Could not save this model'));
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
    if(this.restoring) return;
    const removed=this.rounds;
    const handles=new Set([...this.knownHandles,...this.retryHandles]);
    for(const round of removed) {
      const key=this.handles.get(round)?.chunk;
      if(isCheckpointKey(key)) handles.add(key);
    }
    const pending=[...this.pendingPuts];
    const uncertain=this.unknownCheckpoints;
    this.rounds = [];
    this.initial = start();
    this.sheet = undefined;
    this.invalid=false;
    this.invalidFile=false;
    this.knownHandles.clear();
    this.retryHandles=new Set(handles);
    let storageOK=true;
    try {
      this.storage ??= sessionStorage;
      this.storage.removeItem(KEY);
      this.storage.removeItem(FILE);
      this.storage.removeItem(WIDTH);
      this.failed.model=false;
      this.failed.file=false;
    } catch { storageOK=false; this.failed.model=true; this.failed.file=true; }
    let retrySaved=this.writeRetryHandles();
    return (async()=>{
      const writes=await Promise.allSettled(pending);
      for(const result of writes) if(result.status==='fulfilled') this.rememberHandles([result.value]);
      for(const key of this.knownHandles) handles.add(key);
      let deleted=true;
      if(this.cache) {
        try { await this.cache.tidy(new Set(),[...handles]); }
        catch { deleted=false; }
      } else if(handles.size) deleted=false;
      if(deleted) {
        this.retryHandles.clear();
        try { this.storage.removeItem(RETRY); } catch { /* repeats are harmless */ }
      } else {
        this.retryHandles=new Set([...this.retryHandles,...handles]);
        retrySaved=this.writeRetryHandles();
      }
      this.unknownCheckpoints=false;
      return {ok:storageOK && deleted && !uncertain, storageOK, deleted, retrySaved, uncertain};
    })();
  }
  async train(slug, name, recipe, onProgress = () => {}, visit) {
    if (this.restoring || this.busy) return null;
    if (!valid(recipe)) throw Error('Check the training examples.');
    const job = teachSteps(this.model, recipe);
    const ticket = this.ticket = {};
    try {
      const current=()=>this.ticket===ticket;
      if (!await job.run({current,onProgress}) || !current()) return null;
      const round={slug,name,recipe,before:comparison(this.model,job.before),after:job.model,visit,at:job.at};
      const trace=job.trace;
      if(trace) {
        const source=siteVersion();
        if (source) trace.source=source;
        round.trace=trace;
      }
      if(recipe.personal) {
        round.checked=job.kept;
        const missed=job.lost;
        round.lost=missed.length;
        round.missed=missed[0]?.words ?? missed[0];
      }
      await this.archive(round,ticket);
      if (!current()) return null;
      const replaced=await this.compact(ticket);
      if (!current()) return null;
      const previous=this.last();
      if (previous && this.handles.has(previous)) previous.after=slim(previous.after);
      this.rounds.push(round);
      await this.save([],replaced).catch(()=>{});
      return round;
    } finally { if (this.ticket === ticket) this.ticket = null; }
  }
  // Old text snapshots deliberately omit the older optimisers. A browser
  // checkpoint has the optimiser too, so one Undo needs just one read.
  async resume(rounds,current=()=>true,onProgress=()=>{}) {
    const prior=rounds.at(-1), item=this.handles.get(prior);
    if(item?.state?.learning && item.chunk!=='replay' && this.cache) {
      const bytes=await this.cache.get(item.chunk).catch(()=>null);
      const restored=bytes && unpackBytes({meta:item.state,bytes});
      if(restored && !restored.frozen) return {...restored,learned:prior.after.learned,roll:dice(item.roll)};
    }
    const total=rounds.reduce((n,r)=>n+(r.at??r.recipe.steps),0);
    let model=this.initial, done=0;
    for (const r of rounds) {
      const job=teachSteps(model,r.recipe);
      if (!await job.run({current,onProgress:n=>onProgress(done+Math.min(n,r.at??n),total)})) return null;
      done+=job.at;
      model=job.model;
    }
    return model;
  }
  async undo(onProgress=()=>{}) {
    if (this.busy || !this.rounds.length) return false;
    const ticket=this.ticket={}, current=()=>this.ticket===ticket;
    try {
      const removed=this.last(), prior=this.rounds.at(-2);
      let replaced;
      if (prior?.after.frozen) {
        const restored=await this.resume(this.rounds.slice(0,-1),current,onProgress);
        if (!current() || !restored) return false;
        prior.after=restored;
        const item=this.handles.get(prior);
        if(item && !item.state?.learning && this.cache) {
          replaced=item.chunk;
          await this.archive(prior,ticket);
          if(!current()) return false;
        }
      }
      this.rounds.pop();
      await this.save([removed],replaced).catch(()=>{});
      return true;
    } finally { if(current()) this.ticket=null; }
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
