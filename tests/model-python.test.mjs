// The Python program for one correction gives the same numbers as the model on the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import * as S from '../js/shared-model.js';
import { pythonCell, pythonStep } from '../js/model-python.js';
import { execute, inputLimit, runtime } from '../js/sandbox.js';

// Keep the original in-browser MicroPython examples byte-for-byte compatible.
const small=()=>S.start(S.START,{width:16});
const names = ['coffee', 'tea'], drinks = S.teach(small(), S.recipes.drinks(names)).model, model = S.teach(drinks, S.recipes.extra(names, 0, drinks)).model;
const cold = { text: S.lines.cold, target: S.DRINKS[1] }, mod = new WebAssembly.Module(readFileSync(new URL(runtime, import.meta.url)));
const python = (code) => { const { status, stdout, stderr } = spawnSync('python3', ['-I', '-'], { input: code, encoding: 'utf8', maxBuffer:16*1024*1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }); assert.equal(status, 0, stderr); return stdout; };
const correct = (m, { text, target }, rate) => { const words = S.encode(text).slice(1 - S.LONGEST); return S.teach(m, { id: 'one', method: 'gradient', cards: [{ words: [...words, target], from: words.length }], steps: 1, rate, probes: [{ text, target }] }); };
const close = (a, b, why) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${why}: ${a} and ${b}`);
const dump = `
import json
print("@" + json.dumps([chance, slope, {"word": WORD, "place": PLACE, "ask": ASK, "offer": OFFER, "give": GIVE, "say": SAY}]))
`;

test('every slope and every weight after the step is the same as on the page', () => {
  const places = S.teach(model, S.recipes.banks()).model;
  // A usual line, one word alone, a word that stands there twice, and a line that is too long to read whole.
  for (const [m, probe, rate] of [[model, cold, 0.01], [model, { text: 'drink', target: S.DRINKS[0] }, 0.3], [places, { text: 'the river was calm. The bank was full of', target: 'money' }, 0.05], [places, { text: 'cold cold cold on a cold morning the river was calm', target: 'fish' }, 1]]) {
    const { model: after, before, slope, probes: [p] } = correct(m, probe, rate), V = m.words.length;
    const [chance, theirs, weights] = JSON.parse(python(pythonStep(m, probe, rate) + dump).split('@')[1]);
    close(chance, p.after.target, 'chance');
    let compared = 0;
    for (const name of Object.keys(slope)) {
      const columns = name === 'say' ? V : S.SIZE;
      for (const [i, row] of Object.entries(theirs[name])) row.forEach((g, j) => { const at = i * columns + j; close(g, slope[name][at], `${name} slope`); close(weights[name][i][j], after.weights[name][at], `${name} weight`); compared += 1; });
      // Whatever the program leaves out must not have moved.
      after.weights[name].forEach((x, at) => { if (!theirs[name][Math.floor(at / columns)]) assert.equal(x, before.weights[name][at], name); });
    }
    assert.ok(compared > 1000);
  }
});

test('it prints the chance before and after, and one slope found in two ways', () => {
  const saved = S.pack(model);
  const out = python(pythonStep(model, cold)), [p] = correct(model, cold, 0.01).probes, number = (pattern) => Number(out.match(pattern)[1]);
  assert.match(out, /^Line: on a cold morning i drink\nTarget: tea\n/);
  assert.equal(number(/Before: chance ([\d.]+)%/), Number((100 * p.before.target).toFixed(2)));
  assert.equal(number(/After: chance ([\d.]+)%/), Number((100 * p.after.target).toFixed(2)));
  const [worked, measured] = [number(/backwards: +(\S+)/), number(/nudging: +(\S+)/)];
  assert.ok(Math.abs(worked) > 0.01 && Math.abs(worked - measured) <= 2e-5, `${worked} ${measured}`);
  assert.match(python(pythonStep(model, cold, 1000)), /After: chance/, 'a step that is far too big still prints');
  assert.deepEqual(S.pack(model), saved);
});

test('the short version fits in the cell on the page and says the same there', () => {
  const places = S.teach(model, S.recipes.banks()).model;
  for (const [m, probe, rate] of [[model, cold, 0.01], [model, cold, 1000], [drinks, { text: 'drink', target: S.DRINKS[0] }, 0.01], [places, cold, 0.01], [places, { text: 'the river was calm. The bank', target: 'was' }, 0.01]]) {
    const code = pythonCell(m, probe, rate), run = execute(mod, code);
    assert.ok(new TextEncoder().encode(code).length <= inputLimit);
    assert.ok(run.ok, run.text);
    assert.equal(run.text, python(code).trimEnd(), 'both kinds of Python say the same');
    const { before } = correct(m, probe, rate).probes[0], shown = Number(run.text.match(/Before: chance ([\d.]+)%/)[1]) / 100;
    assert.ok(Math.abs(shown - before.target) < 0.02, `${shown} ${before.target}`);
  }
  assert.equal(pythonCell(places, { text: 'the river was calm. The bank was', target: 'full' }), null, 'too many words in the line');
  const words = Array.from({ length: 300 }, (_, i) => `word${i}`), big = S.prepare(model, { cards: [['my', 'cup']], words });
  assert.equal(pythonCell(big, cold), null, 'too many words for the cell');
  assert.match(python(pythonStep(big, cold)), /After: chance/);
});

test('a typed name stays a name, and bad input is refused', () => {
  for (const name of ['"); import os #', "it's \\ \n new", '☕ thé', '\ud800', '\u2028x']) {
    const m = S.teach(small(), S.recipes.drinks([name, 'tea'])).model;
    assert.match(python(pythonStep(m, { ...cold, target: S.DRINKS[0] })), /After: chance/);
  }
  const was = JSON.stringify(S.pack(model));
  assert.throws(() => pythonStep(model, { text: 'my giraffe', target: S.DRINKS[0] }), /doesn’t know: my, giraffe/);
  assert.throws(() => pythonStep(model, { ...cold, target: 'giraffe' }), /doesn’t know/);
  assert.throws(() => pythonStep(model, { ...cold, text: ' ' }), /no word/);
  for (const rate of [0, -1, NaN, Infinity, '1; import os']) assert.throws(() => pythonStep(model, cold, rate), /step size/);
  assert.equal(JSON.stringify(S.pack(model)), was);
});

test('the chart download moves just the chosen output weight, on a fresh or trained model', async()=>{
  const {animalRecipe}=await import('../js/model-animals.js');
  const dog=S.teach(model,animalRecipe('dog')).model;
  const cat=S.teach(dog,animalRecipe('loss')).model;
  for (const net of [small(),S.start(),cat]) {
    const recipe=animalRecipe('descent',net), {onlySay,rate,probes:[probe]}=recipe;
    const {before,model:after,probes:[expected]}=S.teach(net,recipe);
    const code=pythonStep(before,probe,rate,{onlySay});
    const [chance,,weights]=JSON.parse(python(code+dump).split('@')[1]);
    close(chance,expected.after.target,'one-weight prediction');
    for (const [name,rows] of Object.entries(weights)) {
      const n=name==='say'?before.words.length:S.widthOf(before);
      for(const [i,row] of Object.entries(rows)) row.forEach((v,j)=>close(v,after.weights[name][i*n+j],name));
    }
    for (const invalid of [-1,0.2,onlySay+1,Infinity]) assert.throws(()=>pythonStep(before,probe,rate,{onlySay:invalid}));
  }
});

test('the notebook carries the full wide model and rounds its updates to the same float32 weights',()=>{
  const ready=S.prepare(S.start(),S.recipes.drinks(names));
  assert.equal(pythonCell(ready,cold,0.01),null);
  const result=correct(ready,cold,0.01);
  const [chance,theirs,weights]=JSON.parse(python(pythonStep(ready,cold)+dump).split('@')[1]);
  close(chance,result.probes[0].after.target,'wide prediction');
  let checked=0;
  for (const [name,rows] of Object.entries(weights)) {
    const n=name==='say'?ready.words.length:S.widthOf(ready);
    for(const [i,row] of Object.entries(rows)) row.forEach((v,j)=>{
      assert.equal(v,result.model.weights[name][i*n+j],name);
      close(theirs[name][i][j],result.slope[name][i*n+j],name);
      checked++;
    });
  }
  assert(checked>95000);
});

test('the exact Python step also changes the neurons added by Neural network', () => {
  const ready=S.teach(S.start(),{...S.recipes.drinks(names), neurons:64,steps:5}).model;
  const result=correct(ready,cold,0.03), after=result.model;
  const [chance,theirs,weights]=JSON.parse(python(pythonStep(ready,cold,0.03)+dump.replace('"say": SAY','"say": SAY, "up": UP, "down": DOWN')).split('@')[1]);
  close(chance,result.probes[0].after.target,'prediction with a layer');
  for(const name of Object.keys(ready.weights)) {
    const n=name==='up'?S.neuronsOf(ready):name==='say'?ready.words.length:S.widthOf(ready);
    assert(result.slope[name].some(x=>x!==0),name);
    for(const [i,row] of Object.entries(weights[name])) row.forEach((v,j)=>{
      assert.equal(v,after.weights[name][i*n+j],name);
      close(theirs[name][i][j],result.slope[name][i*n+j],name);
    });
  }
});
