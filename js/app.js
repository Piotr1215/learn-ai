// The frame: which page is open, the activity on it, the panels (about, curriculum, glossary) and what this browser remembers.
import { pathBar, push, travel, readingArea } from './journey.js';
import { enableSorting } from './sorting.js';
import { step } from './diagram.js';
import { course, allActivities, experiments, lessonLabel, glossary, parts, activate } from './outline.js';
import { recording } from './data-files.js';
import { about } from './home.js';
import { escape } from './html.js';
import { more } from './kit.js';
import { notebookBar, watchNotebook, pythonCatalogue, notebook } from './notebook-slot.js';
import { morph } from './morph.js';
import { book, memory, dark, toggleTheme, startPage } from './session.js';
import { questions, openProblem, fullRecipe, exerciseRecipe } from './model-path.js';
import { roundResult, rowResult, practiceLines } from './model-report.js';
import { sizePicker, missedExamples, pathsFor } from './practice.js';
import { prepare, packBytes, unpackBytes, encode, count } from './shared-model.js';
import { mountInspector, modelSection, working, showProgress } from './tlm.js';
import { purpose, instruction, background, modelNow } from './instructions.js';
import { factsPage, findFacts, helpContext, helpPage, connectHelp } from './learning-help.js';
import { sources, talks, words } from './sources.js';
import { clock, film, out, reading } from './text.js';
import { quizProgress, fileProgress } from './progress.js';

const $ = (selector, from = document) => from.querySelector(selector);
const main = $('main');
const panel = $('dialog');
enableSorting(main, act);
const paragraphs = (list) => list.map((p) => `<p>${p}</p>`).join('');
let announcement;
const say = (text) => {
  cancelAnimationFrame(announcement);
  $('#status').textContent = '';
  if (text) announcement=requestAnimationFrame(() => { $('#status').textContent = text; });
};

// The quiz has its own key so opening a lesson in another tab cannot overwrite it.
const attempt = quizProgress(() => localStorage);
const file = fileProgress(() => sessionStorage);
const { kept, keep } = memory;

// One entry for each lesson opened in this visit: where the activity stands, and every step before that.
const visits = new Map();
// The article, sources, quiz and background activities stay available even
// when a browser has to reconstruct a large model from saved examples.
function openingModel(container) {
  container.innerHTML=`<div class="learning-progress" data-recovery>
    <label><span data-recovery-label>Opening your saved model…</span><progress max="100"></progress></label>
    <button type="button" data-recovery-pause hidden>Pause</button>
    <p class="sub">You can keep reading while your model opens.</p></div>`;
  const panel=$('[data-recovery]',container);
  const pause=$('[data-recovery-pause]',panel);
  pause.onclick=()=>book.pauseRestore();
  book.onRestore=info=>{
    if(!panel.isConnected) return;
    const label=info.paused?'Paused':info.replay?'Replaying':'Opening';
    $('[data-recovery-label]',panel).textContent=`${label} ${info.done+1} of ${info.total} · ${info.name}`;
    $('progress',panel).value=100*(info.done+info.fraction)/info.total;
    pause.hidden=!info.replay;
    pause.textContent=info.paused?'Resume training':'Pause';
  };
  book.onRestore(book.restoring);
}
const courseHome = { href:'#home', label:'Back to the course' };
const replaySteps = ['Predict','Compare','Trace','Adjust','Repeat'];
const replayFor = { model:0,loss:1,descent:3,backpropagation:2 };
let returnPlace;
function replayLink(lesson) {
  const phase=replaySteps[replayFor[lesson.slug]];
  return phase ? `<p class="sub"><a href="#library-${phase.toLowerCase()}">See ${phase} in the lesson 1 training loop</a></p>` : '';
}
function openReplay(phase) {
  const index=book.rounds.findIndex(r=>r.slug==='library' && r.trace);
  if (index>=0) showModel(index);
  const button=$(`[data-training-loop] [data-tl="phase"][data-index="${phase}"]`);
  if (button) {
    button.click();
    button.focus({preventScroll:true});
    button.closest('[data-training-loop]').scrollIntoView();
  } else {
    const progress=$('.exercise-progress');
    progress.innerHTML='<p tabindex="-1">Train on your file in this tab to see a replay. You can return to the lesson you came from with Back.</p>';
    progress.firstChild.focus({preventScroll:true});
    $('.paper').scrollIntoView();
  }
}
let leaveInspector, shownRound;
function complete(slug) {
  if (!kept.done.includes(slug)) keep({done:[...kept.done,slug]});
}
let open = null; // the lesson on the page
let data = null; // its recordings, once they are here
let stage = false; // shown in a talk: starts fresh and changes nothing that the browser remembers

const visit = () => {
  const key = stage ? 'stage' : open.slug;
  if (!visits.has(key)) {
    let work = { state: open.play.start(), past: [] };
    if (key === 'whole') {
      const {moves,edition}=attempt.read();
      work=open.play.resume(moves,edition);
    }
    if (key === 'model' && book.sheet) work.state = {...work.state,drinks:[...book.sheet.names]};
    const draft=key==='library' && data && file.restore(open.play,data);
    const session = { ...(draft || work), future: [], answer: null, rounds:new WeakMap(), inputs:new WeakMap() };
    const last = book.rounds.findLast(r=>!r.recipe.personal && (key!=='library' || r.slug==='library'));
    if (!draft && key === last?.slug && open.play.resumeRound) {
      const state = open.play.resumeRound(last.recipe.id, last.visit, data);
      if (state) {
        session.state = state;
        session.rounds.set(state,last);
      }
    }
    if (draft) for (const state of session.past) pathBar({state,past:[],future:[]},open.play.draw(state,data));
    visits.set(key, session);
  }
  const session=visits.get(key);
  // The drink illustration advances when training finishes. A round undone
  // here or in the inspector must take its dependent screens away with it.
  if (key==='model') {
    const removed = state => session.rounds.has(state) && !book.rounds.includes(session.rounds.get(state));
    if (removed(session.state) || session.past.some(removed) || session.future.some(removed)) {
      session.future=session.future.filter(s=>!removed(s));
      session.past=session.past.filter(s=>!removed(s));
      if (removed(session.state)) session.state=session.past.pop() ?? open.play.start();
    }
  }
  return session;
};

function saveQuiz(session, replace=false) {
  if (stage || open.slug !== 'whole') return;
  const {state}=session;
  const result=attempt.save(state,replace);
  session.saveProblem=result==='saved' ? '' : result;
  if (result==='unavailable') memory.lost=true;
  if (Boolean(state.quiz)!==(location.hash==='#whole-quiz')) {
    history.replaceState(history.state,'',state.quiz ? '#whole-quiz' : '#whole-try');
  }
}

function quizNotice(session) {
  const conflict=session.saveProblem==='conflict';
  return session.saveProblem ? `<aside role="alert" class="quiz-notice">
    ${conflict ? 'Another tab saved a different attempt. Your changes here are only on this page.' :
      'The browser couldn’t save this attempt. Your answers will be lost on reload.'}
    ${conflict ? '<button class="choice" type="button" data-go="quiz-load">Open the saved attempt</button>' : ''}
    <button class="choice" type="button" data-go="quiz-save">${conflict?'Replace it with this attempt':'Try saving again'}</button>
  </aside>` : '';
}

// The URL decides which of the two activities the reader came to see.
// Merely visiting a link must never replace a quiz completed in another tab.
function showFinalQuiz(wantQuiz) {
  const session=visit();
  if (Boolean(session.state.quiz)!==wantQuiz) {
    session.state=open.play.act(session.state,'quiz',wantQuiz?'open':'close');
    session.future=[];
  }
}

// A running simulation owns one timer. Pause, navigation, Undo and Restart
// cancel the pending frame. A whole run is one action in the undo history.
let frame, visibleStep;
const stacked = matchMedia('(max-width:980px)');
// In the first lesson, the result of a filter or a changed cutoff can be a
// screen below the page stack. Keep it with the evidence on a narrow screen.
const leadWithResult = () => stacked.matches && open?.slug === 'library' && !stage;
// Keep the next decision below the explanation in reading order on phones.
// The action belongs to the stage in both layouts, so keyboard controls still work.
function placeContinuation() {
  const control = $('.stage .artboard > button.primary[data-act="step"]:last-child, .stage .task > button.primary[data-act="step"], .stage [data-after-reading]');
  if (!control) return;
  const focused = document.activeElement;
  if (stacked.matches) $('.after-work').before(control);
  else if (control.parentElement.matches('.task')) $('.artboard').append(control);
  if (control.contains(focused)) focused.focus({ preventScroll: true });
}
stacked.addEventListener('change', () => {
  const hint = $('.stage .hint');
  if (hint) $(stacked.matches ? '.artboard' : '.task').prepend(hint);
  const heading = $('.stage .task-head');
  if (hint && heading && open?.slug === 'library' && !stage) {
    const focused = heading === document.activeElement;
    hint.after(heading);
    if (focused) heading.focus({preventScroll:true});
  }
  placeContinuation();
});
function forExercise(view, session = visit()) {
  if (stage || !view.done) return null;
  const state = {...session.state, ...session.inputs.get(session.state)};
  return fullRecipe(open.slug,{model:book.model, state, data, pages:view.pages, sheet:book.sheet});
}
function pointer(session) {
  const round = session.rounds.get(session.state), last = book.last();
  if (book.rounds.includes(round)) return round;
  // Undo took back a second training on the same file. The first one still belongs to this exercise.
  return round && last?.slug === round.slug && last.recipe === round.recipe ? last : null;
}
// The first round in these exercises supplies the example that the reader tests next.
const firstPractice = id => id === 'dog' || id === 'animals' || id === 'banks';
function displayedRound(round) {
  const latest=book.last();
  return latest?.slug===open.slug && latest.recipe.personal ? latest : round;
}
const offersReplay = round => round?.recipe.id==='file' && Boolean(round.trace);

function sessionReport(view, round, recipe) {
  if (stage) return '';
  const slug = open.slug;
  if (round) {
    if (!view.done) return firstPractice(round.recipe.id) && round === book.last()
      ? `<section class="exercise-model"><button type="button" class="text-button" data-go="revert">Undo this training</button></section>` : '';
    // Model weights trains twice. Compare with the model from before both rounds.
    const earlier = round.recipe.id === 'extra' && book.rounds.slice(0,book.rounds.indexOf(round)).findLast(r=>!r.recipe.personal);
    const since = earlier && earlier.slug === slug ? earlier.before : undefined;
    const latest=book.last(), selected=displayedRound(round);
    const watch=offersReplay(selected);
    const map=selected===latest && !missedExamples(book.rounds).length && pathsFor(slug,selected.after,
      selected.recipe.probes[0].tokens ?? encode(selected.recipe.probes[0].text));
    return `<section class="exercise-model">${view.result || roundResult(round,{second:['exam','scale','lora'].includes(slug), since})}
      ${selected===latest && missedExamples(book.rounds).length?'<p>An answer you taught has changed. You can try it again below.</p>':''}
      <button type="button" class="primary view-model" data-go="model" data-inside="${selected.after.round}"${map?' data-show-map':''}>${watch?'Watch how my model learned':map?'View my model on the word map':'View my model'} <span aria-hidden="true">↓</span></button>
      ${round===book.last() ? `${round.recipe.id==='file' ? '<button type="button" class="choice" data-go="retrain">Train again on my file</button>' : ''}<button type="button" class="text-button" data-go="revert">Undo this training</button>` :
        `<p class="sub">This is an earlier result. New training continues from your latest model.</p>`}</section>`;
  }
  if (!recipe) return '';
  const why = view.why || (slug === 'library' ? 'Now train your own model on the lines you kept.' : 'Now train your own model on these examples.');
  return `<section class="exercise-model"><p>${why}</p>
    <details><summary>${recipe.cards.length===1?'Check the practice line':`Check the ${recipe.cards.length} practice lines`}</summary>${practiceLines(recipe,prepare(book.model,recipe))}</details>
    ${book.rounds.length?'':sizePicker(book.model)}
    <button class="primary" type="button" data-go="teach">${slug === 'library' ? 'Train on my file' : 'Train my model'}</button></section>`;
}
// Keep the previous weights and the previous exercise state until training
// finishes. Changing the page or cancelling cannot commit a partial round.
async function trainExercise(recipe, commit, again) {
  if (book.busy) return;
  const owner = visit(), box = $('.exercise-progress'), name = open.name, slug = open.slug;
  $('.stage').inert = true;
  $('.paper .tools').inert = true;
  box.innerHTML = working('Training your model…');
  $('button',box).focus({preventScroll:true});
  let cancelled = false;
  try {
    const title = again ? 'The same file again' : recipe.id === 'dog' ? 'The dog is barking' : recipe.id === 'animals' ? 'Cat and dog sentences' : recipe.id === 'extra' ? 'One more example' : name;
    const round = await book.train(slug,title,recipe,showProgress(box),open.play.bookmark?.(owner.state));
    if (!box.isConnected) return;
    if (!round) { cancelled = true; return; }
    if (commit) commit();
    if (slug === 'model') book.keepExamples({...book.sheet,names:owner.state.drinks});
    owner.rounds.set(owner.state,round);
    if (slug==='library') file.save(null);
    drawActivity();
    $('.stage').inert = false;
    box.replaceChildren();
    // A training inside a step sets up the next choice. Keep the exercise
    // in view, even when the learner has already opened the report below.
    if (commit) {
      const next = stacked.matches ? $('.goal') : $('.stage .task-head');
      next.focus({preventScroll:true});
      const top = underBar()+10;
      const start = next.getBoundingClientRect().top;
      if (start < top || start > innerHeight - 80) scrollBy(0,start-top);
      say(open.play.tell(owner.state,data));
      return;
    }
    showModel(book.rounds.indexOf(round));
    const result = $('.exercise-model');
    if (result) {
      result.tabIndex=-1;
      result.focus({preventScroll:true});
      // The comparison belongs with the finding, even on a phone.
      const board = open.play.usesModel && $('.artboard');
      const space = innerHeight - underBar() - 24;
      const fits = board && $('.copy').getBoundingClientRect().bottom - board.getBoundingClientRect().top <= space;
      if (fits) board.scrollIntoView({block:'start'});
      else result.scrollIntoView({block:'nearest'});
      say(open.play.usesModel ? open.play.tell(owner.state,data) : result.innerText.slice(0,440));
    }
  } catch (error) {
    console.error(error);
    say('Training stopped. Your previous model is still available.');
  } finally {
    if (box.isConnected) {
      $('.stage').inert = false;
      $('.paper .tools').inert = false;
      box.replaceChildren();
      if (cancelled) {
        // The button that had the focus is gone. Say what happened and put the reader back in front of the exercise.
        box.innerHTML = `<p class="sub" tabindex="-1">Training cancelled. ${cancelMessage()}</p>`;
        box.firstChild.focus({preventScroll:true});
        say(box.textContent);
      }
    }
  }
}
const cancelMessage = () => book.rounds.length ? 'Your previous model is unchanged.' : 'No weights were saved. You can try training again.';

async function undoTraining(button) {
  const owner=visit();
  if (book.busy || !pointer(owner) || pointer(owner)!==book.last()) return;
  button.disabled=true;
  button.textContent='Restoring earlier weights…';
  if (!await book.undo() || !button.isConnected) return;
  forget(false);
  drawActivity();
  const focus=$('.exercise-model') ?? $('.stage .task-head');
  focus.tabIndex=-1;
  focus.focus();
  say(book.model.round ? 'The last training is undone. You can try another choice.' : 'Your model is untrained again.');
}

// Clearing the model also clears what the exercises remember about it.
function forget(erase) {
  // The pages belong to the training round that used them.
  if (!book.rounds.some(r => r.recipe.id === 'file')) {
    if (visits.has('library')) visits.get('library').pages=undefined;
  }
  for (const slug of ['loss','descent','backpropagation']) {
    if ((slug==='loss' || visits.get(slug)?.state.dog) && !book.rounds.some(r=>r.slug===slug && r.recipe.id==='dog')) visits.delete(slug);
  }
  if (visits.has('attention') && !book.rounds.some(r=>r.recipe.id==='banks')) visits.delete('attention');
  if (visits.get('exam')?.state.warmed && !book.rounds.some(r=>r.slug==='exam' && r.recipe.id==='animals')) visits.delete('exam');
  if (!erase) return;
  file.save(null);
  visits.delete('library');
  notebook?.forgetModelCells();
  for(const lesson of allActivities) if (lesson.play?.usesModel) visits.delete(lesson.slug);
  for(const v of visits.values()) { v.rounds=new WeakMap();v.inputs=new WeakMap(); }
  visits.delete('model');visits.delete('reading');
}
// The bar in a lesson shows what this lesson changed, or the round the reader asked for.
// Rounds from other lessons would only confuse here. The page at #tlm has all of them.
function showModel(end) {
  const bar = $('.model-section');
  if (!bar) return;
  if (book.restoring) {
    $('[data-model-round]',bar).textContent='Opening your saved model…';
    return;
  }
  const mine = book.rounds.findLastIndex(r => r.slug === open.slug), target = end ?? mine;
  notebook?.stepNote(main,open,book.rounds.findLast(r=>r.slug===open.slug && !r.recipe.personal));
  $('[data-model-round]',bar).textContent = mine < 0 ? '' : 'Trained in this lesson';
  if (end !== undefined) bar.open = true;
  if (!bar.open) return;
  const body = $('.model-inside',bar);
  if (target < 0) {
    if (body.childElementCount) leaveInspector();
    body.textContent = 'You haven’t trained your model in this lesson yet. Finish the exercise, then train on its examples.';
    return;
  }
  if (!body.childElementCount) leaveInspector = mountInspector(body,book,null,say,erase=>{ forget(erase); drawActivity(); },target);
  else if (end !== undefined || shownRound !== book.rounds[target]) leaveInspector.show(target);
  shownRound = book.rounds[target];
}

// A play file can inspect a detached copy. Give it the same starting
// words and dice as the real round, including after Undo and a reload.
const views = new WeakMap();
function snapshot(model) {
  if (!views.has(model)) views.set(model, Object.freeze({ ...unpackBytes(packBytes(model,{learning:false})), frozen:true }));
  return views.get(model);
}
// The quiz opens from the last lesson but is not part of it.
const placeName = () => open?.optional ? 'Optional experiment' : open ? `Lesson ${open.number} of ${course.length}` : '';
function drawActivity() {
  clearTimeout(frame);
  const { state, past } = visit();
  if (open.slug==='next' && !stage) data.weightCount=count(book.model);
  if (open.play.usesModel && !stage) {
    const current = pointer(visit());
    const result = current && !firstPractice(current.recipe.id);
    data.model = snapshot(result ? current.before : current?.recipe.id==='banks' ? current.after : book.model);
    data.after = result ? snapshot(current.after) : undefined;
  }
  const view = open.play.draw(state, data);
  visibleStep = view.at;
  if (!stage && open.slug === 'library') {
    visit().pages = view.pages;
    notebook?.fileNote(main, view.pages);
  }
  if (view.pulse) {
    const activity = open, session = visit();
    frame = setTimeout(() => {
      if (open !== activity || session !== visit() || session.state !== state || !data) return;
      act('tick', '', '', { quiet: true, again: true });
      if (!session.state.running) say(open.play.tell(session.state, data));
    }, view.pulse);
  }
  if (open.slug === 'whole') {
    if (!stage) morph($('.exercise-progress'),quizNotice(visit()));
    $('.lesson').classList.toggle('taking-quiz',Boolean(state.quiz));
    $('.place').textContent = state.quiz ? '' : placeName();
    morph($('#try'), state.quiz ? 'Final quiz' : tryHeading(open));
    if (state.quiz) $('#try').setAttribute('aria-level','1');
    else $('#try').removeAttribute('aria-level');
    $('[data-go=restart]').textContent = state.quiz ? 'Restart quiz' : 'Restart';
  }
  const current = pointer(visit()), recipe = current ? null : forExercise(view);
  const instructions = recipe && view.goal && open.play.usesModel ? view.goal : recipe ? open.slug==='library' ?
    'Check your file below. Select “Train on my file” to see what your model learns from it.' :
    'Check the practice lines below, then select “Train my model” to compare its guesses.' :
    instruction(open,view,state,data);
  const discuss = stage && view.done && !state.quiz;
  $('.task-label').textContent = discuss ? 'Discuss' : 'What to do';
  $('.instructions-now').textContent = discuss ? questions[open.slug] : instructions;
  $('.goal-purpose').textContent = state.quiz ? 'Use what you learned to explain a new example.' : purpose(open.slug);
  const track = $('.work-path');
  track.hidden = !view.path || view.path.length < 2;
  morph(track, pathBar(visit(), view));
  const redo = $('[data-go=redo]');
  redo.hidden = !visit().future.length;
  const next = course[open.number];
  const onward = next ? `<a class="choice" href="#${next.slug}">Next lesson →</a>` : '';
  const report = sessionReport(view,current,recipe);
  const ready = view.done && !recipe;
  const endStage = next && next.part !== open.part;
  const heading = endStage ? `Next stage · ${parts[next.part].title}` : 'The next problem';
  const problem = endStage && !open.optional ? parts[open.part].transition : openProblem[open.slug];
  if (current && ready) {
    $('.instructions-now').textContent = open.slug==='rows' ?
      'Try the numbers for “cat” and “bus”. Does the same line still get the same answer?' :
      offersReplay(displayedRound(current)) ?
      'Select “Watch how my model learned” to follow one prediction through training.' :
      'Select “View my model” to compare its answers before and after training.';
    $('.model-now').textContent = current === book.last() ? 'You’ve trained it on these examples.' : 'This result is saved. Your latest model has had more training.';
  } else if (!stage && open.slug==='attention' && data.model.learned.some(r=>r.id==='banks')) {
    $('.model-now').textContent = 'You’ve trained it on the place sentences. Testing a link leaves its weights alone.';
  } else if (!stage) $('.model-now').textContent = view.setup ? 'You’ll train it on the dog sentence first.' : modelNow(open.slug);
  if (ready && !stage && !open.optional) complete(open.slug);
  showModel();
  // Old versions saved weights without the state of the exercise. A returning
  // reader can still inspect the saved result and carry on without retraining.
  const saved = !stage && !state.quiz && !current && !past.length && !view.done && kept.done.includes(open.slug)
    ? book.rounds.findLast(r=>r.slug===open.slug && !r.recipe.personal) : undefined;
  const previous = saved ? `<section class="exercise-model earlier-result">
    <p>You’ve completed this lesson. The exercise starts again here. Your training is saved.</p>
    <button class="choice" type="button" data-go="model" data-inside="${saved.after.round}">View saved result</button> ${onward}</section>` : '';
  const after = stage || state.quiz ? '' : (`${previous}${report}${ready ? '<b class="yes">✓ Exercise complete</b>' : ''}
    ${ready && next ? `<div class="next-problem"><p class="measure-caption">${escape(heading)}</p><p>${escape(problem)}</p></div>${onward}` : ''}
    ${ready ? `<a class="choice" data-go="read" href="#read">Read what happened ↓</a>` : ''}`).trim();
  // On a phone the source of the example would otherwise come after the first decision.
  const hint = `<p class="hint" tabindex="-1">${view.hint}</p>`;
  const headingText = `<h3 class="task-head" tabindex="-1">${view.head}</h3>`;
  const lead = leadWithResult();
  morph($('.stage'), `<div class="artboard">${stacked.matches ? hint : ''}${lead ? headingText : ''}${view.board}</div><div class="task">${stacked.matches ? '' : hint}${lead ? '' : headingText}<div class="copy">${view.copy.startsWith('<') ? view.copy : `<p>${view.copy}</p>`}</div><div class="after-work">${after}</div></div>${view.below ? `<div class="below">${view.below}</div>` : ''}`);
  placeContinuation();
  $('[data-go=undo]').textContent = stage || state.quiz ? 'Undo' : 'Undo step';
  $('[data-go=undo]').disabled = !past.length;
  $('[data-go=restart]').disabled = !past.length && !current;
}

function act(name, value, which, { quiet, again } = {}) {
  const now = visit();
  let next = open.play.act(now.state, name, value, which, data);
  if (next === now.state) return;
  const previous = now.state;
  if (!stage && open.slug==='library') next=file.add(previous,next,name,value);
  const commit = () => {
    push(now,next,again);
    const inputs = {...now.inputs.get(previous)};
    if (open.slug==='reading' && previous.own) inputs.own=previous.own;
    now.inputs.set(next,inputs);
    if (['model','attention'].includes(open.slug) && now.rounds.has(previous)) now.rounds.set(next,now.rounds.get(previous));
    saveQuiz(now);
    if (!stage && open.slug==='library') file.save(next);
  };
  if (!stage && (open.slug==='model' || (['loss','descent','backpropagation','attention'].includes(open.slug) && name==='practise') || (open.slug==='exam' && name==='prime'))) {
    const recipe=exerciseRecipe(book.model,name,next);
    if(recipe) {trainExercise(recipe,commit);return;}
  }
  commit();
  drawActivity();
  // The practice round starts the comparison. Show its report only once the learner finishes it.
  if (!stage && open.slug==='attention' && next.claim==='test' && pointer(now)) showModel(book.rounds.indexOf(pointer(now)));
  if (!quiet) say(open.play.tell(next, data));
}

// After a press: stay on a button that is still the same one, otherwise go to the new task.
// Then move the page only as far as needed to see the whole activity, or the task when both don't fit.
const underBar = () => { const bar = $('header'); return getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0; };
function settle(pressed, before) {
  const task = $('.task');
  if (pressed.isConnected && pressed.matches('.mail-row, [data-stay]')) return;
  const same = pressed.isConnected && pressed.textContent === before.words;
  const stepChanged = before.at !== visibleStep;
  const heading = $('.stage .task-head');
  const goal = leadWithResult() && stepChanged ? $('.task-label').parentElement : $('.goal');
  if (stacked.matches && stepChanged && goal.offsetHeight) {
    goal.tabIndex=-1;
    goal.focus({ preventScroll: true });
  } else if (!pressed.isConnected || (!same && heading.textContent !== before.head)) {
    const focused = pressed.isConnected && pressed.matches('.primary') && document.activeElement === pressed;
    (focused ? pressed : heading).focus({ preventScroll: true });
  }
  const top = underBar() + 10;
  const room = innerHeight - 10 - top;
  const box = readingArea({ stepChanged, stacked: stacked.matches, room,
    board: $('.stage').getBoundingClientRect(), goal: goal.getBoundingClientRect(),
    result: $(leadWithResult() ? '.artboard > .hint' : '.artboard [data-look]')?.getBoundingClientRect(), task: task.getBoundingClientRect() });
  if (box.top < top || box.height > room) scrollBy(0, box.top - top); else if (box.bottom > top + room) scrollBy(0, box.bottom - top - room);
}

const link = (n) => course[n - 1]?.slug;
const sourceList = ({ sources: keys, watch }) => `<div class="sources"><h3>Sources</h3><ul>${keys.map((k) => `<li>${out(sources[k][2], sources[k][0])}<span>${sources[k][1]}</span></li>`).join('')}${watch ? `<li>${out(film(talks[watch[0]], watch[1]), `Video: ${watch[2]}`)}<span>Andrej Karpathy, “${talks[watch[0]][0]}”${watch[1] ? `, from ${clock(watch[1])}` : ''}</span></li>` : ''}</ul></div>`;
const term = (word) => out(words[word], word);

const definitions = items => `<dl class="terms">${items.map(([w, m]) => `<dt>${term(w)}</dt><dd>${m}</dd>`).join('')}</dl>`;
function vocabulary(lesson) {
  return `<section class="new-words" aria-labelledby="terms"><h2 id="terms">Concepts you will learn</h2>${definitions(lesson.words)}</section>`;
}

const check = ({ ask, options }) => `<section class="paper check"><h2>Check yourself</h2><p>${ask}</p><div class="row">${options.map((o, i) => `<button type="button" class="choice" data-check="${i}">${o.say}</button>`).join('')}</div><div class="answer" role="status"></div></section>`;

function drawAnswer() {
  if (!open.check) return;
  const { answer } = visit();
  const option = open.check.options[answer];
  for (const button of main.querySelectorAll('[data-check]')) button.setAttribute('aria-pressed', String(Number(button.dataset.check) === answer));
  const box = $('.check .answer');
  box.className = `answer ${option ? (option.right ? 'yes' : 'no') : ''}`;
  box.innerHTML = option ? `<p>${option.right ? '' : 'Not quite. '}${option.why}</p>` : '';
}

// The part this lesson belongs to, and its place in it.
const steps = (lesson) => `<nav class="steps" aria-label="Stage ${lesson.part + 1}"><details><summary>Stage ${lesson.part + 1} of ${parts.length} · ${parts[lesson.part].title}</summary><ol>${course.filter((x) => x.part === lesson.part).map((x) => `<li${kept.done.includes(x.slug) ? ' class="done"' : ''}><a href="#${x.slug}"${x === lesson ? ' aria-current="page"' : ''}><b>${x.number}</b><span>${x.name}</span></a></li>`).join('')}</ol>${before(parts[lesson.part])}</details></nav>`;

const sketch = (picture) => `<dl class="sketch">${picture.map(([label, sample]) =>
  `<div><dt>${escape(label)}</dt><dd>${escape(sample).replace(/\*([^*]+)\*/g, '<mark>$1</mark>')}</dd></div>`).join('')}</dl>`;

// For somebody who starts with this part.
const before = (part) => (part.before ? `<p class="sub">Good to know first: ${part.before.map(([word, slug]) => `<a href="#${slug}">${word}</a> (lesson ${course.find((x) => x.slug === slug).number})`).join(', ')}.</p>` : '');

// A direct link to the exercise and the view for a talk skip the line that names the topic. There the heading names it.
function tryHeading(lesson) {
  const topic = stage || location.hash.endsWith('-try') ? `<span class="concept">${escape(lesson.name)}</span>` : '';
  return `${topic}Try it: ${escape(lesson.job)}`;
}

function further(lesson) {
  const extra = experiments.find(x => x.parent === lesson.slug);
  if (!extra) return '';
  return `<aside class="further"><h3>${escape(extra.name)}</h3><p>${escape(extra.summary)}</p>
    <a href="#${extra.slug}-try">Optional experiment · ${escape(extra.mission)} →</a></aside>`;
}
function lessonPage(lesson, code) {
  const part = parts[lesson.part];
  const next = course[lesson.number];
  const end = !lesson.last ? '' : next ? `<p class="gain"><b>Stage ${lesson.part + 1} complete.</b> You’ve seen ${part.gain}.</p>` : '<p class="gain">Explain to a colleague which parts of an assistant’s work you would check and why.</p>';
  return `<article class="lesson"><section class="opening">${stage ? '' : steps(lesson)}
      <div class="puzzle"><div><p class="kicker"><span class="lesson-number">${lessonLabel(lesson)} · </span>${escape(lesson.name)}</p>
      ${stage ? '' : lesson.optional ? `<p class="sub"><a href="#${lesson.parent}-read">← Back to ${escape(course[lesson.number-1].name)}</a></p>` : ''}<h1 tabindex="-1">${lesson.question}</h1>
      ${stage ? '' : paragraphs(lesson.where) + `<div class="parallel">${paragraphs(lesson.idea)}</div>`}</div>
      ${stage || !lesson.picture ? '' : sketch(lesson.picture)}</div>${stage?'':replayLink(lesson)}</section>
    ${stage ? '' : vocabulary(lesson)}
    <section class="paper" aria-labelledby="try"><div class="top"><h2 id="try" tabindex="-1">${tryHeading(lesson)}</h2><div class="tools"><button type="button" data-go="undo" disabled>Undo</button><button type="button" data-go="redo" hidden>Redo</button><button type="button" data-go="restart" disabled>Restart</button></div></div><div class="goal" tabindex="-1"><p><b>Your goal</b> <span class="goal-purpose">${escape(purpose(lesson.slug))}</span></p><p><b class="task-label">What to do</b> <span class="instructions-now">${escape(lesson.task)}</span></p>${stage ? '' : `<p class="${background[lesson.slug] ? 'is-background' : ''}"><b>Your model</b> <span class="model-now">${escape(modelNow(lesson.slug))}</span></p>`}</div>${stage ? '' : '<div class="exercise-progress"></div>'}<div class="work-path" hidden></div><div class="stage"><p class="sub">Getting the recording…</p></div></section>
    ${stage ? '' : notebookBar(code) + (background[lesson.slug] ? '' : modelSection())}
    <div class="read"><section><h2 id="read" tabindex="-1">What happened</h2><div class="short"><b>In short</b><p>${lesson.short}</p></div>${reading(lesson.happened, link, lesson.figures)}${further(lesson)}
      ${lesson.readingWords ? more('More terms from the reading', definitions(lesson.readingWords)) : ''}</section>
      <section class="real"><h2>In a real model</h2>${reading(lesson.real, link)}${lesson.more ? more(lesson.more[0], paragraphs(lesson.more.slice(1))) : ''}${sourceList(lesson)}</section>
      ${lesson.check ? check(lesson.check) : ''}
      <div class="foot">${end}${next ? `<p class="ask">Next: ${escape(next.name)}</p><a class="primary" href="#${next.slug}">Go on to lesson ${next.number}</a>` : '<p class="ask">This is the end of the course. Thank you for coming along.</p><a class="primary" href="#home">Back to the start page</a>'}</div></div></article>`;
}

const stageLinks = ({ number, slug }) => `<div class="turn"><a href="#${slug}">The whole lesson</a>${course[number] ? `<a class="choice" href="#${course[number].slug}-stage">Next lesson →</a>` : ''}</div>`;

async function startActivity(lesson) {
  data = null;
  const article = $('.lesson',main);
  const help = $('header [data-go=help]');
  help.disabled=true;
  try {
    await activate(lesson);
    if (!article.isConnected) return;
    if (!stage && lesson.slug==='whole') showFinalQuiz(location.hash==='#whole-quiz');
    if (book.restoring && !stage && (!background[lesson.slug] || lesson.play.usesModel || lesson.slug==='next') && !location.hash.endsWith('-quiz')) {
      const room=$('.stage');
      openingModel(room);
      await book.ready;
      if (open!==lesson || !room.isConnected) return;
    }
    const needs = lesson.play.needs ?? [];
    const files = Object.fromEntries(await Promise.all(needs.map(async (name) => [name, await recording(name)])));
    if (!article.isConnected) return;
    data = files;
    drawActivity();
    drawAnswer();
  } catch (error) {
    if (!article.isConnected) return;
    console.error(error);
    $('.stage').innerHTML = '<div class="task"><h3>The recording for this task didn’t arrive.</h3><p>Check your connection and try again. You can read the explanation below without it.</p><div class="row"><button type="button" class="primary" data-go="again">Try again</button></div></div>';
  } finally {
    if (article.isConnected) help.disabled=false;
  }
}

function route() {
  if (location.hash==='#content' && $('h1',main)) return;
  $('header [data-go=help]').disabled=false;
  say('');
  const interrupted=Boolean(book.ticket);
  clearTimeout(frame);
  leaveInspector?.();
  leaveInspector=undefined;
  book.cancel();
  // #descent opens the lesson, #descent-try opens it at the task, and #descent-stage shows only the question and the task, for a talk.
  const [, slug, view] = location.hash.match(/^#(.*?)(?:-(try|stage|code|read|quiz|predict|compare|trace|adjust|repeat))?$/) ?? [null, ''];
  notebook?.leaveCell();
  if (panel.open) panel.close();
  // Older names and links to lessons that moved still work.
  const moved = new Map([['rules','neuron'],['route','reading'],['gradient-descent','descent']]).get(slug);
  if (moved) { location.replace(`#${moved}${view ? `-${view}` : ''}`); return; }
  const place=history.state?.lessonPlace;
  const resume=returnPlace?.slug===slug ? returnPlace :
    place?.slug===slug && visits.has(slug) && Number.isFinite(place.y) ? place : null;
  const inQuiz=open?.slug==='whole' && visits.get('whole')?.state.quiz;
  const from = open && !stage ? { href: `#${open.slug}-${inQuiz?'quiz':'try'}`, label: `Back to ${inQuiz?'the quiz':open.name}` } : courseHome;
  returnPlace=slug==='tlm' && open && !stage ? {slug:open.slug,y:scrollY,model:$('.model-section')?.open,round:shownRound} : null;
  open = allActivities.find((x) => x.slug === slug) ?? null;
  if (slug === 'tlm') $('.model-link').setAttribute('aria-current','page');
  else $('.model-link').removeAttribute('aria-current');
  stage = Boolean(open) && view === 'stage';
  visits.delete('stage');
  sliding = null;
  document.documentElement.classList.toggle('onstage', stage);
  $('.place').textContent = placeName();
  document.title = open ? `${open.title} | Learn AI` : 'Learn AI';
  if (open) {
    if (!stage) keep({ last: open.parent ?? open.slug });
    main.innerHTML = lessonPage(open, view === 'code');
    shownRound = undefined;
    if (!stage) {
      watchNotebook(main, open, () => visits.get('library')?.pages, () => book.rounds.findLast(r=>r.slug===open.slug && !r.recipe.personal));
      $('.model-section')?.addEventListener('toggle', () => showModel());
    }
    if (stage) $('.paper').insertAdjacentHTML('afterend', stageLinks(open));
    const currentCell = $('.notebook', main);
    const article = $('.lesson',main);
    startActivity(open).then(() => {
      if(!article.isConnected) return;
      if(view==='quiz') { $('#try').focus({preventScroll:true}); $('.paper').scrollIntoView(); }
      const step=replaySteps.findIndex(s=>s.toLowerCase()===view);
      if (slug==='library' && step>=0) openReplay(step);
      else if (resume && !stage) {
        const index=book.rounds.indexOf(resume.round);
        if (resume.model && index>=0) showModel(index);
        const source = resume.href && [...article.querySelectorAll('a')].find(a=>
          a.getAttribute('href')===resume.href && a.className===resume.kind &&
          !a.closest('details:not([open])') && a.getClientRects().length);
        if (source) {
          scrollBy(0,source.getBoundingClientRect().top-resume.top);
          source.focus({preventScroll:true});
          return;
        }
        scrollTo(0,resume.y);
        const visible=[...article.querySelectorAll('h1,h2,.goal,.stage .task-head,summary,.stage button')].find(el=>{
          const box=el.getBoundingClientRect();
          return box.height && box.top>=underBar() && box.bottom<=innerHeight;
        }) ?? $('#try');
        visible.tabIndex=visible.matches('h1,h2,h3,.goal')?-1:visible.tabIndex;
        visible.focus({preventScroll:true});
      }
      if (view === 'code' && currentCell?.isConnected && currentCell.open && !currentCell.contains(document.activeElement)) currentCell.scrollIntoView();
    });
  } else if (slug === 'python') {
    document.title = 'Python experiments | Learn AI';
    pythonCatalogue(main,allActivities,parts,() => visits.get('library')?.pages);
  } else if (slug === 'tlm') {
    document.title = 'Your tiny language model | Learn AI';
    data = null;
    if (book.restoring) {
      main.innerHTML='<article class="inside narrow"><h1 tabindex="-1">Your model</h1><div data-loading></div></article>';
      const room=$('[data-loading]',main);
      openingModel(room);
      book.ready.then(()=>{
        if (room.isConnected) leaveInspector=mountInspector(main,book,from,say,forget);
      });
    } else {
      main.innerHTML = '';
      leaveInspector = mountInspector(main,book,from,say,forget);
    }
  } else if (slug === 'facts' || slug.startsWith('facts-')) {
    document.title = 'Facts and sources | Learn AI';
    main.innerHTML = factsPage(slug.slice(6),sourceList);
  } else {
    const unknown=slug && !['home','content'].includes(slug) && !Object.hasOwn(addresses,slug);
    main.innerHTML=(unknown ? '<p class="navigation-note" role="status">That page couldn’t be found. Open the <a href="#curriculum">curriculum</a> to find a lesson.</p>' : '') + startPage();
  }
  scrollTo(0, 0);
  if (interrupted) {
    const notice=document.createElement('p');
    notice.className='navigation-note';
    notice.setAttribute('role','status');
    notice.textContent=`Leaving the page cancelled the unfinished update. ${cancelMessage()}`;
    main.prepend(notice);
    say(notice.textContent);
  }
  if (Object.hasOwn(addresses,slug)) { show(addresses[slug]); return; }
  const target = slug.startsWith('facts-') && allActivities.find(x=>x.slug===slug.slice(6));
  if (target) {const entry = $(`[data-fact="${target.slug}"]`); $('h2',entry).focus({preventScroll:true});entry.scrollIntoView();}
  else if (view === 'read' && open) { $('#read').focus({preventScroll:true});$('#read').scrollIntoView(); }
  else if (view === 'try' && open) { const start = $('.new-words') || $('.paper'); const heading = $('h2',start); heading.tabIndex = -1; heading.focus({preventScroll:true}); start.scrollIntoView(); }
  else if (view === 'code' && open) { $('.notebook').scrollIntoView(); }
  else if (location.hash) $('h1').focus({ preventScroll: true });
}

function mapEntry(lesson) {
  const here = lesson === open;
  const status = here ? 'You are here' : kept.done.includes(lesson.slug) ? 'Done' : '';
  return `<li><a href="#${lesson.slug}${stage ? '-stage' : ''}"${here ? ' aria-current="page"' : ''}>
    <span class="mission">${escape(lesson.name)}</span>
    <span class="map-topic">${escape(lesson.mission)}${background[lesson.slug] && lesson.part !== parts.length-1 ? ' <span class="map-status">Background</span>' : ''}${status ? ` <span class="map-status">${status}</span>` : ''}</span>
  </a></li>`;
}

function mapPanel() {
  memory.refresh();
  const previous = open && course[open.number - (open.optional ? 1 : 2)];
  const back = previous ? `<p class="previous"><a href="#${previous.slug}${stage ? '-stage' : ''}">Previous lesson: ${escape(previous.name)}</a></p>` : '';
  const groups = parts.map((part, p) => {
    const lessons = course.filter(x => x.part === p);
    return `<li><span class="chapter-number" aria-hidden="true">${p + 1}</span>
      <div><h3>Stage ${p + 1}. ${escape(part.title)}</h3><p class="sub">${escape(part.brief)}</p>
      <ol start="${lessons[0].number}">${lessons.map(mapEntry).join('')}</ol></div></li>`;
  }).join('');
  return `${back}<ol class="map">${groups}</ol><p><a href="#home">Start page</a></p>`;
}

const wordList = (find) => {
  const found = glossary.filter(({ word, meaning }) => `${word} ${meaning}`.toLowerCase().includes(find));
  return found.length ? `<dl class="terms">${found.map(({ word, meaning, lessons }) => `<dt>${term(word)}</dt><dd>${meaning} ${lessons.map((x) => `<a href="#${x.slug}">${lessonLabel(x)}</a>`).join(', ')}</dd>`).join('')}</dl>` : `<p>There is no entry for “${escape(find)}”.</p>`;
};
const wordPanel = () => `<label class="sr" for="find">Find a word</label><input id="find" type="search" placeholder="Find a word" autocomplete="off" autofocus><p class="sr" role="status" aria-atomic="true" data-found-count></p><div class="found">${wordList('')}</div>`;
const addresses = { about: 'about', curriculum: 'map', glossary: 'words' }; // #about opens the start page with this panel
const panels = { about: ['About the course', about], map: ['Course curriculum', mapPanel], words: ['Glossary', wordPanel] };
export function show(what) {
  const prompt = what==='help';
  const [title, body] = prompt ? ['Copy a prompt for your AI',()=>helpPage(helpContext(main,open,panel.open ? panel.dataset.page : null,book),Boolean(document.modelContext?.registerTool))] : panels[what];
  $('h2', panel).textContent = title;
  $('.panelBody', panel).innerHTML = body();
  $('[data-go=panel-help]',panel).hidden=prompt;
  panel.dataset.page=what;
  if (prompt) connectHelp(panel);
  if (!panel.open) panel.showModal();
  else $('[data-go=close]',panel).focus();
  $('.panelBody', panel).scrollTop = 0;
  if (what === 'map') $('[aria-current]', panel)?.scrollIntoView({ block: 'center' });
}

document.addEventListener('change',({target})=>{
  if (target.matches('.exercise-model [data-model-width]') && book.chooseWidth(Number(target.value))) {
    // Redrawing prepares the exercise for the new size. Keep the selector
    // open so a keyboard user can still move through the options.
    drawActivity();
    const picker=$('.exercise-model .train-size');
    if (picker) {
      picker.open=true;
      $('select',picker).focus({preventScroll:true});
    }
  }
});
document.addEventListener('click', (event) => {
  // Keep the position on the history entry we are leaving. A new link to
  // this lesson should still start at its heading. Store no model data here.
  const link=event.target.closest('a[href^="#"]:not([data-go])');
  if (link && open && !stage && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    const lessonPlace={slug:open.slug,y:scrollY,href:link.getAttribute('href'),kind:link.className,top:link.getBoundingClientRect().top};
    history.replaceState({...history.state,lessonPlace},'');
  }
  const button = event.target.closest('button, a[data-go="read"]');
  if (button?.dataset.go === 'read') event.preventDefault();
  if (event.target === panel) panel.close();
  if (event.target.closest('dialog a')) panel.close();
  if (!button) return;
  // Enter in a draft field activates its form's submit button. Keep the action in this lesson.
  if (button.type === 'submit' && !button.closest('[data-ask]')) event.preventDefault();
  const { act: name, value, name: which, check: picked, go } = button.dataset;
  if (open && !data && (picked !== undefined || ['undo','redo','restart','model'].includes(go))) return;
  if (name && open && data && !book.busy) {
    const before = { at: visibleStep, words: button.textContent, head: $('.stage .task-head').textContent, top: button.getBoundingClientRect().top };
    act(name, value, which);
    if(book.busy) return;
    if (name === 'stage') {
      const current = $('.work-path [aria-current="step"]');
      if (!button.isConnected) (current?.matches('button') ? current : $('.stage .task-head')).focus({ preventScroll: true });
      if ($('.work-path').getBoundingClientRect().top < underBar()) $('.work-path').scrollIntoView();
    } else settle(button, before);
  } else if (picked !== undefined) { visit().answer = Number(picked); drawAnswer(); } else if (go === 'read') { const to = $(button.getAttribute('href')); to.focus({ preventScroll: true }); to.scrollIntoView(); } else if (go === 'again') startActivity(open);
  else if(go==='help' || go==='panel-help') show('help');
  else if(go==='revert' && open && data) undoTraining(button);
  else if(go==='retrain' && open && data) {
    // Practice goes on from the trained weights. Playing back a training never comes through here.
    const round=pointer(visit());
    if(round && round===book.last()) trainExercise(round.recipe,undefined,true);
  }
  else if(go==='teach' && open && data) {
    const recipe=forExercise(open.play.draw(visit().state,data));
    if(recipe) trainExercise(recipe);
  } else if (go === 'embedding' && open?.slug==='rows') {
    const response = rowResult(pointer(visit()),value);
    if (!response) return;
    for (const option of button.parentElement.querySelectorAll('button'))
      option.setAttribute('aria-pressed',String(option===button));
    morph($('.row-answer'),response);
  } else if (go === 'model') {
    showModel(Number(button.dataset.inside)-1);
    const bar = $('.model-section');
    const map=button.hasAttribute('data-show-map') && $('.star-network',bar) && $('.try-line h2',bar);
    (map || $('summary',bar)).focus({preventScroll:true});
    (map || bar).scrollIntoView({block:'start'});
  } else if ('cancelTraining' in button.dataset) book.cancel();
  else if ((go==='quiz-load' || go==='quiz-save') && open?.slug==='whole' && !stage) {
    if (go==='quiz-load') {
      visits.delete('whole');
      showFinalQuiz(location.hash==='#whole-quiz');
    } else saveQuiz(visit(),true);
    drawActivity();
    $('#try').focus();
    if (!visit().saveProblem) say(go==='quiz-load'?'Opened the saved attempt.':'Saved this attempt.');
  } else if (['undo', 'redo', 'previous', 'forward', 'visit', 'restart'].includes(go)) {
    if (book.busy) return;
    const now = visit();
    if (go === 'restart') {
      push(now,open.play.restart?.(now.state) ?? open.play.start(),false,true);
    } else if (!travel(now, go, value)) return;
    saveQuiz(now);
    if (!stage && open.slug==='library') file.save(pointer(now)?null:now.state);
    drawActivity();
    say(go === 'restart' ? 'Started again. Undo brings your work back.' : open.play.tell(now.state, data));
    if (button.disabled || button.hidden || !button.isConnected) $('.stage .task-head').focus({ preventScroll: true });
    if (['previous','forward','visit'].includes(go) && $('.work-path').getBoundingClientRect().top < underBar()) $('.work-path').scrollIntoView();
  } else if (panels[go]) show(go);
  else if (go === 'step') step(button, underBar());
  else if (go === 'close') panel.close();
  else if (go === 'theme') toggleTheme();
});

// A form without a visible submit button (for example during an edit) can
// submit on Enter. The experiment is local and must never navigate away.
main.addEventListener('submit', event => { if (event.target.closest('.artboard')) event.preventDefault(); });

// A slider under the finger redraws all the time, and counts as one step to take back.
let sliding = null;
main.addEventListener('input', ({ target }) => { if (target.dataset.act && data) { act(target.dataset.act, target.value, target.dataset.name, { quiet: true, again: sliding === target }); sliding = target; } });
main.addEventListener('focusout', () => { sliding = null; });
main.addEventListener('change', ({ target }) => { if (target.dataset.act && data) { sliding = null; say(open.play.tell(visit().state, data)); } });
// In a search field, Esc only clears the text. Here it closes the panel, as everywhere else.
panel.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.preventDefault(); panel.close(); } });
panel.addEventListener('input', ({ target }) => {
  if(target.id!=='find') return;
  const list=$('.found',panel);
  list.innerHTML=wordList(target.value.trim().toLowerCase());
  const n=list.querySelectorAll('dt').length;
  $('[data-found-count]',panel).textContent=n?`${n} ${n===1?'entry':'entries'} found.`:list.textContent;
});
main.addEventListener('input', ({target})=>{ if(target.matches('[data-find-fact]')) findFacts(main,target.value); });
$('.skip').addEventListener('click', (event) => { event.preventDefault(); main.focus(); });
addEventListener('pagehide', () => notebook?.leaveCell());
addEventListener('hashchange', route);

dark(document.documentElement.classList.contains('dark'));
route();
