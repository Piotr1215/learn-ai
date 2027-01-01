// The teapot activity: the reader counts the reading, changes a word and finds out what happens between two pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TURNS, next, offered, written } from '../js/play/first-word.js';
import { course } from '../js/course.js';
import { CHECKED, about, home } from '../js/home.js';
import { count, start } from '../js/shared-model.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = { 'first-word': load('first-word'), 'your-turn': load('your-turn') };
const after = (...steps) => steps.reduce((s, [act, value = '']) => Object.freeze(next.act(s, act, value, undefined, data)), Object.freeze(next.start()));
const view = (...steps) => next.draw(after(...steps), data);
const add = (path) => [...path].map((n) => ['add', n]);
const every = ['0', '1', '2'].flatMap((a) => ['0', '1', '2'].flatMap((b) => ['0', '1', '2'].map((c) => a + b + c)));
const QUESTION = 9; // “Is a teapot a good present for my brother?”

test('the comparison uses the size of the active model or identifies its untrained reference',()=>{
  const s=after(...add('000'));
  const own=next.draw(s,{...data,weightCount:104368}).board;
  assert.match(own,/Yours in this tab/);
  assert.match(own,/104,368/);
  const talk=next.draw(s,data).board;
  assert.match(talk,/Course model before training/);
  assert(talk.includes(count(start()).toLocaleString('en-US')));
  for (const line of every) assert.doesNotMatch(next.tell(after(...add(line)),data),/&#?\w+;/);
});
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)).replace(/\s+/g, ' ');

test('the first exercise names the training-file goal without the retired chat puzzle', () => {
  const first = course[0];
  assert.match(first.question, /data.*train/i);
  assert.match(first.task, /training file/i);
  const opening = first.play.draw(first.play.start(), { crawl: load('crawl'), pickup: load('pickup') });
  assert.doesNotMatch(JSON.stringify(first) + JSON.stringify(opening), /be the model behind the door|two chats share one slot/i);
  const teapot = course.find(lesson => lesson.slug === 'next');
  assert.equal(teapot.number, 22);
  assert.ok(teapot.first, 'the first inference lesson writes a reply');
  assert.doesNotMatch(JSON.stringify([teapot.question, teapot.mission, teapot.task, view()]), /be the model behind the door|two chats share one slot/i);
});

test('both recordings come from the same model and the same question', () => {
  assert.deepEqual([data['your-turn'].source.model, data['your-turn'].source.revision], [data['first-word'].source.model, data['first-word'].source.revision]);
  const [teapot] = data['your-turn'].chats;
  assert.equal(teapot.ask, data['first-word'].asks.find((a) => a.key === 'teapot').ask);
  assert.equal(teapot.ask.split(' ').length, QUESTION);
  assert.equal(Object.keys(teapot.endings).length, 27);
});

test('every word on offer stands beside a bar as long as its recorded chance', () => {
  for (const path of every) for (let i=0; i<TURNS; i++) {
    const picks = [...path.slice(0,i)], shown = view(...add(path.slice(0,i)));
    const recorded = data['your-turn'].chats[0].pages[picks.join('')].map(x => x.chance);
    const bars = [...shown.board.matchAll(/<i style="width:([\d.e-]+)%"/g)].map(m => Number(m[1]) / 100);
    assert.equal(bars.length, 4);
    recorded.forEach((chance, n) => assert.ok(Math.abs(bars[n] - chance) < 1e-9));
    assert.ok(Math.abs(bars.reduce((a, b) => a + b) - 1) < 1e-9, 'the last bar holds all the other words');
    assert.equal((shown.board.match(/data-carry="word"/g) || []).length,3);
    assert.equal((shown.board.match(/data-drop="word"/g) || []).length,1);
    assert.equal(new Set(offered(data, picks)).size, 3);
  }
});

test('the exercise shows all three concepts that the lesson promises', () => {
  const copy = view().copy + view(...add('000')).copy;
  assert.match(copy, /<b>language model<\/b>/);
  assert.match(copy, /<b>chance<\/b>/);
  assert.match(copy, /<b>LLM<\/b>, a large language model/);
});

test('the page keeps the reader’s words, whichever they add, and the model finishes it', () => {
  for (const path of every) {
    const picks = [...path], { board } = view(...add(path)), { opening, added } = written(data, picks);
    assert.equal(added.length, TURNS);
    assert.ok(plain(board).includes(plain(`${opening}${added.join('')}`)), path);
    const marks = name => [...board.matchAll(new RegExp(`<mark class="turn-${name}">([^<]+)</mark>`, 'g'))].map(m => plain(m[1]));
    const ending = data['your-turn'].chats[0].endings[path];
    assert.deepEqual(marks('picked'), [...added.map(w => plain(w.trim())), 'Your words']);
    assert.equal(marks('rest')[0], plain(ending.replaceAll('**', '').trim()));
    assert.doesNotMatch(plain(board), /\*\*|undefined/);
  }
});

test('the lesson about context counts what is read again for each word', () => {
  const reading = words => words * QUESTION + (words * (words - 1)) / 2;
  for (const n of [1, 2, 3, 10, 20, 200]) assert.equal(reading(n), Array.from({ length: n }, (_, i) => QUESTION + i).reduce((a, b) => a + b));
  const text = JSON.stringify(course.find(l => l.slug === 'memory').happened);
  for (const n of [3, 10, 20, 200]) assert.ok(text.includes(reading(n).toLocaleString('en-US')));
});

test('what the text says about “No” and about Paris is in the recording', () => {
  const said = (key, given) => data['first-word'].asks.find((a) => a.key === key).replies.find((r) => r.given === given);
  assert.ok(said('teapot', null).same_without_memory && said('paris', 'No').same_without_memory);
  assert.ok(said('paris', 'No').text.replaceAll('**', '').startsWith('No, Paris is not the capital of France. The capital of France is Paris, France.'));
  assert.match(said('paris', null).text.replaceAll('**', ''), /Paris is.*the capital of France/);
  assert.match(view(...add('000'), ['step', '1'], ['notice', 'fix']).board, /not a good present.*great present/s);
});

test('every answer is taken up on the next screen, right or wrong', () => {
  const answers = ['fix', 'on'].map(value => view(...add('000'), ['step', '1'], ['notice', value]));
  assert.equal(new Set(answers.map(v => v.copy)).size, 2);
  for (const v of answers) { assert.match(v.copy, /^<p>You expected /); assert.ok(v.done); }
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
