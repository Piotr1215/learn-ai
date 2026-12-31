// How typical is the start that the course uses? Trains the shared model from many random starts, through the drinks, the extra line and the places, and counts what holds.
// The file has the two drink lines only. tests/shared-model.test.mjs holds the course start for all four files of lesson 1.
// node tools/shared-starts.mjs 60
import { readFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as S from '../js/shared-model.js';
import { ending, places, sentence, test as kept } from '../js/tiny.js';
import { prepare } from '../js/play/collection.js';

const names = ['coffee', 'tea'], THREADS = 5;
function measure(seed, i, file) {
  const says = (m, text, how) => S.ask(m, text, how).word, line = (p) => sentence(p, 'calm');
  const one = S.teach(S.start(seed), S.recipes.drinks(names)), two = S.teach(one.model, S.recipes.extra(names, i, one.model)), c = S.teach(two.model, S.recipes.banks()).model, d = S.teach(S.teach(two.model, S.recipes.file(file)).model, S.recipes.banks()).model;
  const drinks = (m) => S.recipes.drinks(names).probes.slice(0, 2).every((p) => says(m, p.text) === p.target), cold = (m) => says(m, S.lines.cold) === S.DRINKS[i], alone = (m) => S.lines.one.every((text, j) => says(m, text) === S.DRINKS[j]);
  const [p] = two.probes, looks = S.ask(c, line('river')).looks[9];
  return { 'third line moves the cold morning towards its drink': p.after.target > p.before.target, 'and that drink is the answer': cold(two.model), 'lines with one clue, never practised': alone(two.model),
    'practised drinks, after the last round': drinks(c), 'practised drinks and kick-off time, with the web file in between': drinks(d) && says(d, 'The final starts at') === 'noon', 'cold morning, after the last round': cold(c), 'one clue, after the last round': alone(c),
    'all 12 river and town tests': kept.every((x) => says(c, sentence(x.place, x.mood)) === ending(x.place)), 'looks most at the place': looks.indexOf(Math.max(...looks)) === 1,
    'one answer for every place without that link': new Set(places.map((x) => says(c, line(x), { cut: (from, to) => from === 9 && to === 1 }))).size === 1 };
}
if (isMainThread) {
  const starts = Number(process.argv[2] ?? 60), data = JSON.parse(readFileSync(new URL('../data/crawl.json', import.meta.url)));
  const file = prepare({ labels: Object.fromEntries(data.sample.map((id) => [id, ['advert', 'profile', 'menu'].includes(id) ? 'out' : 'in'])), trim: true, unique: true, english: false }, data).filter((x) => !x.reason).map((x) => x.line);
  const runs = (await Promise.all(Array.from({ length: THREADS }, (_, part) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { part, starts, file } }).on('message', ok).on('error', no))))).flat();
  console.log(`${runs.length} runs: starts 1 to ${starts}, each with both third lines. The course uses start ${S.START}.`);
  for (const name of Object.keys(runs[0].holds)) console.log(`${String(runs.filter((r) => r.holds[name]).length).padStart(4)}  ${name}`);
  const whole = Array.from({ length: starts }, (_, k) => k + 1).filter((s) => runs.filter((r) => r.seed === s).every((r) => Object.values(r.holds).every(Boolean)));
  console.log(`Starts where everything holds for both: ${whole.join(', ') || 'none'}`);
} else {
  const { part, starts, file } = workerData, out = [];
  for (let seed = 1 + part; seed <= starts; seed += THREADS) for (const i of [0, 1]) out.push({ seed, holds: measure(seed, i, file) });
  parentPort.postMessage(out);
}
