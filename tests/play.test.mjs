// Plays every activity to its end through its controls, and looks at every screen on the way.
import { pathBar } from '../js/journey.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const files = ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'].filter((f) => existsSync(new URL(`../js/play/${f}.js`, import.meta.url)));
const data = Object.fromEntries(['crawl', 'pickup', 'first-word', 'look-back', 'reply', 'wordweights', 'joins', 'inside', 'growing', 'answers', 'labels', 'mailtest', 'file', 'words', 'looks', 'draws', 'letters', 'sheets', 'receipts', 'inbox', 'window', 'positions', 'second', 'folders', 'desk', 'attempts', 'muted', 'gap', 'gifts'].map((n) => [n, JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)))]));
// Load the same training pages as the browser.
const text = readFileSync(new URL('../tools/library.txt', import.meta.url), 'utf8').split(/\r?\n/);
data.pages = JSON.parse(readFileSync(new URL('../data/pages.json', import.meta.url))).map(k => text[k]);
const buttons = (html) => [...html.matchAll(/<button[^>]*data-act="([^"]*)"(?: data-name="([^"]*)")? data-value="([^"]*)"/g)].map(([, act, name, value]) => [act, value.replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)), name]);

// Where a task asks for certain words, the visitor writes them.
const typed = { guess: 'wug', expect: 'a teapot would still be lovely', city: 'Lyon', correct: '50.00', phrase: 'handle snapped', complaint: 'The handle snapped off.', type: 'I can offer you a', draft: 'Zoë: blue moonpot ready', extra: 'The parcel is ready.' };

// Test real range positions including both endpoints. Text fields also
// accept a sentence of the visitor's own, covered separately below.
const presses = (html) => {
  const moves = buttons(html);
  for (const [, action, value] of html.matchAll(/<input type="radio"[^>]*data-act="([^"]*)"[^>]*value="([^"]*)"/g)) moves.push([action, value]);
  for (const [, action] of html.matchAll(/<textarea [^>]*data-act="([^"]*)"/g)) moves.push([action, 'I checked your parcel.']);
  for (const [, action, name, first, last, step, current] of html.matchAll(/<input [^>]*type="range" data-act="([^"]*)" data-name="([^"]*)" min="([^"]+)" max="([^"]+)" step="([^"]+)" value="([^"]+)"/g)) {
    const min = Number(first), max = Number(last), value = Number(current), by = Number(step);
    const positions = [min, max, value + by, value - by, min + Math.floor((max - min) / (2 * by)) * by];
    for (const pos of new Set(positions.map(n => Number(n.toFixed(6))))) {
      if (pos !== value && pos >= min && pos <= max) moves.push([action, String(pos), name]);
    }
  }
  for (const [, action] of html.matchAll(/<input [^>]*type="text"[^>]*data-act="([^"]*)"/g)) moves.push([action, typed[action] ?? 'The cat is hungry.']);
  for (const [, action, name, first, last] of html.matchAll(/<input type="number"[^>]*data-act="([^"]*)" data-name="([^"]*)" min="([^"]+)" max="([^"]+)"/g)) moves.push([action, last, name], [action, first, name], [action, '', name]);
  // Numbers that an estimate asks for.
  for (const [, action, name] of html.matchAll(/<input type="number"[^>]*step="any"[^>]*data-act="([^"]*)" data-name="([^"]*)"/g)) for (const n of ['6', '0.5', '2', '8', '12']) moves.push([action, n, name]);
  return moves;
};

for (const file of files) {
  const plays = await import(`../js/play/${file}.js`);
  for (const [name, play] of Object.entries(plays).filter(([, p]) => p.start)) test(`${file} ${name} can be played to its end`, () => {
    const seen = new Set();
    let queue = [play.start({})];
    // This two-stage network must carry its own working helper weights into the
    // fresh case. Seed a real path as well as exploring from the cold start;
    // enumerating every combination can exceed this generic traversal's cap.
    if (file === 'part3' && name === 'layer') {
      let worked = play.start({});
      for (const [action, value, which] of [['stage', '1'], ['set', '-2', 'both'], ['stage', '2'], ['set', '1', 'cap']]) worked = play.act(worked, action, value, which, data);
      queue.unshift(worked);
    }
    let ends = 0;
    let screens = 0;
    let turn = 7;
    let free = false;
    while (queue.length && screens < 1500) {
      // With every step open from the start, going deep only would stay with one slider. Every fourth screen comes from a fixed shuffled order.
      turn = (turn * 48271) % 2147483647;
      const [state] = queue.splice(free && screens % 4 === 0 ? turn % queue.length : 0, 1);
      const key = JSON.stringify(state);
      if (seen.has(key)) continue;
      seen.add(key);
      screens += 1;
      const view = play.draw(state, data);
      assert.equal(view.actions, '', `Keep controls on the work surface in ${name}`);
      assert.doesNotMatch(view.copy, /<(button|input|textarea|select)\b/, `Keep explanations separate from controls in ${name}`);
      for (const part of ['board', 'hint', 'head', 'copy', 'actions']) {
        assert.equal(typeof view[part], 'string', `${part} is missing at ${key}`);
        assert.doesNotMatch(view[part], /<summary>(?!<b>)/, `keep the hover underline on the label, separate from the icon at ${key}`);
        assert.doesNotMatch(view[part], /undefined|NaN|\[object|Infinity/, `${part} at ${key}`);
        assert.doesNotMatch(view[part], /aria-[a-z]+="[^"]*</, `tags that a screen reader would read out, ${part} at ${key}`);
      }
      assert.equal(typeof play.tell(state, data), 'string');
      if (view.done) { ends += 1; continue; }
      // A learner sees the job before the optional inspectors. Explore
      // their controls too, after the visible paths through a run.
      const hidden = [];
      const visible = html => html.replace(/<details[^>]*>[\s\S]*?<\/details>/g, panel => {
        hidden.push(...presses(panel));
        return '';
      });
      const next = [...presses(visible(view.actions)), ...presses(visible(view.board)), ...buttons(pathBar({ state, past: [], future: [] }, view))];
      free = Boolean(view.freeSteps) && !view.pulse;
      // Try fitting the model as soon as both labels exist, before
      // enumerating every possible set of reversible inbox decisions.
      if (name === 'lora') {
        const rank = ([act, value]) => act === 'fit' ? 100 : act === 'stage' ? 10 + Number(value) : 0;
        next.sort((a, b) => rank(b) - rank(a));
      }
      // Explore the score before the optional edits. The edit test covers
      // all 32 combinations of removed phrases independently.
      if (name === 'whole') next.sort(([a], [b]) => Number(b === 'submit') - Number(a === 'submit'));
      if (view.pulse) next.unshift(['tick', '']);
      const move = ([act, value, which]) => play.act(state, act, value, which, data);
      queue.push(...hidden.map(move));
      assert.ok(next.length || hidden.length, `nothing to press and not done at ${key}`);
      queue = [...next.map(move), ...queue];
    }
    assert.ok(ends > 0, `no end within ${screens} screens`);
  });
}

test('the sheet learns the words of the visitor, and any text can be typed', async () => {
  const { counting, pieces } = await import('../js/play/part2.js');
  for (const text of ['', ' ', 'The cat is hungry', '<b>&"', 'Żółw is  slow!!', '…', '12 mugs?', 'a'.repeat(70)]) {
    const typed = counting.act(counting.start(), 'type', text);
    for (const state of [typed, counting.act(typed, 'place', 'is'), { ...counting.start(), at: 3, width: 2, extra: text }]) { const view = counting.draw(state); assert.doesNotMatch(view.board + view.copy, /undefined|NaN|<b>&"/); }
    for (const keep of [0, 5, 25]) for (const at of [1, 2]) assert.doesNotMatch(JSON.stringify(pieces.draw({ ...pieces.start(), at, run: 25, keep, line: text, draft: text, other: text }, data)), /undefined|NaN|<b>&/);
  }
  const edited = counting.act(counting.start(), 'type', 'The shop is haunted.');
  assert.match(counting.draw(edited).board, /haunted<\/div>/);
  assert.match(counting.draw(counting.act(edited, 'place', 'is')).board, /haunted/);
});

test('the number of cards on the slider is the one in the text', async () => {
  const { scale } = await import('../js/play/part5.js');
  assert.match(scale.draw(scale.act(scale.start(), 'set', 10, 'cards'), data).board, /<output for="s-cards">1,024</);
});

test('what the boxes of part 4 say about the recordings is in the recordings', async () => {
  const { bert, heads } = await import('../js/play/part4.js');
  const after = (play, ...steps) => steps.reduce((state, [act, value]) => play.act(state, act, value, undefined, data), play.start());
  const restored = bert.draw(after(bert, ['give', 'bert']), data).board;
  assert.match(restored, /closed<\/b> 73\.2%/);
  assert.match(restored, /open<\/b> 84\.4%/);
  const { tokens, name } = data.muted.parcel, most = (h) => name.looks[h - 1].indexOf(Math.max(...name.looks[h - 1]));
  assert.match(heads.draw({ ...heads.start(), head: 5 }, data).copy, /most of all at Jon’s/);
  assert.deepEqual([tokens[most(5)], most(5) > tokens.indexOf(' Jon')], [' ordered', true]);
  assert.deepEqual(data.muted.shop.places[1].looks, data.inside.places[1].attention.heads[2]);
  assert.equal(data.looks.shares[7][6].toFixed(3), data.inside.trace.tokens[6].share.toFixed(3));
});
