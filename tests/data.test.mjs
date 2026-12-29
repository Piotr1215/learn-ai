// The recorded numbers have to fit together, so an edit by hand or a broken recording fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const writing = read('writing');
const inside = read('inside');
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} and ${b}`);

function* nodes(node, depth = 0) {
  yield [node, depth];
  for (const next of Object.values(node.next ?? {})) yield* nodes(next, depth + 1);
}

test('every choice leads to the text with that piece added', () => {
  for (const [node] of nodes(writing.tree)) {
    const pieces = [...node.top, ...(node.extra ?? [])];
    for (const [id, next] of Object.entries(node.next ?? {})) {
      const piece = pieces.find((x) => String(x.id) === id);
      assert.equal(next.text, node.text + piece.text);
    }
  }
});

test('a chance follows from the scores, at every temperature', () => {
  for (const [node] of nodes(writing.tree)) {
    if (!node.temperature) continue;
    const { largest_score: best, settings } = node.temperature;
    for (const [t, { denominator, chances, everything_else: rest }] of Object.entries(settings)) {
      for (const [id, chance] of Object.entries(chances)) {
        const piece = [...node.top, ...(node.extra ?? [])].find((x) => String(x.id) === id);
        near(Math.exp((piece.score - best) / Number(t)) / denominator, chance, 0.002);
        if (t === '1.0') near(chance, piece.chance, 0.0001);
      }
      near(Object.values(chances).reduce((a, b) => a + b, rest), 1, 0.0001);
    }
  }
});

test('attention only looks back, and its shares add up', () => {
  for (const place of inside.places) {
    near(place.attention.mean.reduce((a, b) => a + b), 1, 0.001);
    assert.equal(place.attention.mean.length, place.at + 1);
    assert.equal(place.attention.heads.length, inside.size.layers);
    for (const head of place.attention.heads.flat()) near(head.reduce((a, b) => a + b), 1, 0.006);
  }
});

test('the traced step adds up number by number', () => {
  const t = inside.trace;
  const shares = t.tokens.map((x) => Math.exp(x.scaled));
  const total = shares.reduce((a, b) => a + b);
  t.tokens.forEach((x, i) => near(shares[i] / total, x.share, 0.001));
  for (const i of [0, 1, 2]) {
    near(t.tokens.reduce((a, x) => a + x.passed_on[i], 0), t.mix[i], 0.001);
    near(t.start[i] + t.all_heads_add[i], t.after_attention[i], 0.001);
    near(t.after_attention[i] + t.feed_forward.adds[i], t.end[i], 0.001);
    near(t.end[i], inside.places.at(-1).layer1[i], 0.001);
  }
});

test('the writing chapter and the inside chapter show the same model and the same chances', () => {
  assert.equal(writing.source.revision, inside.source.revision);
  assert.equal(writing.tree.text, inside.text);
  assert.deepEqual(writing.tree.top.map((x) => [x.id, x.chance]), inside.places.at(-1).next.map((x) => [x.id, x.chance]));
});

test('the score of a word is the last list against its row', () => {
  const final = inside.places.at(-1).final;
  for (const [word, x] of Object.entries(inside.output)) {
    x.products.forEach((product, i) => near(final[i] * x.row[i], product, 0.001));
    near(x.score, writing.tree.top.find((piece) => piece.text === word).score, 0.01);
  }
});

test('every bar of the first activity is also a button', () => {
  for (const [node] of nodes(writing.tree)) if (node.next) assert.deepEqual(node.top.map((x) => String(x.id)).sort(), Object.keys(node.next).sort(), node.text);
});
