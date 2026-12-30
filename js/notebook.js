// Optional, editable cells. There is no Python interpreter on the reading path.
// Edits stay in the current page and no cell runs until the reader asks.
import { examples } from './examples.js';
import { escape } from './html.js';

const drafts = new Map();
const heading = (lesson) => `${lesson.number}. ${examples[lesson.slug].title}`;
const original = (lesson) => examples[lesson.slug].code;
const source = (lesson) => drafts.get(lesson.slug) ?? original(lesson);

export function notebook(lessons) {
  const cells = lessons.flatMap((lesson) => {
    const { slug } = lesson;
    const { try: tip, why, links = [], full } = examples[slug];
    const needs = full.dependencies.length ? full.dependencies.join(', ') : 'Python standard library';
    const intro = `## ${heading(lesson)}\n\n[Open the lesson](https://learn-ai.cloudrumble.net/#${slug})\n\n${tip}`;
    const companion = `[Full Python program: ${full.title}](https://github.com/Piotr1215/learn-ai/blob/main/python/${slug}.py)\n\n${full.try}\n\nFrom a local checkout, run \`uv run python/${slug}.py\`. Requires Python 3.10+, uv, and ${needs}. uv reads the script's dependency metadata. The browser cell is a smaller MicroPython experiment; it cannot run the full program's filesystem data or third-party packages.`;
    const note = [why, companion, ...links.map(([text, url]) => `[${text}](${url})`)].join('\n\n');
    return [
      { cell_type: 'markdown', metadata: {}, id: `intro-${slug}`, source: intro },
      { cell_type: 'code', metadata: {}, id: `run-${slug}`, execution_count: null, outputs: [], source: source(lesson) },
      { cell_type: 'markdown', metadata: {}, id: `notes-${slug}`, source: note },
    ];
  });
  return { nbformat: 4, nbformat_minor: 5, metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } }, cells };
}

function download(lessons) {
  const blob = new Blob([JSON.stringify(notebook(lessons), null, 2)], { type: 'application/x-ipynb+json' });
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
  <div class="row"><a class="primary" href="#next-code">Try the first experiment</a><button type="button" class="choice" data-cell="download">Download all for Jupyter</button></div>
  <p class="sub">The notebook includes edits you made in this tab. The browser runs MicroPython. You can also use regular Python 3 in Jupyter.</p>
  ${parts.map((part, i) => `<section><h2>${escape(part.title)}</h2><ol start="${course.find(l => l.part === i).number}">${course.filter(l => l.part === i).map(l => `<li><a href="#${l.slug}-code">${escape(examples[l.slug].title)}</a></li>`).join('')}</ol></section>`).join('')}
  <a href="#home">Back to the course</a></article>`;

export function codeSection(lesson, expanded) {
  const { title, try: tip, why, links = [], full } = examples[lesson.slug];
  const needs = full.dependencies.length ? full.dependencies.join(', ') : 'Python standard library';
  const code = source(lesson);
  const rows = Math.max(6, Math.min(20, code.split('\n').length + 1));
  return `<details class="notebook"${expanded ? ' open' : ''}>
    <summary><b>Run Python in your browser</b></summary>
    <div class="cell">
      <div class="cell-intro"><h3>${escape(title)}</h3><p>${escape(tip)}</p></div>
      <div class="console">
        <div class="cell-bar"><label for="python">Python · browser example</label><button type="button" data-cell="reset">Reset code</button></div>
        <div class="code-field"><div class="code-blend" aria-hidden="true"><div class="code-paint"></div></div><div class="gutter-mask" aria-hidden="true"><div class="gutter"></div></div>
        <textarea id="python" rows="${rows}" aria-describedby="hint-python" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" wrap="off">${escape(code)}</textarea></div>
        <div class="cell-controls"><button type="button" data-cell="run">▶ Run</button><button type="button" data-cell="debug" disabled>Debug</button><button type="button" data-cell="back">← Back</button><button type="button" data-cell="step">Step →</button><button type="button" data-cell="end">Exit debug</button><span id="hint-python">Shift + Enter to run</span><button type="button" data-cell="copy">Copy code</button></div>
        <div class="cell-out"><b>Output</b><span role="status"></span></div><pre tabindex="0" aria-label="Python output">Run the cell to see the result here.</pre>
      </div>
      <section class="debug-panel" aria-label="Python replay" hidden>
        <div class="frame-count"></div><h4></h4>
        <input type="range" min="0" max="1" value="0" aria-label="Replay step">
        <p></p><dl aria-label="Variables"></dl>
      </section>
      <div class="cell-notes"><p>${escape(why)}</p>
      <p class="sub">This small example runs in a fresh copy of MicroPython on your device. Choose Debug to replay your code one line at a time. Edits last until you reload. Full programs can use local files and packages that the browser interpreter cannot access.</p>
      <section class="full-python"><h4>Full Python program</h4><p><a href="python/${lesson.slug}.py">${escape(full.title)} · open ${escape(lesson.slug)}.py</a></p><p>${escape(full.try)}</p><p>From a local repository checkout, run <code>uv run python/${escape(lesson.slug)}.py</code>. Requires Python 3.10+, uv, and ${escape(needs)}. uv reads the dependencies from the script.</p></section>
      <div class="row"><a href="#python">All Python experiments</a><button type="button" data-cell="download">Download for Jupyter</button>${links.map(([text,url])=>`<a href="${escape(url)}">${escape(text)}</a>`).join('')}</div></div>
    </div></details>`;
}

let cancel;
export function leaveCell() { cancel?.(); }

export function connectCell(root, lessons) {
  const box = root.querySelector('.notebook');
  root.querySelector('[data-cell="download"]').onclick = () => download(lessons);
  if (!box) return;
  const [lesson] = lessons;
  const edit = box.querySelector('textarea');
  const output = box.querySelector('pre');
  const status = box.querySelector('[role="status"]');
  const run = box.querySelector('[data-cell="run"]');
  const debug = box.querySelector('[data-cell="debug"]');
  let worker, timer, editor, loading;
  const prepare = () => {
    if (!box.open || loading) return;
    loading = import('./inspect.js').then(module => {
      editor = module.attach(box, edit);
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
  const start = (trace = false) => {
    if (worker) return;
    editor?.close();
    debug.disabled = true;
    const active = edit.value;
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
        const reveal = document.activeElement === run || document.activeElement === edit;
        stop(active !== edit.value ? 'Code changed since run' : data.ok ? 'Finished' : 'Check the code', data.text || 'No output. Add print() to show a value.', !data.ok);
        if (active === edit.value && trace && data.ok && data.frames?.length) {
          editor.debug(data);
          return;
        }
        if (reveal && output.getBoundingClientRect().bottom > innerHeight - 15) output.scrollIntoView({ block: 'nearest' });
      };
      runner.postMessage(trace && active.length <= 16384 ? { source: active, plan: editor.instrument(active) } : active);
    } catch { failed(); }
  };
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
    drafts.set(lesson.slug, edit.value);
    if (!worker) status.textContent = 'Edited · run to update';
  };
  box.querySelector('[data-cell="reset"]').onclick = () => {
    stop('Original code restored', 'Run the cell to see the result here.');
    drafts.delete(lesson.slug);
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
