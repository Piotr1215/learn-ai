// js/tiny.js `learn` and `step` with the loops in memory order, no closures and no new arrays. Every sum adds in the same order, so the weights are the same to the last bit.
import { SIZE, LONGEST, exp, numbers } from '../js/tiny.js';
const S = SIZE, SCALE = 1 / Math.sqrt(S), N = LONGEST, buf = (n) => new Float64Array(n);
const x = buf(N * S), ask = buf(N * S), offer = buf(N * S), give = buf(N * S), mixed = buf(N * S), dM = buf(N * S), dx = buf(N * S), dA = buf(N * S), dO = buf(N * S), dG = buf(N * S), looks = buf(N * N), pull = buf(N);
let score = buf(0);
function through(a, t, out, i, C) { const o = i * C; for (let j = 0; j < C; j++) out[o + j] = 0; for (let k = 0; k < S; k++) { const v = a[i * S + k], r = k * C; for (let j = 0; j < C; j++) out[o + j] += v * t[r + j]; } }
function chances(p, o, n) { let top = -Infinity, sum = 0; for (let i = 0; i < n; i++) if (p[o + i] > top) top = p[o + i]; if (top === -Infinity) { for (let i = 0; i < n; i++) p[o + i] = 0; return; } for (let i = 0; i < n; i++) sum += p[o + i] = exp(p[o + i] - top); for (let i = 0; i < n; i++) p[o + i] /= sum; }
export function learn(model, ids, from = 1) {
  const V = model.words.length, n = ids.length - 1, counted = ids.length - from, w = model.weights, g = model.slope; if (score.length < N * V) score = buf(N * V);
  for (let i = 0; i < n; i++) { const a = ids[i] * S; for (let k = 0; k < S; k++) mixed[i * S + k] = x[i * S + k] = w.word[a + k] + w.place[i * S + k]; through(x, w.ask, ask, i, S); through(x, w.offer, offer, i, S); through(x, w.give, give, i, S); }
  for (let i = 0; i < n; i++) { for (let j = 0; j <= i; j++) { let s = 0; for (let k = 0; k < S; k++) s += ask[i * S + k] * offer[j * S + k]; looks[i * N + j] = model.blind || (j === i && i > 0) ? -Infinity : s * SCALE; } chances(looks, i * N, i + 1); for (let j = 0; j <= i; j++) { const l = looks[i * N + j]; for (let k = 0; k < S; k++) mixed[i * S + k] += l * give[j * S + k]; } }
  dM.fill(0); dA.fill(0); dO.fill(0); dG.fill(0); let wrong = 0;
  for (let i = from - 1; i < n; i++) { through(mixed, w.say, score, i, V); chances(score, i * V, V); const o = i * V; wrong += (1 - score[o + ids[i + 1]]) / counted; for (let j = 0; j < V; j++) score[o + j] = (score[o + j] - (j === ids[i + 1] ? 1 : 0)) / counted;
    for (let k = 0; k < S; k++) { const m = mixed[i * S + k], r = k * V; let s = 0; for (let j = 0; j < V; j++) { const d = score[o + j]; g.say[r + j] += d * m; s += d * w.say[r + j]; } dM[i * S + k] = s; } }
  dx.set(dM);
  for (let i = 0; i < n; i++) { let middle = 0; for (let j = 0; j <= i; j++) { let s = 0; const l = looks[i * N + j]; for (let k = 0; k < S; k++) { s += dM[i * S + k] * give[j * S + k]; dG[j * S + k] += l * dM[i * S + k]; } pull[j] = s; middle += l * s; }
    for (let j = 0; j <= i; j++) { const d = looks[i * N + j] * (pull[j] - middle) * SCALE; for (let k = 0; k < S; k++) { dA[i * S + k] += d * offer[j * S + k]; dO[j * S + k] += d * ask[i * S + k]; } } }
  for (const [name, d] of [['ask', dA], ['offer', dO], ['give', dG]]) { const t = w[name], h = g[name]; for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const a = x[i * S + k], r = k * S; let s = dx[i * S + k]; for (let j = 0; j < S; j++) { const e = d[i * S + j]; h[r + j] += a * e; s += e * t[r + j]; } dx[i * S + k] = s; } }
  for (let i = 0; i < n; i++) { const a = ids[i] * S; for (let k = 0; k < S; k++) { g.word[a + k] += dx[i * S + k]; g.place[i * S + k] += dx[i * S + k]; } }
  return wrong;
}
export function step(model, batch, rate, next) {
  for (let b = 0; b < batch; b++) { const { words, from } = next(model); learn(model, numbers(words, model.words), from); }
  model.read += batch; model.steps += 1; model.fade[0] *= 0.9; model.fade[1] *= 0.99; const f0 = 1 - model.fade[0], f1 = 1 - model.fade[1];
  for (const name of Object.keys(model.weights)) { const pace = name === 'ask' || name === 'offer' ? rate / 10 : rate, w = model.weights[name], g = model.slope[name], m = model.speed[name], v = model.size[name];
    for (let i = 0; i < w.length; i++) { const d = g[i] / batch; const a = m[i] = 0.9 * m[i] + 0.1 * d, c = v[i] = 0.99 * v[i] + 0.01 * d * d; g[i] = 0; w[i] -= pace * (a / f0) / (Math.sqrt(c / f1) + 1e-8); } }
}
