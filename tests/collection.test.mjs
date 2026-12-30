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
const labelled = run(library.start(), 'fetch=web finish sample file=in file=out file=in file=out file=out file=in');
const audited = run(labelled, 'filter finish');

test('inspect the collection by source before labelling, even on a paused crawl', () => {
  assert.equal(crawl(true, web).length, 50);
  assert.equal(crawl(false, web).length, 5);
  const started = run(library.start(), 'fetch=web tick pause');
  assert.equal(draw(started).pulse, 0);
  assert.equal(act(started, 'tick'), started);
  assert.equal(act(started, 'sample'), started);
  assert.match(draw(started).board, /46 pages .*39 extra copies/);
  const raw = run(started, 'resume tick');
  assert.match(draw(raw).board, /50 pages · 11 distinct texts · 39 extra copies/);
  assert.match(draw(raw).board, /Market news · × 40/);
  for (const p of web.pages) assert.ok(draw(raw).board.includes(p.title));
  assert.deepEqual(raw.labels, {});
  const local = run(library.start(), 'fetch=shop sample file=in file=out file=in filter finish trim=yes policy=unique');
  assert.deepEqual(pages(local).map(r => r.page.id), ['book','notice','guide','pickup']);
  assert.ok(draw(run(local, 'test cite=notice cite=pickup')).done);
});

test('one label changes two pages, and the same filter can be paused and inspected', () => {
  const running = run(labelled, 'filter tick pause');
  assert.ok(running.scanned > 1 && running.scanned < 50);
  assert.equal(act(running, 'tick'), running);
  assert.equal(draw(running).pulse, 0);
  let live = act(running, 'resume');
  for (let i = 0; i < 10 && live.running; i++) live = act(live, 'tick');
  assert.deepEqual(live, audited);
  assert.equal(pages(audited).length, 44);
  assert.match(draw(audited).board, /6 shared words · home, shop, basket, log, in, help/);
  assert.match(draw(audited).head, /pickup time went out/);
  const kept = run(audited, 'labels flip=bank filter finish');
  assert.deepEqual(pages(kept).filter(r => r.example.id === 'bank').map(r => r.page.id), ['bank', 'invoice']);
  assert.equal(pages(kept).length, 46);
  assert.equal(labelled.labels.bank, 'out');
  assert.equal(Object.keys(kept.labels).length, 6);
  assert.equal(draw(run(kept, 'trim=yes policy=unique test cite=notice cite=pickup')).done, false);
});

test('strip a menu line, keep the time, then compare one language change with both labels fixed', () => {
  const unsafe = run(audited, 'trim=no policy=raw');
  assert.equal(pages(unsafe).length, 44);
  assert.match(draw(unsafe).board, /× 40/);
  const single = run(unsafe, 'edit policy=unique');
  assert.equal(pages(single).length, 5);
  assert.match(draw(single).board, /44 pages → 5 pages/);
  assert.match(draw(single).board, /Removed Market news · × 39/);
  const missed = run(single, 'test cite=notice cite=none');
  assert.match(draw(missed).copy, /whole collection page/);
  assert.equal(act(missed, 'cite', 'pickup'), missed, 'cannot use evidence that was dropped');
  const cleaned = run(missed, 'audit trim=yes policy=unique');
  assert.equal(pages(cleaned).length, 6);
  assert.equal(pages(cleaned).find(r => r.page.id === 'pickup').line, 'Last pickup is at 4 pm.');
  assert.ok(pages(cleaned).every(r => !/\||Balance|BUY NOW/.test(r.line)));
  const english = run(cleaned, 'edit policy=english');
  assert.match(draw(english).board, /6 pages → 4 pages.*Removed Wiadomości, Teapot workshop/);
  assert.equal(pages(english).length, 4);
  const absent = run(english, 'test cite=none');
  assert.match(draw(absent).copy, /English-only/);
  assert.equal(act(absent, 'cite', 'notice'), absent);
  const revised = run(absent, 'edit policy=unique test');
  assert.equal(revised.labels, labelled.labels);
  assert.equal(run(revised, 'cite=workshop').checked, 0);
  assert.equal(run(revised, 'cite=notice cite=workshop').checked, 1);
  const complete = draw(run(revised, 'cite=notice cite=pickup'));
  assert.ok(complete.done);
  assert.match(complete.copy, /Wednesday to Saturday/);
  assert.match(complete.board, /Last pickup is at 4 pm/);
  assert.match(complete.board, /4 pages → 6 pages.*Added Wiadomości, Teapot workshop/);
  assert.match(complete.copy, /cannot guarantee/);
});

test('no account, ad, menu, missing evidence or duplicate can get a finished mark', () => {
  for (let mask = 0; mask < 64; mask++) for (const trim of [true,false]) for (const policy of ['raw','unique','english']) {
    const labels = Object.fromEntries(web.sample.map((id,i) => [id, mask & (1 << i) ? 'in' : 'out']));
    const s = { ...audited, at: 3, labels, trim, policy };
    const accepted = pages(s);
    const lines = accepted.map(r => r.line);
    const good = lines.some(t => t.includes('środy')) && lines.some(t => t.includes('4 pm')) &&
      lines.every(t => !/\||Balance|BUY NOW/.test(t)) && new Set(lines).size === lines.length;
    const trial = run(s, 'test cite=notice cite=pickup');
    assert.equal(Boolean(draw(trial).done), good, JSON.stringify({labels, trim, policy}));
    assert.equal(draw(trial).copy.includes('download="training.jsonl"'), good);
    assert.equal(prepare(s, web).length, 50);
  }
});

test('a visit and a return restore the exact corpus. A changed label replaces downstream work', () => {
  const session = { state: library.start(), past: [], future: [] };
  const show = () => pathBar(session, draw(session.state));
  const take = step => { push(session, run(session.state, step)); show(); };
  show();
  for (const step of 'fetch=web finish sample file=in file=out file=in file=out file=out file=in filter finish trim=yes policy=unique test cite=notice cite=pickup'.split(' ')) take(step);
  const end = session.state;
  assert.ok(travel(session, 'visit', 1));
  assert.deepEqual(session.state.labels, labelled.labels);
  assert.ok(travel(session, 'visit', 5));
  assert.equal(session.state, end);
  assert.ok(travel(session, 'visit', 1));
  take('flip=notice');
  assert.ok(!travel(session, 'forward'));
  assert.ok(!travel(session, 'visit', 5));
  assert.ok(travel(session, 'undo'));
  assert.deepEqual(session.state.labels, labelled.labels);
});

test('the displayed file is exactly the download, with only original retained text in crawl order', () => {
  const end = run(audited, 'trim=yes policy=unique test cite=notice cite=pickup');
  const view = draw(end);
  assert.equal(view.path[view.at], 'Result');
  const file = decodeURIComponent(view.copy.match(/charset=utf-8,([^"]+)"/)[1]);
  assert.ok(file.endsWith('\n'));
  const preview = view.board.match(/<pre [^>]+>([^<]+)<\/pre>/)[1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c));
  assert.equal(file, preview);
  const records = file.trimEnd().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(records, pages(end).map(({ line }) => ({ text: line })));
  assert.equal(records.length, 6);
  assert.match(file, /środy do soboty/);
  assert.doesNotMatch(file, /Wednesday|Home \||BUY NOW|Balance|Wiadomości/);
  assert.equal(pickup.text, records[3].text);
  assert.equal(pickup.pieces.join(''), pickup.text);
  assert.equal(pickup.pieces.length, pickup.input_ids.length);
  for (const id of pickup.input_ids) assert.ok(view.board.includes(`<b>${id}</b>`));
  const smaller = run(end, 'labels flip=paper filter finish trim=yes policy=unique test cite=notice cite=pickup');
  const changed = decodeURIComponent(draw(smaller).copy.match(/charset=utf-8,([^"]+)"/)[1]);
  assert.equal(changed.trimEnd().split('\n').length, 5);
  assert.doesNotMatch(changed, /winter market/);
});
