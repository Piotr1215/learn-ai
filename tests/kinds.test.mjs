// A lesson either trains the reader's model or says that it is background. The page may not claim the wrong one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { course } from '../js/course.js';
import { background, modelNow } from '../js/instructions.js';
import { exerciseRecipe, fullRecipe } from '../js/model-path.js';
import { start } from '../js/shared-model.js';
import { ways } from '../tools/ways.mjs';
import { along, explore, recordings } from '../tools/teaching.mjs';

const all = recordings(course.flatMap(({ play }) => play.needs ?? []));
const sheet = { names: ['coffee', 'tea'], repeat: false, advert: false };

test('the row “Your model” tells the truth about every lesson', () => {
  assert.deepEqual(Object.keys(background).filter(slug => !course.some(l => l.slug === slug)), []);
  for (const { slug, play } of course) {
    if (slug === 'model') continue; // It trains in the middle, see exerciseRecipe below.
    const screens = ways[slug] ? along(play, all, ways[slug]) : explore(play, all, { limit: 1500 }).screens;
    const end = screens.find(({ view }) => view.done);
    assert.ok(end, `${slug} has an end`);
    const recipe = fullRecipe(slug, { model: start(), state: end.state, data: all, pages: end.view.pages, sheet });
    assert.equal(Boolean(recipe), !background[slug], `${slug}: ${modelNow(slug)}`);
  }
  assert.ok(exerciseRecipe && !background.model);
});
