// Visible evidence for a lesson and for the model inspector. Every comparison
// runs the same question on two real sets of weights.
import { escape as e } from './html.js';
import { keyboard } from './data.js';
import { ask, encode, LONGEST } from './shared-model.js';
import { count } from './tiny.js';
import { examScore } from './model-exam.js';
import { prediction, earlierProbe } from './model-history.js';
import { display, asLine } from './model-path.js';
import { roles, movements } from './model-evidence.js';

export const pct = n => n == null ? 'No entry' : n === 0 ? '0%' : n === 1 ? '100%' : n < .0001 ? 'under 0.01%' : n > .9999 ? 'over 99.99%' : `${(100 * n).toFixed(2).replace(/\.?0+$/, '')}%`;
export const decimal = (n, digits = 4) => n == null ? 'No entry' : !Number.isFinite(n) ? 'Too large to display' :
  (n !== 0 && Math.abs(n) < 10 ** -digits ? n.toExponential(2) : n.toFixed(digits)).replace(/^-/, '−');
const top = (m, a) => !a ? 'Words missing' : a.word === '.' ? 'a full stop' : a.word === ',' ? 'a comma' : display(m, a.word);
const num = n => n.toLocaleString('en-US');
export const pair = (heading, value, note = '') => `<div class="observation"><span>${e(heading)}</span><strong>${e(value)}</strong>${note ? `<small>${e(note)}</small>` : ''}</div>`;
export const pairs = (...items) => `<div class="observations">${items.join('')}</div>`;
export const sample = (text, word = '') => `<p class="model-line">${e(text)}${word ? ` <mark>${e(word)}</mark>` : ''}</p>`;
export const moreNumbers = (summary, content) => `<details class="model-detail"><summary>${e(summary)}</summary>${content}</details>`;
export function meter(name, value, note = '') {
  return `<div class="measure"><span>${e(name)}</span><span class="meter" aria-hidden="true"><i style="width:${value == null ? 0 : 100 * value}%"></i></span><b>${e(pct(value))}</b>${note ? `<small>${e(note)}</small>` : ''}</div>`;
}
const moved = (a,b) => b === a ? 'is as likely as before' : b > a ? 'became more likely' : 'became less likely';

// The two finished sentences come first, because they show what happened. The
// chance of the intended word is the detail underneath.
export function compareView(before, after, probe, from = 'Before training', to = 'After training') {
  const a = prediction(before, probe), b = prediction(after, probe), target = display(after, probe.target);
  const pa = a?.target, pb = b?.target;
  const written = (name, model, x, then = '') => `<div class="finished${then}"><p class="measure-caption">${e(name)}</p>${x ? sample(probe.text, top(model, x)) : `${sample(probe.text, '?')}<p class="sub">The line contains unfamiliar words, so this version can’t finish it.</p>`}</div>`;
  const change = !a || !b ? '' : a.word === b.word ? `Your model picks “${top(after, b)}” both times.` : `Its next word changed from “${top(before, a)}” to “${top(after, b)}”.`;
  const chances = pa == null || pb == null ? 'A missing word has no chance to compare in that version.' : `“${target}” ${moved(pa, pb)}.`;
  const untrained = a && before.round === 0 ? 'The first word was a guess. Your model hadn’t practised anything yet.' : '';
  return `<div class="comparison" data-line="${e(probe.text)}"><p class="finish-line">Your model finishes the same line twice.</p>
    ${written(from, before, a, ' then')}${written(to, after, b)}
    <p class="finding">${e([change, untrained].filter(Boolean).join(' '))}</p>
    <p class="measure-caption">How likely was “${e(target)}”?</p>
    ${meter(from, pa)}${meter(to, pb)}
    <p class="sub">${e(chances)}</p>
    ${b?.skipped ? `<p class="sub">This model can read only the last ${LONGEST - 1} pieces of text. It read “${e(asLine(after,b.tokens))}”.</p>` : ''}</div>`;
}

export function keptView(rounds, round) {
  const old = earlierProbe(rounds, round);
  if (!old || round.recipe.probes.some(p=>p.text===old.text && p.target===old.target)) return '';
  const a = prediction(round.before, old), b = prediction(round.after, old);
  if (!a || !b) return '';
  const target = display(round.after, old.target);
  const status = a.word === old.target && b.word !== old.target ? 'It lost an earlier answer.' :
    b.word === old.target ? a.word === old.target ? 'It kept an earlier answer.' : 'It now matches an older example.' : 'An earlier example still trips it up.';
  return `<div class="earlier"><b>${e(status)}</b> ${e(old.text)} <mark>${e(top(round.after,b))}</mark>
    <p class="sub">“${e(target)}” went from ${pct(a.target)} to ${pct(b.target)}.</p></div>`;
}
// Feed the generated words back into the model. The number of predictions
// comes from the example length. Never copy an expected answer into a guess.
export function continuation(model, text, length) {
  const prompt = encode(text), added = [];
  for (let i=0;i<length;i++) added.push(ask(model,[...prompt,...added]).word);
  return asLine(model,added);
}
function replyView(round, probe) {
  if (!['reply','replies','preference','practice'].includes(round.recipe.id)) return '';
  const prefix=encode(probe.text);
  const row=round.recipe.cards.find(c=>c.from===prefix.length && prefix.every((w,i)=>w===c.words[i]));
  if (!row) return '';
  const length=row.words.length-prefix.length, expected=asLine(round.after,row.words.slice(row.from));
  const actual=continuation(round.after,probe.text,length);
  return `<div class="reply-example"><p class="kicker">What it wrote after practice</p>
    ${sample(probe.text,actual)}
    <p class="sub">We asked for ${length===1?'one word':`${length} pieces, as many as in the example`}. ${actual===expected?'The whole answer matches.':`The example ended “${e(expected)}”.`}</p></div>`;
}

export function trainingNotes(round) {
  const { before, after, recipe } = round;
  const replay = recipe.rehearse && before.learned.some(x => x.id !== recipe.id && !recipe.replaces?.includes(x.id));
  const mode = recipe.adapter ? 'Only the add-on changed. The original weights are still available in Before.' :
    Object.hasOwn(recipe, 'onlySay') ? 'Only one output weight was free to change in this step.' :
    recipe.method === 'gradient' ? (recipe.steps===1 ? 'One correction used the directions from backpropagation.' : `The model practised for ${recipe.steps} training steps.`) :
    'The model adjusted its weights to give the practice words a better chance.';
  return `<p class="sub">${mode} ${replay ? `Each time the model picked a line to practise, it had a ${pct(recipe.rehearse)} chance of picking an older example.` : ''}${before.round === 0 ? ' We chose the starting numbers to make the experiment easy to follow.' : ''}
  ${after.words.length !== before.words.length ? 'The word list changed.' : ''}</p>`;
}
function examMarks({ recipe, after }) {
  const score = examScore(after,recipe);
  return `${pairs(pair('Practice lines',`${score.practice} of ${recipe.cards.length}`,'match the file'), pair('New lines',`${score.test} of ${recipe.probes.length}`,'match the light'))}
    ${recipe.probes.map(p=>{
      const a=prediction(after,p);
      return `<p class="test-answer">${e(p.text)} <mark>${e(top(after,a))}</mark> ${a.word===p.target?'✓':`(should be ${e(p.target)})`}</p>`;
    }).join('')}
    <p>${recipe.cards.at(-1).words.at(-1)==='go' && score.practice===recipe.cards.length && score.test<recipe.probes.length ? 'A perfect score on the file hid a mistake. The names alone were enough to get all seven right. The model could ignore the light.' :
    score.test===recipe.probes.length ? 'It got both new lines right. More tests with other names and colours would give us stronger evidence.' :
    'It missed at least one new line. Check which names and colours appeared together in practice.'}</p>`;
}
export function trainingReport(rounds, round, { second = false, focus, kept = true } = {}) {
  const { recipe, before, after } = round, primary = focus ?? recipe.probes[0];
  const score = recipe.id==='test', marks = score ? examMarks(round) : '';
  const bars=compareView(before,after,primary)+(second&&recipe.probes[1]?compareView(before,after,recipe.probes[1]):'');
  return `<div class="training-result" data-round="${after.round}">
    <p class="kicker">Your model · Round ${after.round}${before.round ? ` · Continued from round ${before.round}` : ''}</p>
    ${marks}${replyView(round,primary)}${score ? moreNumbers('Compare the chances before and after',bars):bars}
    ${round.slug==='stride' && recipe.id==='correction' ? previousDrinks(before,after) : kept && !score ? keptView(rounds,round) : ''}${trainingNotes(round)}</div>`;
}
// Under an exercise: what the reader's model writes now and whether that is
// new. The chances and the other rounds are in the bar below the exercise.
export function changedWeights(before, after) {
  const totals = Object.keys(roles).map(t=>movements(before,after,t)), sum = key => totals.reduce((n,x)=>n+x[key],0);
  return { changed:sum('changed'), added:sum('added'), all:count(before) };
}
function resultLine(before, after, probe) {
  const a = prediction(before,probe), b = prediction(after,probe);
  if (!b) return '';
  const now = top(after,b), said = !a ? 'Before you trained it, it didn’t know all these words.' : before.round === 0 ? `Before any training it guessed “${top(before,a)}”.` :
    a.word === b.word ? 'It gave the same answer before you trained it.' : `Before you trained it, it wrote “${top(before,a)}”.`;
  return `${sample(probe.text,now)}<p>${e(said)}</p>`;
}
export function roundResult(round, { second = false, since } = {}) {
  const { recipe, after } = round, before = since ?? round.before, [probe, other] = recipe.probes;
  const { changed, all } = changedWeights(before,after);
  const lines = recipe.id === 'test' ? examMarks(round) : replyView(round,probe) || resultLine(before,after,probe) + (second && other ? resultLine(before,after,other) : '');
  const what = recipe.adapter ? 'Only the add-on changed. The original weights are still there.' :
    round.slug === 'model' ? `Your own model practised these lines too. It has ${num(all)} weights instead of two, and training changed ${num(changed)} of them.` : `Training changed ${num(changed)} of its ${num(all)} weights.`;
  return `<div class="training-result" data-round="${after.round}"><p class="kicker">Your own model · Round ${after.round}</p>
    <p>${what}</p>${lines}${round.slug==='stride' && recipe.id==='correction' ? previousDrinks(before,after) : ''}</div>`;
}
export function practiceLines(recipe, model) {
  return `<ol class="practice-list">${recipe.cards.map(card => {
    const words = card.words ?? card, at = card.from ?? 1;
    return `<li>${e(asLine(model,words.slice(0,at)))} <mark>${e(asLine(model,words.slice(at)))}</mark></li>`;
  }).join('')}</ol>`;
}

function previousDrinks(model,outcome) {
  const drinks=model.learned.find(r=>r.id==='drinks');
  if (!drinks) return '<p class="sub">Train the drink examples to check whether a correction spoils an earlier answer.</p>';
  const earlier = keyboard.examples.map((text,i)=>({text,target:drinks.cards[i].at(-1)}));
  const outcomes = earlier.map(p=>{
    const a=prediction(model,p), b=prediction(outcome,p);
    const note = b.word===p.target ? (a.word===p.target?'Still matches':'Now matches') : (a.word===p.target?'Lost this answer':'Still different');
    return pair(p.text+' …',`${top(model,a)} → ${top(outcome,b)}`,note);
  });
  return `<p class="sub">Earlier examples · Before → After</p>${pairs(...outcomes)}`;
}
