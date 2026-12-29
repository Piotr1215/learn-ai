// Plays every activity to its end by pressing its buttons, and looks at every screen on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const files = ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'].filter((f) => existsSync(new URL(`../js/play/${f}.js`, import.meta.url)));
const data = Object.fromEntries(['writing', 'damage', 'joins', 'inside', 'growing', 'answers', 'labels', 'file', 'words', 'looks', 'heat', 'letters', 'sheets', 'receipts', 'context', 'positions'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
const presses = (html) => [...html.matchAll(/<button[^>]*data-act="([^"]*)"(?: data-name="([^"]*)")? data-value="([^"]*)"/g)].map(([, act, name, value]) => [act, value.replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)), name]);

for (const file of files) {
  const plays = await import(`../js/play/${file}.js`);
  for (const [name, play] of Object.entries(plays).filter(([, p]) => p.start)) test(`${file} ${name} can be played to its end`, () => {
    const seen = new Set();
    let queue = [play.start({})];
    let ends = 0;
    let screens = 0;
    while (queue.length && screens < 1500) {
      const state = queue.shift();
      const key = JSON.stringify(state);
      if (seen.has(key)) continue;
      seen.add(key);
      screens += 1;
      const view = play.draw(state, data);
      for (const part of ['board', 'hint', 'head', 'copy', 'actions']) {
        assert.equal(typeof view[part], 'string', `${part} is missing at ${key}`);
        assert.doesNotMatch(view[part], /undefined|NaN|\[object|Infinity/, `${part} at ${key}`);
        assert.doesNotMatch(view[part], /aria-[a-z]+="[^"]*</, `tags that a screen reader would read out, ${part} at ${key}`);
      }
      assert.equal(typeof play.tell(state, data), 'string');
      if (view.done) { ends += 1; continue; }
      const next = [...presses(view.actions), ...presses(view.board)]; // the step buttons of a slider stand on the board
      assert.ok(next.length, `nothing to press and not done at ${key}`);
      queue = [...next.map(([act, value, which]) => play.act(state, act, value, which, data)), ...queue];
    }
    assert.ok(ends > 0, `no end within ${screens} screens`);
  });
}

test('every feedback path changes the judge, then the apprentice on a different case', async () => {
  const { preference, feedback } = await import('../js/play/part6.js');
  const { refunds } = await import('../js/data.js');
  for (let i = 0; i < 8; i += 1) {
    const picks = [i & 1, (i >> 1) & 1, i >> 2];
    let state = preference.start();
    const [before, first, second, last] = feedback(picks);
    for (const [step, pick] of picks.entries()) {
      const previous = JSON.stringify(state);
      const view = preference.draw(state);
      const actions = presses(view.actions);
      assert.equal(actions.length, 2);
      assert.doesNotMatch(view.actions, /refund/);
      const next = preference.act(state, ...actions[pick]);
      assert.equal(JSON.stringify(state), previous);
      assert.deepEqual(feedback(state.picks), feedback(picks).slice(0, step + 1));
      state = next;
    }
    assert.ok(preference.draw(state).done);
    for (const round of [before, first, second, last]) {
      assert.ok(Math.abs(round.chances.reduce((a, b) => a + b) - 1) < 1e-10);
      assert.equal(round.draft, refunds[round.chances.indexOf(Math.max(...round.chances))].words);
    }
    assert.ok(first.taste[picks[0]] > 0 && first.taste[1 - picks[0]] < 0);
    assert.equal(first.draft.includes('sorry'), !picks[0]);
    assert.equal(first.draft.includes('Friday'), Boolean(picks[0]));
    assert.equal(second.taste[1 - picks[0]] > 0, !picks[1]);
    assert.ok(second.repeats > 0.5);
    assert.equal(last.repeats > second.repeats, Boolean(picks[2]));
    assert.equal(last.draft.includes(picks[0] ? 'That’s Friday' : 'really sorry'), Boolean(picks[2]));
    assert.ok(preference.draw(state).board.includes(last.draft));
  }
});

test('only the cause and a lean to the left make the apprentice decide like the team', async () => {
  const { neuron } = await import('../js/play/part3.js');
  const asked = ['same', 'different'].reduce((state, value) => neuron.act(state, 'say', value), neuron.start());
  const solved = (clue) => Array.from({ length: 33 }, (_, i) => (i - 16) / 2).filter((lean) => neuron.draw(neuron.act(neuron.act(asked, 'clue', clue), 'set', lean), data).done);
  assert.deepEqual([solved('0'), solved('1')], [[], []]);
  assert.deepEqual(solved('2'), [-4.5, -4, -3.5, -3]);
});

test('the sheet learns the words of the visitor, and any text can be typed', async () => {
  const { counting, pieces } = await import('../js/play/part2.js');
  for (const text of ['', ' ', 'The cat is hungry', '<b>&"', 'Żółw is  slow!!', '…', '12 mugs?', 'a'.repeat(70)]) {
    const typed = counting.act(counting.start(), 'type', text);
    for (const name of ['write', 'more']) { const view = counting.draw(counting.act(typed, name, ''), data); assert.doesNotMatch(view.board + view.copy, /undefined|NaN|<b>&"/); }
    for (const at of [0, 5, 26]) assert.doesNotMatch(JSON.stringify(pieces.draw({ text, at }, data)), /undefined|NaN|<b>&/);
  }
  const words = Array.from({ length: 49 }).reduce((list) => [...list, counting.act(list.at(-1), 'more', '')], [counting.act(counting.start(), 'type', 'The shop is haunted.')]).slice(1).map((s) => s.note.slice(1).join(' '));
  assert.ok(words.some((n) => n.includes('haunted') && n !== 'the shop is haunted .'), 'the new word never gets into another sentence');
});

test('the number of cards on the slider is the one in the text', async () => {
  const { scale } = await import('../js/play/part5.js');
  assert.match(scale.draw(scale.act(scale.start(), 'set', 10, 'cards'), data).board, /<output for="s-cards">1,024</);
});

test('a wrong station gets an answer that fits the stations already there', async () => {
  const { route } = await import('../js/play/part1.js');
  const say = (...values) => route.tell(values.reduce((state, value) => route.act(state, 'put', value), route.start()));
  assert.match(say('read', 'practise'), /learn how to answer/);
  assert.doesNotMatch(say('read', 'replies', 'practise'), /learn how to answer/);
});

test('what the boxes of part 4 say about the recordings is in the recordings', async () => {
  const { chances, bert, heads } = await import('../js/play/part4.js');
  const after = (play, ...steps) => steps.reduce((state, [act, value]) => play.act(state, act, value, undefined, data), play.start());
  const wins = data.heat.heat.map((h) => h.winner === ' open');
  assert.deepEqual(wins, [true, true, true, false, false, false, false, false, false]);
  for (const { strip, winner, temperature } of data.heat.heat) { // the ticket falls on the piece that was recorded as the winner
    let sum = 0;
    const hit = strip.find((x) => (sum += x.share) >= data.heat.ticket);
    if (hit) assert.equal(hit.text, winner, `temperature ${temperature}`);
  }
  assert.ok(!chances.draw(after(chances, ['set', 0]), data).done && chances.draw(after(chances, ['set', 0], ['set', 2]), data).done);
  assert.match(bert.draw(bert.start(), data).board, /closed <small>73%/);
  assert.match(bert.draw(after(bert, ['end', 1]), data).board, /open <small>84%/);
  assert.match(heads.draw(after(heads, ['tap', 2]), data).copy, /Head 3 takes 78% from the first “is”, while head 13 stays with “shop”/);
  assert.equal(data.looks.shares[7][6].toFixed(3), data.inside.trace.tokens[6].share.toFixed(3));
});

test('the final line uses the amount after the last equals sign, even after an edit', async () => {
  const { practice } = await import('../js/play/part6.js');
  const { original, changes } = data.receipts;
  assert.equal(data.receipts.revision, data.answers.models[data.receipts.model]);
  assert.deepEqual(original.totals.map((t) => t.answer), ['3.90', '26.40', '30.90', '27.81', '27.81', '31.71']);
  for (const { line, answer } of [...original.totals, ...changes.flatMap((c) => c.totals)]) {
    assert.equal(line.match(/\d+\.\d{2}/g).at(-1), answer);
  }
  for (const [room, { answer }] of original.totals.entries()) {
    const state = practice.act(practice.start(), 'set', String(room));
    const view = practice.draw(state, data);
    assert.ok(view.board.includes('<b>€' + answer + '</b>'));
    assert.equal((view.board.match(/no room/g) ?? []).length, 5 - room);
    assert.ok(!view.done);
    assert.equal(presses(view.actions).length, room === 5 ? changes.length : 0);
    if (room < 5) continue;
    for (const [index, run] of changes.entries()) {
      const changed = practice.act(state, 'change', String(index));
      const next = practice.draw(changed, data);
      assert.deepEqual(run.working.map((w) => w.edited), [false, false, false, true, false]);
      assert.equal(Number(run.totals[0].answer).toFixed(2), (30.90 - Number(run.working[3].value) + 3.90).toFixed(2));
      assert.ok(next.board.includes('<b>€' + run.totals[0].answer + '</b>'));
      assert.ok(next.done);
      assert.equal(practice.draw(practice.act(changed, 'change', 'reset'), data).board, view.board);
    }
  }
});
