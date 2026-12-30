// Lessons 4, 6 and 7. What the learner trained is what answers the new case, and the outcomes that the texts mention.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { route } from '../js/play/part1.js';
import { pieces, counting } from '../js/play/part2.js';
import { learnt, practise, receipt, writeReply } from '../js/play/first-day.js';
import { cut, missing, missingBytes, pairCounts, room, size } from '../js/play/tokens.js';
import { outcome } from '../js/play/autocomplete.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const text = readFileSync(new URL('../tools/library.txt', import.meta.url), 'utf8').split(/\r?\n/);
const data = { joins: load('../data/joins.json'), answers: load('../data/answers.json'), pages: load('../data/pages.json').map((k) => text[k]) };
const run = (play, ...steps) => steps.reduce((s, [act, value = '', which]) => Object.freeze(play.act(s, act, value, which, data)), Object.freeze(play.start()));
const view = (play, ...steps) => play.draw(run(play, ...steps), data);

const replies = ['Please send us a photo of the damage.', 'Please send your order number.'];
const numbers = (bought, broken, price, delivery) => Object.entries({ bought, broken, price, delivery }).map(([k, v]) => ['receipt', v, k]);
const taught = (reply) => [['read'], ['finish'], ['reply', reply], ['teach'], ['finish']];
const trained = (reply) => [...taught(reply), ['prefer', 0], ['prefer', 1], ['practice']];
const good = (reply) => [...trained(reply), ['receipt', 2, 'broken'], ['test']];
const usual = 'What should I do?';

test('4: the same customer and receipt stand on the board from the first screen to practice', () => {
  const steps = trained(replies[0]);
  for (let i = 0; i < steps.length; i += 1) assert.match(view(route, ...steps.slice(0, i)).board, /One of my two mugs arrived broken\. What should I do\?/);
  assert.match(view(route).board, /2 mugs × €8, delivery €4<br><b>Paid €20/);
  assert.match(view(route).board, /data-act="read"[^>]*>Let Pip read the shop’s notes/);
  for (let i = 0; i <= steps.length; ++i) assert.doesNotMatch(view(route, ...steps.slice(0, i)).board, /data-carry|data-drop/);
});

test('4: reading changes what the model would write to this customer, but does not make it helpful', () => {
  let s = run(route, ['read']);
  const seen = new Set();
  while (s.running) { seen.add(route.draw(s, data).board.match(/What should I do\?”<br>(.*?)<\/p>/)[1]); s = route.act(s, 'tick', '', undefined, data); }
  assert.ok(seen.size > 3, 'the prediction moves while it reads');
  const full = route.draw(s, data);
  assert.match(full.board, /arrived broken\.”<br><mark>Let me know if you need help with anything else\./);
  assert.match(full.board, /What should I do\?”<br><mark>Ella, I hope/);
  assert.equal(route.act(run(route, ['read'], ['pause']), 'reply', 'x', undefined, data).at, 0, 'the reply waits until the reading is over');
});

test('drafting leaves the original prediction in place until the learner teaches Pip', () => {
  const ready = run(route, ['read'], ['finish']);
  const before = route.draw(ready, data);
  assert.match(before.board, /For example, “Please send a photo of the damage.”/);
  assert.match(before.board, /type="submit"[^>]*data-act="teach"[^>]* disabled>Teach Pip this reply/);
  for (const invalid of ['', ' ', '🫖', '!?...']) {
    const empty = route.act(ready, 'reply', invalid, null, data);
    assert.equal(route.act(empty, 'teach', '', null, data), empty);
  }
  const typed = route.act(ready, 'reply', 'Please send photo of the damage', null, data);
  const after = route.draw(typed, data);
  assert.deepEqual([typed.at, typed.seen, typed.running], [0, 0, false]);
  assert.equal(after.board.split('id="f-reply"')[0], before.board.split('id="f-reply"')[0]);
  assert.match(after.board, /data-act="teach" data-value="">Teach Pip this reply/);
  assert.match(after.board, /still a draft/);
  const shown = route.act(typed, 'teach', '', null, data);
  assert.deepEqual([shown.at, shown.seen, shown.running], [1, 1, true]);
  assert.match(route.draw(shown, data).board, /lamp.*Your reply.*Please send photo of the damage/);
  const done = route.act(shown, 'finish', '', null, data);
  assert.match(route.draw(done, data).board, /Pip’s reply after practice.*Please send photo of the damage\./);
  assert.equal(route.act(done, 'edit', '', null, data).reply, typed.reply);
});

test('4: the learner’s own words are what the model learns, and an empty reply teaches nothing', () => {
  for (const reply of [...replies, 'Keep the box.', 'Bring the pieces to Zoë at counter 3.']) {
    assert.ok(view(route, ...taught(reply)).board.toLowerCase().includes('<span>draft b</span>' + reply.toLowerCase()), reply);
    assert.ok(learnt(writeReply(data.pages, ['lamp', 'teapot', 'plate'].map((x) => [`My ${x} arrived broken. ${usual}`, reply]), `Two of my three bowls arrived broken. ${usual}`)), reply);
  }
  const empty = view(route, ...taught('Hello.'), ['edit'], ['reply', '  ']);
  assert.match(empty.board, /data-act="teach"[^>]* disabled/);
  assert.doesNotMatch(empty.board, /data-act="prefer"/);
  assert.doesNotMatch(view(route, ...taught(replies[0])).board, /please × 3|ella × 2/);
});

test('the practice order names each unit and shows why changing only the price does not fix a tie', () => {
  const initial = view(route, ...trained(replies[0]));
  assert.match(initial.board, /How many mugs broke\?/);
  assert.match(initial.board, /data-act="test"[^>]*>Test Pip on a new order of bowls/);
  assert.doesNotMatch(initial.board, /<input|data-carry|data-drop/);
  const custom = [...trained(replies[0]), ['order'], ...numbers(2, 1, 13, 7)];
  const example = view(route, ...custom);
  for (const label of ['Mugs bought', 'Mugs broken', 'Price per mug (€)', 'Delivery fee (€)']) assert.ok(example.board.includes(label));
  assert.match(example.board, /2 mugs × €13 \+ €7 delivery = <b>€33 paid/);
  assert.match(example.board, /1 × €13 = <b>€13/);
  assert.match(example.head, /Two rules pay €13/);
  assert.match(view(route, ...custom, ['receipt', 2, 'broken']).head, /Only one rule/);
});

test('the case is right by luck, the new customer shows it, and other numbers repair it', () => {
  const ways = (...n) => { const [bought, broken, price, delivery] = n; const { title, ties, total } = practise({ bought, broken, price, delivery }); return [title, ties, total]; };
  assert.deepEqual(ways(2, 1, 8, 4), ['Price of one item', 2, 7]);
  assert.deepEqual(ways(2, 2, 8, 0), ['Everything the customer paid', 2, 26]);
  assert.deepEqual(ways(2, 2, 8, 4), ['Price × broken items', 1, 14]);
  assert.deepEqual(ways(1, 1, 8, 0), ['Price of one item', 3, 7]);
  assert.match(view(route, ...trained(replies[0])).copy, /Only one mug broke/);
  for (const [change, says] of [[[], /would lose €7/], [numbers(2, 2, 8, 0), /pay €12 too much/]]) {
    const wrong = [...trained(replies[0]), ...change, ['test'], ['finish']];
    assert.match(view(route, ...wrong).head, /Pip is €(7 short|12 over)/);
    assert.ok(view(route, ...wrong).review);
    assert.match(view(route, ...wrong).board, /Practice order · mugs/);
    assert.match(view(route, ...wrong).board, says);
    assert.ok(!view(route, ...wrong).done);
    const fixed = view(route, ...wrong, ...numbers(3, 2, 6, 3));
    assert.ok(fixed.done);
    assert.match(fixed.board, /refund <mark>€14<\/mark>/);
  }
  const typed = { bought: '2', broken: '1', price: '8', delivery: '4' };
  for (const [k, v] of [['bought', ''], ['bought', '0'], ['broken', '3'], ['broken', '1.5'], ['price', '-1'], ['delivery', 'x']]) assert.equal(receipt({ ...typed, [k]: v }), null, `${k} ${v}`);
});

test('4: the reply to the new customer is written word by word from the counts, and other words lose it', () => {
  for (const [k, reply] of replies.entries()) {
    let s = run(route, ...good(reply)), ticks = 0;
    assert.deepEqual([s.at, s.wrote, s.running], [4, 1, true]);
    while (s.running) { s = route.act(s, 'tick', '', undefined, data); ticks += 1; }
    assert.ok(ticks > 3);
    const v = route.draw(s, data);
    assert.ok(v.done);
    assert.match(v.board, k ? /sorry about the damage\. Please send your order number\. Then we’ll refund <mark>€14/ : /sorry about the damage\. Please send us a photo of the damage\. Then we’ll refund <mark>€14/);
    assert.doesNotMatch(v.board, /same day/);
    const other = view(route, ...good(reply), ['finish'], ['ask', 'Can you help?']);
    assert.match(other.head, /stumps Pip/);
    assert.match(other.board, /Two of my three bowls arrived broken\. Can you help\?[\s\S]*Tom, I hope/);
    assert.match(view(route, ...good(reply), ['finish'], ['ask', 'What now?']).board, /never seen these three pieces/);
    assert.match(view(route, ...good(reply), ['finish'], ['ask', 'So what should I do?']).head, /refunds both/);
  }
});

test('4, 6, 7: nothing to press on the right, the work happens on the things on the left', () => {
  for (const [play, steps] of [[route, [...good(replies[0]), ['finish'], ['ask', 'Can you help?']]], [pieces, [['pair', ' t'], ['learn'], ['finish'], ['save']]], [counting, [['place', 'is'], ['set', 5, 'times'], ['width', 2], ['test'], ['extra', 'The parcel is ready.']]]]) {
    for (let i = 0; i <= steps.length; i += 1) assert.equal(view(play, ...steps.slice(0, i)).actions, '');
  }
});

const learned = [['pair', ' t'], ['learn'], ['finish']];

test('6: the pairs are counted in the notes, and they agree with the recorded list', () => {
  const pairs = pairCounts(data.pages), [first] = data.joins.joins;
  assert.equal(pairs.get(' t'), first[2]);
  assert.equal(Math.max(...pairs.values()), first[2]);
  assert.match(view(pieces, ['pair', 'ou']).board, /11,567/);
  assert.match(view(pieces, ['pair', 'ou']).copy, /2 pairs are more frequent/);
  assert.match(view(pieces, ['pair', ' t']).head, /No other pair/);
  assert.deepEqual(run(pieces, ['pair', 'zz']).tried, [], 'only letters that stand together in the line');
});

test('6: the list is learned once, can be paused and inspected, and is then fixed', () => {
  assert.equal(run(pieces, ['learn']).at, 0);
  let s = run(pieces, ['pair', ' t'], ['learn']);
  assert.ok(s.running);
  for (let i = 0; i < 6; i += 1) s = pieces.act(s, 'tick', '', undefined, data);
  s = pieces.act(s, 'pause', '', undefined, data);
  assert.equal(pieces.act(s, 'save', '', undefined, data), s, 'an unfinished run is not saved');
  assert.equal(pieces.act(s, 'set', 2, 'keep', data).keep, 2);
  assert.equal(pieces.act(s, 'set', 20, 'keep', data).keep, 6, 'rules that were not learned yet cannot be shown');
  s = pieces.act(pieces.act(s, 'resume', '', undefined, data), 'finish', '', undefined, data);
  const saved = pieces.act(s, 'save', '', undefined, data);
  for (const line of ['Moonpots for Zoë', 'the the the the']) for (const box of ['draft', 'other']) assert.deepEqual([pieces.act(saved, box, line).keep, pieces.act(saved, box, line).run], [25, 25]);
  const again = pieces.act(saved, 'list', '', undefined, data);
  assert.deepEqual([again.at, again.run, again.running], [1, 25, false], 'going back starts no new run');
});

test('6: the illustrated pieces preserve the input, including outside the recorded alphabet', () => {
  const { joins } = data.joins;
  for (const [line, count] of Object.entries(load('./cuts.json'))) assert.equal(size(cut(line, joins)), count, line);
  for (const line of ['', ' ', '  two  spaces ', 'Żółw 🫖 母亲', 'e\u0301', '👩‍🍳', '<b>&"', 'a\tb']) for (const n of [0, 1, 100, joins.length]) assert.equal(cut(line, joins.slice(0, n)).flat().join(''), line);
});

test('6: a notice fits only with the right name, and a short list leaves no room', () => {
  const fit = [...learned, ['save']];
  const drafts = ['Hello Zoë, your blue moonpot is ready to be picked up.', 'Zoe, your blue moonpot is ready.', 'Zoë, your blue moonpot is ready.', 'Zoë: blue moonpot ready'];
  assert.deepEqual(drafts.map((d) => view(pieces, ...fit, ['draft', d]).done), [false, false, true, true]);
  assert.deepEqual(missing(drafts[1]), ['the name Zoë']);
  const short = [...learned, ['set', 10, 'keep'], ['save'], ['draft', drafts[2]]];
  assert.ok(!view(pieces, ...short).done);
  assert.match(view(pieces, ...short).board, /Take the list back/);
  assert.ok(view(pieces, ...short, ['list'], ['set', 25, 'keep'], ['save']).done, 'the notice is still there');
  assert.equal(room, 15);
});

test('7: no number of copies gets both messages right with one word', () => {
  for (const own of ['The cat is hungry.', 'The kettle is boiling.', 'The żółw is slow.']) for (let n = 1; n <= 6; n += 1) {
    assert.deepEqual(outcome(own, n, 1).map((x) => x.right), n <= 3 ? [true, false] : [false, true], `${own} ${n}`);
    for (const width of [2, 3]) assert.deepEqual(outcome(own, n, width).map((x) => x.right), [true, true]);
  }
});

test('7: with one word the page names what is wrong, even when both new messages look right', () => {
  const back = (n) => view(counting, ['place', 'is'], ['set', 5, 'times'], ['set', n, 'times'], ['width', 2], ['test'], ['width', 1]);
  assert.match(back(2).head, /yours is wrong again/);
  assert.match(back(2).copy, /writes “ready” after every “is” again, so “The cat is” gets it, too/);
  assert.match(back(5).head, /first problem is back/);
  assert.match(back(5).copy, /writes “hungry” after every “is” again\./);
});

test('7: more words repair the mix-up, and a third word costs a new customer', () => {
  const copies = [['place', 'is'], ['set', 5, 'times']];
  assert.match(view(counting, ['place', 'subject']).copy, /skipped a word/);
  assert.match(view(counting, ...copies).head, /broke the other/);
  assert.equal(run(counting, ['place', 'is'], ['width', 2]).at, 1, 'try another number of copies first');
  assert.equal(run(counting, ...copies, ['width', 2]).times, 5, 'the copies stay');
  assert.doesNotMatch(view(counting, ...copies, ['width', 2], ['width', 1]).board, /data-act="test"/);
  for (const width of [2, 3]) {
    const fresh = [...copies, ['width', width], ['test']];
    assert.equal(view(counting, ...fresh).board.match(/No row/g).length, width - 1);
    for (const [note, helps] of [['Parcel ready.', false], ['The kettle is ready.', false], ['The parcel is ready.', true], ['the red parcel is ready', true]]) assert.equal(view(counting, ...fresh, ['extra', note]).done, helps && width === 2, `${note} ${width}`);
    assert.ok(view(counting, ...fresh, ['extra', 'The parcel is ready.'], ['width', 2]).done);
  }
});


test('unsupported bytes are named without pretending that the recorded tokenizer can encode them', () => {
  assert.deepEqual(missingBytes('Zoë 🫖', data.pages), ['Z', 'ë', '🫖']);
  assert.deepEqual(missingBytes('Your tea.', data.pages), []);
  const shown = view(pieces, ...learned, ['save'], ['draft', 'Zoë, your blue moonpot is ready.']);
  assert.ok(shown.done, 'the illustrated fitting exercise remains possible');
  assert.match(shown.board, /recorded shop model may drop: “Z”, “ë”/);
  assert.match(shown.board, /boxes preserve the text by assuming a full byte list/);
  assert.match(shown.board, /Illustrated pieces/);
  assert.match(shown.head, /illustration/);
  const state = run(pieces, ...learned, ['save'], ['draft', 'Zoë, your blue moonpot is ready.']);
  assert.match(pieces.tell(state, data), /model may drop Z, ë/);
});

test('the chat counter keeps Unicode letters and warns about symbols it skips', () => {
  assert.equal(writeReply([], [], 'Please ask Zoë?').key, 'ask zoë ?');
  assert.equal(writeReply([], [], 'Please ask Zoe\u0308?').key, 'ask zoe\u0308 ?');
  const reply = view(route, ['read'], ['finish'], ['reply', 'Tell Zoë 🫖.']);
  assert.match(reply.board, /small word counter skips “🫖”/);
  assert.match(route.tell(run(route, ['read'], ['finish'], ['reply', 'Tell Zoë 🫖.']), data), /counter skips 🫖/);
  const ask = view(route, ...good(replies[0]), ['finish'], ['ask', 'Ask Zoë 🫖?']);
  assert.match(ask.board, /small word counter skips “🫖”/);
});
