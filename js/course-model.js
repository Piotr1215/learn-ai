// The short version (#slug-short) and the lessons share a model. Each task gets a
// question, an action, a visible result and the question that result leaves.
import { escape as e } from './html.js';
import { keyboard } from './data.js';
import { course } from './course.js';
import { recording } from './data-files.js';
import { ask, prepare } from './shared-model.js';
import { questions, openProblem, stepFor, needs, defaultSheet, sheetLines, sheetRecipe, display, ad } from './model-path.js';
import { sample, trainingReport, practiceLines, moreNumbers, bankResult, readingReport, gradientReport, stepPreview, pair, pairs, pct } from './model-report.js';
import { codeSection, connectCell, leaveCell, withWeights } from './notebook.js';
import { pythonCell, pythonStep } from './model-python.js';
import { inTab } from './model-history.js';

const stages = {
  library: 'Prepare examples to teach a tiny language model which drink to suggest.',
  model: 'See how practice changes one guess.',
  next: 'See what the model can do when some of the words change.',
  pieces: 'Work out how to read new words without storing every possible spelling.',
  rules: 'Check whether our examples cover every sentence you might ask about.',
  history: 'Find the information a last-word rule loses.',
  route: 'Get answers to questions by changing what the model practises.',
  neuron: 'See how a single learned number contributes to a prediction.',
  layer: 'Find out what our model can do by combining clues.',
  loss: 'Measure progress that a right-or-wrong score misses.',
  descent: 'Find a change that gives the intended word a better chance.',
  backpropagation: 'Find out how the model can learn from a mistake without trying thousands of separate changes.',
  stride: 'Improve one prediction without wrecking an earlier one.',
  exam: 'Check whether the model can apply what it learned to a new line.',
  counting: 'See what a last-word count loses when the meaning depends on an earlier word.',
  rows: 'Check whether two words have a similar effect on a prediction.',
  attention: 'Test whether a clue really affects the result.',
  heads: 'See why different parts of a model need to follow different clues.',
  layers: 'Find out whether later calculations can change an early answer.',
  chances: 'Make the answer more predictable without changing the model.',
  bert: 'Find a way to use information on both sides of a gap.',
  reading: 'Turn text into training examples without writing answers by hand.',
  scale: 'Decide whether more varied examples help on a new sentence.',
  base: 'Change one reply without permanently changing the model.',
  replies: 'Teach a lasting habit through examples of good answers.',
  preference: 'Use a choice between answers to guide what the model practises.',
  practice: 'See which mistakes a model can get away with under each rule.',
  lora: 'Try a change that can be removed without teaching the model all over again.',
  sure: 'Distinguish a likely word from a fact supported by evidence.',
  memory: 'Find out which information the model actually gets to use.',
  uneven: 'Check whether the model has access to the spelling inside a word.',
  tools: 'Get an exact result for a job the model can get wrong.',
  attacks: 'Make sure text in a message cannot give a tool extra permissions.',
  whole: 'Follow one answer all the way through the model you built.'
};
export function modelBar(book, mode = '', round) {
  const n = book.model.round;
  const status = round && round!==n ? `Viewing round ${round} of ${n}` : n ? `Round ${n}` : book.sheet ? 'Examples ready' : 'Untrained';
  return `<div class="model-bar"><a href="#tlm" data-inside="${round ?? ''}"><span>Your model · ${status}</span> <b>Look inside →</b></a>
      ${mode ? `<span class="model-mode">${e(mode)}</span>` : ''}<button type="button" data-go="help">Help me understand</button></div>`;
}
const extras = l => `<nav class="learn-more" aria-label="More on this idea"><a href="#${l.slug}">Full lesson</a>
  <a href="#${l.slug}-read">Read the explanation</a><a href="#facts-${l.slug}">Facts and sources</a></nav>`;
const intro = (book, l, mode, round) => `<div class="lesson-count"><p class="kicker">Lesson ${l.number} of ${course.length} · ${e(l.name)}</p></div>
  <h1 tabindex="-1">${e(questions[l.slug])}</h1>${modelBar(book,mode,round)}`;
const press = (what, text, style = 'primary') => `<button type="button" class="${style}" data-guide="${what}">${e(text)}</button>`;

function fileForm(sheet) {
  return `<fieldset class="training-source"><legend>Your examples</legend>
    ${sheet.names.map((name,i)=>`<label class="file-line"><span>${e(keyboard.examples[i])}</span>
      <input type="text" name="drink${i}" maxlength="24" autocomplete="off" aria-label="${i ? 'Drink on a cold day' : 'Morning drink'}" aria-describedby="file-help" value="${e(name)}"></label>`).join('')}
    <p class="sub" id="file-help">Keep our drinks or type two different ones. Each name counts as one word.</p></fieldset>
    <fieldset class="training-source"><legend>Other lines in the file</legend>
      <label class="file-option"><input name="repeat" type="checkbox"${sheet.repeat ? ' checked' : ''}><span><span>${e(keyboard.examples[0])} <span data-repeat>${e(sheet.names[0])}</span></span><small>Extra copy · More practice for the first drink</small></span></label>
      <label class="file-option"><input name="advert" type="checkbox"${sheet.advert ? ' checked' : ''}><span><span>${e(ad)}</span><small>Advert · Unrelated words to learn</small></span></label>
    </fieldset><p class="file-total" role="status">${fileSummary(sheet)}</p>`;
}
const fileSummary = sheet => `${sheetLines(sheet).length} of 4 lines to save${sheet.repeat || sheet.advert ? '' : ' · One example per drink'}`;
function choices(guide, selected) {
  if (!guide.options?.length) return '';
  return `<div class="row prompt-options" role="group" aria-label="Choose an example">${guide.options.map((x,i) =>
    `<button type="button" data-option="${e(x.id)}" class="choice" aria-pressed="${selected != null ? selected===x.id : i===0}">${e(x.label)}</button>`).join('')}</div>`;
}
function preview(book, slug, g, phase, sheet) {
  if (slug === 'library') return fileForm(sheet);
  const m = g.recipe ? prepare(book.model,g.recipe) : book.model;
  const options = choices(g,phase.choice ?? g.selectedOption);
  const source = slug === 'tools' ? '<p class="kicker">Recorded answer · Qwen3 0.6B</p>' : '';
  const line = slug === 'next' ? '' : source + sample(g.example);
  if (slug === 'backpropagation' && phase.trace) return gradientReport(g.preview,g.probe,true);
  if (slug === 'stride') return options + stepPreview(g);
  if (slug === 'model') {
    const probe = g.recipe.probes[0], guess = ask(m, probe.text);
    const example = phase.phase === 'extra' ? `${options}${line}` : `<ol class="practice-list">${sheetLines(sheet).map(x=>`<li>${e(x)}</li>`).join('')}</ol>`;
    return `${example}<p class="kicker">${m.round ? 'Current guess' : 'First guess · No practice yet'}</p>
      ${sample(probe.text,display(m,guess.word))}<p class="sub">${m.round ? `Training continues from round ${m.round}.` :
      'A model is a set of numbers and a way to use them. We chose the starting numbers for this example. So far, none have learned from your file.'}</p>`;
  }
  const lines = g.recipe && !g.recipe.method ? moreNumbers(g.recipe.cards.length===1 ? 'See the practice line' : `See all ${g.recipe.cards.length} practice lines`,practiceLines(g.recipe,m)) : '';
  return `${options}${line}${lines}`;
}
function onward(l, phase, round) {
  const next = course[l.number];
  if (l.slug==='model' && phase!=='extra') {
    const m=round.after;
    const answers=round.recipe.probes.slice(0,2).map(p=>{
      const a=ask(m,p.text);
      return `<p>${e(p.text)} <b>${e(display(m,a.word))}</b> · ${pct(a.share)}${a.word===p.target?'':` (example said “${e(display(m,p.target))}”)`}</p>`;
    }).join('');
    return `<div class="next-question"><p class="kicker">What your model suggests now</p>${answers}
      <h3>Which drink should it suggest when both clues fit?</h3>${sample(keyboard.line,'…')}
      ${press('extra','Give it one more example →')}</div>`;
  }
  return next ? `<div class="next-question"><p class="sub">${e(openProblem[l.slug])}</p><h3>${e(questions[next.slug])}</h3>
      <a class="primary" data-next href="#${next.slug}-short">Lesson ${next.number} · ${e(next.name)} →</a></div>` :
      '<div class="next-question"><h3>Can you use these ideas in a new situation?</h3><a class="primary" data-next href="#whole-quiz">Take the final quiz →</a></div>';
}

function resultView(l, state, book, details) {
  const {slug} = l, { g, round, context } = state.result;
  let proof;
  if (round) {
    const mode = ['counting','rows','attention'].includes(slug);
    const gradient = slug === 'backpropagation' ? gradientReport(round.before,g.probe,true,round.after,round.recipe.rate) : '';
    proof = trainingReport(book.rounds, round, { second: ['exam','scale','lora'].includes(slug), kept: !mode }) + gradient +
      (mode ? bankResult(slug, round.after,g.probe) : '');
    if (slug === 'lora') proof += `<div class="addon-demo">${press('lift',state.lifted?'Put the add-on back':'Lift off the add-on','choice')}${state.lifted ?
      pairs(...round.recipe.probes.map((p,i)=>pair(`Original · message ${i+1}`,display(round.before,ask(round.before,p.text).word)))):''}</div>`;
  } else proof = readingReport(slug,{...context, draw:state.draw ?? 0});
  return `<section class="guide-task guide-result">
    <h2 tabindex="-1" data-answer>${round?'What changed in your model':'What happened'}</h2>
    <div class="guide-proof">${proof}</div><div class="guide-why"><h3>Why it matters</h3><p>${e(g.why)}</p>
      ${onward(l,state.phase,round)}
      <div class="row">${press('retry',slug==='library'?'Edit my file':round?`Train again on top of round ${book.model.round}`:'Try again','text-button')}
      ${round && round===book.last() && g.options ? press('undo','Undo this round and try another choice','text-button'):''}
      ${round ? `<a href="#tlm" data-inside="${round.after.round}">Look inside this round →</a>` : ''}</div></div>
      ${details}</section>`;
}

export const working = name => `<div class="learning-progress"><label>${e(name)}<progress max="100" value="0"></progress></label>
  <button type="button" data-guide="cancel">Cancel training</button><span class="sub" role="status">Earlier rounds stay safe.</span></div>`;
export function showProgress(root) {
  const progress = root.querySelector('progress');
  return (n,t)=>{ if (progress?.isConnected) progress.value = 100*n/t; };
}

const mainMode = (slug, g, result) => {
  if (slug === 'library') return 'Preparing data · No training';
  if (g.recorded) return 'Recording · Weights unchanged';
  if (slug==='stride' && !result) return 'Preview · Weights unchanged';
  if (g.recipe) return result ? 'Training finished' : 'Ready to train';
  if (['tools','attacks'].includes(slug)) return 'App action · Weights unchanged';
  return 'Testing · Weights unchanged';
};
const saveFile = (name, code) => {
  const url = URL.createObjectURL(new Blob([code], {type:'text/plain;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
};

// A small visit record is kept independently from the weights. Going back
// to the result or reloading never repeats a training step.
export class Guide {
  constructor(book) {
    this.book = book;
    this.views = new Map();
    this.selected = book.last()?.visit?.selected;
  }
  reset() { this.views.clear(); this.selected = null; }
  async mount(root, lesson, complete, say, focus) {
    const {book} = this, {slug} = lesson;
    const controller = new AbortController(), {signal} = controller;
    this.stop = ()=>controller.abort();
    let state = this.views.get(slug);
    if (state?.result && !state.result.round && state.result.context.model!==book.model && slug!=='library') state=null;
    const restored = !state && book.last()?.slug===slug && book.last()?.visit?.guided;
    state ??= {};
    this.views.set(slug,state);
    let sheet = book.sheet ?? defaultSheet();
    if (slug === 'library') sheet = state.draft ?? book.sheet ?? { ...sheet, repeat:true, advert:true };
    const data = Object.fromEntries(await Promise.all((needs[slug] ?? []).map(async name=>[name,await recording(name)])));
    if (signal.aborted) return;
    // Reopen the last committed result without running any training a second time.
    // Only the choice is stored. The evidence comes from the actual checkpoints.
    if (restored) {
      const from = round => {
        const ctx = {model:round.before,sheet,data,...round.visit};
        const g = {...stepFor(slug,ctx), recipe:round.recipe};
        return {round,g,context:{...ctx,guide:g}};
      };
      const current = book.last(), setup=current.visit;
      if (slug!=='model'||JSON.stringify(setup.sheet)===JSON.stringify(sheet)) {
        Object.assign(state,{choice:setup.choice,phase:setup.phase,result:from(current)});
        if (state.phase==='extra') {
          const first = book.rounds.findLast(r=>r.recipe.id==='drinks' && r.visit?.guided);
          if (first) state.first=from(first);
        }
      }
    }
    let active, livePython;
    const render = (where) => {
      leaveCell();
      const model = book.model;
      const ctx = { model, sheet, data, selected:this.selected, phase:state.phase, choice:state.choice };
      const g = state.result?.g ?? stepFor(slug,ctx);
      active = { ...ctx, guide:g };
      const position = state.result?.round?.after.round;
      const tracing = slug==='backpropagation' && !state.result;
      const mode = tracing ? 'Finding directions · Weights unchanged' : mainMode(slug, g, state.result);
      const nextAction = tracing && !state.trace ? press('trace','Trace the error backwards') :
        g.previewOnly ? press('smaller','Compare with a small step') : press('go',g.action);
      const move = tracing && state.trace ? 'Check whether working backwards gave the same direction as testing one weight. Then apply the correction and see how the guess changes.' :
        slug==='library' && !sheet.repeat && !sheet.advert ? 'Check the two lines and save the file. To experiment, you can also keep an extra line.' : g.lead;
      const note = book.note !== inTab || slug === 'library' || slug === 'model' ? `<p class="sub storage">${e(book.note)}</p>` : '';
      const goal = slug==='model' && state.phase==='extra' ? 'Teach your model what to suggest on a cold morning.' : stages[slug];
      const lessonTitle = `<p class="goal-label">Your goal</p><p class="guide-goal">${e(goal)}</p>`;
      const untrained = g.provided || (!book.model.learned.some(r=>r.id==='drinks') && ['rules','history','next','neuron','layer','pieces','chances','sure','memory','whole'].includes(slug));
      const fallback = !book.sheet && slug === 'model' ? 'Here are two examples you can use. Change the drinks in lesson 1.' :
        untrained ? 'Your model hasn’t practised these lines yet. You can train it here or explore its guesses before practice.' : '';
      const starter = untrained ? `<details class="model-detail" open><summary>Example lines</summary>
        <ol class="practice-list">${sheetLines(sheet).map(x=>`<li>${e(x)}</li>`).join('')}</ol>
        ${press('prime','Train on these examples first','choice')}</details>` : '';
      const firstRound = state.prime ? moreNumbers('See the first training result',trainingReport(book.rounds,state.prime)) : '';
      const exercise = state.result ? resultView(lesson,state,book,note) :
        `<section class="guide-task"><div class="guide-instructions">${lessonTitle}<p class="goal-label">What to do</p><p class="guide-move" tabindex="-1">${e(move)}</p>
          ${fallback?`<p class="sub">${e(fallback)}</p>`:''}${starter}${firstRound}</div>
          <div class="guide-example">${preview(book,slug,g,state,sheet)}
           <p data-problem role="alert"></p>
           <div class="do-step">${nextAction}${state.phase && state.first ? press('previous','Back to the first result','text-button') : ''}</div></div>
          ${note}</section>`;
      livePython = null;
      let notebook = lesson, ownFile = '';
      if (['descent','backpropagation','stride'].includes(slug)) {
        const before = state.result?.round?.before ?? g.preview;
        const rate = g.recipe?.rate ?? 0.01;
        if (before && g.probe) {
          const code = pythonCell(before,g.probe,rate);
          notebook = withWeights(lesson,code,rate);
          livePython = ()=>pythonStep(before,g.probe,rate);
          ownFile = `<p class="own-python">${code?'':'The full model is too large for this browser cell. The cell below uses a smaller example. '}${press('python','Download my exact step as Python','text-button')}</p>`;
        }
      }
      root.innerHTML = `<article class="guided narrow" data-lesson="${slug}">${intro(book,lesson,mode,position)}
        ${exercise}${extras(lesson)}${ownFile}${codeSection(notebook,false)}</article>`;
      connectCell(root,[notebook]);
      const at = where && (root.querySelector(where) ?? root.querySelector('[data-inside]'));
      if (at) { at.focus({preventScroll:true}); at.scrollIntoView({block:'nearest'}); }
      if (where==='[data-answer]' || where==='.guide-goal') root.querySelector('.guide-task').scrollIntoView({block:'start'});
    };
    const readSetup = () => {
      const field = name=>root.querySelector(`[name="${name}"]`);
      const names = [field('drink0').value,field('drink1').value];
      root.querySelector('[data-repeat]').textContent = names[0];
      state.draft = { names, repeat:field('repeat').checked, advert:field('advert').checked };
      root.querySelector('.file-total').textContent = fileSummary(state.draft);
      const problem = names.some(n => !n.trim()) ? 'Fill in both examples or use coffee and tea.' :
        names[0].trim().toLowerCase()===names[1].trim().toLowerCase() ? 'Choose two different drinks so you can tell the clues apart.' : '';
      root.querySelector('[data-problem]').textContent = problem;
      return !problem;
    };
    root.addEventListener('input',event=>{
      if (slug==='library' && event.target.closest('.training-source')) readSetup();
    },{signal});
    root.addEventListener('click',async event=>{
      const button = event.target.closest('button');
      if (!button) return;
      const {guide:go,option} = button.dataset;
      if (go==='cancel') { book.cancel(); render('[data-guide=go]'); return; }
      if (book.busy) return;
      if (option!=null) {
        state.choice = option;
        render(`[data-option="${option}"]`);
      } else if (go==='python' && livePython) saveFile('my-model-step.py',livePython());
      else if (go==='extra') {
        state.first = state.result; state.phase='extra'; state.result=null; state.choice=null;
        render('[data-option]'); root.querySelector('.guide-task').scrollIntoView();
      } else if(go==='smaller') {
        state.choice='medium';
        render('[data-option=medium]');
        root.querySelector('.guide-example').scrollIntoView();
      } else if(go==='prime') {
        const box=button.parentElement;
        box.innerHTML=working('Training on the examples…');
        box.querySelector('button').focus({preventScroll:true});
        const round=await book.train('model','Drink examples',sheetRecipe(sheet,book.model),showProgress(box));
        if (!round || signal.aborted) return;
        book.keepExamples(sheet);
        this.reset();
        this.views.set(slug,state);
        state.prime=round;
        state.trace=false;
        render('.guide-move');
        root.querySelector('.guide-task').scrollIntoView();
        say('Training finished. Your examples are ready to test.');
      } else if(go==='trace') {
        state.trace=true;
        this.selected=active.guide.probe.target;
        render('.guide-move');
        root.querySelector('.guide-task').scrollIntoView();
        say(root.querySelector('.backtrace').innerText);
      } else if(go==='previous') {
        state.phase = ''; state.result=state.first; state.choice=null;
        render('[data-answer]');
      } else if(go==='undo' || go==='retry') {
        if(go==='undo') {
          if(state.result?.round!==book.last()) return;
          button.disabled=true;
          button.textContent='Restoring the previous round…';
          if(!await book.undo() || signal.aborted) return;
          this.views.clear();
          this.views.set(slug,state);
          if (state.first && !book.rounds.includes(state.first.round)) state.first=null;
        }
        state.result=null; state.draw=0; state.lifted=false; state.trace=false;
        if (slug==='library') sheet = book.sheet ?? defaultSheet();
        render(slug==='library'?'input':'.guide-move'); root.querySelector('.guide-task').scrollIntoView();
      } else if (go==='draw' || go==='lift') {
        if(go==='draw') state.draw=(state.draw??0)+1; else state.lifted=!state.lifted;
        render(`[data-guide="${go}"]`);
      } else if(go==='go') {
        if (slug==='library') {
          if (!readSetup()) return;
          const file = {...state.draft,names:state.draft.names.map(n=>n.trim())};
          book.keepExamples(file); sheet=file; active.sheet=file;
          this.reset(); this.views.set(slug,state);
        }
        let round = null;
        const g = active.guide;
        if (g.previewOnly) return;
        if(g.probe && ['loss','descent','backpropagation','stride'].includes(slug)) this.selected=g.probe.target;
        if(g.recipe) {
          const dock = root.querySelector('.do-step');
          for(const b of root.querySelectorAll('[data-option]')) b.disabled=true;
          dock.innerHTML=working('Training your model…');
          dock.querySelector('button').focus({preventScroll:true});
          try {
            const visit={guided:true, phase:state.phase, choice:state.choice, selected:this.selected,
              ...(slug==='model'?{sheet}:{})};
            round=await book.train(slug,g.recipe.id==='extra'?'One more example':lesson.name,g.recipe,showProgress(dock),visit);
          } catch(error) {
            if (!signal.aborted) { render('[data-guide=go]');root.querySelector('[data-problem]').textContent='Training stopped. Your earlier rounds are unchanged. Try again.'; }
            console.error(error);
            return;
          }
          if (signal.aborted || !round) return;
          if(slug==='model') {this.selected=null;book.keepExamples(sheet);}
        }
        state.result={g,round,context:active};
        if(slug!=='model'||state.phase==='extra') complete(slug);
        render('[data-answer]');
        say(root.querySelector('.guide-proof').innerText.slice(0,480));
      }
    },{signal});
    render(focus);
  }
}
