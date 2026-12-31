// Lessons 4, 6 and 7. What the learner trained is what answers the new case, and the outcomes that the texts mention.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { route } from '../js/play/part1.js';
import { pieces } from '../js/play/part2.js';
import { rehearseCaption, writeReply } from '../js/play/first-day.js';
import { cut, missingBytes, pairCounts, size, trail } from '../js/play/tokens.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const text = readFileSync(new URL('../tools/library.txt', import.meta.url), 'utf8').split(/\r?\n/);
const data = { joins: load('../data/joins.json'), answers: load('../data/answers.json'), pages: load('../data/pages.json').map((k) => text[k]) };
const run = (play, ...steps) => steps.reduce((s, [act, value = '', which]) => Object.freeze(play.act(s, act, value, which, data)), Object.freeze(play.start()));
const view = (play, ...steps) => play.draw(run(play, ...steps), data);

const read = [['book','quiz']];
const demo = [...read, ['step','teach'], ['demo','answer']];
const review = [...demo, ['step','review']];
const snow = [...review, ['prefer','picture'], ['step','snow']];
const story = (s) => route.tell(s, data);

test('the base model continues the chosen page with its own next-word counts', () => {
  const opening = view(route);
  assert.match(opening.hint, /no account/);
  assert.match(opening.board, /book of questions/);
  assert.equal(opening.at, 0);
  assert.equal(run(route,['step','teach']).at, 0);
  for (const [title, next] of [['quiz','Where does the wind come from?'],['story','I asked as we ran home.']]) {
    const s = run(route,['book',title]);
    assert.ok(story(s).endsWith(next));
    assert.equal(writeReply(s.pages, [], 'Why does it rain?').text, next);
    assert.ok(route.draw(s).board.includes('Base model'));
    assert.equal(s.at, 0);
  }
});

test('both choices of example teach the question on screen and leave the base copy alone', () => {
  for (const book of ['quiz','story']) {
    const start = [['book',book],['step','teach']];
    const tried = [...start,['demo','question']];
    assert.match(story(run(route,...tried)), /When does the sun rise/);
    assert.equal(run(route,...tried,['step','review']).at,1);
    const answered = run(route,...tried,['demo','answer']);
    assert.match(story(answered), /Drops in a cloud/);
    assert.deepEqual(answered.pages,run(route,...start).pages);
    assert.match(route.draw(answered).board, book === 'quiz' ? /Where does the wind/ : /I asked as/);
  }
});

test('feedback on fog changes a trainable preference and transfers to both rain and snow', () => {
  assert.equal(rehearseCaption('a','b','picture',0).weight,0);
  for (const vote of ['plain','picture']) {
    const first = rehearseCaption('a','b',vote,1), final = rehearseCaption('a','b',vote);
    assert.ok(Math.abs(final.weight) > Math.abs(first.weight));
    assert.equal(final.text, vote === 'plain' ? 'a' : 'a b');
    const voteSteps = [...review,['prefer',vote]], replay = [...voteSteps,['step','snow']];
    assert.equal(story(run(route,...voteSteps)).includes('sponge'), vote === 'picture');
    assert.equal(story(run(route,...replay)).includes('feathers'), vote === 'picture');
    const reversed = run(route,...voteSteps,['prefer',vote === 'plain' ? 'picture' : 'plain']);
    assert.equal(story(reversed).includes('sponge'), vote === 'plain');
    const without = view(route,...replay,['cut','feedback']);
    assert.match(without.board, /Equally likely/);
    assert.equal(without.done,false);
    const noExamples = view(route,...replay,['cut','examples']);
    assert.match(noExamples.board,/No answer learned/);
    assert.equal(noExamples.done,true);
  }
  assert.equal(run(route,...review,['step','snow'],['cut','examples']).at,2);
});

test('nothing to press on the right, the work happens on the things on the left', () => {
  for (const [play, steps] of [[route, [...snow,['cut','examples']]], [pieces, [['fix','words'], ['step','key'], ['pair', 'te'], ['step','new']]]]) {
    for (let i = 0; i <= steps.length; i += 1) assert.equal(view(play, ...steps.slice(0, i)).actions, '');
  }
});

const keys = [['fix','letters'], ['step','key']];
const newWord = [...keys, ['pair','te'], ['step','new']];
const assembled = [...newWord, ['key',' tea'], ['key','c'], ['key','up']];

test('the first key saves strokes but every letter comes back', () => {
  const pairs = pairCounts(data.pages), [first] = data.joins.joins;
  assert.equal(pairs.get(' t'), first[2]);
  assert.equal(Math.max(...pairs.values()), first[2]);
  for (const [pair,n] of [['te',3], ['po',1]]) {
    const trial = view(pieces,...keys,['pair',pair]);
    assert.equal(trial.board.match(/class="stamp-key united"/g).length,n);
    assert.ok(trial.copy.includes('text stayed the same'));
  }
  assert.equal(run(pieces,...keys,['pair','zz'],['step','new']).at,1);
});

test('same length, different token budgets, with a record of every piece and ID', () => {
  const { joins,demo } = data.joins;
  const [mug,cup] = Object.keys(demo);
  assert.equal(mug.length,cup.length);
  assert.deepEqual([demo[mug].ids.length,demo[cup].ids.length],[5,6]);
  for (const [line,recording] of Object.entries(demo)) {
    assert.deepEqual(cut(line,joins).flat(),recording.pieces);
    assert.equal(recording.pieces.join(''),line);
    assert.equal(recording.ids.length,recording.pieces.length);
  }
  assert.deepEqual(trail(' mug',joins),[[' ','m'],[' m','u'],[' mu','g']]);
});

test('a missing word is the problem, both simple fixes fall short, and pieces with numbers solve it', () => {
  const plain = html => html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  assert.equal(run(pieces,['step','key']).at,0);
  assert.match(plain(view(pieces).board), /teacup \?/);
  const words = view(pieces,['fix','words']), letters = view(pieces,['fix','letters']);
  assert.match(words.head,/never be finished/);
  assert.ok(letters.copy.includes(`takes ${[...'Your teacup is ready'].length} numbers instead of 4`));
  const end = view(pieces,...assembled), board = plain(end.board);
  for (const [i,piece] of [' tea','c','up'].entries()) assert.ok(board.includes(`${piece.replace(' ','␣')} ${data.joins.demo[' teacup'].ids[i]}`), board);
  assert.doesNotMatch(end.board,/class="unknown"/);
  for (const word of ['token','tokenizer']) assert.ok(end.copy.includes(`<b>${word}</b>`));
});

test('6: the illustrated pieces preserve the input, including outside the recorded alphabet', () => {
  const { joins } = data.joins;
  for (const [line, count] of Object.entries(load('./cuts.json'))) assert.equal(size(cut(line, joins)), count, line);
  for (const line of ['', ' ', '  two  spaces ', 'Żółw 🫖 母亲', 'e\u0301', '👩‍🍳', '<b>&"', 'a\tb']) for (const n of [0, 1, 100, joins.length]) assert.equal(cut(line, joins.slice(0, n)).flat().join(''), line);
});

test('a learner can spell an unseen word, make a reversible mistake or follow the example', () => {
  assert.ok(data.pages.every(p=>!p.includes('teacup')));
  const wrong = run(pieces,...newWord,['key',' teapot']);
  assert.ok(wrong.miss);
  assert.deepEqual(wrong.parts,[]);
  assert.equal(pieces.draw(wrong,data).done,false);
  const shown = run(pieces,...newWord,['example','show']);
  assert.deepEqual(shown.parts,data.joins.demo[' teacup'].pieces);
  assert.deepEqual(run(pieces,...assembled).parts,shown.parts);
  assert.ok(view(pieces,...assembled).done);
  assert.ok(view(pieces,...newWord,['example','show']).done);
  for (const text of ['Zoë 🫖','the the the the','<b>&']) {
    const v = view(pieces,...assembled,['line',text]);
    assert.ok(v.done);
    assert.doesNotMatch(v.board,/may drop|<b>&|data-carry|type="range"/);
    assert.match(v.board,/Back together/);
  }
});

test('unsupported bytes are named without pretending that the recorded tokenizer can encode them', () => {
  assert.deepEqual(missingBytes('Zoë 🫖', data.pages), ['Z', 'ë', '🫖']);
  assert.deepEqual(missingBytes('Your tea.', data.pages), []);
  assert.equal(cut('Zoë 🫖',data.joins.joins).flat().join(''),'Zoë 🫖');
});

test('the word counter keeps Unicode letters', () => {
  assert.equal(writeReply([], [], 'Please ask Zoë?').key, 'ask zoë ?');
  assert.equal(writeReply([], [], 'Please ask Zoe\u0308?').key, 'ask zoe\u0308 ?');
});
