// Inspect any two checkpoints without changing the model being trained.
import { escape as e } from './html.js';
import { encode, prepare, recipes, LONGEST, widthOf } from './shared-model.js';
import { count } from './tiny.js';
import { roles, contributions, movements, valueAt, weightName, width, blocked, chance } from './model-evidence.js';
import { display, sheetLines, sheetRecipe, typedLine } from './model-path.js';
import { changedWeights, compareView, decimal, meter, moreNumbers, pair, pairs, pct, practiceLines, replyCards, trainingNotes } from './model-report.js';
import { prediction } from './model-history.js';
import { connectPicker, promptText, wordPicker } from './word-picker.js';
import { feedbackRecipe } from './personal.js';
import { pathsFor, wordMaps, practiceKind, targets, practiceView, gapView, sizePicker, reviewExamples, missedExamples } from './practice.js';
import { allActivities as course } from './outline.js';
import { trainingReplay, mountTraining } from './training-replay.js';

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
  return `<p class="weight-count">${pretty(changed)} of ${pretty(count(before))} weights changed.${added?` ${pretty(added)} new weights were added.`:''}</p>`;
}
// Keep the sample separate from the pages the reader sorts in lesson 1.
const sampleLines = [
  'The train leaves at noon.',
  'The train stops by the lake.',
  'The bus leaves at nine.',
  'The bus stops by the park.',
  'The last train leaves at six.'
];
function waitingForPractice(book) {
  if (!book.sheet) return '<p>Watch your model learn from five sample sentences or pick your own.</p>';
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
  const keys = Object.keys(roles).filter(key=>after.weights[key]);
  const table = keys.includes(state.table)?state.table:'say', stats = movements(before,after,table);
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
  const chooser = (token, n, axis) => select(axis,token ? 'Word' : axis === 'row' ? table === 'place' ? 'Position' : table==='down'?'Neuron':'Input number' : table==='up'?'Neuron':'Output number',
    list(n,i => token ? `${i+1} · ${display(after,after.words[i])}` : i+1),axis === 'row' ? row : col);
  const cells = table === 'say' && b ? (() => {
    const term = contributions(after,b,after.words[col])[row];
    const earlier = a && old != null ? contributions(before,a,after.words[col])[row] : null;
    return `<p>This weight multiplies one signal going to “${e(display(after,after.words[col]))}”. Its contribution to the word’s score was</p>
      ${pairs(pair('Earlier',earlier?decimal(earlier.product,6):'No entry',earlier ? `${decimal(earlier.input)} × ${decimal(old)}` : ''),
        pair('Later',decimal(term.product,6),`${decimal(term.input)} × ${decimal(now)}`))}
      <p class="sub">The model adds all ${widthOf(after)} contributions for that word, then compares it with every other word. A single weight can’t explain the whole prediction.</p>`;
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
    if (!probes.some(q => q.text === p.text && q.target === p.target && JSON.stringify(q.tokens)===JSON.stringify(p.tokens))) probes.push(p);
  }
  return probes;
}
// Only the stand-alone TLM page can bring back another lesson’s examples.
// Selecting a map uses the latest weights, never the older checkpoint.
function mapPicker(history, map) {
  const available=wordMaps(history);
  const current=history.at(-1).slug;
  if (!available.size || (available.size===1 && available.has(current))) return '';
  const fallback=available.has(current) ? '' : '<option value="">This lesson’s example</option>';
  return `<label class="word-maps">Test your latest model with<select data-word-map>${fallback}${[...available].map(([slug,{name}])=>
    `<option value="${slug}"${(map ?? current)===slug?' selected':''}>${name}</option>`).join('')}</select></label>`;
}
export function inspector(book, state, back, defer) {
  const {rounds,model} = book;
  // Without a way back this is the bar in a lesson. The lesson has its own title.
  const home = !back ? '' : `<div class="model-back"><a href="${e(back.href)}">← ${e(back.label)}</a><button type="button" data-go="help">Help me understand</button></div>`;
  if (!rounds.length && !back) return '<p>Your model hasn’t practised anything yet. When an exercise ends with lines to practise, train on them. The result appears here.</p>';
  if (!rounds.length) return `<article class="inside narrow">${home}<p class="kicker">Your tiny language model</p><h1 tabindex="-1">No training yet</h1>
    ${waitingForPractice(book)}
    <div class="row" data-first-actions>
      <button type="button" class="${book.sheet?'choice':'primary'}" data-train-sample>Train on sample data</button>
      <a class="${book.sheet?'primary':'choice'}" href="#${book.sheet ? 'model' : 'library'}">${book.sheet ? 'Train on my examples' : 'Prepare my first examples'} →</a>
    </div>
    <div data-sample-status></div>
    ${sizePicker(model)}
    <p class="sub">${e(book.note)}</p>
    ${book.sheet || book.invalid || book.invalidFile ? '<button type="button" data-erase>Clear saved model and examples</button>' : ''}</article>`;
  const index = Math.min(state.end ?? rounds.length-1,rounds.length-1), round = rounds[index], after = round.after;
  const start = state.start >= 0 && state.start < index ? state.start : -1;
  const before = start < 0 ? round.before : rounds[start].after;
  const probes = allProbes(rounds.slice(0,index+1));
  if(state.pinned && !probes.some(p=>p.text===state.pinned.text && p.target===state.pinned.target)) probes.push(state.pinned);
  const focus = state.probe >= 0 && state.probe < probes.length ? state.probe : probes.indexOf(round.recipe.probes[0]);
  const original = state.pinned ?? probes[focus] ?? round.recipe.probes[0];
  const text = state.text?.trim() ?? original.text;
  const slug=state.map ?? round.slug;
  const example = (state.map && wordMaps(rounds.slice(0,index+1)).get(slug)?.map.tokens) ?? original.tokens ?? encode(original.text);
  const tokens = state.tokens ?? (state.text!=null ? typedLine(book.model,text) : example);
  const missing = tokens.slice(1-LONGEST).filter(w => !after.words.includes(w));
  const problem = !tokens.length ? 'Choose at least one word.' : missing.length ? `This model has no entry for “${missing.map(w=>display(model,w)).join('”, “')}”. Choose another word.` : '';
  const target = after.words[state.target] ?? original.target;
  // The result above stays on the lesson's own line. A question of the reader
  // gets its answer under the button that asked it.
  const shown = {...original, target}, probe = {text, tokens, target};
  const b = prediction(after,probe), a = prediction(before,probe);
  const choices = rounds.map((r,i)=>[i,roundName(r)]);
  // One result and one thing to try. Every other control waits in a closed
  // section, because a page full of menus says nothing about what happened.
  const lines = `${practiceLines(round.recipe,after)}`;
  const history=rounds.slice(0,index+1);
  const mapped=!state.free && !problem && pathsFor(slug,after,tokens);
  const asked=state.text!=null || (!state.draft && (mapped || round.recipe.personal));
  const picker=wordPicker(after,state.draft ?? (problem ? example : tokens),example,replyCards(practiceKind(history,slug)).length>0);
  const mapAvailable=pathsFor(slug,after);
  const free=`<p class="sub">You can join any of the words it knows. It has seen very few sentences, so a new combination can give an odd answer. Asking leaves its weights alone. Only training changes them.</p>${picker}`;
  // The training itself, when this tab recorded it. A comparison that the reader chose below keeps the plain view.
  const chosen = start>=0 || state.pinned || state.probe>=0 || state.target!=null;
  const replay = !chosen && round.trace ? trainingReplay(round) : '';
  const compared = compareView(before,after,shown,round.recipe,start<0?'Before training':`After training ${start+1}`,start<0?'After training':`After training ${index+1}`);
  // The replay opens the whole file, so the list of practice lines would only repeat it.
  const overview = replay ? `<section class="investigation"><h2>How did your model learn?</h2>
    <div class="model-answer" tabindex="-1"><div data-replay="${round.after.round}">${replay}</div></div>
    ${moreNumbers(`Before and after all ${pretty(round.at??round.recipe.steps)} updates`,compared)}</section>` :
    `<section class="investigation"><h2>${start<0 ? `Results from the lesson “${e(lessonName(round))}”` : `Training ${start+1} and training ${index+1}`}</h2>
    <div class="model-answer" tabindex="-1">${compared}</div>
    ${round.recipe.cards.length>8 ? moreNumbers(`The ${round.recipe.cards.length} lines it practised`,lines) : `<h3>${round.recipe.cards.length===1?'The line it practised':'The lines it practised'}</h3>${lines}`}
    </section>`;
  const inspected = `${overview}
    ${index===rounds.length-1 ? reviewExamples(history) : ''}
    <section class="investigation try-line"><h2 tabindex="-1">Try your own line</h2>
      <p class="measure-caption">${index===rounds.length-1 ? 'Latest model' : 'Earlier model'} · after ${e(lessonName(round))}</p>
      ${back && index===rounds.length-1 ? mapPicker(history,state.map) : ''}
      ${mapped ? `<details class="other-words"><summary>Try other words</summary>${free}</details>` :
        `${mapAvailable?'<button type="button" class="choice" data-map>Try a sentence on the map</button>':''}${free}`}
      <div class="asked" tabindex="-1">${!asked ? '' : problem ? `<p class="no">${e(problem)}</p>` :
        `${practiceView(history,probe,state,index===rounds.length-1,!!back)}${b.skipped ? `<p class="sub">It could read only the last ${LONGEST-1} pieces of your line.</p>` : ''}`}</div>
      ${slug==='model'?gapView(after,state.gap):''}
    </section>`;
  // Comparing every saved set of weights can cost many forward passes.
  // Leave them alone while the reader is trying sentences on the map.
  const numbers = () => `${howMany(before,after)}
    ${!problem && rounds.length>1 ? trajectory(rounds,probe,index) : ''}
    <div class="model-selects">
      ${select('probe','Test the same line',probes.map((p,i)=>[i,`${p.text} → ${display(after,p.target)}`]),probes.findIndex(p=>p.text===original.text&&p.target===original.target))}
      ${select('target','Watch this ending',after.words.map((w,i)=>[i,display(after,w)]),after.words.indexOf(probe.target))}</div>
    <p class="sub">${start < 0 ? 'Both sides use the same word list, including any new entries added just before the training.' : 'When a word is missing in the earlier model, there is no prediction to compare.'}</p>
    ${moreNumbers('How was it trained?',`${rounds.slice(start<0?index:start+1,index+1).map(r=>`<h4>${e(roundName(r))}</h4>
      ${practiceLines(r.recipe,r.after)}${trainingNotes(r)}<p class="sub">${r.at??r.recipe.steps} training step${(r.at??r.recipe.steps)===1?'':'s'} · ${r.after.words.length} word entries · ${pretty(count(r.after))} weights</p>`).join('')}
      <p>Highlighted words were targets. Each drink name is one entry, even with spaces. A name and an ordinary word can share a spelling.</p>`)}
    ${b ? moreNumbers('Can it answer without the training file?',withoutFile(after,probe)) : ''}
    ${b ? `<section class="deeper-part">${connections(after,b,probe,state.pos)}</section>
      <section class="deeper-part">${numbersView(before,after,probe,a,b,state)}</section>` : ''}`;
  const deeper = `<details class="investigation deeper"><summary>Compare lessons and look at the numbers</summary>
    <div class="model-selects">
      ${select('end','After training',choices,index)}
      ${select('start','Compare with',[[-1,`Before training ${index+1}`], ...choices.slice(0,index)],start)}</div>
    <div data-numbers>${defer ? defer(numbers) : numbers()}</div></details>`;
  const title = !back ? '' : `<p class="kicker">Trained ${model.round===1?'once':`${model.round} times`} · ${model.words.length} words · ${pretty(count(model))} weights</p>
    <h1 tabindex="-1">Inside your model</h1>`;
  const fresh=widthOf(model)===16 ? `<aside class="changed-example">You’re using an earlier, smaller model. <a href="#${back?'tlm':round.slug+'-try'}" target="_blank" rel="noopener">Try the larger model in a new tab</a> and keep this one here.</aside>` : '';
  return `<article class="inside narrow">${home}${title}
    ${fresh}${inspected}
    ${deeper}
    <section class="model-storage"><h3>Your saved model</h3><p class="sub">${e(book.note)} To try a different size and keep this model, <a href="#tlm" target="_blank" rel="noopener">open a fresh tab</a>. Looking at an earlier training never replaces your current model. We chose the starting numbers for the lessons.</p>
      <div class="row"><button type="button" class="choice" data-rewind>Undo the last training</button><button type="button" data-erase>Start a new model</button></div>
      <p data-history-status role="status"></p></section></article>`;
}

export function mountInspector(root, book, back, say, reset, initial) {
  let state = { end: initial }, pendingNumbers, replay;
  const active=()=>book.rounds[state.end ?? book.rounds.length-1];
  const visibleLine=()=>state.tokens ?? state.pinned?.tokens ?? (root.querySelector('[data-ask]')?.dataset.example.split(' ').map(i=>active().after.words[i])??[]);
  function render(selector,position) {
    const title = d => d.classList.contains('train-size') ? 'train-size' : d.querySelector('summary').textContent;
    const expanded = new Set([...root.querySelectorAll('details[open]')].map(title));
    pendingNumbers=undefined;
    const expandedMath=!!selector && root.querySelector('.deeper')?.open;
    root.innerHTML = inspector(book,state,back,expandedMath?undefined:build=>{pendingNumbers=build;return '';});
    // Asking a question redraws everything else. The replay keeps its place.
    const slot=root.querySelector('[data-replay]'), round=slot && active();
    if (round && replay?.round===round) slot.replaceWith(replay.node);
    else {
      replay?.stop?.();
      replay=round ? {round,node:slot,stop:mountTraining(slot,round)} : undefined;
    }
    const form=root.querySelector('[data-ask]');
    if (form) {
      const current=active().after;
      connectPicker(form,current,state.draft ?? state.tokens,(words,asked)=>{
        state.free=true;
        state.earlier=undefined;
        state.ending=undefined;
        state.draft=words;
        state.tokens=asked ? words : undefined;
        state.text=asked ? promptText(current,words) : undefined;
        state.pos=null;
        if (asked) {
          render('.practice-guess');
          say(root.querySelector('.practice-guess')?.innerText ?? 'Choose a word.');
        }
        else root.querySelector('.asked').replaceChildren();
      });
    }
    if (!selector) return;
    for (const el of root.querySelectorAll('details')) if (expanded.has(title(el))) el.open = true;
    const target = root.querySelector(selector);
    target?.focus({preventScroll:true});
    if (target && position!=null) scrollBy(0,target.getBoundingClientRect().top-position);
    else target?.scrollIntoView({block:'nearest'});
  }
  render();
  const controller = new AbortController(), options = {signal:controller.signal};
  root.addEventListener('toggle',({target})=>{
    if(!pendingNumbers || !target.matches('.deeper') || !target.open) return;
    const build=pendingNumbers;
    pendingNumbers=undefined;
    target.querySelector('[data-numbers]').innerHTML=build();
  },{...options,capture:true});
  root.addEventListener('change',({target})=>{
    if(book.busy) return;
    if(target.matches('[data-model-width]')) {
      if(book.chooseWidth(Number(target.value))) render('[data-model-width]');
      return;
    }
    if(target.matches('[data-word-map]')) {
      const slug=target.value;
      const map=wordMaps(book.rounds).get(slug)?.map;
      if (!back || active()!==book.last() || (slug && !map)) return;
      const anchor=target.getBoundingClientRect().top;
      state=map?{map:slug,tokens:map.tokens,text:promptText(active().after,map.tokens)}:{};
      const extra=root.querySelector('.other-words');
      if(extra) extra.open=false;
      render('[data-word-map]',anchor);
      say(root.querySelector('.practice-guess')?.innerText ?? 'Choose words and ask your model.');
      return;
    }
    if(target.matches('[data-ending]')) {state.ending=Number(target.value);return;}
    if(target.matches('[data-gap-ending]')) {
      state.gap=active().after.words[Number(target.value)];
      render('[data-gap-ending]',target.getBoundingClientRect().top);
      say(root.querySelector('.gap-line').innerText);
      return;
    }
    if (!target.matches('[data-view]')) return;
    const key = target.dataset.view, value = Number(target.value);
    if(key === 'end') state = {end:value};
    else if (key === 'probe') state = { end:state.end, start:state.start, probe:value };
    else if (key === 'table') Object.assign(state,{ table:target.value, row:null, col:null });
    else if (key === 'target') Object.assign(state,{ target:value, row:null, col:null });
    else state[key] = value;
    render(`[data-view="${key}"]`);
  },options);
  async function trainSample(button) {
    if (!back || book.rounds.length) return;
    const status=root.querySelector('[data-sample-status]');
    const locked=root.querySelectorAll('[data-first-actions],.train-size,[data-erase]');
    for (const el of locked) el.inert=true;
    status.innerHTML=working('Training on five sample sentences…');
    status.querySelector('button').focus();
    try {
      const round=await book.train('sample','Sample sentences',recipes.file(sampleLines),showProgress(status));
      if (controller.signal.aborted || !status.isConnected) return;
      if (!round) {
        status.textContent='Training cancelled.';
        say(status.textContent);
        return;
      }
      state={};
      render('[data-tl=play]');
      root.querySelector('.investigation').scrollIntoView();
      const play=root.querySelector('[data-tl=play]');
      if (play.getBoundingClientRect().bottom>innerHeight) {
        root.querySelector('.tl-tabs').scrollIntoView();
        play.scrollIntoView({block:'nearest'});
      }
      say('Training complete. Play an update to see how your model learned.');
    } catch (error) {
      status.textContent='Couldn’t finish training. '+error.message;
      say(status.textContent);
    } finally {
      if (status.isConnected) {
        for (const el of locked) el.inert=false;
        button.focus();
      }
    }
  }
  async function correct(button,undo) {
    const current=active();
    if (current!==book.last() || (undo && !current.recipe.personal)) return;
    const tokens=visibleLine(), mapped=!!root.querySelector('.star-network');
    const chosen=Number(root.querySelector('[data-ending]').value);
    const answer=targets(book.rounds,mapped,state.earlier,state.map)[chosen];
    const anchor=root.querySelector('[data-train-again]').getBoundingClientRect().top;
    const started=performance.now();
    const status=root.querySelector('[data-training-status]');
    const question=root.querySelector('.try-line');
    const locked=question.querySelectorAll('form,.teach-choices,.sentence-sky,.gap-trial,[data-map],[data-word-map]');
    for (const el of locked) el.inert=true;
    status.innerHTML=working(undo?'Restoring your model…':'Learning from your example…');
    status.querySelector('button').focus({preventScroll:true});
    try {
      const prior=state;
      const progress=showProgress(status);
      const changed=undo ? await book.undo(progress) :
        await book.train(prior.map ?? current.slug,'Your example',feedbackRecipe(current.after,tokens,answer),progress);
      if(controller.signal.aborted || !status.isConnected) return;
      if (!changed) {
        status.textContent='Cancelled. Your weights are unchanged.';
        return;
      }
      const elapsed=Math.round(performance.now()-started);
      reset(false);
      state={end:book.rounds.length-1,draft:tokens,tokens,text:promptText(book.model,tokens),free:prior.free,
        map:prior.map ?? (back && undo && pathsFor(current.slug,book.model,tokens) ? current.slug : undefined),
        gap:prior.gap,elapsed:undo?undefined:elapsed,ending:undo?undefined:0};
      render('[data-train-again]',anchor);
      const result=root.querySelector('.teach-result') ?? root.querySelector('.practice-guess');
      say((undo?'Training undone. ':'')+result.innerText);
    } catch (error) {
      status.textContent='Couldn’t finish training. '+error.message;
    } finally {
      if (status.isConnected) {
        for(const el of locked) el.inert=false;
        button.focus({preventScroll:true});
      }
    }
  }
  root.addEventListener('click',async event=>{
    const button = event.target.closest('button');
    if (!button || book.busy) return;
    if (button.hasAttribute('data-train-sample')) {
      await trainSample(button);
    } else if (button.matches('[data-train-again],[data-undo-example]')) {
      await correct(button,button.hasAttribute('data-undo-example'));
    } else if (button.matches('[data-latest]') && back) {
      const tokens=visibleLine(), slug=active().slug;
      const map=wordMaps(book.rounds).has(slug)?slug:undefined;
      state={tokens,draft:tokens,text:promptText(book.model,tokens),map,free:state.free};
      render('.practice-guess');
      say(root.querySelector('.practice-guess').innerText);
    } else if (button.matches('[data-review-line]')) {
      const row=missedExamples(book.rounds).find(x=>x.i===Number(button.dataset.reviewLine));
      if(!row || active()!==book.last()) return;
      const {tokens,expected}=row;
      const slug=book.rounds[row.i].slug;
      const map=back && pathsFor(slug,book.model,tokens) ? slug : undefined;
      state={end:book.rounds.length-1,draft:tokens,tokens,text:promptText(book.model,tokens),earlier:expected,ending:0,map};
      render('[data-ending]');
      root.querySelector('.practice-guess')?.scrollIntoView({block:'center'});
      say('Check the ending, then train again if you want to teach it this line.');
    } else if (button.matches('[data-map],[data-twinkle]')) {
      const {after}=active(), slug=state.map ?? active().slug;
      const which=button.dataset.twinkle;
      const map=which ? pathsFor(slug,after,visibleLine()) : wordMaps(book.rounds).get(slug)?.map ?? pathsFor(slug,after);
      if(!map) return;
      const [group,i]=which?.split('-') ?? [];
      const tokens=which ? map.controls[group][i].tokens : map.tokens;
      Object.assign(state,{draft:tokens,tokens,text:promptText(after,tokens),free:false,pos:null,ending:undefined,earlier:undefined});
      render(which ? `[data-twinkle="${which}"]` : '.practice-guess',which ? button.getBoundingClientRect().top : undefined);
      say(root.querySelector('.practice-guess').innerText);
    } else if (button.hasAttribute('data-cut')) {
      state.pos = Number(button.dataset.cut);
      render(`[data-cut="${state.pos}"]`);
      say(root.querySelector('.token-links + p + .observations').textContent);
    } else if (button.hasAttribute('data-largest')) {
      const r = book.rounds[state.end ?? book.rounds.length-1];
      const earlier = state.start >= 0 ? book.rounds[state.start].after : r.before;
      const best = movements(earlier,r.after,state.table||'say').biggest;
      if(best) {state.row=best.row;state.col=best.col;render('[data-largest]');}
    } else if (button.dataset.compare != null) {
      const tokens = button.closest('.rounds-chart') ? state.tokens : undefined;
      state = {end:Number(button.dataset.compare),pinned:{text:button.dataset.line,target:button.dataset.word,tokens},
        tokens,text:tokens ? state.text : undefined};
      render('.model-answer');
      say(root.querySelector('.model-answer').innerText);
      root.querySelector('.investigation').scrollIntoView();
    } else if (button.hasAttribute('data-erase') || button.hasAttribute('data-rewind')) {
      const erase = button.hasAttribute('data-erase');
      if(!confirm(erase ? 'Clear the model, examples and everything it learned in this tab? Your lesson progress stays.' : 'Undo the most recent training and restore the previous weights?')) return;
      let cleared;
      if (erase) cleared=await book.clear();
      else {
        const status = root.querySelector('[data-history-status]');
        if (!await book.undo((n,t)=>{status.textContent=`Restoring earlier weights · ${Math.floor(n/t*100)}%`;})) return;
      }
      reset(erase);
      state = {};
      render();
      (root.querySelector('h1') ?? root.closest('details')?.querySelector('summary'))?.focus();
      if(!erase) say('The last training was undone.');
      else if(cleared?.ok) say('Cleared model and training examples.');
      else if(cleared?.uncertain) say(`${cleared.storageOK?'The model and examples were cleared from this tab.':'This view was reset, but browser storage could not confirm that the saved tab data was cleared.'} An unreadable saved record may still refer to stored numbers. ${cleared.retrySaved?'Known numbers will be retried on your next visit.':'Known numbers could not be queued for retry and are removed after they are older than seven days when storage is available.'} Unidentified records are removed after they are older than seven days when storage is available.`);
      else if(cleared?.deleted) say('The stored numbers were deleted, but the browser could not confirm that all tab data was cleared. Reloading may restore some examples.');
      else if(cleared?.retrySaved) say(`${cleared.storageOK?'The model and examples were cleared from this tab.':'This view was reset, but browser storage could not confirm that saved tab data was cleared.'} This page will retry deleting stored numbers on your next visit.${cleared.storageOK?'':' Reloading may restore some examples.'}`);
      else say(`${cleared?.storageOK?'The model and examples were cleared from this tab.':'This view was reset, but browser storage could not confirm that saved tab data was cleared.'} Some stored numbers could not be deleted or queued for retry. They are removed after they are older than seven days when storage is available.${cleared?.storageOK?'':' Reloading may restore some examples.'}`);
    }
  },options);
  return Object.assign(()=>{controller.abort();replay?.stop?.();},{ show(end) { state = { end }; render(); } });
}
