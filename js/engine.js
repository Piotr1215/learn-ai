// Trains a wide model with the WebAssembly in js/kernel.js, on the page or in a worker. Both give the same weights to the last bit.
// `network` and `drive` also travel to the worker as text: a worker doesn't see the page's import map and could load an old file.
// So they may use nothing from outside but their arguments.
import { bytes } from './kernel.js';
import { dice } from './tiny.js';

// One model in the memory of the kernel. `job` has plain numbers only: the width S, the number of words V, the
// number of neurons H and the tables. `only: 'neurons'` keeps everything but the layer of neurons still.
export function network(module, { S, V, H = 0, only, weights, speed, size, fade }, BATCH = 16, LONGEST = 11) {
  const k = new WebAssembly.Instance(module, {}).exports, N = BATCH * (LONGEST - 1), base = k.__heap_base.value;
  const vp = (V + 7) & ~7, P = V * S + LONGEST * S + 3 * S * S + S * vp + 2 * S * H, need = base + 4 * (4 * P + 5 * N + 10 * N * S + 2 * N * vp + N * LONGEST + 2 * N * (H + S)) + 4096;
  const missing = Math.ceil((need - k.memory.buffer.byteLength) / 65536);
  if (missing > 0) k.memory.grow(missing);
  k.setup(base, S, V, N, H);
  const real = (i, n) => new Float32Array(k.memory.buffer, k.at(i), n), whole = (i) => new Int32Array(k.memory.buffer, k.at(i), N);
  const parts = { weights: real(0, P), slope: real(1, P), speed: real(2, P), size: real(3, P) };
  const ids = whole(4), goal = whole(5), pos = whole(6), line = whole(7), part = real(8, N), out = real(9, N * vp);
  const say = P - 2 * S * H - S * vp, at = { word: 0, place: V * S, ask: (V + LONGEST) * S, offer: (V + LONGEST) * S + S * S, give: (V + LONGEST) * S + 2 * S * S, ...(H ? { up: P - 2 * S * H, down: P - S * H } : {}) };
  // The kernel keeps the output table in rows of a multiple of eight.
  const put = (to, tables) => { for (const name in at) to.set(tables[name], at[name]); for (let s = 0; s < S; s++) to.set(tables.say.subarray(s * V, (s + 1) * V), say + s * vp); };
  const get = (from) => {
    const tables = {};
    for (const name in at) tables[name] = from.slice(at[name], at[name] + (name === 'word' ? V : name === 'place' ? LONGEST : name === 'up' || name === 'down' ? H : S) * S);
    tables.say = new Float32Array(S * V);
    for (let s = 0; s < S; s++) tables.say.set(from.subarray(say + s * vp, say + s * vp + V), s * V);
    return tables;
  };
  put(parts.weights, weights);
  if (speed) { put(parts.speed, speed); put(parts.size, size); }
  const scale = 4 / S, inner = 16 / S;
  let fades = [...(fade ?? [1, 1])];
  const load = (cards) => {
    let n = 0;
    for (const { words, from } of cards) { const first = n; for (let i = 0; i + 1 < words.length; i++, n++) { ids[n] = words[i]; pos[n] = i; line[n] = first; goal[n] = i >= from - 1 ? words[i + 1] : -1; part[n] = 1 / (words.length - from); } }
    return n;
  };
  return {
    step(cards, rate) {
      k.slopes(load(cards), scale); fades = [fades[0] * 0.9, fades[1] * 0.99];
      const rest = only ? 0 : rate;
      k.adjust(cards.length, fades[0], fades[1], rest, rest * inner, rest * inner / 10, rest * inner, rate * inner);
    },
    // For the add-on: the slopes of the output table alone, and a new output table.
    slopes(cards) { parts.slope.fill(0); k.slopes(load(cards), scale); const g = new Float32Array(S * V); for (let s = 0; s < S; s++) g.set(parts.slope.subarray(say + s * vp, say + s * vp + V), s * V); parts.slope.fill(0); return g; },
    // One plain correction: weight - rate * slope, with the average slope of the lines. `average` gives the slopes of the last one.
    plain(cards, rate) {
      const w = parts.weights, g = parts.slope, n = cards.length; g.fill(0);
      for (let c = 0; c < n; c += BATCH) k.slopes(load(cards.slice(c, c + BATCH)), scale);
      for (let i = 0; i < P; i++) w[i] -= rate * (g[i] / n);
    },
    average(n) { const tables = get(parts.slope); for (const name in tables) for (let i = 0, t = tables[name]; i < t.length; i++) t[i] /= n; return tables; },
    weights: () => get(parts.weights),
    say(table) { for (let s = 0; s < S; s++) parts.weights.set(table.subarray(s * V, (s + 1) * V), say + s * vp); },
    // The chance of the last word of each line, or 0 when another word comes first.
    last(cards) {
      const found = [];
      for (let c = 0; c < cards.length; c += BATCH) {
        const some = cards.slice(c, c + BATCH); k.read(load(some), scale);
        let n = 0;
        for (const { words } of some) { n += words.length - 1; const row = out.subarray((n - 1) * vp, (n - 1) * vp + V), want = row[words[words.length - 1]]; let first = true; for (let j = 0; j < V; j++) if (row[j] > want) first = false; found.push(first ? want : 0); }
      }
      return found;
    },
    // For the picture of one correction: reading the same numbers as training does, and changing none of them.
    chances({ words }) { const n = load([{ words, from: words.length - 1 }]); k.read(n, scale); return Array.from(out.subarray((n - 1) * vp, (n - 1) * vp + V)); },
    values: (spots) => spots.map(({ table, index }) => parts.weights[at[table] + index]),
    // The average slope of these lines for a few weights, before the step that uses it.
    pull(cards, spots) { parts.slope.fill(0); k.slopes(load(cards), scale); const found = spots.map(({ table, index }) => parts.slope[at[table] + index] / cards.length); parts.slope.fill(0); return found; },
    take: () => ({ weights: get(parts.weights), speed: get(parts.speed), size: get(parts.size), fade: fades }),
  };
}

// Picks the lines for each step and decides when to stop. `until`: 'learned' waits for the new lines, 'held' also for the older ones.
// `ends` and `older` have a list for each line, with everything it has to get right there: every word of a reply, or the end of a sentence.
// With `balanced: 8` every step has all the new lines and 8 older ones. Then no new line has to wait for its turn.
// `watch` keeps a few moments of the training for the page: one line with its target, the steps to keep, the number of weights and where to look for them.
export function drive(net, { fresh, again, rehearse, rate, steps, until, ends, older, balanced, roll, scored, watch }, dice, BATCH = 8) {
  const r = dice(roll), pick = (deck) => deck[Math.floor(r() * deck.length)], next = () => pick(again.length && r() < rehearse ? again : fresh);
  // The weakest answer of each line. 0 means that another word came first somewhere.
  const weakest = (lines) => { const all = net.last(lines.flat()); let n = 0; return lines.map((line) => line.reduce((low, _) => { const x = all[n]; n += 1; return x < low ? x : low; }, 1)); };
  const was = until ? weakest(older) : [], kept = was.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
  const lost = () => { const now = weakest(kept.map((i) => older[i])); return kept.filter((_, i) => !now[i]); };
  // A prediction the model rehearses for itself can delay stopping. It
  // does not count towards how many earlier examples the reader taught.
  const counted = i => !scored || scored[i];
  let at = 0, ready = false, trace = null;
  // Chosen before the first step, so nobody can pick the weights by their result: the ones of a word in the line that would change this guess the most.
  // It is the last word. When the first eight lines don't have that word, its weights stay still in that step, and an earlier word takes its place.
  const choose = (cards) => {
    const row = (first) => Array.from({ length: watch.width }, (_, i) => ({ table: 'word', index: first + i }));
    const first = watch.rows.find((x) => net.pull(cards, row(x)).some((g) => g !== 0)) ?? watch.rows[0], spots = row(first), steep = net.pull([watch.line], spots).map((g) => (g < 0 ? -g : g));
    return spots.map((_, i) => i).sort((p, q) => steep[q] - steep[p] || p - q).slice(0, watch.weights).map((i) => spots[i]);
  };
  return {
    next(n = 1) {
      for (; n > 0 && at < steps && !ready; n--) {
        const cards = balanced === undefined ? Array.from({ length: BATCH }, next) : [...fresh, ...Array.from({ length: again.length ? balanced : 0 }, () => pick(again))];
        if (watch && !trace) { const weights = choose(cards); trace = { weights, frames: [{ step: 0, chances: net.chances(watch.line), values: net.values(weights), slopes: null, batch: [] }] }; }
        const kept = trace && watch.steps.includes(at + 1), slopes = kept ? net.pull(cards, trace.weights) : null;
        net.step(cards, rate); at += 1;
        if (kept) trace.frames.push({ step: at, chances: net.chances(watch.line), values: net.values(trace.weights), slopes, batch: cards.map((card) => (fresh.includes(card) ? { new: fresh.indexOf(card) } : { old: again.indexOf(card) })) });
        if (until && at % 5 === 0) ready = weakest(ends).every((x) => x > 0.9) && (until !== 'held' || !lost().length);
      }
    },
    get at() { return at; }, get done() { return ready || at >= steps; }, get roll() { return r.at(); }, get trace() { return trace; }, kept: kept.filter(counted).length, lost: () => (until ? lost().filter(counted) : []),
  };
}

let ready;
// The compiled kernel, or null in a browser that has no WebAssembly SIMD or has it switched off.
export function kernel() {
  if (ready === undefined) { try { ready = new WebAssembly.Module(bytes()); } catch { ready = null; } }
  return ready;
}

function work() {
  onmessage = ({ data: { module, job } }) => {
    const net = network(module, job), run = drive(net, job, dice);
    let shown = performance.now();
    while (!run.done) { run.next(); if (performance.now() - shown > 50) { shown = performance.now(); postMessage({ at: run.at }); } }
    const done = { ...net.take(), at: run.at, roll: run.roll, kept: run.kept, lost: run.lost(), trace: run.trace };
    postMessage({ done }, ['weights', 'speed', 'size'].flatMap((p) => Object.values(done[p]).map((t) => t.buffer)));
  };
}
// Trains in a worker. Gives null when it was cancelled, and throws when the browser can't start the worker.
export function away(module, job, { current, onProgress }) {
  const url = URL.createObjectURL(new Blob([`const dice = ${dice};\nconst network = ${network};\nconst drive = ${drive};\n(${work})();`], { type: 'text/javascript' }));
  return new Promise((yes, no) => {
    const worker = new Worker(url), watch = setInterval(() => { if (!current()) finish(yes, null); }, 50);
    const finish = (tell, x) => { clearInterval(watch); worker.terminate(); URL.revokeObjectURL(url); tell(x); };
    worker.onmessage = ({ data }) => { if (!current()) finish(yes, null); else if (data.done) finish(yes, data.done); else onProgress(data.at, job.steps); };
    worker.onerror = (e) => { e.preventDefault?.(); finish(no, Error(e.message || 'The worker stopped.')); };
    worker.postMessage({ module, job });
  });
}
