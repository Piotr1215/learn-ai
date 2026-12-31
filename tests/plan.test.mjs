// The lesson on costs: a bill and its assumption, a forecast from small runs, and two cases that it doesn't cover.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PLAN, bill, jobs, lossAt, scale, waiting } from '../js/play/plan.js';
import { course } from '../js/course.js';
import { fullRecipe } from '../js/model-path.js';
import { roundResult } from '../js/model-report.js';
import { start, teach, ask } from '../js/shared-model.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = { 'more-text': load('more-text') }, { sizes } = data['more-text'];
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(scale.act(s, act, value, undefined, data)), Object.freeze(scale.start()));
const view = (...steps) => scale.draw(after(...steps), data);
const share = [['move','1'],['move','3']];
const one = [...share,['bill', 'double'], ['assume', 'learn'], ['step', '1']], two = [...one, ['next', 'half'], ['step', '2']];

test('a block of text can be moved to either card, but it can’t be read twice or disappear', () => {
  for (let mask=0;mask<16;mask++) {
    const moves = [0,1,2,3].filter(i => mask & (1<<i)).map(i => ['move',String(i)]);
    const s = after(...moves), lines = jobs(s.placed);
    assert.deepEqual(lines.flat().sort(),[0,1,2,3]);
    const fits = lines.every(q => q.length <= 2);
    assert.equal(view(...moves).board.includes('data-act="bill"'), fits);
    const chosen = after(...moves,['bill','half']);
    assert.equal(!!chosen.bill,fits);
    if (fits) assert.equal(scale.act(chosen,'move','2'),chosen);
    assert.deepEqual(after(...moves,...moves),scale.start());
  }
});

test('half the days with twice the cards cost the same, unless the cards wait', () => {
  assert.equal(bill(PLAN.cards, PLAN.days), 2752512);
  assert.equal(bill(PLAN.cards * 2, PLAN.days / 2), 2752512);
  assert.ok(waiting() > 31 && waiting() < 32);
  const { board } = view(...share, ['bill', 'same'], ['assume', 'share']);
  assert.equal(board.match(/\$2\.75 million/g).length, 2);
  assert.match(board, /2,048<\/td><td>≈31\.1<\/td><td>\$3\.06 million/);
});

test('every size has twice the notes, and the steps are alike', () => {
  sizes.slice(1).forEach((x, i) => assert.ok(Math.abs(x.notes / sizes[i].notes - 2) < 0.01));
  const steps = sizes.slice(1).map((x, i) => lossAt(sizes[i]) - lossAt(x));
  steps.forEach((x) => assert.ok(x > 0.2 && x < 0.35, `${x}`));
  assert.equal(Math.min(...steps), steps.at(-1), 'the last step is the smallest');
  for (const { runs } of sizes) { const all = runs.map((r) => r.lowest); assert.ok(Math.max(...all) - Math.min(...all) < 0.05, 'three trainings agree'); }
});

test('the last size stays hidden until the reader has a forecast', () => {
  const width = `width:${((94 * lossAt(sizes.at(-1))) / lossAt(sizes[0])).toFixed(1)}%`;
  assert.doesNotMatch(view(...one).board,/Your forecast/);
  const versions = ['step','half','none'].map(x => view(...one,['next',x]).board);
  assert.equal(new Set(versions).size,3);
  assert.ok(versions.every(html=>html.includes('Your forecast') && html.includes(width)));
  assert.ok(!view(...one).board.includes(width) && view(...one, ['next', 'none']).board.includes(width));
});

test('rereading and other text break the forecast in every training', () => {
  const full = sizes.at(-1);
  for (const r of full.runs) assert.ok(r.last > r.lowest + 0.5 && r.other > 2 * r.lowest);
  assert.ok(!view(...two).done && !view(...two, ['plan', 'again']).done);
  assert.ok(view(...two,['plan','other'],['plan','notes']).done);
});

test('the older recording of the full library agrees', () => {
  assert.ok(Math.abs(load('growing').moments.find((m) => m.step === 400).loss - lossAt(sizes.at(-1))) < 0.05);
});

test('the opening asks about training at scale and keeps speed separate from learning', () => {
  const lesson = course.find(l => l.slug === 'scale');
  assert.match(lesson.question, /train a frontier model/i);
  assert.match(lesson.where.join(' '), /frontier model is/i);
  const intro = [lesson.question, lesson.job, lesson.mission, ...lesson.where, ...lesson.idea].join(' ');
  assert.doesNotMatch(intro, /\bbuy(s|ing)?\b/i);
  assert.match(intro, /cards/i);
  assert.match(intro, /text/i);
});

test('the text quotes the recording', () => {
  const text = course.find((l) => l.slug === 'scale').happened.join(' ');
  for (const x of sizes) assert.ok(text.includes(lossAt(x).toFixed(2)), `${x.notes}`);
  for (const what of ['last', 'other']) assert.ok(text.includes(lossAt(sizes.at(-1), what).toFixed(2)), what);
  assert.ok(text.includes(lossAt(sizes[0], 'other').toFixed(2)));
});

test('the run uses the same fixed-size model, training budget and pinned input files', () => {
  const d = data['more-text'];
  assert.equal(d.model.steps,800);
  assert.equal(d.model.every,20);
  assert.equal(d.model.weights,3454464);
  for (const [file, hash] of [['tools/library.txt',d.library.sha256],[d.other.text,d.other.sha256]]) {
    const bytes = readFileSync(new URL('../' + file,import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
  }
  assert.ok(d.sizes.every(size=>size.runs.length===3));
});

test('the recorded runs hand over to the reader’s actual notes and never invent an earlier animal lesson',()=>{
  const ready=view(...two,['plan','notes']);
  assert.match(ready.why,/red coat.*blue key/i);
  const recipe=fullRecipe('scale',{model:start(),state:{plan:'notes'}});
  const first=teach(start(),recipe);
  const html=roundResult({slug:'scale',recipe,before:first.before,after:first.model});
  assert.match(html,/The red coat goes on the/);
  assert.match(html,/The blue key goes on the/);
  assert.doesNotMatch(html,/The dog is|The cat is|earlier lines/i);
  const wrong=roundResult({slug:'scale',recipe,before:first.before,after:first.before});
  const mistakes=recipe.probes.filter(p=>ask(first.before,p.text).word!==p.target);
  assert.ok(mistakes.length);
  for(const probe of mistakes) assert.ok(wrong.includes('expected '+probe.target));
  assert.doesNotMatch(wrong,/Both new endings fit/);
});
