import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { library, crawl, prepare, trainingFile } from '../js/play/collection.js';
import { pathBar, push, travel } from '../js/journey.js';
import { exerciseRecipe, fullRecipe, openProblem } from '../js/model-path.js';
import { keyboard } from '../js/data.js';
import { tryRow, rowResult, roundResult } from '../js/model-report.js';
import { ask, encode, start, teach, label, pack } from '../js/shared-model.js';
import { examples } from '../js/examples.js';
import { changed, codeSection, notebook } from '../js/notebook.js';
import { execute, runtime } from '../js/sandbox.js';
import { library as lesson } from '../js/lessons/part2.js';

const web = JSON.parse(readFileSync(new URL('../data/crawl.json', import.meta.url)));
const data = { crawl: web };
const act = (s, name, value = '') => library.act(Object.freeze(s), name, value, undefined, data);
const draw = s => library.draw(s, data);
const run = (s, steps) => steps.split(' ').reduce((state, step) => act(state, ...step.split('=')), s);
const pages = s => prepare(s, web).filter(r => !r.reason);
const sort = 'fetch finish sample file=in file=out file=in file=out file=out file=in';
const labelled = run(library.start(), sort);
const audited = act(labelled, 'finish');
const dirty = act(audited, 'clean');
const clean = run(dirty, 'rule=trim rule=unique');
const end = act(clean, 'review');
const later = act(end, 'cutoff', '1 June');

test('our first job is to make the training file. One crawl visits linked sources once', () => {
  const opening = draw(library.start());
  assert.match(lesson.where.join(' '), /build a language model, train it and use it/);
  assert.match(opening.copy, /2.64 billion pages.*84 years/);
  for (const word of ['Discussion forums', 'Web articles', 'Web archives', 'Home | Sport', 'Sent from my phone']) assert.ok(opening.board.includes(word));
  assert.equal(opening.board.match(/data-act=/g).length, 1);
  assert.equal(crawl(web).length, 50);
  const started = run(library.start(), 'fetch tick pause');
  assert.equal(draw(started).pulse, 0);
  assert.equal(act(started, 'tick'), started);
  assert.equal(act(started, 'sample'), started);
  const all = run(started, 'resume tick');
  assert.match(draw(all).head, /50 pages/);
  assert.match(draw(all).board, /Archived match preview · × 40/);
  for (const page of crawl(web)) assert.ok(draw(all).board.includes(page.title));
  assert.doesNotMatch(draw(all).board, /Riverside/);
  assert.deepEqual(all.labels, {});
});

test('each choice leaves the decision, the passage and its reason on screen with a way to undo it', () => {
  let s = run(library.start(), 'fetch finish sample');
  assert.match(draw(s).goal, /Keep facts.*Discard sales pitches, private details/);
  assert.match(draw(s).copy, /copies it to pages with similar words.*menu.*removed later/);
  const reasons = ['leak','sales pitch','final takes place','home address','list of links','opening time'];
  for (const [i, id] of web.sample.entries()) {
    const page = web.pages.find(p => p.id === id);
    assert.ok(draw(s).board.includes('data-carry') && draw(s).board.includes('data-drop'));
    assert.ok(draw(s).board.includes(page.title));
    const picked = labelled.labels[id];
    const good = act(s, 'file', picked), other = act(s, 'file', picked === 'in' ? 'out' : 'in');
    for (const state of [good, other]) {
      const shown = draw(state).board.split('file-feedback')[1];
      assert.ok(shown.includes(page.title) && shown.includes(reasons[i]), id);
      assert.ok(shown.includes(page.text.split('\n')[id === 'report' ? 1 : 0]), id);
      assert.ok(library.tell(state, data).includes(reasons[i]));
      assert.equal(state.labels[id] === 'in', shown.includes('Kept ·'));
    }
    assert.ok(draw(other).board.includes(`data-act="correct" data-value="${id}"`));
    assert.deepEqual(act(other, 'correct', id), good);
    assert.equal(s.labels[id], undefined);
    s = good;
  }
  assert.deepEqual(s, labelled);
});

test('a live filter applies the six labels to the rest. The menu hides a fact', () => {
  assert.ok(labelled.running && draw(labelled).pulse > 0);
  const running = run(labelled, 'tick pause');
  assert.ok(running.scanned > 1 && running.scanned < 50);
  assert.equal(act(running, 'tick'), running);
  assert.equal(act(running, 'clean'), running);
  assert.equal(draw(running).pulse, 0);
  let live = act(running, 'resume');
  for (let i = 0; i < 10 && live.running; i++) live = act(live, 'tick');
  assert.deepEqual(live, audited);
  assert.equal(pages(audited).length, 44);
  assert.match(draw(audited).copy, /home, news, sport, search, sign, in/);
  assert.match(draw(audited).board, /copied your “Discard” label/);
  assert.equal(prepare(audited, web).find(r => r.page.id === 'time').example.id, 'menu');
  const menu = run(clean, 'relabel=menu file=in finish');
  assert.match(draw(menu).head, /time survived/);
  assert.equal(pages({...menu, trim:false, unique:false}).length, 46);
});

test('all rules are visible. Strip a menu, recover a fact and expose an extra copy before deduplication', () => {
  const visible = draw(dirty).board.split('<details>')[0];
  assert.equal(visible.match(/data-act="rule"/g).length, 3);
  assert.match(visible, /Missing from the file.*The final starts at noon/);
  assert.match(visible, /39 copies still repeated/);
  assert.equal(act(dirty, 'review'), dirty);
  const stripped = act(dirty, 'rule', 'trim');
  assert.equal(pages(stripped).length, 45);
  assert.match(draw(stripped).board, /In your file · The final starts at noon/);
  assert.match(draw(stripped).board, /40 copies still repeated/);
  assert.equal(pages(clean).length, 5);
  assert.match(draw(clean).board, /40 copies removed/);
  assert.equal(pages(clean).filter(r => r.line === 'The final is tomorrow.').length, 1);
  assert.match(draw(clean).copy, /data-term">deduplication/);
  assert.equal(draw(clean).pages, undefined);
  const english = act(clean, 'rule', 'english');
  assert.match(draw(english).board, /Left out · “The gates open at ten/);
  assert.equal(pages(english).length, 4);
  assert.doesNotMatch(draw(act(english,'review')).pages.join(' '), /ouvrent/);
  assert.deepEqual(act(english, 'rule', 'english'), clean);
});

test('repair the actual label behind two unwanted pages while preserving the other choices', () => {
  for (const [id, stray] of [['profile', 'address'], ['advert', 'promotion']]) {
    const bad = run(clean, `relabel=${id} file=in finish clean`);
    assert.equal(pages(bad).length, 7);
    assert.deepEqual(pages(bad).filter(r => r.example.id === id).map(r => r.page.id), [id, stray]);
    assert.ok(draw(bad).board.includes(`data-act="correct" data-value="${id}"`));
    assert.equal(draw(bad).pages, undefined);
    assert.equal(act(bad, 'review'), bad);
    const repaired = act(bad, 'correct', id);
    assert.equal(bad.labels[id], 'in');
    assert.deepEqual(repaired.labels, clean.labels);
    assert.deepEqual(draw(act(repaired, 'review')).pages, draw(end).pages);
  }
});

test('every label and rule combination can reach a clean file. No unchecked file can train', () => {
  for (let mask = 0; mask < 64; mask++) for (let rules = 0; rules < 8; rules++) {
    const labels = Object.fromEntries(web.sample.map((id,i) => [id, mask & (1 << i) ? 'in' : 'out']));
    let state = {...dirty, labels, trim: !!(rules & 1), unique: !!(rules & 2), english: !!(rules & 4)};
    const kept = pages(state).map(r => r.line), safe = kept.includes('The final starts at noon.') &&
      kept.every(line => !/\||address|Buy now|Sent from/.test(line)) && new Set(kept).size === kept.length;
    assert.equal(!!draw(act(state,'review')).done, safe, JSON.stringify(state));
    if (rules !== 0) continue;
    for (let i = 0; i < 5; i++) {
      const repair = draw(state).board.match(/data-act="correct" data-value="(\w+)"/);
      if (!repair) break;
      state = act(state,'correct',repair[1]);
    }
    state = run(state, 'rule=trim rule=unique review');
    assert.equal(draw(state).done, true, `file ${mask}`);
    assert.ok(draw(act(state, 'cutoff', '1 June')).pages.includes('The final was won by Riverside.'));
  }
});

test('the cutoff changes the preview, the file, the training recipe and the question in the model inspector', () => {
  assert.deepEqual(act(later, 'cutoff', '31 May'), end);
  assert.equal(act(end, 'cutoff', '2 July'), end);
  for (const s of [end, later]) {
    const view = draw(s), file = trainingFile(pages(s)), june = s === later;
    assert.ok(view.done);
    for (const word of ['training data', 'corpus', 'knowledge cutoff']) assert.ok(view.copy.includes(`class="data-term">${word}</strong>`));
    assert.doesNotMatch(view.board + view.copy, /download|training\.jsonl|\.py|Sunday|That’s right|data-act="later"/i);
    assert.equal(view.hint, june ? '51 pages collected · 6 pages in your file' : '50 pages collected · 5 pages in your file');
    const preview = view.board.match(/<pre [^>]+>([^<]+)<\/pre>/)[1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c));
    assert.equal(preview, file);
    assert.deepEqual(view.pages, file.trim().split('\n').map(line => JSON.parse(line).text));
    assert.equal(file.includes('Riverside'), june);
    assert.match(file, /ouvrent/);
    assert.doesNotMatch(file, /The gates open|Home \||Buy now|address|Sent from/);
    const model = start(), recipe = fullRecipe('library', {model, pages:view.pages});
    assert.deepEqual(recipe.cards, view.pages.map(encode));
    const probe = recipe.probes[0];
    assert.equal(probe.target, june ? 'riverside' : 'noon');
    const after = teach(model, recipe).model;
    assert.equal(model.round, 0);
    assert.equal(after.round, 1);
    assert.equal(after.words.includes('riverside'), june);
    assert.equal(ask(after, probe.text).word, probe.target);
  }
  assert.doesNotMatch(openProblem.library, /hasn’t read/);
});

test('travel restores the exact file and a revised label replaces downstream work', () => {
  const session = { state: library.start(), past: [], future: [] };
  const show = () => pathBar(session, draw(session.state));
  const take = step => { push(session, run(session.state, step)); show(); };
  show();
  for (const step of (sort + ' finish clean rule=trim rule=unique review').split(' ')) take(step);
  const last = session.state;
  assert.ok(travel(session, 'visit', 1));
  assert.equal(Object.keys(session.state.labels).length, 5);
  assert.ok(travel(session, 'visit', 4));
  assert.equal(session.state, last);
  assert.ok(travel(session, 'visit', 1));
  take('file=out');
  assert.ok(!travel(session, 'forward'));
  assert.ok(!travel(session, 'visit', 4));
  assert.ok(travel(session, 'undo'));
  assert.equal(session.state.labels.notice, undefined);
});

test('the browser cell cleans actual samples. One explicit Jupyter export carries the selected file', () => {
  const {code,swap} = examples.library;
  const mod = new WebAssembly.Module(readFileSync(new URL(runtime, import.meta.url)));
  for (const id of ['report','copy']) assert.ok(code.includes(JSON.stringify(web.pages.find(p => p.id === id).text)));
  assert.match(execute(mod,code).text,/Before: Home \| Sport.*After: The final is tomorrow.*Extra copy removed.*Pages kept: 1 of 2/s);
  assert.match(execute(mod,changed(code,swap)).text,/Pages kept: 2 of 2/);
  const panel = codeSection(lesson, false);
  assert.doesNotMatch(panel, /open library\.py|Full Python program|download=/);
  assert.equal((panel.match(/data-cell="download"/g) ?? []).length, 1);
  assert.equal(notebook([lesson]).cells.length, 3);
  for (const s of [end, later]) {
    const file = draw(s).pages, book = notebook([lesson],file);
    assert.equal(book.cells.length, 5);
    const code = book.cells.at(-1).source;
    assert.ok(code.includes(JSON.stringify(file, null, 4)));
    assert.match(code, /for page in pages.*tokenizer.encode\(page/s);
    const program = spawnSync('python3',['-c', 'import ast,sys; ast.parse(sys.stdin.read())'],{input:code});
    assert.equal(program.status,0,program.stderr.toString());
  }
});

test('a learner can shorten the cold morning line by a word after training on the file they cleaned', () => {
  for (const input of [clean, act(clean, 'rule', 'english')]) {
    const may = act(input, 'review');
    for (const file of [may, act(may,'cutoff','1 June')]) {
      const pages = draw(file).pages, first = fullRecipe('library', {pages});
      const base = teach(start(), first).model;
      const drinks = ['iced coffee', 'mint tea'];
      const examples = exerciseRecipe(base,'train',{drinks,at:1});
      const pair = teach(base,examples).model;
      for (const trained of [0,1]) {
        const extra = exerciseRecipe(pair,'teach',{drinks,at:2,trained});
        const current = teach(pair,extra).model;
        const guess = text => label(current,ask(current,text).word);
        assert.equal(guess('On a cold morning I'),'drink');
        assert.ok(drinks.includes(guess(keyboard.line)), 'the novel combination may favour either clue');
        assert.ok(![...examples.cards,...extra.cards].some(row=>row.slice(0,-1).join(' ')===keyboard.line.toLowerCase()), 'withhold the actual test');
        assert.deepEqual(keyboard.examples.map(guess),drinks);
        assert.deepEqual(keyboard.asks.map(guess),drinks);
        assert.equal(guess('The final starts at'),'noon');
        if(file!==may) assert.equal(guess('The final was won by'),'riverside');
        if(input===clean) assert.equal(guess(keyboard.line),drinks[trained]);
      }
    }
  }
});

test('the sky predicts an unseen kitten line, then a different embedding can change just that guess', () => {
  const beginning = [start()];
  for (const source of [clean,act(clean,'rule','english')]) {
    const may = act(source,'review');
    for (const file of [may,act(may,'cutoff','1 June')]) {
      beginning.push(teach(start(),fullRecipe('library',{pages:draw(file).pages})).model);
    }
  }
  for(const model of beginning) {
    const recipe=fullRecipe('rows',{model}), [test]=recipe.probes;
    assert.equal(test.text,'The kitten drinks');
    assert.ok(!recipe.cards.some(row=>row.includes('kitten') && row.includes('drinks')));
    const {before,model:after}=teach(model,recipe);
    const round={slug:'rows',recipe,before,after}, saved=pack(after);
    assert.equal(tryRow(round,'kitten').word,'milk');
    assert.equal(tryRow(round,'cat').word,'milk');
    assert.equal(tryRow(round,'bus').word,'diesel');
    assert.equal(tryRow(round,'bogus'),undefined);
    assert.match(rowResult(round,'bus'),/The kitten drinks <mark>diesel/);
    assert.match(roundResult(round),new RegExp('row of '+after.weights.word.length/after.words.length+' numbers'));
    assert.doesNotMatch(roundResult(round),/river|bank|cove/);
    assert.deepEqual(pack(after),saved);
    if (!model.round) continue;
    assert.equal(ask(after,'The final starts at').word,'noon');

    // Take the full route to the weight lesson, including this new vocabulary.
    const drinks = ['iced coffee', 'mint tea'];
    const pair = teach(after, exerciseRecipe(after, 'train', {drinks,at:1})).model;
    for (const trained of [0,1]) {
      const current = teach(pair, exerciseRecipe(pair, 'teach', {drinks,at:2,trained})).model;
      const guess = text => label(current,ask(current,text).word);
      assert.equal(guess('On a cold morning I'),'drink');
      assert.equal(guess(keyboard.line),drinks[trained]);
      assert.deepEqual(keyboard.examples.map(guess),drinks);
      assert.equal(guess('The final starts at'),'noon');
    }
  }
});
