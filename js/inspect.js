// Loaded when a Python cell opens. The highlighter and the replay share a
// parser, so a comment or a line inside a string can never become a step.
import { parser, classHighlighter, highlightTree } from '../runtime/lezer-00631fbd.js';
import { escape } from './html.js';

export function highlight(code) {
  const lines = [''];
  const add = (value, css) => {
    value.split('\n').forEach((part, i) => {
      if (i) lines.push('');
      if (part) lines[lines.length - 1] += css ? `<span class="${css}">${escape(part)}</span>` : escape(part);
    });
  };
  let at = 0;
  highlightTree(parser.parse(code), classHighlighter, (from, to, css) => {
    add(code.slice(at, from));
    add(code.slice(from, to), css);
    at = to;
  });
  add(code.slice(at));
  return lines.map(line => `<span class="code-line">${line || '&#8203;'}</span>`).join('');
}

// The WASI build has no sys.settrace. Record the values before each statement
// in a temporary copy. A loop revisits its body, a function only runs on call.
// MicroPython's locals() returns the module globals inside a function too, so
// pass its parameters and the local bindings in the current block explicitly.
const recorder = `def __lesson_recorder():
    from sys import stderr
    from json import dumps
    from builtins import type, str, int, float, bool, list, tuple, dict, set, repr, len, globals, Exception
    seen = [0]
    def record(line, scope, local):
        if seen[0] >= 512:
            return
        seen[0] += 1
        view = {}
        for group in (local, globals()):
            for name in group:
                if len(view) >= 24 or name.startswith("__") or name in view:
                    continue
                value = group[name]
                if value is None or type(value) in (str, int, float, bool, list, tuple, dict, set):
                    try:
                        shown = repr(value)
                        view[name] = shown[:157] + "..." if len(shown) > 160 else shown
                    except Exception:
                        pass
        stderr.write("\\x1e" + dumps([line, scope, view]) + "\\x1f")
    return record
__lesson_step = __lesson_recorder()`;

export function instrument(code) {
  const tree = parser.parse(code);
  const input = code.split('\n');
  const offsets = [0];
  for (const line of input) offsets.push(offsets.at(-1) + line.length + 1);
  const lineOf = pos => {
    let a = 0, b = input.length;
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (offsets[mid] > pos) b = mid;
      else a = mid;
    }
    return a;
  };
  const names = (node, until) => {
    const found = [];
    for (let n = node?.firstChild; n && n.name !== until; n = n.nextSibling) {
      if (n.name === 'VariableName') found.push(code.slice(n.from, n.to));
    }
    return found;
  };
  const before = new Map();
  const expression = (line, scope, locals) => {
    const entries = [...locals].map(name => `"${name}":${name}`);
    return `__lesson_step(${line}, "${scope}", {${entries.join(',')}})`;
  };
  function block(body, scope, locals) {
    for (let n = body.firstChild; n; n = n.nextSibling) {
      if (!/Statement$|Definition$|^StatementGroup$/.test(n.name)) continue;
      const i = lineOf(n.from), indent = code.slice(offsets[i], n.from);
      // A one-line suite runs at its header. A compound statement such as a
      // multiline comprehension must stay intact. Leave docstrings in place.
      if (indent.trim() || (n.name === 'ExpressionStatement' && n.firstChild?.name === 'String')) continue;
      const call = expression(i + 1, scope, locals);
      if (n.name === 'WhileStatement') {
        const pos = n.firstChild.to - offsets[i];
        input[i] = input[i].slice(0, pos) + ' ' + call + ' or' + input[i].slice(pos);
      } else {
        before.set(i, indent + call);
      }
      for (const child of n.getChildren('Body')) {
        if (n.name === 'FunctionDefinition') {
          const id = n.getChild('VariableName');
          if (id) block(child, code.slice(id.from, id.to), new Set(names(n.getChild('ParamList'))));
        } else {
          const nested = new Set(locals);
          if (scope && n.name === 'ForStatement' && child.from === n.getChild('Body').from) {
            for (const name of names(n, 'in')) nested.add(name);
          }
          block(child, scope, nested);
        }
      }
      if (scope && n.name === 'AssignStatement') {
        for (const name of names(n, 'AssignOp')) locals.add(name);
      }
      if (n.name === 'DeleteStatement') for (const name of names(n)) locals.delete(name);
    }
  }
  block(tree.topNode, '', new Set());
  const script = recorder.split('\n');
  const lineMap = Array(script.length + 1).fill(0);
  for (const [i, line] of input.entries()) {
    if (before.has(i)) { script.push(before.get(i)); lineMap.push(i + 1); }
    script.push(line);
    lineMap.push(i + 1);
  }
  script.push('__lesson_step(0, "", {})');
  return { script: script.join('\n'), lineMap };
}

// The line to change carries a mark, and so does every line that is no longer the original.
export function marks(code, original, target) {
  const known = new Set(original.split('\n')), at = code.indexOf(target), line = at < 0 ? -1 : code.slice(0, at).split('\n').length - 1;
  const wanted = target.trimEnd().split('\n').length;
  return code.split('\n').map((text, i) => (!known.has(text) ? 'edited' : line >= 0 && i >= line && i < line + wanted ? 'change-me' : ''));
}

export function attach(box, edit, original = edit.value, target = '') {
  const panel = box.querySelector('.debug-panel');
  const notes = box.querySelector('.cell-notes');
  const table = panel.querySelector('dl');
  const screen = box.querySelector('.code-paint');
  const gutter = box.querySelector('.gutter');
  const button = name => box.querySelector(`[data-cell="${name}"]`);
  const position = panel.querySelector('input');
  const output = box.querySelector('.out-now pre');
  const status = box.querySelector('.cell-out [role="status"]');
  let replay, active, selected;
  const sync = () => {
    screen.style.transform = `translate(${-edit.scrollLeft}px,${-edit.scrollTop}px)`;
    gutter.style.transform = `translateY(${-edit.scrollTop}px)`;
  };
  function paint() {
    // Let the browser use its native editor in forced colours and for pastes
    // above the interpreter's input limit.
    const short = edit.value.length <= 16384;
    box.classList.toggle('painted', short);
    screen.innerHTML = short ? highlight(edit.value) : '';
    if (short && target) marks(edit.value, original, target).forEach((mark, i) => { if (mark) screen.children[i]?.classList.add(mark); });
    gutter.textContent = Array.from({ length: screen.childElementCount }, (_, i) => i + 1).join('\n');
    sync();
  }
  function show(index) {
    const { frames, text, truncated } = replay;
    const frame = frames[index];
    const previous = frames[index - 1]?.values || {};
    const done = !frame.line;
    selected = index;
    position.value = index;
    button('back').disabled = index === 0;
    button('step').disabled = index === frames.length - 1;
    active?.classList.remove('current');
    active = screen.children[frame.line - 1];
    if (active) {
      active.classList.add('current');
      if (active.offsetTop < edit.scrollTop + 4 || active.offsetTop + active.offsetHeight > edit.scrollTop + edit.clientHeight - 4)
        edit.scrollTop = Math.max(0, active.offsetTop - edit.clientHeight / 3);
      sync();
    }
    const label = done ? 'Finished' : `Line ${frame.line} runs next${frame.scope ? ' in ' + frame.scope + '()' : ''}`;
    panel.querySelector('.frame-count').textContent = `Step ${index + 1} of ${frames.length}`;
    panel.querySelector('h4').textContent = label;
    const names = Object.keys(frame.values);
    const changed = name => previous[name] !== frame.values[name];
    const rows = names.sort((a,b) => Number(changed(b)) - Number(changed(a)) || a.localeCompare(b));
    table.scrollTop = 0;
    table.innerHTML = rows.map(name => `<div class="${changed(name) ? 'changed' : ''}"><dt>${escape(name)}${changed(name) ? '<span>changed</span>' : ''}</dt><dd>${escape(frame.values[name])}</dd></div>`).join('');
    panel.querySelector('p').textContent = !names.length && !done ? 'Step forward to see the first assignment.' :
      truncated && index === frames.length - 1 ? 'The replay reached its limit. Use Run for the full result.' :
      done ? 'These are the final values. Go back to see where they changed.' : 'Changed values come first. Step runs the highlighted line.';
    status.textContent = label;
    output.textContent = text.slice(0, frame.printed).trimEnd() || (done ? 'No output.' : 'Nothing printed yet.');
    output.scrollTop = output.scrollHeight;
  }
  function close() {
    if (!replay) return;
    replay = null;
    active?.classList.remove('current');
    box.classList.remove('debugging');
    panel.hidden = true;
    notes.hidden = false;
  }
  function debug(data) {
    replay = data;
    position.max = data.frames.length - 1;
    panel.hidden = false;
    notes.hidden = true;
    box.classList.add('debugging');
    edit.scrollLeft = edit.scrollTop = 0;
    show(0);
    if (!button('step').disabled) button('step').focus({ preventScroll: true });
    else button('end').focus({ preventScroll: true });
    const controls = box.querySelector('.cell-controls');
    if (innerWidth <= 980) box.querySelector('.code-field').scrollIntoView({ block: 'start' });
    else if (controls.getBoundingClientRect().bottom > innerHeight || controls.getBoundingClientRect().top < 70)
      controls.scrollIntoView({block:'center'});
  }
  button('back').onclick = () => show(selected - 1);
  button('step').onclick = () => show(selected + 1);
  button('end').onclick = () => {
    output.textContent = replay.text || 'No output.';
    status.textContent = 'Finished';
    close();
    button('debug').focus({ preventScroll:true });
  };
  position.oninput = () => show(Number(position.value));
  edit.addEventListener('scroll', sync);
  paint();
  return { instrument, debug, close, paint };
}
