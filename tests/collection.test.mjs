import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { library, crawl, prepare } from '../js/play/collection.js';
import { pathBar, push, travel } from '../js/journey.js';

const web = JSON.parse(readFileSync(new URL('../data/crawl.json', import.meta.url)));
const pickup = JSON.parse(readFileSync(new URL('../data/pickup.json', import.meta.url)));
const data = { crawl: web, pickup };
const act = (s, name, value = '') => library.act(Object.freeze(s), name, value, undefined, data);
const draw = s => library.draw(s, data);
const run = (s, steps) => steps.split(' ').reduce((state, step) => act(state, ...step.split('=')), s);
const pages = s => prepare(s, web).filter(r => !r.reason);
const sort = 'fetch finish sample file=in file=out file=in file=out file=out file=in';
const labelled = run(library.start(), sort);
const audited = act(labelled, 'finish');
const end = run(audited, 'clean finish');
// The file is ready, and only the question about its last day is left.
const ready = view => view.board.includes('data-act="later"');
const raw = s => pages({ ...s, trim: false, unique: false, english: false });
const file = s => decodeURIComponent(draw(s).board.match(/charset=utf-8,([^"]+)"/)[1]);

test('only a clean file reaches training, after the reader has met its cutoff', () => {
  assert.equal(draw(audited).pages, undefined);
  assert.equal(draw(end).done, false);
  assert.match(draw(end).board, /Next month the shop opens on Sundays/);
  assert.equal(act(audited, 'later', 'old'), audited);
  for (const guess of ['old', 'new']) {
    const asked = act(end, 'later', guess), view = draw(asked);
    assert.ok(view.done);
    assert.match(view.copy, /knowledge cutoff/);
    assert.deepEqual(view.pages, file(end).trim().split('\n').map(line => JSON.parse(line).text));
    assert.equal(act(asked, 'later', 'old'), asked);
  }
});

test('one crawl collects three sites, following a cycle only once. Inspect a paused delivery', () => {
  const opening = draw(library.start());
  assert.equal(opening.actions, '');
  assert.equal(opening.board.match(/data-act=/g).length, 1);
  assert.equal(crawl(web).length, 50);
  const started = run(library.start(), 'fetch tick pause');
  assert.equal(draw(started).pulse, 0);
  assert.equal(act(started, 'tick'), started);
  assert.equal(act(started, 'sample'), started);
  assert.match(draw(started).board, /46 pages .*39 extra copies/);
  const all = run(started, 'resume tick');
  assert.match(draw(all).board, /50 pages · 11 distinct texts · 39 extra copies/);
  assert.match(draw(all).board, /Market news · × 40/);
  for (const p of web.pages) assert.ok(draw(all).board.includes(p.title));
  assert.deepEqual(all.labels, {});
  const first = draw(act(all, 'sample'));
  assert.match(first.copy, /6 examples from 50 pages/);
  assert.match(opening.board, /account records are made up.*without visiting a shop/);
  assert.match(opening.board,/Simulate collecting/);
  assert.match(first.copy, /browser runs the filter/);
  assert.match(draw(run(library.start(), 'fetch finish sample file=in file=out file=in')).board, /Account statement .fictional./);
  const last = draw(run(library.start(), sort.slice(0, -8)));
  assert.match(last.board, /French, shown in English.*Wednesday to Saturday/);
  assert.doesNotMatch(last.board, /mercredi/);
});

test('the sixth decision starts a live filter. Pause it and inspect what caused a lost pickup time', () => {
  assert.ok(labelled.running && draw(labelled).pulse > 0);
  const running = run(labelled, 'tick pause');
  assert.ok(running.scanned > 1 && running.scanned < 50);
  assert.equal(act(running, 'tick'), running);
  assert.equal(act(running, 'clean'), running);
  assert.equal(draw(running).pulse, 0);
  let live = act(running, 'resume');
  for (let i = 0; i < 10 && live.running; i++) live = act(live, 'tick');
  assert.deepEqual(live, audited);
  assert.equal(raw(audited).length, 44);
  assert.match(draw(audited).board, /6 shared words · home, shop, basket, log, in, help/);
  assert.match(draw(audited).head, /discarded the pickup time/);
  assert.match(draw(audited).board, /filter copied your “Discard” label/);
  assert.equal(draw(audited).board.match(/data-act=/g).length, 1);
  const kept = run(end, 'relabel=bank file=in finish clean finish');
  assert.equal(raw(kept).length, 46);
  assert.deepEqual(pages(kept).filter(r => r.example.id === 'bank').map(r => r.page.id), ['bank', 'invoice']);
  assert.equal(labelled.labels.bank, 'out');
  assert.equal(Object.keys(kept.labels).length, 6);
  assert.ok(!ready(draw(kept)));
  assert.match(draw(act(kept, 'blame', 'bank')).board, /“Last payment \(fictional\)” has 5 words in common/);
  assert.ok(ready(draw(run(kept, 'relabel=bank file=out finish clean finish'))));
});

test('a single repair changes the source label for both fictional accounts and exposes what changed', () => {
  const puzzled = run(end, 'relabel=bank file=in finish clean finish'), warned = act(puzzled, 'blame', 'bank');
  const view = draw(warned);
  assert.match(view.board, /Remove both fictional account pages/);
  assert.match(view.copy, /fictional account details/);
  assert.doesNotMatch(view.board, /download="training.jsonl"/);
  assert.equal(view.pages,undefined);
  assert.equal(act(warned,'repair','other'),warned);
  const repaired = run(warned,'repair=bank finish');
  assert.equal(warned.labels.bank,'in');
  assert.equal(repaired.labels.bank,'out');
  assert.match(draw(repaired).board,/Removed Account statement .*Last payment/);
  assert.equal(file(repaired),file(end));
  assert.ok(ready(draw(repaired)));
});

test('a bad label is a puzzle: the page shows a stray page and names the cause only after the reader finds it', () => {
  for (const [id, tag, stray, word] of [['bank', 'in', 'Last payment', 'account'], ['advert', 'in', 'Offer', 'buy'], ['notice', 'out', 'Teapot workshop', 'boutique']]) {
    const bad = run(end, `relabel=${id} file=${tag} finish clean finish`), first = draw(bad), open = first.board.split('<details')[0];
    assert.ok(open.includes(stray), id);
    assert.doesNotMatch(open, /data-act="repair"|decided about both/, id);
    assert.equal(act(bad, 'repair', id), bad, 'no repair before the cause is found');
    const wrong = draw(act(bad, 'blame', 'book'));
    assert.match(wrong.copy, /in common with this page.*Another example has more/, id);
    assert.doesNotMatch(wrong.board.split('<details')[0], /data-act="repair"/, id);
    const found = draw(act(bad, 'blame', id)).board;
    assert.match(found, new RegExp(`words in common with it: [^.]*\\b${word}\\b`), id);
    assert.match(found, /data-act="repair"/, id);
    for (const other of ['Flash sale', 'Account statement', 'Opening days'].filter(x => !found.includes(`label · ${x}`))) assert.ok(!found.split('<details')[0].includes(other), `${id} gives ${other} away`);
  }
});

test('each flagged training file has a visible route to a clean download', () => {
  for (let mask = 0; mask < 64; mask++) {
    const labels = Object.fromEntries(web.sample.map((id,i)=>[id,mask & 1 << i ? 'in' : 'out']));
    let state = {...end, labels, unique:false, english:true, trim:false};
    for (let i=0; i<4 && !ready(draw(state)); i++) {
      const shown = draw(state).board.split('<details')[0];
      // With a wrong label, the reader first finds the example that the filter copied.
      if (/data-act="blame"/.test(shown)) state = web.sample.map(id => act(state, 'blame', id)).find(next => /data-act="repair"/.test(draw(next).board));
      const button = /data-act="(repair|resetRules)" data-value="([^"]*)"/.exec(draw(state).board.split('<details')[0]);
      assert.ok(button, shown);
      state = act(act(state,button[1],button[2]),'finish');
    }
    assert.ok(ready(draw(state)), String(mask));
  }
});

test('cleanup strips the menu, saves the pickup time and tests both facts without a quiz', () => {
  let paused = run(audited, 'clean tick pause');
  assert.equal(act(paused, 'tick'), paused);
  paused = act(paused, 'resume');
  for (let i = 0; i < 10 && paused.running; i++) paused = act(paused, 'tick');
  assert.deepEqual(paused, end);
  assert.equal(pages(end).length, 6);
  assert.equal(pages(end).find(r => r.page.id === 'pickup').line, 'Last pickup is at 4 pm.');
  assert.ok(pages(end).every(r => !/\||Balance|BUY NOW/.test(r.line)));
  assert.match(draw(end).copy, /Wednesday to Saturday.*4 pm/);
  assert.match(draw(end).board, /Market news · × 39/);
  assert.ok(ready(draw(end)));
  const missed = run(end, 'rule=trim finish');
  assert.equal(pages(missed).length, 5);
  assert.match(draw(missed).copy, /Time missing/);
  const repeats = run(end, 'rule=unique finish');
  assert.equal(pages(repeats).length, 45);
  assert.match(draw(repeats).copy, /repeated pages/);
  const english = run(end, 'rule=english finish');
  assert.match(draw(english).board, /6 pages → 4 pages.*Removed Opening days, Teapot workshop/);
  assert.equal(pages(english).length, 4);
  assert.match(draw(english).board, /English-only/);
  assert.match(draw(english).copy, /Opening days missing/);
  const revised = run(english, 'resetRules finish');
  assert.equal(revised.labels, labelled.labels);
  assert.ok(ready(draw(revised)));
  assert.match(draw(revised).board, /4 pages → 6 pages.*Added Opening days, Teapot workshop/);
  assert.equal(file(revised), file(end));
});

test('check every label assignment and every cleanup rule combination against the actual lines', () => {
  for (let mask = 0; mask < 64; mask++) for (let rules = 0; rules < 8; rules++) {
    const labels = Object.fromEntries(web.sample.map((id,i) => [id, mask & (1 << i) ? 'in' : 'out']));
    const s = { ...end, labels, trim: !!(rules & 1), unique: !!(rules & 2), english: !!(rules & 4) };
    const lines = pages(s).map(r => r.line);
    const good = lines.some(t => t.includes('mercredi')) && lines.some(t => t.includes('4 pm')) &&
      lines.every(t => !/\||Balance|BUY NOW/.test(t)) && new Set(lines).size === lines.length;
    const view = draw(s);
    assert.equal(ready(view), good, JSON.stringify({labels, rules}));
    assert.equal(view.actions, '');
    assert.equal(view.board.includes('download="training.jsonl"'), good);
    assert.equal(prepare(s, web).length, 50);
  }
});

test('travel restores the exact file. Revising a sample label replaces downstream work', () => {
  const session = { state: library.start(), past: [], future: [] };
  const show = () => pathBar(session, draw(session.state));
  const take = step => { push(session, run(session.state, step)); show(); };
  show();
  for (const step of (sort + ' finish clean finish').split(' ')) take(step);
  const last = session.state;
  assert.ok(travel(session, 'visit', 1));
  assert.equal(Object.keys(session.state.labels).length, 5);
  assert.ok(travel(session, 'visit', 3));
  assert.equal(session.state, last);
  assert.ok(travel(session, 'visit', 1));
  take('file=out');
  assert.ok(!travel(session, 'forward'));
  assert.ok(!travel(session, 'visit', 3));
  assert.ok(travel(session, 'undo'));
  assert.equal(session.state.labels.notice, undefined);
});

test('the displayed file is exactly the download, with only original retained text in crawl order', () => {
  const view = draw(end);
  assert.equal(view.path[view.at], 'Result');
  const content = file(end);
  assert.ok(content.endsWith('\n'));
  const preview = view.board.match(/<pre [^>]+>([^<]+)<\/pre>/)[1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c));
  assert.equal(content, preview);
  const records = content.trimEnd().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(records, pages(end).map(({ line }) => ({ text: line })));
  assert.equal(records.length, 6);
  assert.match(content, /mercredi au samedi/);
  assert.doesNotMatch(content, /Wednesday|Home \||BUY NOW|Balance|Opening days/);
  assert.equal(pickup.text, records[3].text);
  assert.equal(pickup.pieces.join(''), pickup.text);
  assert.equal(pickup.pieces.length, pickup.input_ids.length);
  for (const id of pickup.input_ids) assert.ok(view.board.includes('<b>' + id + '</b>'));
  const smaller = run(end, 'relabel=paper file=out finish clean finish');
  assert.equal(file(smaller).trimEnd().split('\n').length, 5);
  assert.doesNotMatch(file(smaller), /winter market/);
});
