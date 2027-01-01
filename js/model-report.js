// Visible evidence for a lesson and for the model inspector. Every comparison
// runs the same question on two real sets of weights.
import { escape as e } from './html.js';
import { keyboard } from './data.js';
import { ask, encode, LONGEST, widthOf } from './shared-model.js';
import { count } from './tiny.js';
import { examScore } from './model-exam.js';
import { prediction, earlierProbe } from './model-history.js';
import { display, asLine } from './model-path.js';
import { movements } from './model-evidence.js';

export const pct = n => n == null ? 'No entry' : n === 0 ? '0%' : n === 1 ? '100%' : n < .0001 ? 'under 0.01%' : n > .9999 ? 'over 99.99%' : `${(100 * n).toFixed(2).replace(/\.?0+$/, '')}%`;
export const decimal = (n, digits = 4) => n == null ? 'No entry' : !Number.isFinite(n) ? 'Too large to display' :
  (n !== 0 && Math.abs(n) < 10 ** -digits ? n.toExponential(2) : n.toFixed(digits)).replace(/^-/, '−');
const top = (m, a) => !a ? 'Words missing' : a.word === '.' ? 'a full stop' : a.word === ',' ? 'a comma' : display(m, a.word);
const num = n => n.toLocaleString('en-US');
export const pair = (heading, value, note = '') => `<div class="observation"><span>${e(heading)}</span><strong>${e(value)}</strong>${note ? `<small>${e(note)}</small>` : ''}</div>`;
export const pairs = (...items) => `<div class="observations">${items.join('')}</div>`;
export const sample = (text, word = '') => `<p class="model-line">${e(text)}${word ? `${/^[.?!,:]/.test(word)?'':' '}<mark>${e(word)}</mark>` : ''}</p>`;
export const moreNumbers = (summary, content) => `<details class="model-detail"><summary>${e(summary)}</summary>${content}</details>`;
export function meter(name, value, note = '') {
  return `<div class="measure"><span>${e(name)}</span><span class="meter" aria-hidden="true"><i style="width:${value == null ? 0 : 100 * value}%"></i></span><b>${e(pct(value))}</b>${note ? `<small>${e(note)}</small>` : ''}</div>`;
}
const moved = (a,b) => b === a ? 'is as likely as before' : b > a ? 'became more likely' : 'became less likely';

// Only examples with a reply have a stopping point beyond the next word.
export const replyCards = recipe => (recipe?.cards ?? []).filter(c=>c.from != null && c.words.length-c.from > 1);
const same = (left,right) => left.length===right.length && left.every((w,i)=>w===right[i]);
export function write(model,answer,cards) {
  if (!answer) return '';
  if (!cards.length) return display(model,answer.word);
  // There is no end-of-reply symbol. Only take a length from the examples.
  // Every word comes from the model, including those after the first.
  const starts = cards.filter(c=>c.words[c.from]===answer.word);
  const known = starts.find(c=>same(c.words.slice(0,c.from).slice(1-LONGEST),answer.tokens));
  const maximum = Math.max(...(starts.length ? starts : cards).map(c=>c.words.length-c.from));
  return continuation(model,answer.tokens,known ? known.words.length-known.from : maximum);
}
const replyNote = 'Your model adds one word at a time. We stop at the length of an example reply.';

export function compareView(before, after, probe, recipe, from = 'Before training', to = 'After training') {
  const a = prediction(before, probe), b = prediction(after, probe), target = display(after, probe.target);
  const pa = a?.target, pb = b?.target;
  const cards = replyCards(recipe), was = write(before,a,cards), now = write(after,b,cards);
  const written = (name, value, then = '') => `<div class="finished${then}"><p class="measure-caption">${e(name)}</p>${value ? sample(probe.text,value) : `${sample(probe.text, '?')}<p class="sub">The line contains unfamiliar words, so this version can’t finish it.</p>`}</div>`;
  const oldLabel=cards.length ? was : top(before,a), newLabel=cards.length ? now : top(after,b);
  const change = !a || !b ? '' : was===now ? `Your model wrote “${newLabel}” both times.` :
    cards.length ? 'The reply changed.' : `Its next word changed from “${oldLabel}” to “${newLabel}”.`;
  const chances = pa == null || pb == null ? 'A missing word has no chance to compare in that version.' : `“${target}” ${moved(pa, pb)}.`;
  const untrained = a && before.round === 0 ? 'Your model hadn’t practised anything yet.' : '';
  return `<div class="comparison" data-line="${e(probe.text)}"><p class="finish-line">Your model finishes the same line twice.</p>
    ${written(from, was, ' then')}${written(to, now)}
    <p class="finding">${e([change, untrained].filter(Boolean).join(' '))}</p>
    <p class="measure-caption">How likely was “${e(target)}”${cards.length?' as the first word':''}?</p>
    ${meter(from, pa)}${meter(to, pb)}
    <p class="sub">${e(chances)}${cards.length ? " "+replyNote : ""}</p>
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
  const mode = recipe.only==='neurons' ? 'Only the weights in the layer of neurons could change. The model practised all four messages together in every step.' :
    recipe.personal ? 'Your sentence supplied the answer. The model adjusted its weights and tried the sentence again.' :
    recipe.adapter ? 'Only the add-on changed. The original weights are still available in Before.' :
    Object.hasOwn(recipe, 'onlySay') ? 'Only one output weight was free to change in this step.' :
    recipe.method === 'gradient' ? (recipe.steps===1 ? 'One correction used the directions from backpropagation.' : `The model practised for ${recipe.steps} training steps.`) :
    'The model adjusted its weights to give the practice words a better chance.';
  return `<p class="sub">${mode} ${recipe.reviewLater ? 'Later training can revisit this sentence to help the model remember it. ' : ''}${replay ? `Each time the model picked a line to practise, it had a ${pct(recipe.rehearse)} chance of picking an older example.` : ''}${before.round === 0 ? ' We chose the starting numbers to make the experiment easy to follow.' : ''}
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
  const bars=compareView(before,after,primary,recipe)+(second&&recipe.probes[1]?compareView(before,after,recipe.probes[1],recipe):'');
  return `<div class="training-result" data-round="${after.round}">
    <p class="kicker">Your model</p>
    ${marks}${replyView(round,primary)}${score ? moreNumbers('Compare the chances before and after',bars):bars}
    ${round.slug==='stride' && recipe.id==='correction' ? previousDrinks(before,after) : kept && !score ? keptView(rounds,round) : ''}${trainingNotes(round)}</div>`;
}
// Under an exercise: what the reader's model writes now and whether that is
// new. The chances and the other rounds are in the bar below the exercise.
export function changedWeights(before, after) {
  const totals = Object.keys(after.weights).map(t=>movements(before,after,t)), sum = key => totals.reduce((n,x)=>n+x[key],0);
  return { changed:sum('changed'), added:sum('added'), all:count(before) };
}
export function resultLine(before, after, probe, recipe, own=false) {
  const a = prediction(before,probe), b = prediction(after,probe);
  if (!b) return '';
  const current = replyCards(recipe);
  // A complete message in a later lesson can still elicit an earlier reply.
  // Only use the selected snapshot's practice, never future rounds.
  const earlier = own && !current.length && /^[.?!]$/.test(b.tokens.at(-1)) ?
    after.learned.flatMap(replyCards).filter(c=>c.words[c.from]===b.word || c.words[c.from]===a?.word) : [];
  const cards = current.length ? current : earlier;
  const now=write(after,b,cards), was=write(before,a,cards);
  const said = !a ? 'Before this training, it didn’t know all these words.' :
    was===now ? 'It wrote the same thing before this training.' : `Before this training, it wrote “${cards.length ? was : top(before,a)}”.`;
  if (!own) return `${sample(probe.text,now)}<p>${e(said)}</p>`;
  // A matching example is evidence of practice, not a causal explanation.
  const overlap=c=>{
    let n=0;
    while (n<c.from && c.words[c.from-n-1]===b.tokens.at(-1-n)) n++;
    return n;
  };
  const match=earlier.filter(c=>asLine(after,c.words.slice(c.from))===now).sort((l,r)=>overlap(r)-overlap(l))[0];
  const evidence=match ? `<p>Your model practised that reply earlier with “${e(asLine(after,match.words.slice(0,match.from)))}” It can repeat an answer where it doesn’t fit.</p>` : '';
  const old=a?.shares[before.words.indexOf(b.word)];
  const likelihood=old==null ? '' : `<p class="sub">Chance of “${e(top(after,b))}”${cards.length?' as the first word':''} · ${pct(old)} before → ${pct(b.share)} after</p>`;
  return `<p class="measure-caption">Your model’s ${cards.length?'reply':'next word'}</p>${sample(probe.text,now)}<p>${e(said)}</p>${likelihood}${evidence}${cards.length?`<p class="sub">${replyNote}</p>`:''}`;
}
// Substitute just the input representation. The spelling, output table,
// positions, and the original model are unchanged.
const nouns = ['kitten','cat','bus'];
const row = (model,noun) => {
  const offset = model.words.indexOf(noun)*widthOf(model);
  return model.weights.word.slice(offset,offset+widthOf(model));
};
export function tryRow(round, noun) {
  if (round?.recipe.id!=='embeddings' || !nouns.includes(noun)) return;
  const { after:model, recipe:{ probes:[probe] } } = round;
  const word = model.weights.word.slice();
  word.set(row(model,noun),model.words.indexOf('kitten')*widthOf(model));
  const copy = { ...model, weights:{ ...model.weights, word } };
  return ask(copy,probe.text);
}
export function rowResult(round,noun) {
  const answer=tryRow(round,noun);
  if (!answer) return '';
  const {after,recipe:{probes:[probe]}}=round;
  const result=sample(probe.text,display(after,answer.word));
  const other=top(after,ask(after,probe.text));
  const known=after.learned.some(r=>r.cards.some(c=>same((c.words??c).slice(0,3),['the','kitten','drinks'])));
  const note = noun==='kitten' ? 'This is your trained model’s own guess.'+(known?'':' The lesson kept this line out of practice.') :
    (answer.word===ask(after,probe.text).word ? `It still chose “${other}”. More than one word contributes to a guess.` :
      `Only the row of numbers for “kitten” changed. That was enough to change the guess.`);
  return `${result}<p class="sub">${e(note)}</p>`;
}
function embeddingResult(round) {
  const {after}=round;
  const values = nouns.map(noun=>`<p><b>${noun}</b> ${Array.from(row(round.after,noun),n=>decimal(n,2)).join(' · ')}</p>`).join('');
  return `<p>Your model learned a row of ${widthOf(after)} numbers for each word. Try using a different row for “kitten” on a copy.</p>
    <div class="row row-trial" role="group" aria-label="Use the numbers for">
      ${nouns.map(word=>`<button type="button" class="choice" data-go="embedding" data-value="${word}" aria-pressed="${word==='kitten'}">${word}</button>`).join('')}
    </div><div class="row-answer" role="status">${rowResult(round,'kitten')}</div>
    ${moreNumbers('Compare the three embeddings',`<div class="row-values">${values}</div><p class="sub">The same ${widthOf(after)} positions in each row, rounded to two decimal places. Your saved model keeps all the digits.</p>`)}`;
}

// The first long run after the backward pass. Read both snapshots for the
// same prompts, including earlier sentences only if they were actually taught.
function longerRun({ before, after, recipe }) {
  const animals = [{ text: 'The cat is', target: 'purring' }, { text: 'The dog is', target: 'barking' }];
  const earlier = animals.filter(({ text, target }) =>
    before.learned.some(r => r.cards.some(c => same(c.words ?? c, [...encode(text), target]))));
  const results = recipe.probes.map(p => prediction(after,p));
  const both = results.every((a,i) => a?.word === recipe.probes[i].target);
  const hasNotes = recipe.cards.length > 2;
  const outcome = both ? 'Both new endings fit.' : 'Check the endings against the notes.';
  const reason = hasNotes ? 'The notes paired coats with hooks and keys with nails, in other colours.' : 'These notes mentioned neither coats nor keys.';
  const row = p => {
    const a=prediction(before,p), b=prediction(after,p);
    const answer=e(top(after,b));
    const result=b?.word===p.target ? `<mark>${answer}</mark>` : `${answer}<small>expected ${e(display(after,p.target))}</small>`;
    return `<tr><th scope="row">${e(p.text)} …</th><td>${e(top(before,a))}</td><td>${result}</td></tr>`;
  };
  return `<p class="kicker">Your own model · after ${num(recipe.steps)} steps</p>
    <p>${outcome} ${reason}</p>
    <table class="training-check"><thead><tr><th scope="col">New lines</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
      <tbody>${recipe.probes.map(row).join('')}</tbody>
      ${earlier.length ? `<tbody><tr><th scope="rowgroup" colspan="3">Earlier lines</th></tr>${earlier.map(row).join('')}</tbody>` : ''}</table>
    ${earlier.length && recipe.rehearse ? '<p class="sub">Your model also practised earlier examples during this run. Both sets of answers come from the same model.</p>' : ''}`;
}

export function roundResult(round, { second = false, since } = {}) {
  const { recipe, after } = round, before = since ?? round.before, [probe, other] = recipe.probes;
  if (recipe.id==='scale') return `<div class="training-result" data-round="${after.round}">${longerRun(round)}</div>`;
  if (recipe.id==='embeddings') return `<div class="training-result" data-round="${after.round}">
    <p class="kicker">Your own model · test a different embedding</p>${embeddingResult(round)}</div>`;
  const { changed, all } = changedWeights(before,after);
  const lines = recipe.id === 'test' ? examMarks(round) : replyView(round,probe) || resultLine(before,after,probe,recipe) + (second && other ? resultLine(before,after,other,recipe) : '');
  const what = recipe.id==='file' ? `Your browser trained your model on the ${recipe.cards.length===1?'line':num(recipe.cards.length)+' lines'} you kept. Training changed ${num(changed)} of its ${num(all)} weights.` :
    recipe.only==='neurons' ? `This time only the weights of the ${after.weights.up.length/widthOf(after)} neurons in the new layer changed. Compare their signals with and without “not” below.` :
    recipe.adapter ? 'Only the add-on changed. The original weights are still there.' :
    round.slug === 'model' && recipe.id==='extra' && recipe.cards.length>1
      ? `Your model practised variations with “${e(display(after,probe.target))}”. ${prediction(after,probe)?.word===probe.target ? 'It chose the same drink for this new line.' : 'It made a different guess on this new line.'}` :
    round.slug === 'model' ? `Your own model practised these lines too. It has ${num(all)} weights instead of two, and training changed ${num(changed)} of them.` : `Training changed ${num(changed)} of its ${num(all)} weights.`;
  return `<div class="training-result" data-round="${after.round}"><p class="kicker">Your own model</p>
    <p>${what}</p>${lines}${round.slug==='stride' && recipe.id==='correction' ? previousDrinks(before,after) : ''}</div>`;
}
export function practiceLines(recipe, model) {
  return `<ol class="practice-list" tabindex="0" aria-label="Practice lines">${recipe.cards.map(card => {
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
