// Attention in the reader's own model: what the screens say about matches, shares and cut links is what the model does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACE, attention, both, findings, reader } from '../js/play/attention.js';
import { exerciseRecipe, fullRecipe } from '../js/model-path.js';
import { pack, recipes, start, teach, unpack } from '../js/shared-model.js';

const frozen = (m) => Object.freeze({ ...unpack(pack(m)), frozen: true });
const drinks = teach(start(), recipes.drinks(['tea', 'coffee'], start())).model;
const own = teach(drinks, recipes.banks()).model;
const run = (data, ...moves) => moves.reduce((s, [act, value]) => attention.act(s, act, value, undefined, data), attention.start());
const cutting = [['bet', '1'], ['step', '1'], ['guess', 'same']];

test('only the place has another match, and all shares make one whole', () => {
  for (const { model } of [reader({}), reader({ model: own })]) {
    const [river, city] = both(model);
    river.match.forEach((m, i) => (i === PLACE ? assert.notEqual(m, city.match[i]) : assert.equal(m, city.match[i])));
    for (const x of [river, city]) assert.ok(Math.abs(x.shares.reduce((a, b) => a + b) - 1) < 1e-9);
    assert.deepEqual(river.alone, city.alone);
    assert.notDeepEqual(river.mix, city.mix);
    assert.deepEqual([river.word, city.word], ['fish', 'money']);
  }
});

test('without the place both sentences give the same numbers, one ending is lost and one stays', () => {
  for (const { model } of [reader({}), reader({ model: own })]) {
    const before = pack(model), [river, city] = both(model, PLACE), { same, kept, rest } = findings(model);
    assert.deepEqual(river.mix, city.mix);
    assert.deepEqual([river.word, city.word], [same, same]);
    assert.ok(kept >= 0);
    assert.ok(both(model)[kept].shares[PLACE] > 0.05, 'the sentence that stays right had a link to its place, too');
    assert.deepEqual(both(model, rest).map((x) => x.word), ['fish', 'money']);
    assert.deepEqual(pack(model), before, 'looking changes no weight');
  }
});

test('the first press trains the reader’s own model, and the same numbers appear in a talk', () => {
  const data = { model: frozen(drinks) }, before = pack(data.model);
  assert.match(attention.draw(attention.start(), data).board, /data-act="practise"/);
  const s = run(data, ['practise', 'places']), copy = reader(data);
  assert.equal(copy.own, false);
  assert.match(attention.draw(s, data).hint, /Example model/);
  assert.deepEqual(attention.resumeRound('banks'),s);
  assert.deepEqual(exerciseRecipe(drinks,'practise',s),fullRecipe('attention',{model:drinks}));
  assert.equal(exerciseRecipe(own,'practise',s),null);
  assert.match(attention.draw(s, {model: frozen(own)}).hint,/Your model/);
  assert.deepEqual(pack(data.model), before);
  const after = teach(drinks, fullRecipe('attention', { model: drinks })).model;
  assert.deepEqual(both(reader({ ...data, after }).model).map((x) => x.shares), both(copy.model).map((x) => x.shares));
  assert.doesNotMatch(attention.draw(attention.start(), { model: frozen(own) }).board, /data-act="practise"/, 'a model that knows the places starts with the guess');
  assert.equal(fullRecipe('attention', { model: own }), null);
});

test('a link has to come back before another one is cut, and the end needs the right conclusion', () => {
  const data = { model: frozen(own) }, s = run(data, ...cutting);
  assert.equal(s.cut, PLACE);
  assert.equal(attention.act(s, 'cut', '3', undefined, data), s);
  assert.equal(attention.act(s, 'step', '2', undefined, data), s);
  const back = attention.act(s, 'cut', String(PLACE), undefined, data);
  assert.match(attention.draw(back, data).head, /link is back/);
  assert.equal(attention.act(back, 'step', '2', undefined, data), back, 'one cut is no comparison');
  for (const bad of ['', '9', '-1', 'x']) assert.equal(attention.act(back, 'cut', bad, undefined, data), back);
  const end = run(data, ...cutting, ['cut', '1'], ['cut', '4'], ['step', '2'], ['claim', 'cause']);
  assert.equal(attention.draw(end, data).done, false);
  assert.equal(attention.draw(attention.act(end, 'claim', 'test', undefined, data), data).done, true);
});
