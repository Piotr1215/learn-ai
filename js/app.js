// The frame: which page is open, the activity on it, the panels (about, curriculum, glossary) and what this browser remembers.
import { pathBar, push, travel, readingArea } from './journey.js';
import { enableSorting } from './sorting.js';
import { step } from './diagram.js';
import { course, glossary, parts } from './course.js';
import { recording } from './data-files.js';
import { about, home } from './home.js';
import { escape } from './html.js';
import { more } from './kit.js';
import { catalogue, codeSection, connectCell, leaveCell } from './notebook.js';
import { morph } from './morph.js';
import * as tlm from './tlm.js';
import { sources, talks, words } from './sources.js';
import { clock, film, out, reading } from './text.js';

const $ = (selector, from = document) => from.querySelector(selector);
const main = $('main');
const panel = $('dialog');
enableSorting(main, act);
const paragraphs = (list) => list.map((p) => `<p>${p}</p>`).join('');
const say = (text) => { $('#status').textContent = ''; requestAnimationFrame(() => { $('#status').textContent = text; }); };

// The quiz has its own key so opening a lesson in another tab cannot overwrite it.
const KEY = 'learn-ai';
const QUIZ = 'learn-ai-quiz-v1';
const kept = { last: null, done: [], dark: null };
try { Object.assign(kept, JSON.parse(localStorage.getItem(KEY))); } catch { /* private window */ }
if (!Array.isArray(kept.done)) kept.done = [];
let lost = false; // this browser remembers nothing, so the place lasts as long as the page is open
const keep = (change) => { Object.assign(kept, change); try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { lost = true; } };
keep({});

// One entry for each lesson opened in this visit: where the activity stands, and every step before that.
const visits = new Map();
let open = null; // the lesson on the page
let data = null; // its recordings, once they are here
let stage = false; // shown in a talk: starts fresh and changes nothing that the browser remembers

const visit = () => {
  const key = stage ? 'stage' : open.slug;
  if (!visits.has(key)) {
    let work = { state: open.play.start(), past: [] };
    if (key === 'whole') {
      try { work = open.play.resume(JSON.parse(localStorage.getItem(QUIZ))); } catch { /* start fresh */ }
    }
    visits.set(key, { ...work, future: [], answer: null });
  }
  return visits.get(key);
};

function saveQuiz({ state }) {
  if (stage || open.slug !== 'whole') return;
  try {
    if (state.moves.length) localStorage.setItem(QUIZ, JSON.stringify(state.moves));
    else localStorage.removeItem(QUIZ);
  } catch { lost = true; }
}

// A running simulation owns one timer. Pause, navigation, Undo and Restart
// cancel the pending frame. A whole run is one action in the undo history.
let frame, visibleStep;
const stacked = matchMedia('(max-width:980px)');
// Keep a lone continuation below the explanation in reading order on phones.
// The action belongs to the stage in both layouts, so keyboard controls still work.
function placeContinuation() {
  const button = $('.stage .artboard > button.primary[data-act="step"]:last-child, .stage .task > button.primary[data-act="step"]');
  if (!button) return;
  const hadFocus = document.activeElement === button;
  if (stacked.matches) $('.after-work').before(button);
  else if (button.parentElement.matches('.task')) $('.artboard').append(button);
  if (hadFocus) button.focus({ preventScroll: true });
}
stacked.addEventListener('change', () => {
  const hint = $('.stage .hint');
  if (hint) $(stacked.matches ? '.artboard' : '.task').prepend(hint);
  placeContinuation();
});
// In two lessons the tiny model opens in the place of the exercise. The exercise only steps aside, so its result is still there afterwards.
let stopModel = null;
function openModel() {
  const { title } = tlm.labs[open.slug], box = document.createElement('div');
  box.className = 'lab';
  box.innerHTML = `<div class="top"><h2 tabindex="-1">${title}</h2><button type="button" data-go="exercise">← Back to the exercise</button></div><div class="tlm"></div>`;
  const card = $('.stage').closest('.paper');
  card.append(box);
  card.classList.add('testing');
  stopModel = tlm.open($('.tlm', box), say, open.slug, visit().state, followModel);
  $('h2', box).focus({ preventScroll: true });
  card.scrollIntoView();
}
// The question stays on the screen, with as much of its evidence above it as fits.
function followModel(bench) {
  const all = bench.getBoundingClientRect(), says = [...bench.querySelectorAll('.tl-says')].map((x) => x.getBoundingClientRect());
  const task = { top: says[0].top, bottom: says.at(-1).bottom, height: says.at(-1).bottom - says[0].top };
  const top = underBar() + 10, end = innerHeight - 10;
  if (all.height <= end - top) { if (all.top < top) scrollBy(0, all.top - top); else if (all.bottom > end) scrollBy(0, all.bottom - end); }
  else if (task.height > end - top) scrollBy(0, task.top - top);
  else if (stacked.matches) scrollBy(0, Math.min(task.bottom - end, task.top - top));
}
function closeModel() {
  stopModel?.();
  stopModel = null;
  const box = $('.lab');
  if (!box) return;
  box.parentElement.classList.remove('testing');
  box.remove();
  const button = $('[data-go=model]');
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: 'center' });
  say(open.play.tell(visit().state, data));
}

function drawActivity() {
  clearTimeout(frame);
  const { state, past } = visit();
  const view = open.play.draw(state, data);
  visibleStep = view.at;
  if (!stage && open.slug === 'library') visit().pages = view.pages;
  if (view.pulse) {
    const activity = open, session = visit();
    frame = setTimeout(() => {
      if (open !== activity || session !== visit() || session.state !== state || !data) return;
      act('tick', '', '', { quiet: true, again: true });
      if (!session.state.running) say(open.play.tell(session.state, data));
    }, view.pulse);
  }
  if (open.slug === 'whole') morph($('#try'), state.quiz ? 'Final quiz' : tryHeading(open));
  const goal = $('.goal');
  if (goal.textContent !== (view.goal ?? open.task)) goal.textContent = view.goal ?? open.task;
  const track = $('.work-path');
  track.hidden = !view.path || view.path.length < 2;
  morph(track, pathBar(visit(), view));
  const redo = $('[data-go=redo]');
  redo.hidden = !visit().future.length;
  const next = course[open.number];
  const onward = next ? `<a class="choice" href="#${next.slug}">Next lesson →</a>` : '';
  if (view.done && !stage && !kept.done.includes(open.slug)) keep({ done: [...kept.done, open.slug] });
  const progress = view.done ? 'Exercise complete' : '';
  const saving = lost ? 'Progress lasts only in this tab.' : view.done
    ? 'Completion saved here. Reloading clears your examples.'
    : 'Come back in this tab to resume. Reloading clears your examples.';
  const note = open.slug === 'model' ? `<p class="sub save-note">${saving}</p>` : '';
  const lab = tlm.labs[open.slug], below = view.done && tlm.parts[open.slug] && !lab;
  // The button is there from the first step, so that nobody has to know it will come.
  const opener = lab ? `<p${view.done ? '' : ' class="sub"'} id="lab-why">${view.done ? lab.why : lab.soon}</p><button type="button" class="primary" data-go="model" aria-describedby="lab-why"${view.done ? '' : ' disabled'}>${lab.button}</button>` : '';
  const after = !stage && (next || view.done)
    ? `${progress ? `<b class="yes">✓ ${progress}</b>` : ''}${view.done ? opener : ''}<a class="${!lab && (view.done || view.review) ? 'primary' : 'choice'}" ${below ? 'href="#yours" data-go="read">Train your own model ↓' : 'href="#read" data-go="read">Read what happened ↓'}</a>${onward}${note}${view.done ? '' : opener}` : '';
  // On a phone the source of the example would otherwise come after the first decision.
  const hint = `<p class="hint" tabindex="-1">${view.hint}</p>`;
  morph($('.stage'), `<div class="artboard">${stacked.matches ? hint : ''}${view.board}</div><div class="task">${stacked.matches ? '' : hint}<h3 tabindex="-1">${view.head}</h3><div class="copy">${view.copy.startsWith('<') ? view.copy : `<p>${view.copy}</p>`}</div><div class="after-work">${after}</div></div>${view.below ? `<div class="below">${view.below}</div>` : ''}`);
  placeContinuation();
  $('[data-go=undo]').disabled = !past.length;
  $('[data-go=restart]').disabled = !past.length;
}

function act(name, value, which, { quiet, again } = {}) {
  const now = visit();
  const next = open.play.act(now.state, name, value, which, data);
  if (next === now.state) return;
  push(now, next, again);
  saveQuiz(now);
  drawActivity();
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
  const goal = $('.goal');
  // The last screen of an exercise with a model shows the result and the way on together, if a phone has room for both.
  const way = stacked.matches && stepChanged && $('[data-go=model]'), start = $('.artboard').getBoundingClientRect().top;
  if (way && way.getBoundingClientRect().bottom - start <= innerHeight - underBar() - 20) {
    $('.hint').focus({ preventScroll: true });
    scrollBy(0, start - underBar() - 10);
    return;
  }
  if (stacked.matches && stepChanged && goal.offsetHeight) goal.focus({ preventScroll: true });
  else if (!pressed.isConnected || (!same && $('h3', task).textContent !== before.head)) (pressed.isConnected && pressed.matches('.primary') && document.activeElement === pressed ? pressed : $('h3', task)).focus({ preventScroll: true });
  const top = underBar() + 10;
  const room = innerHeight - 10 - top;
  const box = readingArea({ stepChanged, stacked: stacked.matches, room,
    board: $('.stage').getBoundingClientRect(), goal: goal.getBoundingClientRect(),
    result: $('.artboard [data-look]')?.getBoundingClientRect(), task: task.getBoundingClientRect() });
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
const steps = (lesson) => `<nav class="steps" aria-label="Part ${lesson.part + 1}"><details><summary>Part ${lesson.part + 1} · ${parts[lesson.part].title}</summary><ol>${course.filter((x) => x.part === lesson.part).map((x) => `<li${kept.done.includes(x.slug) ? ' class="done"' : ''}><a href="#${x.slug}"${x === lesson ? ' aria-current="page"' : ''}><b>${x.number}</b><span>${x.name}</span></a></li>`).join('')}</ol>${before(parts[lesson.part])}</details></nav>`;

const sketch = (picture) => `<dl class="sketch">${picture.map(([label, sample]) =>
  `<div><dt>${escape(label)}</dt><dd>${escape(sample).replace(/\*([^*]+)\*/g, '<mark>$1</mark>')}</dd></div>`).join('')}</dl>`;

// For somebody who starts with this part.
const before = (part) => (part.before ? `<p class="sub">Good to know first: ${part.before.map(([word, slug]) => `<a href="#${slug}">${word}</a> (lesson ${course.find((x) => x.slug === slug).number})`).join(', ')}.</p>` : '');

function tryHeading(lesson) {
  return `<span class="concept">${escape(lesson.name)}</span>Try it: ${escape(lesson.job)}`;
}

function lessonPage(lesson, code) {
  const part = parts[lesson.part];
  const next = course[lesson.number];
  const end = !lesson.last ? '' : next ? `<p class="gain"><b>Part ${lesson.part + 1} complete.</b> You’ve seen ${part.gain}.</p>` : '<p class="gain">Explain to a colleague which parts of an assistant’s work you would check and why.</p>';
  return `<article class="lesson"><section class="opening">${stage ? '' : steps(lesson)}
      <div class="puzzle"><div><p class="kicker">Lesson ${lesson.number} · ${escape(lesson.name)}</p><h1 tabindex="-1">${lesson.question}</h1>
      ${stage ? '' : paragraphs(lesson.where) + `<div class="parallel">${paragraphs(lesson.idea)}</div>`}</div>
      ${stage || !lesson.picture ? '' : sketch(lesson.picture)}</div></section>
    ${stage ? '' : vocabulary(lesson)}
    <section class="paper" aria-labelledby="try"><div class="top"><h2 id="try" tabindex="-1">${tryHeading(lesson)}</h2><div class="tools"><button type="button" data-go="undo" disabled>Undo</button><button type="button" data-go="redo" hidden>Redo</button><button type="button" data-go="restart" disabled>Restart</button></div></div><p class="goal" tabindex="-1">${lesson.task}</p><div class="work-path" hidden></div><div class="stage"><p class="sub">Getting the recording…</p></div></section>
    ${!stage && tlm.parts[lesson.slug] && !tlm.labs[lesson.slug] ? tlm.section(lesson.slug) : ''}
    ${stage ? '' : codeSection(lesson, code)}
    <div class="read"><section><h2 id="read" tabindex="-1">What happened</h2><div class="short"><b>In short</b><p>${lesson.short}</p></div>${reading(lesson.happened, link, lesson.figures)}
      ${lesson.readingWords ? more('More terms from the reading', definitions(lesson.readingWords)) : ''}</section>
      <section class="real"><h2>In a real model</h2>${reading(lesson.real, link)}${lesson.more ? more(lesson.more[0], paragraphs(lesson.more.slice(1))) : ''}${sourceList(lesson)}</section>
      ${lesson.check ? check(lesson.check) : ''}
      <div class="foot">${end}${next ? `<p class="kicker">Next, lesson ${next.number}</p><p class="ask">${escape(next.name)}</p><a class="primary" href="#${next.slug}">Go on to lesson ${next.number}</a>` : '<p class="ask">This is the end of the course. Thank you for coming along.</p><a class="primary" href="#home">Back to the start page</a>'}</div></div></article>`;
}

const stageLinks = ({ number, slug }) => `<div class="turn"><a href="#${slug}">The whole lesson</a>${course[number] ? `<a class="choice" href="#${course[number].slug}-stage">Next lesson →</a>` : ''}</div>`;

async function startActivity(lesson) {
  data = null;
  try {
    const needs = lesson.play.needs ?? [];
    const files = Object.fromEntries(await Promise.all(needs.map(async (name) => [name, await recording(name)])));
    if (open !== lesson) return;
    if (!stage && lesson.slug === 'route') files.prepared = visits.get('library')?.pages;
    data = files;
    drawActivity();
  } catch (error) {
    if (open !== lesson) return;
    console.error(error);
    $('.stage').innerHTML = '<div class="task"><h3>The recording for this task didn’t arrive.</h3><p>Check your connection and try again. You can read the explanation below without it.</p><div class="row"><button type="button" class="primary" data-go="again">Try again</button></div></div>';
  }
}

function route() {
  clearTimeout(frame);
  stopModel?.();
  stopModel = null;
  // #descent opens the lesson, #descent-try opens it at the task, and #descent-stage shows only the question and the task, for a talk.
  const [, slug, view] = location.hash.match(/^#(.*?)(?:-(try|stage|code))?$/) ?? [null, ''];
  if (slug === 'content' && $('h1', main)) return; // the skip link, but not as the first address
  leaveCell();
  if (panel.open) panel.close();
  open = course.find((x) => x.slug === slug) ?? null;
  stage = Boolean(open) && view === 'stage';
  visits.delete('stage');
  sliding = null;
  document.documentElement.classList.toggle('onstage', stage);
  $('.place').textContent = open ? `Lesson ${open.number} of ${course.length}` : '';
  document.title = open ? `${open.title} | Learn AI` : 'Learn AI';
  if (open) {
    if (!stage) keep({ last: open.slug });
    main.innerHTML = lessonPage(open, view === 'code');
    if (!stage) connectCell(main, [open]);
    if (stage) $('.paper').insertAdjacentHTML('afterend', stageLinks(open));
    const currentCell = $('.notebook', main);
    if ($('.tlm')) tlm.open($('.tlm'), say, open.slug);
    startActivity(open).then(() => {
      if (view === 'code' && currentCell?.isConnected && currentCell.open && !currentCell.contains(document.activeElement)) currentCell.scrollIntoView();
    });
    drawAnswer();
  } else if (slug === 'python') {
    document.title = 'Python experiments | Learn AI';
    main.innerHTML = catalogue(course, parts);
    connectCell(main, course);
  } else if (slug === 'tlm') {
    document.title = 'Your tiny language model | Learn AI';
    main.innerHTML = tlm.page();
    tlm.open($('.tlm'), say);
  } else main.innerHTML = home({ ...kept, lost });
  scrollTo(0, 0);
  if (addresses[slug]) { show(addresses[slug]); return; }
  if (view === 'try' && open) ($('.new-words') || $('.paper')).scrollIntoView();
  else if (view === 'code' && open) { $('.notebook').scrollIntoView(); }
  else if (location.hash) $('h1').focus({ preventScroll: true });
}

function mapEntry(lesson) {
  const here = lesson === open;
  const status = here ? 'You are here' : kept.done.includes(lesson.slug) ? 'Done' : '';
  return `<li><a href="#${lesson.slug}${stage ? '-stage' : ''}"${here ? ' aria-current="page"' : ''}>
    <span class="mission">${escape(lesson.name)}</span>
    <span class="map-topic">${escape(lesson.mission)}${status ? ` <span class="map-status">${status}</span>` : ''}</span>
  </a></li>`;
}

function mapPanel() {
  const previous = open && course[open.number - 2];
  const back = previous ? `<p class="previous"><a href="#${previous.slug}${stage ? '-stage' : ''}">Previous lesson: ${escape(previous.name)}</a></p>` : '';
  const groups = parts.map((part, p) => {
    const lessons = course.filter(x => x.part === p);
    return `<li><span class="chapter-number" aria-hidden="true">${p + 1}</span>
      <div><h3>Part ${p + 1}. ${escape(part.title)}</h3><p class="sub">${escape(part.brief)}</p>
      <ol start="${lessons[0].number}">${lessons.map(mapEntry).join('')}</ol></div></li>`;
  }).join('');
  return `${back}<ol class="map">${groups}</ol><p><a href="#home">Start page</a></p>`;
}

const wordList = (find) => {
  const found = glossary.filter(({ word, meaning }) => `${word} ${meaning}`.toLowerCase().includes(find));
  return found.length ? `<dl class="terms">${found.map(({ word, meaning, lessons }) => `<dt>${term(word)}</dt><dd>${meaning} ${lessons.map((x) => `<a href="#${x.slug}">Lesson ${x.number}</a>`).join(', ')}</dd>`).join('')}</dl>` : `<p>There is no entry for “${escape(find)}”.</p>`;
};
const wordPanel = () => `<label class="sr" for="find">Find a word</label><input id="find" type="search" placeholder="Find a word" autocomplete="off" autofocus><div class="found">${wordList('')}</div>`;
const addresses = { about: 'about', curriculum: 'map', glossary: 'words' }; // #about opens the start page with this panel
const panels = { about: ['About the course', about], map: ['Course curriculum', mapPanel], words: ['Glossary', wordPanel] };
function show(what) {
  const [title, body] = panels[what];
  $('h2', panel).textContent = title;
  $('.panelBody').innerHTML = body();
  panel.showModal();
  $('.panelBody').scrollTop = 0;
  if (what === 'map') $('[aria-current]', panel)?.scrollIntoView({ block: 'center' });
}

const dark = (on) => {
  document.documentElement.classList.toggle('dark', on);
  $('[data-go=theme]').setAttribute('aria-label', on ? 'Switch to the light theme' : 'Switch to the dark theme');
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('button, a[data-go="read"]');
  if (button?.dataset.go === 'read') event.preventDefault();
  if (event.target === panel) panel.close();
  if (event.target.closest('dialog a')) panel.close();
  if (!button) return;
  // Enter in a draft field activates its form's submit button. Keep the action in this lesson.
  if (button.type === 'submit') event.preventDefault();
  const { act: name, value, name: which, check: picked, go } = button.dataset;
  if (name && data) {
    const before = { at: visibleStep, words: button.textContent, head: $('.task h3').textContent, top: button.getBoundingClientRect().top };
    act(name, value, which);
    if (name === 'stage') {
      const current = $('.work-path [aria-current="step"]');
      if (!button.isConnected) (current?.matches('button') ? current : $('.task h3')).focus({ preventScroll: true });
      if ($('.work-path').getBoundingClientRect().top < underBar()) $('.work-path').scrollIntoView();
    } else settle(button, before);
  } else if (picked !== undefined) { visit().answer = Number(picked); drawAnswer(); } else if (go === 'read') { const to = $(button.getAttribute('href')); to.focus({ preventScroll: true }); to.scrollIntoView(); } else if (go === 'again') startActivity(open);
  else if (go === 'model') openModel();
  else if (go === 'exercise') closeModel();
  else if (['undo', 'redo', 'previous', 'forward', 'visit', 'restart'].includes(go)) {
    const now = visit();
    if (go === 'restart') push(now, open.play.start(), false, true); else if (!travel(now, go, value)) return;
    saveQuiz(now);
    drawActivity();
    say(go === 'restart' ? 'Started again. Undo brings your work back.' : open.play.tell(now.state, data));
    if (button.disabled || button.hidden || !button.isConnected) $('.task h3').focus({ preventScroll: true });
    if (['previous','forward','visit'].includes(go) && $('.work-path').getBoundingClientRect().top < underBar()) $('.work-path').scrollIntoView();
  } else if (panels[go]) show(go);
  else if (go === 'step') step(button, underBar());
  else if (go === 'close') panel.close();
  else if (go === 'theme') { keep({ dark: !document.documentElement.classList.contains('dark') }); dark(kept.dark); }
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
panel.addEventListener('input', ({ target }) => { $('.found').innerHTML = wordList(target.value.trim().toLowerCase()); });
$('.skip').addEventListener('click', (event) => { event.preventDefault(); main.focus(); });
addEventListener('pagehide', leaveCell);
addEventListener('hashchange', route);

dark(document.documentElement.classList.contains('dark'));
route();
