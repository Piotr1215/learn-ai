// The wide model in WebAssembly. Same shape as js/tiny.js. Two things depend on the width S, so that a wide model learns like the small one:
// the starting numbers of the tables shrink with sqrt(16/S), and their steps with 16/S.
import { dice } from '../js/tiny.js';
const T = ['word', 'place', 'ask', 'offer', 'give', 'say'], L = 11, chance = (r) => (r() + r() + r() + r() - 2) * 0.3;
export async function wide(bytes, { S, words, seed = 222, lines = 8, room = 256, plain = false }) {
  const { instance: { exports: k } } = await WebAssembly.instantiate(bytes, {}), base = k.__heap_base.value, roll = dice(seed), V0 = words.length, V = room; // `room` leaves space for later words
  const N = lines * (L - 1), end = (() => { const vp = (V + 7) & ~7, p = V * S + L * S + 3 * S * S + S * vp; return base + 4 * (4 * p + 5 * N + N * S * 10 + 2 * N * vp + N * L) + 4096; })();
  k.memory.grow(Math.max(0, Math.ceil((end - k.memory.buffer.byteLength) / 65536))); k.setup(base, S, V, N);
  const F = (i, n) => new Float32Array(k.memory.buffer, k.at(i), n), I = (i) => new Int32Array(k.memory.buffer, k.at(i), N), P = k.at(11), vp = (V + 7) & ~7;
  const w = F(0, P), g = F(1, P), m = F(2, P), z = F(3, P), ids = I(4), goal = I(5), pos = I(6), line = I(7), part = F(8, N), out = F(9, N * vp), from = { word: 0, place: V * S, ask: V * S + L * S, offer: V * S + L * S + S * S, give: V * S + L * S + 2 * S * S, say: V * S + L * S + 3 * S * S };
  const fit = plain ? 1 : Math.sqrt(16 / S), pace = plain ? 1 : 16 / S, scale = plain ? 1 / Math.sqrt(S) : 4 / S, list = [...words];
  // Only the words in use take part. Rows and columns of later words stay out until they arrive.
  const add = (a, b) => { for (let i = a; i < b; i++) for (let s = 0; s < S; s++) { w[from.word + i * S + s] = chance(roll); w[from.say + s * vp + i] = chance(roll) * fit; } };
  for (const n of ['place', 'offer', 'give']) for (let i = 0; i < (n === 'place' ? L : S) * S; i++) w[from[n] + i] = chance(roll) * (n === 'place' ? 1 : fit);
  add(0, V0); let fade = [1, 1], steps = 0;
  const quiet = () => { for (let i = 0; i < N * 0; i++); };
  const load = (cards) => { let n = 0; for (const { words, from = 1 } of cards) { const at = n; for (let i = 0; i < words.length - 1; i++, n++) { ids[n] = words[i]; pos[n] = i; line[n] = at; goal[n] = i >= from - 1 ? words[i + 1] : -1; part[n] = 1 / (words.length - from); } } return n; };
  return { S, words: list, weights: w, from, vp, memory: k.memory, get steps() { return steps; }, roll,
    count: () => 2 * list.length * S + L * S + 3 * S * S,
    learnWords(more) { const a = list.length; for (const x of more) if (!list.includes(x)) list.push(x); if (list.length > V) throw Error('No room'); add(a, list.length); },
    step(cards, rate = 0.01) { const n = load(cards); steps++; fade[0] *= 0.9; fade[1] *= 0.99; return k.step(n, cards.length, scale, fade[0], fade[1], rate, rate * pace, rate * pace / 10, rate * pace); },
    ask(words) { const n = load([{ words: [...words, 0] }]); k.read(n, scale); const row = out.subarray((n - 1) * vp, (n - 1) * vp + list.length); let sum = 0, best = 0; for (let i = 0; i < row.length; i++) { sum += row[i]; if (row[i] > row[best]) best = i; } return { word: list[best], share: row[best] / sum }; },
    save: () => w.slice(), restore: (x) => w.set(x) };
}
