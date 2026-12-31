// Inspect any two checkpoints without changing the model being trained.
import { escape as e } from './html.js';
import { encode, prepare, LONGEST, SIZE } from './shared-model.js';
import { count } from './tiny.js';
import { roles, contributions, movements, valueAt, weightName, width, blocked, chance } from './model-evidence.js';
import { display, sheetLines, sheetRecipe, typedLine } from './model-path.js';
import { changedWeights, compareView, decimal, meter, moreNumbers, pair, pairs, pct, practiceLines, resultLine, trainingNotes } from './model-report.js';
import { prediction } from './model-history.js';
import { pythonStep } from './model-python.js';
import { course } from './course.js';

// One correction for one line can be repeated exactly in Python.
const oneStep = recipe => recipe.method === 'gradient' && recipe.steps === 1 && recipe.cards.length === 1 && recipe.probes.length > 0;
function download({ before, recipe }) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([pythonStep(before, recipe.probes[0], recipe.rate, {onlySay:recipe.onlySay})], { type: 'text/x-python' }));
  link.download = 'my-training-step.py';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const select = (name, title, labels, selected) => `<label>${e(title)}<select data-view="${name}">${labels.map(([value, name]) =>
  `<option value="${e(value)}"${String(value) === String(selected) ? ' selected' : ''}>${e(name)}</option>`).join('')}</select></label>`;
const list = (n, name) => Array.from({length:n}, (_,i) => [i,name(i)]);
const pretty = n => n.toLocaleString('en-US');
// A reader remembers a lesson. A count of training rounds means nothing to them.
const lessonName = r => course.find(l => l.slug === r.slug)?.name ?? r.name;
const roundName = r => `${r.after.round} · ${lessonName(r)}${r.name === lessonName(r) ? '' : ` · ${r.name}`}`;
export const working = name => `<div class="learning-progress"><label>${e(name)}<progress max="100" value="0"></progress></label>
  <button type="button" data-cancel-training>Cancel training</button><span class="sub" role="status">What it learned earlier stays safe.</span></div>`;
export function showProgress(root) {
  const progress = root.querySelector('progress');
  return (n,t)=>{ if (progress?.isConnected) progress.value = 100*n/t; };
}
// The bar under the Python cell of a lesson. It opens in place.
export const modelSection = () => `<details class="notebook model-section"><summary><b>See how your model changed</b><span class="sub" data-model-round></span></summary><div class="model-inside"></div></details>`;

function trajectory(rounds, probe, current) {
  const m=rounds[current].after, word=display(m,probe.target);
  const versions=rounds.map((r,i)=>({r,i,a:prediction(r.after,probe)}));
  const known = versions.filter(v=>v.a?.target!=null);
  const first = rounds[0].recipe.probes[0];
  const title = ({r,a})=>`${roundName(r)} · ${a?.target!=null?pct(a.target):'Entry missing'}`;
  const bars=known.map(v=>`<li><button type="button" data-compare="${v.i}" data-line="${e(probe.text)}" data-word="${e(probe.target)}"
    aria-label="${e(title(v))}" title="${e(title(v))}" ${v.i===current?'aria-current="true"':''}>
    <span aria-hidden="true"><i style="height:${100*v.a.target}%"></i></span>${v.i+1}</button></li>`).join('');
  const list=versions.map(({r,a})=>`<li><span>${e(roundName(r))}</span>${meter(a ? display(r.after,a.word) : 'New words',a?.target)}</li>`).join('');
  return `<section class="progress-view"><h3>“${e(word)}” after each training</h3>
    ${known.length!==versions.length?`<p class="sub">The model first had all these words after training ${known[0].i+1}.</p>
      <button type="button" class="choice" data-compare="${current}" data-line="${e(first.text)}" data-word="${e(first.target)}">Follow my first example instead</button>`:''}
    ${known.length>1?`<p class="sub">Taller bars mean a higher chance. Choose a training to see that prediction.</p>
    <ol class="rounds-chart">${bars}</ol>${moreNumbers('All guesses and chances',`<ol class="timeline">${list}</ol>`)}`:''}</section>`;
}

function howMany(before,after) {
  const { changed, added } = changedWeights(before,after);
  return `<p class="weight-count">${pretty(changed)} of ${pretty(count(before))} weights changed.${added?` ${pretty(added)} new weights were added for new words.`:''}</p>`;
}
function waitingForPractice(book) {
  if (!book.sheet) return '<p>Start by choosing the sentences your model will learn from. The list of words is still empty.</p>';
  const recipe=sheetRecipe(book.sheet,book.model), ready=prepare(book.model,recipe);
  const probe=recipe.probes[0], a=prediction(ready,probe);
  return `<p>Your file is ready. Here is the first guess the model will make with its starting numbers. Training hasn’t begun.</p>
    <ol class="practice-list">${sheetLines(book.sheet).map(t=>`<li>${e(t)}</li>`).join('')}</ol>
    <p class="kicker">First choice</p><p class="model-line">${e(probe.text)} <mark>${e(display(ready,a.word))}</mark></p>
    ${meter(`Chance of “${display(ready,probe.target)}”`,a.target)}
    <p class="sub">We chose a repeatable starting point. The first training will use these ${pretty(count(ready))} weights and ${ready.words.length} word entries.</p>`;
}

// Keep the word list and weights but remove every practice example on a
// temporary copy. Neither the saved rounds nor later rehearsal are affected.
function withoutFile(model, probe) {
  const original=prediction(model,probe);
  const copy=prediction({...model, learned:[], cards:[]},probe);
  return `<p>We took the practice lines away from a copy of the model. It still has its list of words and its learned numbers.</p>
    ${pairs(pair('With the file',display(model,original.word),pct(original.share)),pair('File removed',display(model,copy.word),pct(copy.share)))}
    <p>The guess comes from the weights. The model doesn’t need to search the file to make it. Your own file is still safe.</p>`;
}
const effect = (before, after) => before.word === after.word ? 'The same word still comes first.' : 'The first choice changed.';

function connections(model, answer, probe, pos) {
  if (!answer || answer.tokens.length < 2) return '<p>Choose a line this version can read with at least two words.</p>';
  const weights = answer.looks.at(-1), words = answer.tokens.slice(0,-1);
  const target = display(model,probe.target);
  const j = pos != null && words[pos] != null ? pos : weights.indexOf(Math.max(...weights));
  const other = blocked(model,answer,j);
  return `<h3>Which clue mattered?</h3>
    <p>The last word “${e(display(model,answer.tokens.at(-1)))}” can use earlier words. Pick one to block its connection for one guess.</p>
    <div class="token-links" role="group" aria-label="Block one link">${words.map((word,i)=>`<button type="button" class="choice" data-cut="${i}" aria-pressed="${j===i}">
      ${e(display(model,word))}<small>${pct(weights[i])}</small></button>`).join('')}</div>
    <p class="sub">The percentages show how the model divided its attention. Blocking one link lets the other words share what remains.</p>
    ${pairs(pair('All links', display(model,answer.word),`“${target}” · ${pct(chance(model,answer,probe.target))}`),
      pair(`Without “${display(model,words[j])}”`,display(model,other.word),`“${target}” · ${pct(chance(model,other,probe.target))}`))}
    <p>${effect(answer,other)} This test leaves the words in place and changes no weights.</p>`;
}

function numbersView(before, after, probe, a, b, state) {
  const keys = Object.keys(roles);
  const table = state.table || 'say', stats = movements(before,after,table);
  const cols = width(after,table), rows = after.weights[table].length/cols;
  const target = after.words.indexOf(probe.target);
  const possible = contributions(after,b,probe.target);
  const best = possible.length ? possible.reduce((p,c)=>Math.abs(p.product)>=Math.abs(c.product)?p:c) : null;
  const def = table === 'say' && best ? { row: best.row, col: best.column } : stats.biggest ?? { row:0, col:0 };
  const row = Number.isInteger(state.row) && state.row >= 0 && state.row < rows ? state.row : def.row;
  const col = Number.isInteger(state.col) && state.col >= 0 && state.col < cols ? state.col : def.col;
  const value = m => valueAt(m,table,row,col), old = value(before), now = value(after);
  const change = old == null ? 'This connection was added later.' : old === now ? 'This weight stayed the same.' :
    `It ${now > old ? 'increased' : 'decreased'} by ${decimal(Math.abs(now-old),6)}.`;
  const chooser = (token, n, axis) => select(axis,token ? 'Word' : axis === 'row' ? table === 'place' ? 'Position' : 'Input number' : 'Output number',
    list(n,i => token ? `${i+1} · ${display(after,after.words[i])}` : i+1),axis === 'row' ? row : col);
  const cells = table === 'say' && b ? (() => {
    const term = contributions(after,b,after.words[col])[row];
    const earlier = a && old != null ? contributions(before,a,after.words[col])[row] : null;
    return `<p>This weight multiplies one signal going to “${e(display(after,after.words[col]))}”. Its contribution to the word’s score was</p>
      ${pairs(pair('Earlier',earlier?decimal(earlier.product,6):'No entry',earlier ? `${decimal(earlier.input)} × ${decimal(old)}` : ''),
        pair('Later',decimal(term.product,6),`${decimal(term.input)} × ${decimal(now)}`))}
      <p class="sub">The model adds all ${SIZE} contributions for that word, then compares it with every other word. A single weight can’t explain the whole prediction.</p>`;
  })() : '';
  return `<h3>Which numbers changed?</h3><p>Each weight is one number the model can adjust. Choose a table and a connection to see both values.</p>
    <div class="model-selects tables">${select('table','Weight table',keys.map(k=>[k,roles[k][0]]),table)}
        ${chooser(table === 'word',rows,'row')}${chooser(table === 'say',cols,'col')}</div>
    <p class="sub">${roles[table][1]} ${pretty(stats.changed)} changed${stats.added ? ` and ${pretty(stats.added)} were added` : ''} out of ${pretty(stats.total)} in this table.</p>
    <h4>${e(weightName(after,table,row,col))}</h4>
    ${pairs(pair('Earlier weight',decimal(old,7)),pair('Later weight',decimal(now,7)))}<p>${change}</p>
    ${stats.biggest ? '<button type="button" class="choice" data-largest>Find the largest change here</button>' : ''}
    ${cells}
    ${target >= 0 && best ? moreNumbers(`All contributions to “${display(after,probe.target)}”`,
      `<p>Input × output weight = contribution. The sum is the score before it becomes a chance.</p>
      <ol class="arithmetic">${possible.map(t=>`<li>${decimal(t.input)} × ${decimal(t.weight)} = ${decimal(t.product)}</li>`).join('')}</ol>
      <p>Score · ${decimal(possible.reduce((s,t)=>s+t.product,0),6)}</p>`) : ''}`;
}
function allProbes(rounds) {
  const probes = [];
  for (const r of rounds) for (const p of r.recipe.probes) {
    if (!probes.some(q => q.text === p.text && q.target === p.target)) probes.push(p);
  }
  return probes;
}
export function inspector(book, state, back) {
  const {rounds,model} = book;
  // Without a way back this is the bar in a lesson. The lesson has its own title.
  const home = !back ? '' : `<div class="model-back"><a href="${e(back.href)}">← ${e(back.label)}</a><button type="button" data-go="help">Help me understand</button></div>`;
  if (!rounds.length && !back) return '<p>Your model hasn’t practised anything yet. When an exercise ends with lines to practise, train on them. The result appears here.</p>';
  if (!rounds.length) return `<article class="inside narrow">${home}<p class="kicker">Your tiny language model</p><h1 tabindex="-1">No training yet</h1>
    ${waitingForPractice(book)}
    <p class="sub">${e(book.note)}</p><a class="primary" href="#${book.sheet ? 'model' : 'library'}">${book.sheet ? 'Train on my examples' : 'Prepare my first examples'} →</a>
    ${book.sheet ? '<button type="button" data-erase>Clear my examples</button>' : ''}</article>`;
  const index = Math.min(state.end ?? rounds.length-1,rounds.length-1), round = rounds[index], after = round.after;
  const start = state.start >= 0 && state.start < index ? state.start : -1;
  const before = start < 0 ? round.before : rounds[start].after;
  const probes = allProbes(rounds.slice(0,index+1));
  if(state.pinned && !probes.some(p=>p.text===state.pinned.text && p.target===state.pinned.target)) probes.push(state.pinned);
  const focus = state.probe >= 0 && state.probe < probes.length ? state.probe : probes.indexOf(round.recipe.probes[0]);
  const original = state.pinned ?? probes[focus] ?? round.recipe.probes[0];
  const text = state.text?.trim() ?? original.text;
  const tokens = state.text!=null ? typedLine(book.model,text) : encode(text);
  const missing = tokens.slice(1-LONGEST).filter(w => !after.words.includes(w));
  const problem = !tokens.length ? 'Type at least one word.' : missing.length ? `This model has no entry for “${missing.map(w=>display(model,w)).join('”, “')}”. Use words from the list below.` : '';
  const target = after.words[state.target] ?? original.target;
  // The result above stays on the lesson's own line. A question of the reader
  // gets its answer under the button that asked it.
  const shown = {text:original.text, target}, probe = {text, tokens, target};
  const b = prediction(after,probe), a = prediction(before,probe);
  const choices = rounds.map((r,i)=>[i,roundName(r)]);
  // One result and one thing to try. Every other control waits in a closed
  // section, because a page full of menus says nothing about what happened.
  const lines = `${practiceLines(round.recipe,after)}`;
  const overview = `<section class="investigation"><h2>${start<0 ? `Results from the lesson “${e(lessonName(round))}”` : `Training ${start+1} and training ${index+1}`}</h2>
    <div class="model-answer" tabindex="-1">${compareView(before,after,shown,start<0?'Before training':`After training ${start+1}`,start<0?'After training':`After training ${index+1}`)}</div>
    ${round.recipe.cards.length>8 ? moreNumbers(`The ${round.recipe.cards.length} lines it practised`,lines) : `<h3>${round.recipe.cards.length===1?'The line it practised':'The lines it practised'}</h3>${lines}`}
    ${oneStep(round.recipe) ? '<p><button type="button" class="choice" data-python-step>Download this training step as Python</button></p><p class="sub">The file holds your model’s own numbers and word list. It runs with Python 3.</p>' : ''}</section>
    <section class="investigation"><h2>Try your own line</h2><form data-ask>
      <label>Start a sentence and your model adds the next word<input name="question" type="text" maxlength="160" autocomplete="off" value="${e(text)}" aria-describedby="probe-help"></label>
      <p class="sub" id="probe-help">Use words it knows. It reads up to ${LONGEST-1} pieces at a time. Asking leaves the weights alone.${Object.keys(after.labels).length?' Put a drink in quotes to make sure it counts as one drink, even if its name is also an ordinary word.':''}</p>
      <button class="primary" type="submit">Ask my model</button></form>
      <div class="asked" tabindex="-1" aria-live="polite">${state.text == null ? '' : problem ? `<p class="no">${e(problem)}</p>` :
        `<p class="measure-caption">Your model’s next word</p>${resultLine(round.before,after,probe)}${b.skipped ? `<p class="sub">It could read only the last ${LONGEST-1} pieces of your line.</p>` : ''}`}</div>
      ${moreNumbers('Words it knows',`<p class="sub">${after.words.map(w=>e(display(after,w))).join(' · ')}</p>`)}</section>`;
  const deeper = `<details class="investigation deeper"><summary>Compare lessons and look at the numbers</summary>
    ${howMany(before,after)}
    ${!problem && rounds.length>1 ? trajectory(rounds,probe,index) : ''}
    <div class="model-selects">
      ${select('end','After training',choices,index)}
      ${select('start','Compare with',[[-1,`Before training ${index+1}`], ...choices.slice(0,index)],start)}</div>
    <div class="model-selects">
      ${select('probe','Test the same line',probes.map((p,i)=>[i,`${p.text} → ${display(after,p.target)}`]),probes.findIndex(p=>p.text===original.text&&p.target===original.target))}
      ${select('target','Watch this ending',after.words.map((w,i)=>[i,display(after,w)]),after.words.indexOf(probe.target))}</div>
    <p class="sub">${start < 0 ? 'Both sides use the same word list, including any new entries added just before the training.' : 'When a word is missing in the earlier model, there is no prediction to compare.'}</p>
    ${moreNumbers('How was it trained?',`${rounds.slice(start<0?index:start+1,index+1).map(r=>`<h4>${e(roundName(r))}</h4>
      ${practiceLines(r.recipe,r.after)}${trainingNotes(r)}<p class="sub">${r.recipe.steps} training step${r.recipe.steps===1?'':'s'} · ${r.after.words.length} word entries · ${pretty(count(r.after))} weights</p>`).join('')}
      <p>Highlighted words were targets. Each drink name is one entry, even with spaces. A name and an ordinary word can share a spelling.</p>`)}
    ${b ? moreNumbers('Can it answer without the training file?',withoutFile(after,probe)) : ''}
    ${b ? `<section class="deeper-part">${connections(after,b,probe,state.pos)}</section>
      <section class="deeper-part">${numbersView(before,after,probe,a,b,state)}</section>` : ''}</details>`;
  const title = !back ? '' : `<p class="kicker">Trained ${model.round===1?'once':`${model.round} times`} · ${model.words.length} words</p>
    <h1 tabindex="-1">Inside your model</h1>
    <p>This is the model you train in the lessons. You don’t need this page to finish a lesson.</p>`;
  return `<article class="inside narrow">${home}${title}
    ${overview}
    ${deeper}
    <section class="model-storage"><h3>Your saved model</h3><p class="sub">${e(book.note)} Looking at an earlier training never replaces your current model. We chose the starting numbers for the lessons.</p>
      <div class="row"><button type="button" class="choice" data-rewind>Undo the last training</button><button type="button" data-erase>Start a new model</button></div>
      <p data-history-status role="status"></p></section></article>`;
}

export function mountInspector(root, book, back, say, reset, initial) {
  let state = { end: initial };
  function render(selector) {
    const title = d => d.querySelector('summary').textContent;
    const expanded = new Set([...root.querySelectorAll('details[open]')].map(title));
    root.innerHTML = inspector(book,state,back);
    if (!selector) return;
    for (const el of root.querySelectorAll('details')) if (expanded.has(title(el))) el.open = true;
    const target = root.querySelector(selector);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest'});
  }
  render();
  const controller = new AbortController(), options = {signal:controller.signal};
  root.addEventListener('change',({target})=>{
    if (!target.matches('[data-view]')) return;
    const key = target.dataset.view, value = Number(target.value);
    if(key === 'end') state = {end:value};
    else if (key === 'probe') state = { end:state.end, start:state.start, probe:value };
    else if (key === 'table') Object.assign(state,{ table:target.value, row:null, col:null });
    else if (key === 'target') Object.assign(state,{ target:value, row:null, col:null });
    else state[key] = value;
    render(`[data-view="${key}"]`);
  },options);
  root.addEventListener('submit',event=>{
    if (!event.target.matches('[data-ask]')) return;
    event.preventDefault();
    state.text = event.target.elements.question.value.trim();
    state.pos = null;
    render('.asked');
  },options);
  root.addEventListener('click',async event=>{
    const button = event.target.closest('button');
    if (!button || book.busy) return;
    if (button.hasAttribute('data-cut')) {
      state.pos = Number(button.dataset.cut);
      render(`[data-cut="${state.pos}"]`);
      say(root.querySelector('.token-links + p + .observations').textContent);
    } else if (button.hasAttribute('data-python-step')) {
      const round = book.rounds[state.end ?? book.rounds.length-1];
      if (oneStep(round.recipe)) download(round);
    } else if (button.hasAttribute('data-largest')) {
      const r = book.rounds[state.end ?? book.rounds.length-1];
      const earlier = state.start >= 0 ? book.rounds[state.start].after : r.before;
      const best = movements(earlier,r.after,state.table||'say').biggest;
      if(best) {state.row=best.row;state.col=best.col;render('[data-largest]');}
    } else if (button.dataset.compare != null) {
      state = {end:Number(button.dataset.compare),pinned:{text:button.dataset.line,target:button.dataset.word},
        text:button.closest('.rounds-chart') ? state.text : undefined};
      render('.model-answer');
      say(root.querySelector('.model-answer').innerText);
      root.querySelector('.investigation').scrollIntoView();
    } else if (button.hasAttribute('data-erase') || button.hasAttribute('data-rewind')) {
      const erase = button.hasAttribute('data-erase');
      if(!confirm(erase ? 'Clear the model, examples and everything it learned in this tab? Your lesson progress stays.' : 'Undo the most recent training and restore the previous weights?')) return;
      if (erase) book.clear();
      else {
        const status = root.querySelector('[data-history-status]');
        if (!await book.undo((n,t)=>{status.textContent=`Restoring earlier weights · ${Math.floor(n/t*100)}%`;})) return;
      }
      reset(erase);
      state = {};
      render();
      (root.querySelector('h1') ?? root.closest('details')?.querySelector('summary'))?.focus();
      say(erase?'Cleared model and training examples.':'The last training was undone.');
    }
  },options);
  return Object.assign(()=>controller.abort(),{ show(end) { state = { end }; render(); } });
}
