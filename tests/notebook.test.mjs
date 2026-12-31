import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { allActivities as course, parts } from '../js/course.js';
import { examples } from '../js/examples.js';
import { catalogue, codeSection, notebook } from '../js/notebook.js';
import { execute, runtime, inputLimit } from '../js/sandbox.js';

const wasm = readFileSync(new URL(runtime, import.meta.url));
const mod = new WebAssembly.Module(wasm);

test('the only interpreter is the pinned, local MicroPython module', () => {
  assert.equal(createHash('sha256').update(wasm).digest('hex'), '1c054a4d21d4a6589bc568821ebf562889988ddaaf8a17a2e2985a56cf228051');
  for (const { module, name } of WebAssembly.Module.imports(mod)) {
    assert.ok(module === 'wasi_snapshot_preview1' || (module === 'micropython_wasm' && ['host_result_cap', 'host_call'].includes(name)));
  }
});

test('each lesson has a runnable experiment, a deliberate edit and a portable notebook cell', () => {
  const index = catalogue(course, parts);
  const book = notebook(course);
  assert.equal(book.nbformat, 4);
  assert.equal(new Set(book.cells.map(c => c.id)).size, 3 * course.length);
  assert.equal(book.cells.length, course.length * 3);
  assert.equal(Object.keys(examples).length, course.length);
  for (const [indexInBook, lesson] of course.entries()) {
    const { number, slug } = lesson;
    const example = examples[slug];
    const page = codeSection(lesson, false);
    assert.ok(example.title && example.try && example.why && example.code);
    assert.ok(example.full.title && example.full.try && Array.isArray(example.full.dependencies));
    const full = readFileSync(new URL(`../python/${slug}.py`, import.meta.url), 'utf8');
    assert.ok(full.includes(example.full.title) && full.includes(example.full.try));
    assert.match(full, /# \/\/\/ script/);
    if (slug === 'library') {
      assert.doesNotMatch(page, /full-python|\.py"|uv run|training\.jsonl/);
      assert.match(page, /<details class="file-notebook">.*Optional/);
    } else {
      assert.ok(page.includes(`href="https://github.com/Piotr1215/learn-ai/blob/main/python/${slug}.py"`));
      assert.doesNotMatch(page,/href="python\/|uv run /);
      assert.match(page, /<details class="file-notebook"><summary>Optional[^]*data-cell="download"[^]*<\/details>/);
    }
    assert.match(page, /MicroPython/);
    const notes = book.cells[indexInBook * 3 + 2].source;
    if (slug === 'library') assert.doesNotMatch(notes, /library\.py/);
    else {
      assert.ok(notes.includes(`python/${slug}.py`));
      assert.ok(notes.includes(example.full.try));
    }
    assert.ok(index.includes('href="#' + slug + '-code"'));
    assert.match(page, /<textarea/);
    assert.match(page, /Python · browser example/);
    assert.doesNotMatch(page, /<details class="notebook" open/);
    assert.match(codeSection(lesson, true), /<details class="notebook" open/);
    const cell = book.cells[indexInBook * 3 + 1];
    assert.equal(cell.cell_type, 'code');
    assert.equal(cell.source, example.code);
    const result = execute(mod, cell.source);
    assert.equal(result.ok, true, slug + ' ' + result.text);
    assert.ok(result.text.length > 0, slug);
    assert.doesNotMatch(result.text, /Traceback|NaN|undefined/);
  }
});

test('the learner decides what the code does and a new run gets a clean interpreter', () => {
  const run = (source) => execute(mod, source);
  assert.match(run(examples.lora.code).text, /30\.0|30 %/);
  assert.match(run(examples.lora.code.replace('first = 1','first = 0')).text, /16\.2/);
  assert.deepEqual(run('name = "Maya"\nprint(name)'), { ok: true, text: 'Maya' });
  assert.match(run('print(name)').text, /NameError/);
  assert.match(run('print(').text, /SyntaxError/);
  assert.equal(run('import js').ok, false);
  assert.equal(run('print(open("index.html").read())').ok, false);
  assert.equal(run('a'.repeat(inputLimit + 1)).ok, false);
  assert.equal(run('print("a")\0').ok, false);
  assert.match(run('for i in range(5000): print("hello")').text, /Output stopped/);
  assert.equal(run('print(1+2)').text, '3');
});


test('lesson slugs keep the same examples when the curriculum is reordered', () => {
  const shuffled = [...course].reverse().map((lesson, i) => ({...lesson, number:i+1}));
  const book = notebook(shuffled);
  assert.equal(book.cells.length, course.length * 3);
  for (const [i, lesson] of shuffled.entries()) {
    assert.equal(book.cells[i*3+1].source, examples[lesson.slug].code);
    assert.ok(book.cells[i*3+2].source.includes(examples[lesson.slug].why));
  }
});

test('one weight for “not” gets half of the messages wrong, and the pairs get all of them right', () => {
  const { code, swap } = examples.layer;
  assert.equal(execute(mod, code).text.match(/wrong/g).length, 2);
  assert.doesNotMatch(execute(mod, code.replace(...swap)).text, /wrong/);
});
