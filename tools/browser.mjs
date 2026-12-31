// Play the same paths as the storyboard through Chrome, including touch and the presentation view.
// Serve only files from the checkout. Nothing is sent to the public site.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { start, teach, pack, recipes } from '../js/shared-model.js';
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
  await page.locator('.exercise-progress progress').waitFor({state:'detached'});
}

// Read actual laid-out boxes. An intentionally wide drawing inside a small viewport
// must stay inside the control the learner can reach.
function inspect({ first, stage, guided }) {
  const q = s => document.querySelector(s), problems = [];
  const source = matchMedia('(max-width:980px)').matches ? '.artboard' : '.task';
  if (!guided && (!q(`${source} > .hint:first-child`) || document.querySelectorAll('.stage .hint').length !== 1)) problems.push('Missing or misplaced lesson hint');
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
  for (const el of document.querySelectorAll(':is(.paper,.guided,.inside,.explain,.facts) *')) {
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
  for (const el of document.querySelectorAll(':is(.paper,.guided,.inside,.explain,.facts) :is(button,input,select,.slip,.label,.task,.artboard,mark,.row,.sub,svg,.choice,.primary)')) {
    const rect = el.getBoundingClientRect();
    if (!rect.width) continue;
    const clipped = el.clientWidth && el.scrollWidth > el.clientWidth + 2 && !el.matches('input,.sr');
    if (clipped || rect.left < -1 || rect.right > innerWidth + 1) {
      problems.push(`${el.localName}.${el.getAttribute('class') || ''} overflows: ${el.textContent.trim().slice(0, 40)}`);
    }
  }
  return problems;
}

async function surface(browser, width, height, colorScheme) {
  const touch = width === 360;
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
  return {page,errors,touch};
}

async function playAt(browser, width, height, colorScheme) {
  const {page, errors, touch} = await surface(browser,width,height,colorScheme);
  const stage = width === 1920;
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
        if (!stage) assert(await page.locator('.model-bar a[href="#tlm"]').isVisible(), 'Open the model at any step');
        for (const selector of ['.goal-purpose','.instructions-now']) {
          const line = page.locator(selector);
          assert(await line.isVisible() && (await line.innerText()).trim(), `Missing instructions at ${selector}`);
        }
        if (move) await press(page, move, touch);
        else {
          assert.equal(text(await page.locator('.task h3').innerText()), text(view.head));
          if (!stage) {
            const train = page.locator('[data-go=teach]');
            if (await train.count()) {
              here = `${slug} trains on the exercise`;
              assert.doesNotMatch(await page.locator('.after-work').innerText(),/Exercise complete/);
              await (touch ? train.tap() : train.click());
              await page.locator('.exercise-model .training-result').waitFor();
              assert(await page.locator('.exercise-model').evaluate(el=>el === document.activeElement));
              assert.deepEqual([...errors,...await page.evaluate(inspect,{stage,first:false})],[]);
            }
            assert.match(await page.locator('.after-work').innerText(), /Exercise complete/);
            if (['library','model'].includes(slug)) {
              here = `${slug} opens a training round and returns to the exercise`;
              const opener = page.locator('.exercise-model a[data-inside]');
              const round = Number(await opener.getAttribute('data-inside'));
              assert(round>0);
              await (touch ? opener.tap() : opener.press('Enter'));
              assert.equal(await page.locator('[data-view=end]').inputValue(),String(round-1));
              const back = page.locator('.model-back a');
              await (touch ? back.tap() : back.press('Enter'));
              await opener.waitFor();
              assert.equal(text(await page.locator('.task h3').innerText()),text(view.head));
              assert.equal(await opener.evaluate(el=>el === document.activeElement),true,'Focus returns to the result');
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

// Play the short version (#slug-short) in one tab. A new route must not start a second
// model, skip a decision, or repeat a completed training step.
async function guidedAt(browser, width, height, colorScheme) {
  const {page,errors,touch} = await surface(browser,width,height,colorScheme);
  const names = ['iced coffee','gin & tonic'];
  const tap = async selector => {
    const button = page.locator(selector).first();
    await (touch ? button.tap() : button.press('Enter'));
  };
  const clean = async () => assert.deepEqual([...errors,...await page.evaluate(inspect,{guided:true})],[]);
  const snapshots = () => page.evaluate(()=>JSON.parse(sessionStorage.getItem('learn-ai-model-v1')||'[]'));
  let here = 'entry';
  try {
    await page.goto(`${origin}/#home`);
    await tap('.hero .primary');
    // A visitor lands on the full lesson, with its exercise and sources on the page.
    await page.locator('.lesson .stage .task').waitFor();
    assert.equal(await page.evaluate(()=>location.hash),'#library');
    assert(await page.locator('.lesson .real .sources').isVisible());
    assert.equal(await page.locator('.foot .primary').getAttribute('href'),'#model');
    assert.equal(await page.locator('a[href$="-short"]').count(),0,'A lesson has one version to follow');
    await page.goto(`${origin}/#library-short`);
    let rounds = 0;
    for (const {slug,number} of course) {
      here = `${slug} instructions`;
      await page.locator(`.guided[data-lesson="${slug}"]`).waitFor();
      await page.evaluate(()=>document.fonts.ready);
      assert(await page.locator('.guide-goal').innerText());
      assert(await page.locator('.guide-move').innerText());
      await clean();
      if(slug==='library') {
        for(const extra of ['repeat','advert']) {
          const field = page.locator(`[name=${extra}]`);
          assert(await field.isChecked());
          await field.uncheck();
        }
        for(const [i,name] of names.entries()) await page.locator(`[name=drink${i}]`).fill(name);
        assert.match(await page.locator('.file-total').innerText(),/2 of 4/);
      }
      if(slug==='model') assert.match(await page.locator('.guide-example').innerText(), /gin & tonic/);
      if(slug==='stride') {
        const saved=await snapshots();
        assert.equal(await page.locator('[data-option=large]').getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('[data-guide=go]').count(),0,'A deliberately destructive step is a preview only');
        assert.match(await page.locator('.guide-example').innerText(),/Lost this answer/);
        for(const clue of ['In the morning I drink','When it’s cold I drink']) assert((await page.locator('.guide-example').innerText()).includes(clue));
        await tap('[data-guide=smaller]');
        assert.equal(await page.locator('[data-option=medium]').getAttribute('aria-pressed'),'true');
        assert.doesNotMatch(await page.locator('.guide-example').innerText(),/Lost this answer/);
        assert.deepEqual(await snapshots(),saved,'Previewing steps never changes the model');
        await clean();
      }
      if(await page.locator('[data-guide=trace]').count()){
        await tap('[data-guide=trace]');
        await clean();
        assert.equal((await snapshots()).length,rounds);
      }
      here = `${slug} result`;
      await tap('[data-guide=go]');
      await page.locator('[data-answer]').waitFor();
      await clean();
      assert(await page.locator('.guide-why').evaluate(el=>{
        const next=el.querySelector('[data-next], [data-guide=extra]');
        return next && next.getBoundingClientRect().bottom<=el.querySelector('[data-guide=retry]').getBoundingClientRect().top;
      }),'The next step should come before the retry controls');
      if(slug==='counting') assert.match(await page.locator('.guide-proof').innerText(),/“fish” 12 times and “money” 12 times/);
      if (slug==='model') {
        const first = teach(start(),recipes.drinks(names)).model;
        assert.deepEqual((await snapshots())[0].state.weights,pack(first).weights,'Chrome and Node must learn the same weights');
        // A refresh should offer round two without practising the first file again.
        await page.reload();
        await page.locator('[data-guide=extra]').waitFor();
        const conflict=await page.locator('.next-question').innerText();
        for(const phrase of [...names,'On a cold morning I drink']) assert(conflict.includes(phrase));
        assert.equal((await snapshots()).length,1);
        await tap('[data-guide=extra]');
        await clean();
        await tap('[data-guide=go]');
        await page.locator('[data-answer]').waitFor();
        const second = teach(first,recipes.extra(names,0,first)).model;
        assert.deepEqual((await snapshots())[1].state.weights,pack(second).weights);
        await clean();
        rounds++;
      }
      if(slug==='backpropagation'){
        const saved=await snapshots();
        await tap('.notebook summary');
        const code = await page.locator('.notebook textarea').inputValue();
        assert(code.includes(names[0]) && code.includes(names[1]),'The experiment uses this reader’s words');
        await tap('[data-cell=swap]');
        await page.locator('.out-first').waitFor();
        assert.match(await page.locator('.out-now pre').innerText(),/After: chance/);
        assert.match(await page.locator('.out-first pre').innerText(),/slope, worked out backwards/);
        assert.deepEqual(await snapshots(),saved,'Python has its own copy');
        await tap('.notebook summary');
      }
      if (slug==='exam') {
        const first=await snapshots();
        assert.match(await page.locator('.guide-proof').innerText(),/7 of 7/);
        await tap('[data-guide=undo]');
        await page.locator('[data-guide=go]').waitFor();
        assert.equal((await snapshots()).length,rounds);
        await tap('[data-option=correct]');
        await tap('[data-guide=go]');
        await page.locator('[data-answer]').waitFor();
        const second=await snapshots();
        assert.deepEqual(second.at(-2),first.at(-2),'Trying another choice keeps earlier rounds unchanged');
        assert.notDeepEqual(second.at(-1).state.weights,first.at(-1).state.weights);
      }
      const result = page.locator('.guide-result .training-result');
      if(await result.count()) {
        rounds++;
        assert.equal(await result.getAttribute('data-round'),String(rounds));
        assert.equal(await result.locator('.measure').count()>=2,true,'Show a before and an after');
      }
      assert.equal((await snapshots()).length,rounds);
      assert.equal(await page.locator('[data-next]').getAttribute('href'),number===course.length?'#whole-quiz':`#${course[number].slug}-short`);
      if(slug!=='whole') await tap('[data-next]');
    }
    assert.equal(rounds,13);
    const learned = await snapshots();
    here='model history';
    await tap('.model-bar a');
    await page.locator('.inside .model-answer').waitFor();
    await page.reload();
    await page.locator('.inside .model-answer').waitFor();
    await clean();
    assert.equal(await page.locator('[data-view=end]').inputValue(),String(rounds-1));
    await tap('.progress-view .choice');
    assert.equal(await page.locator('.rounds-chart button').count(),rounds);
    await clean();
    const example=await page.locator('.model-answer .comparison').getAttribute('data-line');
    await tap('.rounds-chart [data-compare="1"]');
    assert.equal(await page.locator('.model-answer .comparison').getAttribute('data-line'),example);
    assert.equal(await page.locator('[data-view=end]').inputValue(),'1');
    await page.locator('[data-view=end]').selectOption('1');
    await page.locator('[data-view=start]').selectOption('0');
    await tap('[data-cut="2"]');
    assert.equal(await page.locator('[data-cut="2"]').getAttribute('aria-pressed'),'true');
    for(const table of ['word','place','ask','offer','give','say']) {
      await page.locator('[data-view=table]').selectOption(table);
      await tap('[data-largest]');
      await clean();
    }
    await tap('details:has([data-ask]) summary');
    await page.locator('[name=question]').fill('not-in-the-vocabulary');
    await tap('[data-ask] button');
    assert.match(await page.locator('.model-answer').innerText(),/no entry/);
    await page.locator('[name=question]').fill('In the morning I drink');
    await tap('[data-ask] button');
    await page.locator('.model-answer .comparison').waitFor();
    assert.deepEqual(await snapshots(),learned,'Inspecting an old round must leave every weight, example and random state alone');
    here='help';
    await tap('[data-go=help]');
    await page.locator('dialog[open]').waitFor();
    assert.match(await page.locator('[data-prompt]').inputValue(),/In the morning I drink/);
    await page.locator('[data-own-question]').fill('Why did these two chances differ?');
    assert.match(await page.locator('[data-prompt]').inputValue(),/Why did these two chances differ/);
    assert.doesNotMatch(await page.locator('[data-prompt]').inputValue(),/learn-ai-model|savedQuiz|\\n/);
    await clean();
    await page.keyboard.press('Escape');
    here='facts';
    await page.goto(`${origin}/#facts`);
    await page.locator('[data-find-fact]').fill('backpropagation');
    assert(await page.locator('[data-fact="backpropagation"]').isVisible());
    assert.equal(await page.locator('[data-fact]').count(),course.length);
    await clean();
    here='final quiz';
    await page.goto(`${origin}/#whole-quiz`);
    await page.locator('#try').filter({hasText:'Final quiz'}).waitFor();
    assert.deepEqual([...errors,...await page.evaluate(inspect,{stage:false})],[]);
    assert(!await page.locator('.opening').isVisible());
    assert.equal(await page.locator('[data-act=quiz],[data-go=read]').count(),0);
    await tap('[data-act=answer][data-value="0"]');
    assert.match(await page.locator('.task h3').innerText(),/Not quite/);
    const reason=await page.locator('.task .copy p').nth(1).boundingBox();
    const onward=await page.locator('[data-act=next]').boundingBox();
    assert(reason.y+reason.height<=onward.y+1,'Show the reason before the next question');
    await tap('[data-act=next]');
    await page.reload();
    await page.locator('.hint').filter({hasText:'Question 2 of 25'}).waitFor();
    assert.deepEqual(await snapshots(),learned,'A quiz never changes the model');
    console.log(`${width}×${height} ${colorScheme}: ${course.length} short lessons, ${rounds} rounds and model history`);
  } catch(e) {throw new Error(`${width}×${height} ${colorScheme} · ${here}: ${e.message} ${errors}`,{cause:e});}
  finally {await page.context().close();}
}

// Exercise the optional browser API through a local stand-in. No provider is
// contacted and the test also checks the clipboard-only path.
async function helpAndUndo(browser) {
  const {page,errors}=await surface(browser,1440,900,'dark');
  try {
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}}});
      Object.defineProperty(document,'modelContext',{configurable:true,value:{
        registerTool(tool,{signal}) { window.registered={tool,signal}; }
      }});
    });
    await page.goto(`${origin}/#backpropagation`);
    await page.locator('[data-go=help]').click();
    const prompt=page.locator('[data-prompt]');
    await prompt.fill('Only this example is approved.');
    await page.locator('[data-copy-help]').click();
    assert.equal(await page.evaluate(()=>window.copied),await prompt.inputValue());
    assert.equal(await page.evaluate(()=>window.registered),undefined,'Help starts private');
    await page.locator('[data-browser-help]').click();
    assert.equal(await page.evaluate(()=>window.registered.tool.execute()),await prompt.inputValue());
    const closed=await page.evaluate(async()=>{
      const {signal,tool}=window.registered;
      document.querySelector('dialog[open]').close();
      return {immediate:signal.aborted, answer:await tool.execute()};
    });
    assert(closed.immediate,'Closing Help revokes access before the next browser event');
    assert.doesNotMatch(closed.answer,/approved/);
    await page.locator('[data-go=help]').click();
    await page.locator('[data-browser-help]').click();
    assert.equal(await page.evaluate(()=>window.registered.signal.aborted),false);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>window.registered.signal.aborted);
    assert.doesNotMatch(await page.evaluate(()=>window.registered.tool.execute()),/approved/);
    await page.evaluate(()=>{Object.defineProperty(document,'modelContext',{value:undefined});});
    await page.locator('[data-go=help]').click();
    assert.equal(await page.locator('[data-browser-help]').count(),0);
    assert(await page.locator('[data-copy-help]').isVisible());
    await page.keyboard.press('Escape');
    await page.goto(`${origin}/#model-try`);
    await press(page,['train','now'],false);
    const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('learn-ai-model-v1')||'[]'));
    const first=await saved();
    assert.equal(first.length,1);
    await press(page,['teach','morning'],false);
    assert.equal((await saved()).length,2);
    await page.locator('[data-go=revert]').click();
    await page.locator('[data-act=teach]').first().waitFor();
    assert.deepEqual(await saved(),first);
    await press(page,['teach','cold'],false);
    const cold=await saved();
    assert.equal(cold.length,2);
    assert.equal(cold[1].recipe.cards[0].at(-1),'drink 2');
    await page.locator('[data-go=undo]').click();
    assert.deepEqual(await saved(),cold,'Undo step only moves within the illustration');
    await page.locator('[data-go=redo]').click();
    assert.deepEqual(await saved(),cold);
    // The very first download can fail before the app can offer Try again.
    await page.goto(`${origin}/#next`);
    await page.locator('.lesson .stage .task').waitFor();
    await page.route('**/js/boot.js*',route=>route.fulfill({status:429,body:''}),{times:1});
    await page.reload();
    const recovery=page.locator('main > [role=status]');
    assert.match(await recovery.innerText(),/reload this tab/i);
    await page.reload();
    await page.locator('.lesson .stage .task').waitFor();
    assert.equal(await recovery.count(),0);
    assert.match(await page.locator('.model-bar').innerText(),/Round 2/);
    assert.deepEqual(await saved(),cold);
    assert.deepEqual(errors,[]);
    console.log('Optional help, exercise undo, training undo and startup recovery passed');
  } finally { await page.context().close(); }
}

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
  if (!picked.length) await Promise.all([helpAndUndo(browser), guidedAt(browser, 360, 740, 'dark'), guidedAt(browser, 1440, 900, 'light')]);
  await Promise.all([cellsAt(browser, 360, 760, 'dark'), cellsAt(browser, 1440, 900, 'light')]);
  for (const [w, h] of [[360, 760], [1440, 900], [1920, 1080], [768, 1024], [1024, 768]]) {
    const themes = w === 768 || w === 1024 ? ['dark'] : ['light', 'dark'];
    await Promise.all(themes.map(theme => playAt(browser, w, h, theme)));
  }
} finally { await browser.close(); }
