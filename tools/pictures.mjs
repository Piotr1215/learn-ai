// Play one lesson and save a picture of every screen. GitHub runs this, because a browser is heavy work for a laptop.
//   node tools/pictures.mjs tools pictures/
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { allActivities as course } from '../js/course.js';
import { start, sizes as modelSizes } from '../js/shared-model.js';
import { ModelHistory } from '../js/model-history.js';
import { animalRecipe } from '../js/model-animals.js';
import { along, recordings } from './teaching.mjs';
import { walk } from './storyboard.mjs';
import { ways } from './ways.mjs';

// The optional suffix selects a real size in the lesson, e.g. rows-4000000.
const [request, folder = 'pictures'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname;
const [slug,number]=request.split(/-(?=\d+$)/);
const size=modelSizes.find(m=>m.about===Number(number));
if(number && !size) throw Error(`Unknown model size: ${number}`);
const lesson = course.find((l) => l.slug === slug);
if (!lesson) throw new Error(`There is no lesson called ${slug}`);
mkdirSync(folder, { recursive: true });
const { play } = lesson;
function route(talk) {
  const data = { ...recordings(play.needs ?? []), ...(play.usesModel && !talk ? { model: start() } : {}) };
  return ways[slug] ? along(play, data, ways[slug]) : walk(play, data);
}
const sizes = [[1440, 900, 'dark', ''], [360, 740, 'light', ''], [1920, 1080, 'light', '-stage']];
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [width, height, colorScheme, view] of sizes) {
    const page = await (await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion: 'reduce' })).newPage();
    await page.route('**/*', (route) => {
      const { pathname } = new URL(route.request().url()), file = join(root, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
      return existsSync(file) ? route.fulfill({ path: file }) : route.abort();
    });
    // Show the actual comparison a learner gets after the three earlier lessons.
    if (slug==='scale' && !view) {
      const storage={};
      const book=new ModelHistory({getItem:key=>storage[key]??null,setItem:(key,value)=>storage[key]=value,removeItem:key=>delete storage[key]});
      for (const id of ['dog','loss','descent','backpropagation']) {
        const previous=course.find(l=>l.slug===(id==='dog'?'loss':id));
        await book.train(previous.slug,previous.name,animalRecipe(id,book.model));
      }
      await page.addInitScript(saved=>{for(const [key,value] of Object.entries(saved)) sessionStorage.setItem(key,value);}, storage);
    }
    if (slug==='rows' && !view) {
      await page.goto('http://learn.test/#home');
      await page.locator('.course-route').waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:join(folder,`${width}-home.png`),fullPage:true});
    }
    await page.goto(`http://learn.test/#${slug}${view}`);
    await page.locator('.stage .task').waitFor();
    let n = 0;
    const save = async (part = '.paper') => {
      await page.evaluate(() => { scrollTo(0, 0); document.querySelector('header').style.position = 'static'; });
      await page.waitForTimeout(200);
      await page.locator(part).first().screenshot({ path: join(folder, `${width}-${String(n++).padStart(2, '0')}.png`) });
    };
    if (!view) await page.screenshot({path:join(folder,`${width}-opening.png`)});
    await save();
    if (!view && slug==='rows') {
      await page.locator('[data-go=help]').first().click();
      await save('dialog[open]');
      await page.keyboard.press('Escape');
    }
    for (const { press } of route(view)) {
      if (!press) break;
      const [act, value, name] = press;
      const field = page.locator(`:is(input,textarea)[data-act="${act}"]${name ? `[data-name="${name}"]` : ''}`);
      if (await field.count()) await field.fill(String(value));
      else await page.locator(`[data-act="${act}"]${value === undefined || value === '' ? '' : `[data-value="${value}"]`}${name ? `[data-name="${name}"]` : ''}`).first().click();
      await page.locator('.exercise-progress progress').waitFor({state:'detached'});
      await save();
    }
    if (!view && slug==='model') {
      if (!await page.locator('.model-section').evaluate(el=>el.open)) await page.locator('.model-section > summary').click();
      await page.locator('.try-line').waitFor();
      await save('.try-line');
      await page.locator('.gap-trial > summary').click();
      await save('.gap-trial');
    }
    const train = page.locator('[data-go=teach]');
    if (!view && await train.count()) {
      if(size) {
        const picker=page.locator('.exercise-model .train-size');
        await picker.locator('summary').click();
        await picker.locator('select').selectOption(String(size.width));
        await save('.exercise-model');
      }
      const startTime=Date.now();
      await train.click();
      await page.locator('.model-section[open] .model-answer').waitFor({timeout:180000});
      const elapsed=Date.now()-startTime;
      const actual=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('learn-ai-model-v1')).at(-1).width);
      if(size && actual!==size.width) throw Error('Training ignored the chosen size');
      console.log(`${width}px, ${actual} numbers per word, from click to report: ${elapsed} ms`);
      await save();
      if(slug==='rows') {
        await page.locator('[data-go=embedding][data-value=bus]').click();
        await save('.exercise-model');
      }
      await save('.model-section');
      if(slug==='rows') {
        await page.evaluate(()=>document.querySelector('header').style.removeProperty('position'));
        await page.locator('[data-show-map]').click();
        await page.screenshot({path:join(folder,`${width}-map.png`)});
        await save('.try-line');
        await page.locator('[data-twinkle="1-1"]').click();
        await save('.try-line');
        await page.locator('[data-ending]').selectOption({label:'water'});
        const startTime=Date.now();
        await page.locator('[data-train-again]').click();
        await page.locator('.teach-result').waitFor({timeout:180000});
        const elapsed=Date.now()-startTime;
        const result=await page.locator('.teach-result').innerText();
        console.log(`${width}px, correction and retest: ${elapsed} ms. ${result.replace(/\s+/g,' ')}`);
        await save('.try-line');
        await page.locator('[data-twinkle="0-0"]').click();
        await save('.try-line');
      }
      const custom=page.locator('.other-words:not([open]) > summary');
      if(await custom.count()) await custom.click();
      const picker = page.locator('.try-line .word-bank:not([hidden])');
      if (await picker.count()) {
        await picker.locator('summary').click();
        await save('.try-line');
        await page.locator('[data-ask] button[type=submit]').click();
        await save('.try-line');
      }
    }
    await page.context().close();
    console.log(`${slug} ${width}: ${n} pictures`);
  }
} finally { await browser.close(); }
