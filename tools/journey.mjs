// Walk the whole course in one tab like a reader: start page, every lesson in order through its own links, then the quiz and its score.
// node tools/journey.mjs                                        the files in this checkout
// node tools/journey.mjs --live=https://learn-ai.cloudrumble.net   the published page, when the checkout is the published commit
// --first=3 stops after three lessons, which is light enough for a laptop. CI walks the rest.
// --phone uses a small touch screen, --keys presses Enter instead of clicking. Movement stays on, unlike in tools/browser.mjs.
// --browser=webkit or --browser=firefox uses that Playwright browser when installed. The default is Chrome.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright-core';
import { course, lessonLabel } from '../js/course.js';
import { questions } from '../js/quiz.js';
import { unpack } from '../js/shared-model.js';
import { along, recordings, text } from './teaching.mjs';
import { walk } from './storyboard.mjs';
import { ways } from './ways.mjs';

const args = process.argv.slice(2);
const live = args.find(a => a.startsWith('--live='))?.slice(7).replace(/\/$/, '');
const phone = args.includes('--phone'), keys = args.includes('--keys');
const origin = live ?? 'https://course.test', root = new URL('../', import.meta.url);
const viewport = phone ? { width: 360, height: 740 } : { width: 1440, height: 900 };
const first = Number(args.find(a => a.startsWith('--first='))?.slice(8) ?? course.length);
assert(Number.isInteger(first) && first > 0, 'Use --first with a number of lessons');
const reloadAfter = ['library', 'model', 'attention', 'loss'];

if (live) {
  const published = await (await fetch(`${live}/`)).text();
  assert.equal(published, readFileSync(new URL('index.html', root), 'utf8'), 'The published page is not this checkout');
}
const engine = args.find(a => a.startsWith('--browser='))?.slice(10) ?? 'chrome';
assert(['chrome', 'firefox', 'webkit'].includes(engine), 'Use chrome, firefox or webkit');
const browser = engine === 'chrome' ? await chromium.launch({ channel: 'chrome' }) : await ({ firefox, webkit })[engine].launch();
const page = await browser.newPage({ viewport, hasTouch: phone, reducedMotion: 'no-preference' });
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', e => errors.push(`error: ${e.message}`));
page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
page.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== origin) errors.push(`other host: ${r.url()}`); });
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()}: ${r.url()}`); });
if (!live) await page.route('**/*', async route => {
  // WebKit also intercepts the in-memory URL used by the training worker.
  if (route.request().url().startsWith('blob:')) return route.continue();
  const { pathname } = new URL(route.request().url());
  await route.fulfill({ path: fileURLToPath(new URL('.' + (pathname === '/' ? '/index.html' : pathname), root)) });
});

const press = async target => {
  const button = page.locator(target).filter({ visible: true }).first();
  if (keys) {
    await button.waitFor();
    assert(await button.evaluate(el => el.tabIndex >= 0), `Tab can’t reach ${target}`);
    await button.press('Enter');
  }
  else await (phone ? button.tap() : button.click());
};
async function choose([action, value, name]) {
  const which = `[data-act=${JSON.stringify(action)}]` + (name ? `[data-name=${JSON.stringify(name)}]` : '');
  const field = page.locator(`:is(input,textarea)${which}`);
  if (await field.count()) await field.fill(value);
  else await press(`button${which}${value ? `[data-value=${JSON.stringify(value)}]` : ''}`);
  await page.locator('.exercise-progress progress').waitFor({ state: 'detached' });
  // Somebody on a keyboard has to go on from here, not from the top of the page.
  if (keys) await page.waitForFunction(() => document.activeElement && document.activeElement !== document.body, null, { timeout: 2000 }).catch(() => { throw Error(`The focus is lost after ${action} ${value}`); });
}
const rounds = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('learn-ai-model-v1') || '[]'));
const readerModel = async () => unpack(await page.evaluate(async () => {
  const { ModelHistory } = await import('/js/model-history.js'), { pack } = await import('/js/shared-model.js');
  const book = new ModelHistory();
  await book.ready;
  if (book.invalid) throw Error('The saved model did not reopen');
  return pack(book.model);
}));
const opened = lesson => page.waitForFunction(name => document.querySelector('.lesson .kicker')?.textContent === name && document.querySelector('.artboard'), `${lessonLabel(lesson)} · ${lesson.name}`);

// With movement on, the replay goes on by itself. Watching, trying one weight or training again and undoing it must give back the same model.
async function replay() {
  const loop = '[data-training-loop]', saved = await rounds(), phase = n => page.locator(`${loop}[data-phase="${n}"]`).waitFor();
  await press('.exercise-model [data-inside]');
  await phase(0);
  const picture=async()=>{
    const boxes=await page.locator(loop).evaluate(root=>{
      const box=sel=>root.querySelector(sel).getBoundingClientRect();
      return { header:document.querySelector('header').getBoundingClientRect().bottom,
        paper:box('.tl-paper').top, dials:box('.tl-faces').bottom, play:box('[data-tl=play]').bottom, bottom:innerHeight };
    });
    assert(boxes.paper>=Math.max(0,boxes.header) && boxes.dials<=boxes.bottom && boxes.play<=boxes.bottom,
      `Keep the file, the dials and Pause visible together: ${JSON.stringify(boxes)}`);
  };
  if(phone) await page.locator(`${loop} [data-tl=play]`).evaluate(el=>el.scrollIntoView({block:'center'}));
  await press(`${loop} [data-tl=play]`);
  await picture();
  await phase(1);
  await picture();
  if (phone) {
    // When the browser toolbar eats into the screen, keep Pause in reach.
    await page.setViewportSize({ width: viewport.width, height: 640 });
    await picture();
    await page.setViewportSize(viewport);
  }
  await press(`${loop} [data-tl=play]`);
  if (phone) {
    // The header can scroll out of sight when the phone is held sideways.
    const link = page.locator('header .model-link');
    assert.equal(await link.innerText(), 'Model');
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
    assert.equal(await link.innerText(), 'Your model');
    await page.locator(`${loop} [data-tl=play]`).evaluate(el=>el.scrollIntoView({block:'center'}));
    await press(`${loop} [data-tl=play]`);
    await picture();
    await press(`${loop} [data-tl=play]`);
    await page.setViewportSize(viewport);
    assert.equal(await link.innerText(), 'Model');
  }
  for (const update of await page.locator(`${loop} [data-tl=update]`).evaluateAll(all => all.map(b => b.dataset.index))) {
    await press(`${loop} [data-tl=update][data-index="${update}"]`);
    await press(`${loop} [data-tl=phase][data-index="4"]`);
    await phase(4);
  }
  await press(`${loop} .tl-foot [data-tl=signal]`);
  await page.locator('[data-ts-range]').fill('100');
  await page.locator('.ts-feedback').filter({ hasText: 'The model now puts' }).waitFor();
  await press(`${loop} .ts-board [data-tl=loop]`);
  assert.deepEqual(await rounds(), saved, 'The replay changes no weight');
  await press('[data-go=retrain]');
  await page.waitForFunction(n => JSON.parse(sessionStorage.getItem('learn-ai-model-v1')).length === n, saved.length + 1);
  await page.locator('.exercise-model .training-result').waitFor();
  await press('.exercise-model [data-go=revert]');
  await page.waitForFunction(n => JSON.parse(sessionStorage.getItem('learn-ai-model-v1')).length === n, saved.length);
  assert.deepEqual(await rounds(), saved, 'Undo gives back the first training');
  await page.locator('.exercise-model .training-result').waitFor();
}

const found = [];
let here = 'start page';
// A lesson that fails is written down, and the walk goes on from its address, so that one run shows every failure.
const note = async (at, e) => {
  found.push(`${at}: ${e.message.split('\n').slice(0, 6).join(' ')}`);
  console.log(`FAIL ${found.at(-1)}`);
  errors.length = 0;
};
try {
  await page.goto(`${origin}/#home`);
  await press('.hero .primary');
  for (const [i, lesson] of course.slice(0, first).entries()) {
    const { slug, play } = lesson;
    try {
      here = slug;
      await opened(lesson);
      assert.equal(await page.evaluate(() => location.hash), `#${slug}`, 'The link opens this lesson');
      const data = recordings(play.needs ?? []), now = play.usesModel ? { ...data, model: await readerModel() } : data;
      const path = ways[slug] ? along(play, now, ways[slug]) : walk(play, now);
      assert(path.at(-1).view.done, 'No way to the end from this reader’s model');
      for (const [n, { view, press: move }] of path.entries()) {
        here = `${slug}, screen ${n + 1} of ${path.length}${move ? `, before ${move.join(' ')}` : ''}`;
        if (move) { await choose(move); continue; }
        const head = play.usesModel ? play.draw(path[n].state, { ...data, model: await readerModel() }).head : view.head;
        await page.waitForFunction(() => document.querySelector('.stage .task-head'));
        assert.equal(text(await page.locator('.stage .task-head').innerText()), text(head));
      }
      if (await page.locator('[data-go=teach]').count()) {
        here = `${slug}, training`;
        const before = (await rounds()).length;
        await press('[data-go=teach]');
        await page.locator('.exercise-model .training-result').waitFor();
        assert((await rounds()).length > before, 'Training saves a round');
      }
      if (slug === 'library') { here = 'library, the replay'; await replay(); }
      here = `${slug}, the end`;
      assert.match(await page.locator('.after-work').innerText(), /Exercise complete/);
      if (reloadAfter.includes(slug)) {
        here = `${slug}, reload`;
        const saved = await rounds();
        await page.reload();
        await opened(lesson);
        assert.deepEqual(await rounds(), saved, 'A reload keeps the training');
        if (slug === 'library') {
          await page.locator('.exercise-model .training-result').waitFor();
          assert.match(await page.locator('.after-work').innerText(), /Exercise complete/);
        }
      }
      here = `${slug}, errors`;
      assert.deepEqual(errors, []);
      console.log(`ok ${i + 1} ${slug} (${(await rounds()).length} rounds)`);
    } catch (e) { await note(here, e); }
    const next = course[i + 1];
    if (!next || i + 1 === first) break;
    // The first lesson restores its result. Other exercises also offer a permanent link in the footer.
    here = `${slug}, the link to ${next.slug}`;
    try { await press(`${slug !== 'library' && reloadAfter.includes(slug) ? '.foot' : '.after-work'} a[href="#${next.slug}"]`); }
    catch (e) { await note(here, e); await page.goto(`${origin}/#${next.slug}`); }
  }
  if (first >= course.length) {
    here = 'quiz';
    const trained = await rounds();
    if (!await page.locator('[data-act=quiz][data-value=open]').filter({ visible: true }).count()) await page.goto(`${origin}/#whole`);
    await press('[data-act=quiz][data-value=open]');
    for (const [i, q] of questions.entries()) {
      here = `quiz question ${i + 1}`;
      await page.locator('.hint').filter({ hasText: `Question ${i + 1} of ${questions.length + 1}` }).waitFor();
      // Miss the first one, so that the score and the second round have something to show.
      await choose(['answer', String(i ? q.right : (q.right + 1) % 3)]);
      assert.match(await page.locator('.stage .task-head').innerText(), i ? /That’s right/ : /Not quite/);
      await choose(['next']);
    }
    here = 'quiz sale email';
    await choose(['cut', '3']);
    await choose(['cut', '4']);
    await choose(['submit']);
    here = 'quiz score';
    const score = new RegExp(`${questions.length} of ${questions.length + 1}`);
    await page.locator('.stage .task-head').filter({ hasText: score }).waitFor();
    await page.reload();
    await page.locator('.stage .task-head').filter({ hasText: score }).waitFor();
    assert.deepEqual(await rounds(), trained, 'The quiz changes no weight');
    assert.deepEqual(errors, []);
    console.log('ok quiz, score and reload');
  }
} catch (e) { await note(here, e); }
finally { await browser.close(); }
console.log(`${found.length} failures · ${live ?? 'checkout'} · ${viewport.width}×${viewport.height}${keys ? ' · keys' : ''}`);
process.exitCode = found.length ? 1 : 0;
