// Play the same paths as the storyboard through Chrome, including touch and the presentation view.
// Serve only files from the checkout. Nothing is sent to the public site.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import * as tiny from '../js/tiny.js';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { course } from '../js/course.js';
import { examples } from '../js/examples.js';
import { changed } from '../js/notebook.js';
import { execute, runtime } from '../js/sandbox.js';
import { along, recordings, text } from './teaching.mjs';
import { walk } from './storyboard.mjs';
import { ways } from './ways.mjs';

const origin = 'https://course.test';
const root = new URL('../', import.meta.url);
const python = new WebAssembly.Module(readFileSync(new URL(runtime, new URL('js/', root))));
const picked = process.argv.slice(2);
const lessons = course.filter(l => !picked.length || picked.includes(l.slug));
for (const slug of picked) assert(lessons.some(l => l.slug === slug), `Unknown lesson: ${slug}`);
const paths = lessons.map(({ play, slug, number }) => {
  const data = recordings(play.needs ?? []);
  const path = ways[slug] ? along(play, data, ways[slug]) : walk(play, data);
  assert(path.at(-1)?.view.done, `Add a path for ${slug} to tools/ways.mjs`);
  return { slug, number, path };
});

async function press(page, [action, value, name], touch) {
  const target = `[data-act=${JSON.stringify(action)}]` + (name ? `[data-name=${JSON.stringify(name)}]` : '');
  const input = page.locator(`:is(input,textarea)${target}`);
  if (await input.count()) return input.fill(value);
  const match = value ? `[data-value=${JSON.stringify(value)}]` : '';
  const button = page.locator(`button${target}${match}:visible`).first();
  if (touch) await button.tap();
  else await button.click();
}

// Read actual laid-out boxes. An intentionally wide drawing inside a small viewport
// must stay inside the control the learner can reach.
function inspect({ first, stage }) {
  const q = s => document.querySelector(s), problems = [];
  const source = matchMedia('(max-width:980px)').matches ? '.artboard' : '.task';
  if (!q(`${source} > .hint:first-child`) || document.querySelectorAll('.stage .hint').length !== 1) problems.push('Missing or misplaced lesson hint');
  if (first && !stage) {
    if (q('#terms')?.textContent !== 'Concepts you will learn' || !q('.new-words dt') || !q('.new-words + .paper')) problems.push('Missing concepts above the exercise');
    if (q('.new-words')?.getBoundingClientRect().top < q('header').getBoundingClientRect().bottom - 1) problems.push('Header covers the concepts');
  }
  // Compare ordinary text and symbols with their nearest solid surface. Pictures,
  // overlays and mixed backgrounds still need a visual check.
  function luminance(rgb) {
    if (!rgb.startsWith('rgb(')) return null;
    const [r, g, b] = rgb.match(/\d+/g).map(c => {
      const t = Number(c) / 255;
      return t <= .04045 ? t / 12.92 : ((t + .055) / 1.055) ** 2.4;
    });
    return .2126 * r + .7152 * g + .0722 * b;
  }
  function paper(el) {
    for (; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (style.backgroundImage !== 'none' || style.opacity !== '1' || getComputedStyle(el, '::before').content !== 'none') return null;
      if (style.backgroundColor !== 'rgba(0, 0, 0, 0)') return luminance(style.backgroundColor);
    }
    return null;
  }
  for (const el of document.querySelectorAll('.paper *')) {
    if (!(el instanceof HTMLElement) || el.closest(':disabled, .sr, [aria-hidden=true]') || !el.getClientRects().length) continue;
    const words = [...el.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.data.trim());
    if (!words) continue;
    const style = getComputedStyle(el), ink = luminance(style.color), bg = paper(el);
    if (ink === null || bg === null || style.visibility !== 'visible') continue;
    const ratio = (Math.max(ink, bg) + .05) / (Math.min(ink, bg) + .05);
    const large = parseFloat(style.fontSize) >= (Number(style.fontWeight) >= 700 ? 18.67 : 24);
    if (ratio < (large ? 3 : 4.5)) problems.push(`Faint text (${ratio.toFixed(2)}:1): ${words.data.trim().slice(0, 40)}`);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('Page scrolls sideways');
  if (stage && document.documentElement.scrollHeight > innerHeight) problems.push('Presentation needs scrolling');
  for (const el of document.querySelectorAll('.paper :is(button,input,select,.slip,.label,.task,.artboard,mark,.row,.sub,svg,.choice,.primary)')) {
    const rect = el.getBoundingClientRect();
    if (!rect.width) continue;
    const clipped = el.clientWidth && el.scrollWidth > el.clientWidth + 2 && !el.matches('input,.sr');
    if (clipped || rect.left < -1 || rect.right > innerWidth + 1) {
      problems.push(`${el.localName}.${el.getAttribute('class') || ''} overflows: ${el.textContent.trim().slice(0, 40)}`);
    }
  }
  return problems;
}

async function playAt(browser, width, height, colorScheme) {
  const touch = width === 360, stage = width === 1920;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, colorScheme, reducedMotion: 'reduce' });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const file = new URL('.' + (url.pathname === '/' ? '/index.html' : url.pathname), root);
    if (url.origin === origin && file.href.startsWith(root.href)) {
      try { await route.fulfill({ path: fileURLToPath(file) }); return; }
      catch (e) { errors.push(e.message); }
    } else errors.push(`Unexpected request: ${url}`);
    await route.abort();
  });
  let here = '';
  try {
    for (const { slug, number, path } of paths) {
      here = slug;
      await page.goto(`${origin}/#${slug}-${stage ? 'stage' : 'try'}`);
      await page.waitForFunction(n => document.querySelector('.lesson .kicker')?.innerText.startsWith(`Lesson ${n} ·`) && document.querySelector('.artboard'), number);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('html').evaluate(el => el.classList.contains('dark')), colorScheme === 'dark');
      for (const [i, { view, press: move }] of path.entries()) {
        here = `${slug} screen ${i + 1}${move ? ' before ' + move.join(' ') : ''}`;
        const issues = await page.evaluate(inspect, { first: i === 0, stage });
        assert.deepEqual([...errors, ...issues], []);
        if (!stage && !view.done && ['model', 'library'].includes(slug)) assert(await page.locator('[data-go=model]:disabled').isVisible(), 'The model is announced before it opens');
        if (move) await press(page, move, touch);
        else {
          assert.equal(text(await page.locator('.task h3').innerText()), text(view.head));
          if (!stage) {
            assert.match(await page.locator('.after-work').innerText(), /Exercise complete/);
            // The reader's own tiny model: train it, bet and see the answer.
            const lab = ['model', 'library'].includes(slug), opener = page.locator('[data-go=model]');
            if (lab) {
              here = `${slug} opens the model`;
              await (touch ? opener.tap() : opener.click());
              assert.equal(await page.locator('.lab').evaluate(el => el.contains(document.activeElement)), true, 'Focus goes into the model');
              assert.equal(await page.locator('.stage').isVisible(), false, 'The exercise steps aside');
            }
            for (const way of { model: ['train', 'erase', 'wipe', 'retrain', 'ask', 'drink'], library: ['more', 'site"][data-value="adverts', 'train', 'leave'], counting: ['train', 'swap', 'place'], rows: ['side'], attention: ['train', 'word"][data-value="6', 'cutPlace', 'place"][data-value="city'] }[slug] ?? []) {
              here = `${slug} tiny model, ${way}`;
              const next = page.locator(`.tlm [data-tlm="${way}"]`).first();
              await (touch ? next.tap() : next.click());
              await page.locator('.tlm h3').filter({ hasNotText: /reading|practising/ }).waitFor();
              if (slug === 'library' && way === 'more' && !touch) {
                await page.keyboard.press('Tab');
                assert.equal(await page.evaluate(() => document.activeElement.dataset.value), 'water', 'Tab goes from the result to the first website');
              }
              assert.deepEqual([...errors, ...await page.evaluate(inspect, { first: false, stage })], []);
            }
            if (await page.locator('.tlm').count()) assert(await page.locator('.tlm :is(.sf-next-up a, a[href="#tlm"])').isVisible());
            if (lab) {
              here = `${slug} goes back to the exercise`;
              const back = page.locator('[data-go=exercise]');
              await (touch ? back.tap() : back.click());
              assert.equal(text(await page.locator('.task h3').innerText()), text(view.head), 'The result is still there');
              assert.equal(await opener.evaluate(el => el === document.activeElement), true, 'Focus comes back to the button');
            }
            if (number < course.length) assert(await page.locator(`.after-work a[href="#${course[number].slug}"]`).isVisible());
          }
        }
      }
    }
    console.log(`${width}×${height} ${colorScheme}: ${paths.length} complete`);
  } catch (e) {
    throw new Error(`${width}×${height} ${colorScheme} · ${here}: ${e.message}`, { cause: e });
  } finally { await page.context().close(); }
}

// Train the tiny model on its page, bet, cut the link and open the whole model. It has to be the same model as in Node, weight for weight.
async function tinyAt(browser, width, height, colorScheme) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme, reducedMotion: 'reduce' });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    await route.fulfill({ path: fileURLToPath(new URL('.' + (url.pathname === '/' ? '/index.html' : url.pathname), root)) });
  });
  let here = 'start';
  const fine = async () => {
    assert.deepEqual(errors, []);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.tlm button, .tlm h2, .tl-words li')].filter(el => { const r = el.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || (el.matches('button') && r.height < 44); }).map(el => el.textContent)), []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'Page scrolls sideways');
  };
  try {
    await page.goto(`${origin}/#tlm`);
    for (const [press, head] of [['[data-tlm=train]', /finish the sentence/], ['[data-tlm=word][data-value="6"]', /mostly at “river”/], ['[data-tlm=cutPlace]', /It still says “fish”/], ['[data-tlm=place][data-value=city]', /every place gets/], ['[data-tlm=explore]', /What does “of” see/], ['[data-tlm=word][data-value="3"]', /What does “quiet” see/], ['[data-tlm=link]', /What does “quiet” see/], ['[data-tlm=again]', /knows nothing yet/]]) {
      await page.locator('.tlm [data-tlm]').first().waitFor();
      await fine();
      here = press;
      await page.locator(`.tlm ${press}`).first().click();
      await page.locator('.tlm h2').filter({ hasText: head }).waitFor();
    }
    await fine();
    const weights = await page.evaluate(async () => { const t = await import(new URL('js/tiny.js', document.baseURI).href), m = t.create(1); for (let k = 0; k < t.STEPS; k++) t.step(m); return Object.values(m.weights).map(w => [...w]); });
    const own = tiny.create(1); for (let k = 0; k < tiny.STEPS; k++) tiny.step(own);
    assert.deepEqual(weights, Object.values(own.weights).map(w => [...w]), 'The browser learns another model than Node');
    console.log(`${width}×${height} ${colorScheme}: tiny model`);
  } catch (e) {
    throw new Error(`${width}×${height} ${colorScheme} · tiny model, ${here}: ${e.message}`, { cause: e });
  } finally { await page.context().close(); }
}

// Press the suggested change in each Python cell. The original result has to stand beside the new one.
async function cellsAt(browser, width, height, colorScheme) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme, reducedMotion: 'reduce' });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    await route.fulfill({ path: fileURLToPath(new URL('.' + (url.pathname === '/' ? '/index.html' : url.pathname), root)) });
  });
  let here = '';
  try {
    for (const { slug } of lessons) {
      here = slug;
      await page.goto(`${origin}/#${slug}-code`);
      const cell = page.locator('.notebook.painted');
      await cell.locator('.change-me').first().waitFor();
      const code = await cell.locator('textarea').inputValue();
      await cell.locator('[data-cell=swap]').click();
      await cell.locator('.out-first').waitFor();
      assert.equal((await cell.locator('.out-first pre').innerText()).trim(), execute(python, code).text.trim());
      assert.equal((await cell.locator('.out-now pre').innerText()).trim(), execute(python, changed(code, examples[slug].swap)).text.trim());
      const lines = source => execute(python, source).text.split('\n'), old = lines(code);
      assert.equal(await cell.locator('.differs').count(), lines(changed(code, examples[slug].swap)).filter(l => !old.includes(l)).length, 'The new lines are marked');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'Page scrolls sideways');
      await cell.locator('[data-cell=reset]').click();
      assert.equal(await cell.locator('textarea').inputValue(), code);
      assert.deepEqual(errors, []);
    }
    console.log(`${width}×${height} ${colorScheme}: ${lessons.length} Python cells`);
  } catch (e) {
    throw new Error(`${width}×${height} ${colorScheme} · Python in ${here}: ${e.message}`, { cause: e });
  } finally { await page.context().close(); }
}

const browser = await chromium.launch({ channel: 'chrome' });
try {
  await Promise.all([tinyAt(browser, 360, 760, 'dark'), tinyAt(browser, 1440, 900, 'light')]);
  await Promise.all([cellsAt(browser, 360, 760, 'dark'), cellsAt(browser, 1440, 900, 'light')]);
  for (const [w, h] of [[360, 760], [1440, 900], [1920, 1080], [768, 1024], [1024, 768]]) {
    const themes = w === 768 || w === 1024 ? ['dark'] : ['light', 'dark'];
    await Promise.all(themes.map(theme => playAt(browser, w, h, theme)));
  }
} finally { await browser.close(); }
