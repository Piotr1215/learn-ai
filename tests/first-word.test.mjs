// The teapot activity: the reader counts the reading, changes a word and finds out what happens between two pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUESTION, next, offered, pages, reading, written } from '../js/play/first-word.js';
import { course } from '../js/course.js';
import { CHECKED, about, home } from '../js/home.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = { 'first-word': load('first-word'), 'your-turn': load('your-turn') };
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(next.act(s, act, value, undefined, data)), Object.freeze(next.start()));
const view = (...steps) => next.draw(after(...steps), data);
const add = (path) => [...path].map((n) => ['add', n]);
const every = ['0', '1', '2'].flatMap((a) => ['0', '1', '2'].flatMap((b) => ['0', '1', '2'].flatMap((c) => ['0', '1', '2'].map((d) => a + b + c + d))));
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)).replace(/\s+/g, ' ');

test('the first exercise names the training-file goal without the retired chat puzzle', () => {
  const first = course[0];
  assert.match(first.question, /data.*train/i);
  assert.match(first.task, /training file/i);
  const opening = first.play.draw(first.play.start(), { crawl: load('crawl'), pickup: load('pickup') });
  assert.doesNotMatch(JSON.stringify(first) + JSON.stringify(opening), /be the model behind the door|two chats share one slot/i);
  const teapot = course.find(lesson => lesson.slug === 'next');
  assert.equal(teapot.number, 3);
  assert.doesNotMatch(JSON.stringify([teapot.question, teapot.mission, teapot.task, view()]), /be the model behind the door|two chats share one slot/i);
});

test('both recordings come from the same model and the same question', () => {
  assert.deepEqual([data['your-turn'].source.model, data['your-turn'].source.revision], [data['first-word'].source.model, data['first-word'].source.revision]);
  const [teapot] = data['your-turn'].chats;
  assert.equal(teapot.ask, data['first-word'].asks.find((a) => a.key === 'teapot').ask);
  assert.equal(teapot.ask.split(' ').length, QUESTION);
  assert.equal(Object.keys(teapot.endings).length, 27);
});

test('each word tile belongs to one sheet and the slot acknowledges the previous chat', () => {
  for (const path of every) {
    for (let i=0; i<4; i++) {
      const shown = view(...add(path.slice(0,i))).board;
      assert.equal((shown.match(/data-carry="word"/g) || []).length,3);
      assert.equal((shown.match(/data-drop="word"/g) || []).length,1);
      if (i > 0) {
        const previous = pages[i-1];
        const picked = offered(data,previous,[...path.slice(0,i-1)])[path[i-1]];
        assert.ok(shown.includes(`Added “${picked}” to chat ${previous === 'kitchen' ? 'B' : 'A'}`));
      }
    }
  }
});

test('both lunch replies use exactly the same new message and are hidden until the forecast', () => {
  const {history,message,alone,together} = data['your-turn'].lunch;
  const teapot = data['first-word'].asks.find(a=>a.key==='teapot');
  assert.equal(history[0].content,teapot.ask);
  assert.ok(teapot.replies.find(r=>r.given===null).text.startsWith(history[1].content));
  assert.doesNotMatch(alone,/teapot/);
  assert.match(together,/teapot/);
  const steps = [...add('0201'),['step','1'],['grow','more'],['step','2'],['notice','on'],['step','3']];
  for (const answer of [alone,together]) {
    assert.ok(!plain(view(...steps).board).includes(answer));
    for (const choice of ['idle','mull','kept']) {
      const after = view(...steps,['lunch',choice]);
      assert.equal(plain(after.board).split(message).length,3);
      assert.ok(plain(after.board).includes(answer));
      assert.ok(after.done);
    }
  }
});

test('every page keeps the reader’s words, whichever they add, and the model finishes that page', () => {
  for (const path of every) {
    const picks = [...path], end = plain(view(...add(path)).board), { opening, added } = written(data, 'teapot', picks);
    assert.equal(added.length, 3);
    assert.ok(end.includes(plain(`${opening}${added.join('')}`)), path);
    const kitchen = written(data,'kitchen',picks);
    assert.ok(end.includes(plain(kitchen.opening+kitchen.added.join(''))));
    assert.ok(end.includes(plain(data['your-turn'].chats[1].endings['0'+path[1]].trim())));
    assert.match(end, /[.!?]\s*Your words/, 'both sentences are finished');
    const board = view(...add(path)).board;
    const marks = name => [...board.matchAll(new RegExp(`<mark class="turn-${name}">([^<]+)</mark>`, 'g'))].map(m => plain(m[1]));
    assert.deepEqual(marks('picked'), [...added, ...kitchen.added].map(w => plain(w.trim())).concat('Your words'));
    const [a, b] = data['your-turn'].chats;
    const ending = text => plain(text.replaceAll('**', '').trim());
    assert.deepEqual(marks('rest'), [ending(a.endings[path[0] + path.slice(2)]), ending(b.endings['0' + path[1]]), 'Model’s ending']);
    assert.equal(board.match(/aria-label="How the model continued"/g).length, 2);
    assert.doesNotMatch(end, /\*\*|undefined/);
  }
  for (const n of [0, 1, 2, 3]) assert.equal(new Set(offered(data, pages[n], ['0', '0', '0', '0'].slice(0, n))).size, 3);
});

test('the kitchen page comes in between, and the teapot page comes back with its word', () => {
  assert.match(view(...add('1')).board, /kitchen/);
  assert.doesNotMatch(view(...add('1')).board, /teapot\?/);
  assert.match(view(...add('10')).board, /<mark class="turn-picked">great<\/mark>/);
});

test('the reading is counted row by row', () => {
  for (const n of [1, 2, 3, 10, 20, 200]) assert.equal(reading(n), Array.from({ length: n }, (_, i) => QUESTION + i).reduce((a, b) => a + b));
  assert.deepEqual([1, 2, 3, 10, 20, 200].map((n) => reading(n)), [9, 19, 30, 135, 370, 21700]);
  const again = (n) => reading(n) - n * QUESTION;
  assert.ok(again(20) / again(10) > 4 && again(20) / again(10) < 4.3 && again(400) / again(200) < 4.02, 'about four times');
  for (const words of ['135', '370', '21,700']) assert.ok(JSON.stringify(course.find(l => l.slug === 'next').happened).includes(words));
  const board = view(...add('0000'), ['step', '1'], ['grow', 'twice']).board;
  assert.equal(board.match(/class="ask-part" x/g).length, 30);
});

test('what the text says about “No” and about Paris is in the recording', () => {
  const said = (key, given) => data['first-word'].asks.find((a) => a.key === key).replies.find((r) => r.given === given);
  assert.ok(said('teapot', null).same_without_memory && said('paris', 'No').same_without_memory);
  assert.ok(said('paris', 'No').text.replaceAll('**', '').startsWith('No, Paris is not the capital of France. The capital of France is Paris, France.'));
  assert.match(said('paris', null).text.replaceAll('**', ''), /Paris is.*the capital of France/);
  assert.match(view(...add('0000'), ['step', '1'], ['grow', 'more'], ['step', '2'], ['notice', 'fix']).board, /not a good present.*great present/s);
});

test('every answer is taken up on the next screen, right or wrong', () => {
  const to = { 1: add('0000'), 2: [...add('0000'), ['step', '1'], ['grow', 'more']], 3: [...add('0000'), ['step', '1'], ['grow', 'more'], ['step', '2'], ['notice', 'on']] };
  for (const [at, act, values] of [[1, 'grow', ['twice', 'more']], [2, 'notice', ['fix', 'on']], [3, 'lunch', ['kept', 'idle', 'mull']]]) {
    const answers = values.map((value) => view(...to[at], ['step', String(at)], [act, value]).copy);
    assert.equal(new Set(answers).size, values.length);
    for (const copy of answers) assert.match(copy, /^<p>You (said|expected) /);
  }
});

test('the start page says why the course exists and what produced the examples, and About says how it was made', () => {
  const start = home({ done: [] });
  assert.match(start, /People and language models learn in very different ways/);
  assert.match(start, /Qwen3 0.6B/);
  assert.match(start, /easy to mix up.*think critically/);
  assert.match(start, /Neural Networks: Zero to Hero.*Deep Dive into LLMs/);
  const made = about();
  assert.match(made, /AI tools disclaimer.*?GPT 6\.3 Astra and Claude Opus 5\.6.*?I have chosen the content/s);
  assert.ok(made.includes(`last checked on ${CHECKED}`));
  assert.ok(readFileSync(new URL('../sources.md', import.meta.url), 'utf8').includes(`Checked on ${CHECKED}.`), 'the date in About is the one in sources.md');
});
