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
  assert.equal(createHash('sha256').update(wasm).digest('hex'), '5758dd27b96b66c6235905bd797bdf449c2c6a60a3e342bcff329159c570472b');
  for (const { module } of WebAssembly.Module.imports(mod)) assert.equal(module, 'wasi_snapshot_preview1');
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


// The Python that the page had first threw away numbers that a program was still using, and a correct program stopped with a nonsense error or printed wrong numbers.
test('clearing up memory during a run never touches what the program still needs', () => {
  const churn = 'def churn():\n    for r in range(400):\n        junk = [float(i) for i in range(500)]\n    return 1.5\n';
  for (const [source, answer] of [
    [`${churn}\nprint(sum(churn() for _ in range(3)))`, '4.5'],
    [`DATA = [${Array.from({ length: 1200 }, (_, i) => i).join(',')}]\n${churn}print(churn())\nprint(len(DATA), sum(DATA))`, '1.5\n1200 719400'],
    ['total = 0.0\nfor k in range(3):\n    for r in range(400):\n        junk = [float(i) for i in range(500)]\n    total += 1.5\nprint(total)', '4.5'],
    ['def g():\n    for r in range(300):\n        yield sum([float(i) for i in range(400)])\nprint(sum(g()), max(x * 2 for x in g()), sorted(g())[0])', '23940000.0 159600.0 79800.0'],
    ['n = 0\nfor r in range(2000):\n    try:\n        x = [float(i) for i in range(50)]\n        raise ValueError(str(r))\n    except ValueError as e:\n        n += int(str(e))\nprint(n)', '1999000'],
    ['def d(n):\n    return 0.5 if n == 0 else d(n - 1) + sum([0.25] * 4)\nt = 0\nfor r in range(200): t += d(40)\nprint(t)', '8100.0'],
    // This one gave no error before. It printed other numbers.
    [`import math
def mul(A, B):
    return [[sum(a * b for a, b in zip(r, c)) for c in zip(*B)] for r in A]
A = [[math.sin(i * 3 + j) for j in range(12)] for i in range(12)]
M = A
for _ in range(25):
    M = mul(M, A)
    big = max(abs(x) for r in M for x in r)
    M = [[x / big for x in r] for r in M]
print([round(x, 6) for x in M[0][:4]])`, '[-0.603523, -0.535074, 0.02532, 0.562435]'],
  ]) assert.deepEqual(execute(mod, source), { ok: true, text: answer });
  assert.match(execute(mod, 'a = []\nwhile True: a.append([1.0] * 100)').text, /MemoryError/, 'a program that keeps everything still gets a clear answer');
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
