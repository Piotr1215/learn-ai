// Optional, editable cells. There is no Python interpreter on the reading path.
// Edits stay in the current page and no cell runs until the reader asks.
import { examples } from './examples.js';
import { notebookBar } from './notebook-slot.js';
import { escape } from './html.js';
import { pythonStep } from './model-python.js';

const drafts = new Map();
export function forgetModelCells() {
  for (const key of drafts.keys()) if (!Object.hasOwn(examples,key)) drafts.delete(key);
}
const exampleFor = lesson => lesson.experiment ?? examples[lesson.slug];
const draftKey = lesson => lesson.experiment?.code ?? lesson.slug;
export function withWeights(lesson, code, rate) {
  if (!code) return lesson;
  const other = rate === 0.1 ? 0.01 : 0.1;
  return { ...lesson, experiment: { ...examples[lesson.slug], code,
    title: 'Run one correction on your own model',
    from: 'This uses your actual word list and a copy of the weights from before the step. The browser rounds the numbers to fit. The optional Jupyter notebook keeps full precision.',
    try: 'Change the step size. Compare the chance of your word and the error before and after the correction.',
    swap: [`RATE = ${rate} `, `RATE = ${other} `],
    why: 'Python changes its own copy. The training history in the lesson stays the same.'
  } };
}
const heading = (lesson) => `${lesson.optional ? 'Optional experiment' : lesson.number}. ${exampleFor(lesson).title}`;
const original = (lesson) => exampleFor(lesson).code;
// The suggested edit as a pair: what stands there, and what to put in its place.
export const changed = (code, [was, now]) => (code.split(was).length === 2 ? code.replace(was, () => now) : null);
const chip = (text) => escape(text.trim().replace(/\n\s+/g, '\n'));
// The brackets that close a list are part of the change in the code, but not of what the reader should see change.
const spare = (text) => (text.match(/[\])}]/g) ?? []).length > (text.match(/[[({]/g) ?? []).length;
export function shown([was, now]) {
  let a = was.trimEnd(), b = now.trimEnd();
  while (a.at(-1) === b.at(-1) && /[\])}]/.test(a.at(-1)) && spare(a) && spare(b)) { a = a.slice(0, -1).trimEnd(); b = b.slice(0, -1).trimEnd(); }
  return [chip(a), chip(b)];
}
function packages({dependencies}) {
  const torch=dependencies.some(item=>item.startsWith('torch=='));
  const needs=torch ? 'Python 3.11+ and uv. uv installs PyTorch and NumPy' :
    dependencies.length ? 'Python 3.10+ and uv. uv installs NumPy' : 'Python 3.10+ and uv';
  return `Requires ${needs}.`;
}
const prose = (text) => escape(text).replace(/`([^`]+)`/g, '<code>$1</code>');
const source = (lesson) => drafts.get(draftKey(lesson)) ?? original(lesson);

// Only a file that has passed the exercise checks goes into the optional notebook.
// The learner can run the short cleanup experiment without installing anything.
export function notebook(lessons, pages, step) {
  const cells = lessons.flatMap((lesson) => {
    const { slug } = lesson;
    const { from, try: tip, why, links = [], full } = exampleFor(lesson);
    const intro = `## ${heading(lesson)}\n\n[Open the lesson](https://learn-ai.cloudrumble.net/#${slug})\n\n${from}\n\n${tip}`;
    const companion = `[Full Python program: ${full.title}](https://github.com/Piotr1215/learn-ai/blob/main/python/${slug}.py)\n\n${full.try}\n\nFrom a local checkout, run \`uv run python/${slug}.py\`. ${packages(full)} uv reads the script's dependency metadata. The browser cell is a smaller MicroPython experiment; it cannot run the full program's filesystem data or third-party packages.`;
    const note = [why, ...(slug === 'library' ? [] : [companion]), ...links.map(([text, url]) => `[${text}](${url})`)].join('\n\n');
    return [
      { cell_type: 'markdown', metadata: {}, id: `intro-${slug}`, source: intro },
      { cell_type: 'code', metadata: {}, id: `run-${slug}`, execution_count: null, outputs: [], source: source(lesson) },
      { cell_type: 'markdown', metadata: {}, id: `notes-${slug}`, source: note },
    ];
  });
  if (lessons.length === 1 && hasStep(lessons[0],step)) {
    const {before,recipe} = step;
    cells.push(
      { cell_type: 'markdown', metadata: {}, id: 'my-step', source: '## Your training step\n\nRun the last correction from this lesson with your word list and starting weights. Change RATE to try another step size. The model on the page stays as it was.' },
      { cell_type: 'code', metadata: {}, id: 'run-my-step', execution_count: null, outputs: [], source: pythonStep(before, recipe.probes[0], recipe.rate, {onlySay:recipe.onlySay}) },
    );
  }
  if (pages?.length && lessons.some(lesson => lesson.slug === 'library')) {
    cells.push(
      { cell_type: 'markdown', metadata: {}, id: 'my-file', source: `## Optional · Turn your ${pages.length} pages into numbers\n\nThese are the texts from your training file. The next cell uses the Qwen3 tokenizer, which splits words differently from the tiny model in your browser. The first run downloads the tokenizer. If needed, install the package in a separate cell with %pip install transformers.` },
      { cell_type: 'code', metadata: {}, id: 'tokenize-my-file', execution_count: null, outputs: [], source: `from transformers import AutoTokenizer

pages = ${JSON.stringify(pages, null, 4)}
tokenizer = AutoTokenizer.from_pretrained(
    "Qwen/Qwen3-0.6B", revision="c1899de289a04d12100db370d81485cdf75e47ca"
)
for page in pages:
    print(page)
    print(tokenizer.encode(page, add_special_tokens=False))` },
    );
  }
  return { nbformat: 4, nbformat_minor: 5, metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } }, cells };
}

function hasStep(lesson,round) {
  const r = round?.recipe;
  return round?.slug === lesson.slug && r?.method === 'gradient' && r.steps === 1 && r.cards.length === 1 && r.probes.length > 0;
}
export function stepNote(root,lesson,round) {
  const note = root.querySelector('[data-step-note]');
  if (note) note.hidden = !hasStep(lesson,round);
}

function download(lessons, pages, step) {
  const blob = new Blob([JSON.stringify(notebook(lessons, pages, step), null, 2)], { type: 'application/x-ipynb+json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (lessons.length === 1 ? `learn-ai-${lessons[0].slug}` : 'learn-ai') + '.ipynb';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export const catalogue = (course, parts) => `<article class="plain catalogue">
  <h1 tabindex="-1">Python experiments</h1>
  <p>Run a small experiment from any lesson. Change the code and run it again to see what your change did. All you need is this browser.</p>
  <div class="row"><a class="primary" href="#${course[0].slug}-code">Try the first experiment</a><button type="button" class="choice" data-cell="download">Download all for Jupyter</button></div>
  <p class="sub">The notebook includes edits you made in this tab. The browser runs MicroPython. You can also use regular Python 3 in Jupyter.</p>
  ${parts.map((part, i) => `<section><h2>${escape(part.title)}</h2><ol start="${course.find(l => l.part === i).number}">${course.filter(l => l.part === i && !l.optional).map(l => `<li><a href="#${l.slug}-code">${escape(examples[l.slug].title)}</a></li>`).join('')}</ol></section>`).join('')}
  ${course.some(l=>l.optional) ? `<section><h2>Optional experiments</h2><ul>${course.filter(l=>l.optional).map(l=>`<li><a href="#${l.slug}-code">${escape(examples[l.slug].title)}</a></li>`).join('')}</ul></section>` : ''}
  <a href="#home">Back to the course</a></article>`;

export function codeSection(lesson, expanded) {
  return notebookBar(expanded,cellBody(lesson));
}
export function cellBody(lesson) {
  const { title, from, try: tip, swap: [was, now], why, links = [] } = exampleFor(lesson);
  const code = source(lesson);
  const rows = Math.max(6, Math.min(20, code.split('\n').length + 1));
  return `<div class="cell">
      <div class="cell-intro"><h3>${escape(title)}</h3><p>${prose(from)}</p>
        <p class="cell-tip"><b>Your change.</b> ${escape(tip)}</p>
        <div class="cell-swap"><code class="was">${shown([was, now])[0]}</code><span aria-hidden="true">→</span><span class="sr">becomes</span>${now.trim() ? `<code class="now">${shown([was, now])[1]}</code>` : '<em>nothing</em>'}<button type="button" class="choice" data-cell="swap">Make this change and run it</button></div></div>
      <div class="console">
        <div class="cell-bar"><label for="python">Python · browser example</label><button type="button" data-cell="reset">Reset code</button></div>
        <div class="code-field"><div class="code-blend" aria-hidden="true"><div class="code-paint"></div></div><div class="gutter-mask" aria-hidden="true"><div class="gutter"></div></div>
        <textarea id="python" rows="${rows}" aria-describedby="hint-python" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" wrap="off">${escape(code)}</textarea></div>
        <div class="cell-controls"><button type="button" data-cell="run">▶ Run</button><button type="button" data-cell="debug" disabled>Debug</button><button type="button" data-cell="back">← Back</button><button type="button" data-cell="step">Step →</button><button type="button" data-cell="end">Exit debug</button><span id="hint-python">Shift + Enter to run</span><button type="button" data-cell="copy">Copy code</button></div>
        <div class="outs"><div class="out-now"><div class="cell-out"><b>Output</b><span role="status"></span></div><pre tabindex="0" role="region" aria-label="Python output">Run the cell to see the result here.</pre></div>
        <div class="out-first" hidden><div class="cell-out"><b>Before your change</b></div><pre tabindex="0" aria-label="Output of the original code"></pre></div></div>
      </div>
      <section class="debug-panel" aria-label="Python replay" hidden>
        <div class="frame-count"></div><h4></h4>
        <input type="range" min="0" max="1" value="0" aria-label="Replay step">
        <p></p><dl aria-label="Variables"></dl>
      </section>
      <div class="cell-notes"><p>${escape(why)}</p>
      <p class="sub">This example runs in MicroPython in your browser. Choose Debug to see each step. Edits last until you reload.</p>
      <details class="file-notebook"><summary>Optional · Try the code in Jupyter</summary>
        ${lesson.slug === 'library' ? '<p data-file-note>Finish preparing your file to include your own pages in the notebook.</p>' : `<p data-step-note hidden>This notebook includes a copy of your latest training step in this lesson, with your word list and the exact weights it used.</p>
        <p>The notebook includes the example above and a link to the <a href="https://github.com/Piotr1215/learn-ai/blob/main/python/${lesson.slug}.py">full Python program</a>.</p>`}
        <button type="button" class="choice" data-cell="download">Download for Jupyter</button>
      </details>
      <div class="row"><a href="#python">All Python experiments</a>${links.map(([text,url])=>`<a href="${escape(url)}">${escape(text)}</a>`).join('')}</div></div>
    </div>`;
}

let cancel;
export function leaveCell() { cancel?.(); }

export function fileNote(root, pages) {
  const note = root.querySelector('[data-file-note]');
  if (note) note.textContent = pages?.length ?
    `The notebook includes the cleanup example and all ${pages.length} pages in your file. In Jupyter you can run a tokenizer to turn each page into numbers. That optional step uses Python’s transformers package and downloads Qwen’s tokenizer the first time.` :
    'The notebook includes the cleanup example. Finish preparing your file to include your own pages and try a tokenizer on them.';
}

export function connectCell(root, lessons, getPages = () => undefined, getStep = () => undefined) {
  const box = root.querySelector('.notebook');
  root.querySelector('[data-cell="download"]').onclick = () => download(lessons, getPages(), getStep());
  if (!box) return;
  const [lesson] = lessons;
  const edit = box.querySelector('textarea');
  const output = box.querySelector('.out-now pre'), before = box.querySelector('.out-first');
  let first; // what the original code printed
  const status = box.querySelector('[role="status"]');
  const run = box.querySelector('[data-cell="run"]');
  const debug = box.querySelector('[data-cell="debug"]'), swap = box.querySelector('[data-cell="swap"]');
  let worker, timer, editor, loading;
  const prepare = () => {
    if (!box.open || loading) return;
    loading = import('./inspect.js').then(module => {
      editor = module.attach(box, edit, original(lesson), exampleFor(lesson).swap[0]);
      debug.disabled = !!worker;
    }).catch(() => {
      box.classList.remove('painted');
      debug.hidden = true;
      status.textContent = 'Debug unavailable. You can still use Run.';
    });
  };
  prepare();
  function stop(message = 'Stopped', text = 'Run again when you’re ready.', error = false) {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    cancel = null;
    run.textContent = '▶ Run';
    debug.disabled = !editor;
    status.textContent = message;
    output.textContent = text;
    output.classList.toggle('failed', error);
  }
  // Put the original result beside the new one and mark the lines that are new.
  const compare = (text) => {
    before.querySelector('pre').textContent = first;
    before.hidden = false;
    const known = first.split('\n');
    output.replaceChildren(...text.split('\n').flatMap((line, i) => {
      const span = document.createElement('span');
      span.textContent = line;
      if (!known.includes(line)) span.className = 'differs';
      return i ? ['\n', span] : [span];
    }));
    if (text === first) status.textContent = 'Finished · same result as before';
  };
  const start = (trace = false) => {
    if (worker) return;
    editor?.close();
    before.hidden = true;
    debug.disabled = true;
    const active = edit.value, edited = active !== original(lesson);
    if (edited && !trace && first === undefined) launch(original(lesson), false, () => launch(active, trace, finish));
    else launch(active, trace, finish);
    function finish(ok, text) {
      if (!ok || trace) return;
      if (!edited) first = text; else if (first !== undefined) compare(text);
    }
  };
  function launch(active, trace, then) {
    const baseline = active !== edit.value;
    status.textContent = 'Loading Python…';
    output.textContent = '';
    run.textContent = '■ Stop';
    cancel = () => stop();
    const failed = () => stop('Unavailable', 'Couldn’t load Python. Try again or download this example for Jupyter.', true);
    try {
      const url = import.meta.resolve ? import.meta.resolve('./sandbox.js') : new URL('./sandbox.js', import.meta.url);
      const runner = new Worker(url, { type: 'module' });
      worker = runner;
      timer = setTimeout(failed, 15000);
      runner.onerror = (error) => { error.preventDefault(); if (worker === runner) failed(); };
      runner.onmessage = ({ data }) => {
        if (worker !== runner) return;
        if (data.ready) {
          status.textContent = 'Running…';
          clearTimeout(timer);
          timer = setTimeout(() => stop('Time limit', 'Stopped after three seconds. Check whether a loop can finish.', true), 3000);
          return;
        }
        if (baseline) {
          clearTimeout(timer);
          runner.terminate();
          worker = null;
          if (data.ok) first = data.text;
          then();
          return;
        }
        const reveal = [run, edit, swap].includes(document.activeElement);
        stop(active !== edit.value ? 'Code changed since run' : data.ok ? 'Finished' : 'Check the code', data.text || 'No output. Add print() to show a value.', !data.ok);
        then(data.ok, data.text);
        if (active === edit.value && trace && data.ok && data.frames?.length) {
          editor.debug(data);
          return;
        }
        if (reveal && output.getBoundingClientRect().bottom > innerHeight - 15) output.scrollIntoView({ block: 'nearest' });
      };
      runner.postMessage(trace && active.length <= 16384 ? { source: active, plan: editor.instrument(active) } : active);
    } catch { failed(); }
  }
  debug.onclick = () => start(true);
  run.onclick = () => worker ? stop() : start();
  edit.onkeydown = (event) => {
    if (event.key === 'Enter' && event.shiftKey) { event.preventDefault(); start(); }
    else if (event.key === 'Enter' && !event.isComposing && edit.selectionStart === edit.selectionEnd) {
      const line = edit.value.slice(0, edit.selectionStart).split('\n').at(-1);
      const indent = line.match(/^[ \t]*/)[0] + (line.trimEnd().endsWith(':') ? '    ' : '');
      if (indent) { event.preventDefault(); edit.setRangeText('\n' + indent, edit.selectionStart, edit.selectionEnd, 'end'); edit.dispatchEvent(new Event('input')); }
    }
  };
  edit.oninput = () => {
    editor?.close();
    editor?.paint();
    drafts.set(draftKey(lesson), edit.value);
    if (!worker) status.textContent = 'Edited · run to update';
  };
  swap.onclick = () => {
    const change = exampleFor(lesson).swap, code = changed(edit.value, change);
    // Never overwrite what the reader has written.
    if (code === null && edit.value !== changed(original(lesson), change)) { status.textContent = 'You have changed that line. Reset the code first.'; status.scrollIntoView({ block: 'nearest' }); return; }
    if (worker) stop();
    if (code !== null) { edit.value = code; edit.oninput(); }
    start();
  };
  box.querySelector('[data-cell="reset"]').onclick = () => {
    before.hidden = true;
    stop('Original code restored', 'Run the cell to see the result here.');
    drafts.delete(draftKey(lesson));
    edit.value = original(lesson);
    edit.scrollTop = edit.scrollLeft = 0;
    editor?.close();
    editor?.paint();
  };
  box.querySelector('[data-cell="copy"]').onclick = async () => {
    try { await navigator.clipboard.writeText(edit.value); status.textContent = 'Code copied'; }
    catch { edit.focus(); edit.select(); status.textContent = 'Selected · use Copy'; }
  };
  box.ontoggle = () => { if (box.open) prepare(); else if (worker) stop(); };
}
