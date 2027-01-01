// Focused regressions for shared course progress, quiz state and accessible routes.
// Uses the checkout through Playwright's local request router, like journey.mjs.
// node tools/qa-browser.mjs                 all groups (CI)
// node tools/qa-browser.mjs --only=storage  one group while iterating
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { course } from '../js/course.js';
import { along, recordings } from './teaching.mjs';
import { ways } from './ways.mjs';
import { walk } from './storyboard.mjs';

const selected = process.argv.find(arg => arg.startsWith('--only='))?.slice(7);
const allowed = new Set(['entry', 'storage', 'quiz', 'keyboard', 'glossary', 'layout', 'replay', 'checkpoint']);
assert(!selected || allowed.has(selected), `Unknown group ${selected}; choose ${[...allowed].join(', ')}`);
const run = async (group, test) => {
  if (selected && selected !== group) return;
  await test();
  console.log(`ok ${group}`);
};
const root = new URL('../', import.meta.url), origin = 'https://course.test';
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
context.setDefaultTimeout(15000);
const page = await context.newPage();
await context.route('**/*', async route => {
  if (route.request().url().startsWith('blob:')) return route.continue();
  const { pathname } = new URL(route.request().url());
  await route.fulfill({ path: fileURLToPath(new URL(`.${pathname === '/' ? '/index.html' : pathname}`, root)) });
});
async function open(p, hash) {
  await p.goto(`${origin}/${hash}`);
  if (hash === '#home') await p.locator('.hero').waitFor();
  else if (hash === '#whole-quiz') await p.locator('[data-act=quiz][data-value=close]').waitFor();
}
const click = async (p, selector) => p.locator(selector).filter({ visible: true }).first().click();
async function finishLesson(p, slug) {
  const lesson = course.find(item => item.slug === slug);
  const data = recordings(lesson.play.needs ?? []);
  await p.locator('.artboard').waitFor();
  const path = ways[slug] ? along(lesson.play, data, ways[slug]) : walk(lesson.play, data);
  assert(path.at(-1).view.done, `No way to the end of ${slug}`);
  for (const move of path.map(item => item.press).filter(Boolean)) {
    const [name, value, which] = move;
    const selector = `button[data-act=${JSON.stringify(name)}]${!value ? '' : `[data-value=${JSON.stringify(value)}]`}${which ? `[data-name=${JSON.stringify(which)}]` : ''}`;
    const button = p.locator(selector).filter({ visible: true }).first();
    if (await button.count()) await button.click();
    else {
      const field = p.locator(`input[data-act=${JSON.stringify(name)}],textarea[data-act=${JSON.stringify(name)}]`).filter({ visible: true }).first();
      assert(await field.count(), `No visible control for ${name}=${value}`);
      await field.fill(value ?? '');
    }
  }
  if (slug==='library') await p.locator('[data-go=teach]').waitFor();
  else await p.locator('.after-work').filter({ hasText: 'Exercise complete' }).waitFor();
}

try {
  await run('entry', async () => {
    const visitor=await context.newPage(), requests=new Set(), errors=[];
    visitor.on('request',req=>requests.add(new URL(req.url()).pathname));
    visitor.on('pageerror',err=>errors.push(err.message));
    await visitor.exposeFunction('policyProblem',message=>errors.push(message));
    await visitor.addInitScript(()=>document.addEventListener('securitypolicyviolation',event=>{
      window.policyProblem(`${event.effectiveDirective} blocked ${event.blockedURI}`);
    }));
    let release;
    const waiting=new Promise(resolve=>{release=resolve;});
    await visitor.route('**/entrance.js*', async route=>{
      await waiting;
      await route.fallback();
    });
    const opening=open(visitor,'#home');
    try {
      await visitor.locator('.course-loading').getByText('Opening Learn AI…').waitFor();
      assert(!await visitor.locator('.course-loading p+p').isVisible(), 'A normal visit should not suggest a reload');
    } finally { release(); }
    await opening;
    const initialJS=[...requests].filter(p=>p.endsWith('.js'));
    assert(initialJS.length<=20 && !initialJS.some(p=>/\/(play|lessons)\/|notebook|examples\.js/.test(p)),initialJS.join(', '));
    await click(visitor,'[data-go=theme]');
    await click(visitor,'[data-go=map]');
    await visitor.locator('dialog[open]').waitFor();
    await visitor.keyboard.press('Escape');
    await click(visitor,'.hero a[href="#library"]');
    await visitor.locator('.artboard [data-act=fetch]').waitFor();
    assert(!requests.has('/js/examples.js') && !requests.has('/js/play/whole.js'));
    await click(visitor,'details.notebook:not(.model-section) > summary');
    await visitor.locator('.notebook textarea').waitFor();
    assert(requests.has('/js/examples.js'));
    await click(visitor,'.notebook [data-cell=run]');
    await visitor.locator('.notebook .out-now pre').filter({hasText:'Pages kept: 1 of 2'}).waitFor();
    await click(visitor,'.foot a.primary[href="#pieces"]');
    await visitor.locator('.artboard').waitFor();
    await visitor.goBack();
    await visitor.locator('.artboard [data-act=fetch]').waitFor();
    await visitor.waitForFunction(()=>scrollY>0 && document.activeElement.matches('.foot a[href="#pieces"]') &&
      document.activeElement.getBoundingClientRect().bottom<=innerHeight+1);
    await open(visitor,'#no-such-lesson');
    await expectText(visitor.locator('.navigation-note'),/couldn’t be found/);
    await open(visitor,'#gradient-descent');
    await visitor.waitForURL('**/#descent');
    await visitor.locator('.artboard').waitFor();
    assert.deepEqual(errors,[]);
    await visitor.close();
  });
  await run('storage', async () => {
    // Two tabs start from old copies and complete different lessons. A theme
    // write in either tab must merge the other tab's completion.
    const a = await context.newPage(), b = await context.newPage();
    await open(a, '#home'); await open(b, '#home');
    await open(a, '#transformer'); await finishLesson(a, 'transformer');
    await open(b, '#uneven'); await finishLesson(b, 'uneven');
    await click(a, '[data-go=theme]');
    let saved = await a.evaluate(() => JSON.parse(localStorage.getItem('learn-ai')));
    assert(saved.done.includes('transformer') && saved.done.includes('uneven'), 'stale tab theme write erased a completed lesson');
    await click(b, '[data-go=theme]');
    saved = await b.evaluate(() => JSON.parse(localStorage.getItem('learn-ai')));
    assert(saved.done.includes('transformer') && saved.done.includes('uneven'), 'reverse stale write erased a completed lesson');
    await open(a, '#curriculum');
    await a.locator('dialog[open] .map-status').filter({ hasText: 'Done' }).first().waitFor({state:'attached'});
    assert.equal(await a.locator('dialog .map-status').filter({ hasText: 'Done' }).count(), 2);
    await a.close(); await b.close();
  });

  await run('quiz', async () => {
    // Independent stale copies: one tab saves, the other must preserve its
    // answer locally and offer the explicit saved-attempt action.
    const a = await context.newPage(), b = await context.newPage();
    await open(a, '#whole-quiz'); await open(b, '#whole-quiz');
    await click(a, '[data-act=answer][data-value="0"]');
    await click(a, '[data-act=next]');
    await click(b, '[data-act=answer][data-value="1"]');
    await b.locator('.quiz-notice [data-go=quiz-load]').waitFor();
    const savedBefore = await b.evaluate(() => localStorage.getItem('learn-ai-quiz-v1'));
    assert(savedBefore, 'first tab quiz attempt should be saved');
    await click(b, '.quiz-notice [data-go=quiz-load]');
    assert.equal(await b.evaluate(() => localStorage.getItem('learn-ai-quiz-v1')), savedBefore,
      'loading a saved attempt must not overwrite it');
    await b.locator('.hint').filter({ hasText: 'Question 2 of' }).waitFor();

    // Leaving the final quiz keeps the in-progress answer inside lesson 29.
    await open(a, '#whole-quiz');
    await a.locator('.hint').filter({ hasText: 'Question 2 of' }).waitFor();
    await click(a, '[data-act=quiz][data-value=close]');
    await a.locator('[data-act=ask]').first().waitFor();
    await open(a, '#home'); await open(a, '#whole');
    await click(a, '[data-act=quiz][data-value=open]');
    await a.locator('.hint').filter({ hasText: 'Question 2 of' }).waitFor();
    await open(a, '#whole-quiz');
    await a.locator('.hint').filter({ hasText: 'Question 2 of' }).waitFor();
    await a.close(); await b.close();
  });

  await run('keyboard', async () => {
    // Tab through the real lesson link to an optional experiment's direct
    // -try address, then check that the destination heading receives focus.
    await open(page, '#history-read');
    const route = page.locator('a[href="#counting-try"]').first();
    await route.waitFor();
    await page.locator('#read').focus();
    let found = false;
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement?.getAttribute('href')) === '#counting-try') { found = true; break; }
    }
    assert(found, 'Tab should reach the direct -try link');
    await page.keyboard.press('Enter');
    await page.waitForURL('**/#counting-try');
    // The URL changes before the hashchange handler replaces the old lesson.
    await page.locator('#try .concept').filter({hasText:'Counting'}).waitFor();
    await page.locator('.artboard').waitFor();
    assert(await page.evaluate(() => document.activeElement === document.querySelector('.new-words h2')),
      'direct -try navigation should focus the new lesson’s concepts heading');
  });

  await run('glossary', async () => {
    await open(page, '#glossary');
    const search = page.locator('#find');
    await search.fill('attention');
    const count = page.locator('[data-found-count][role=status]');
    await count.waitFor();
    assert.match(await count.innerText(), /\d+/);
    assert(await page.locator('.found').innerText().then(text => /Attention/i.test(text)),
      'matching glossary entries should update');
    await search.fill('no-such-course-word');
    await expectText(count, /0|no entr/i);
  });

  await run('layout', async () => {
    const phone=await context.newPage();
    await phone.setViewportSize({width:360,height:740});
    await open(phone,'#library-try');
    await finishLesson(phone,'library');
    const heading=phone.locator('.artboard > .hint + .task-head');
    await heading.waitFor();
    assert.match(await heading.innerText(),/file stops before the result/);
    const bounds=await heading.boundingBox();
    assert(bounds.y>=0 && bounds.y+bounds.height<=740,'The cutoff result should fit on screen after the last step');
    await phone.setViewportSize({width:1440,height:900});
    await phone.locator('.task > .hint + .task-head').waitFor();
    assert.equal(await phone.locator('.stage .task-head').count(),1);
    await phone.close();
    await page.setViewportSize({ width: 320, height: 740 });
    for (const slug of ['history', 'practice']) {
      await open(page, `#${slug}`);
      await page.waitForFunction(slug=>location.hash==='#'+slug && document.querySelector('.artboard') && document.querySelector('.lesson h1')?.textContent.length,slug);
      const style=await page.addStyleTag({content:'* { letter-spacing: .12em !important; word-spacing: .16em !important; line-height: 1.5 !important; } p { margin-bottom:2em !important; }'});
      await page.evaluate(()=>document.fonts.ready);
      const widths = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
      assert(widths.page <= widths.viewport, `${slug} overflows at 320px with expanded spacing: ${JSON.stringify(widths)}`);
      await style.evaluate(el=>el.remove());
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  await run('replay', async () => {
    await open(page, '#library-trace');
    await page.locator('.exercise-progress').filter({hasText:'Train on your file'}).waitFor();
    await open(page, '#library');
    await finishLesson(page, 'library');
    await page.reload();
    await page.locator('[data-go=teach]').waitFor();
    assert(await page.locator('[data-go=undo]').isEnabled());
    await click(page, '[data-go=teach]');
    await click(page, '[data-cancel-training]');
    await page.locator('.exercise-progress :focus').filter({hasText:'Training cancelled'}).waitFor();
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1')),null);
    await click(page, '[data-go=teach]');
    await page.locator('.exercise-model .training-result').waitFor({ timeout: 60000 });
    const saved=await page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1'));
    assert(saved);
    await click(page, '[data-go=retrain]');
    await page.locator('[data-cancel-training]').waitFor();
    await click(page, '.model-link');
    await page.locator('.navigation-note').filter({hasText:'Your previous model is unchanged.'}).waitFor();
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1')),saved);
    await open(page, '#library-trace');
    await page.locator('[data-training-loop][data-phase="2"]').waitFor();
    await click(page, '.tl-tabs [data-tl=signal]');
    const slider = page.locator('[data-ts-range]');
    await slider.waitFor();
    const accessibleName = await slider.getAttribute('aria-label');
    assert(accessibleName?.trim(), 'replay slider needs an accessible name');
    assert(await slider.evaluate(input=>input.labels.length===1 && input.labels[0].control===input),
      'The visible label belongs to the slider');
    const change=await slider.evaluate(el => {
      const before=el.getAttribute('aria-valuetext');
      el.value='37';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return {before,after:el.getAttribute('aria-valuetext'),shown:document.querySelector('[data-ts-number]').textContent};
    });
    assert(change.after && change.before!==change.after,'The new weight must be announced on input');
    assert.equal(change.shown,change.after);
    await page.locator('.ts-feedback').filter({hasText:'The model now puts'}).waitFor();
    const output = await page.locator('[data-ts-number]').innerText();
    assert.equal(await slider.getAttribute('aria-valuetext'), output,
      'replay slider value text should expose the weight shown beside it');
    await click(page,'[data-ts-reset]');
    assert.equal(await slider.getAttribute('aria-valuetext'),change.before);
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1')),saved);
  });

  await run('checkpoint', async () => {
    // Archive a real one-step training as replay-only, then reload so the
    // browser reconstructs it from the stored recipe and verifies the result.
    const recovery = await context.newPage();
    await open(recovery, '#home');
    const handle=await recovery.evaluate(async () => {
      const { ModelHistory } = await import('/js/model-history.js');
      const history = new ModelHistory();
      await history.ready;
      const recipe = { id: 'qa-replay', steps: 1,
        cards: [{ words: ['a', 'b'], from: 1 }],
        probes: [{ text: 'a', target: 'b' }] };
      const round = await history.train('qa-recovery', 'QA recovery', recipe);
      if (!round) throw Error('Could not create browser checkpoint fixture');
      const saved = JSON.parse(sessionStorage.getItem('learn-ai-model-v1'));
      return saved[0].chunk;
    });
    assert.match(handle,/^[a-f0-9]{32}$/);
    for (const scenario of ['damaged','missing','replay']) {
      await recovery.evaluate(async ({handle,scenario}) => {
        const { checkpoints }=await import('/js/checkpoints.js');
        const saved=JSON.parse(sessionStorage.getItem('learn-ai-model-v1'));
        if (scenario==='damaged') saved[0].chunk=await checkpoints.put(new ArrayBuffer(16));
        if (scenario==='missing') {
          await checkpoints.tidy(new Set(),[handle,saved[0].chunk]);
          saved[0].chunk=handle;
        }
        if (scenario==='replay') saved[0].chunk='replay';
        sessionStorage.setItem('learn-ai-model-v1', JSON.stringify(saved));
      },{handle,scenario});
      await recovery.goto(origin+'/?scenario='+scenario+'#tlm');
      await recovery.locator('[data-rewind]').waitFor({state:'attached'});
      assert.match(await recovery.locator('main').textContent(),/QA recovery/,scenario);
    }
    await recovery.close();

    // Seed an opaque missing checkpoint in real browser storage. The UI must
    // expose recovery/reset instead of leaving an unreadable history stranded.
    await open(page, '#home');
    await page.evaluate(() => {
      sessionStorage.setItem('learn-ai-model-v1', JSON.stringify([{ chunk: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' }]));
    });
    page.once('dialog', dialog => dialog.accept());
    await page.goto(origin+'/?scenario=unreadable#tlm');
    await page.locator('[data-erase]').waitFor();
    await click(page, '[data-erase]');
    await page.locator('#status').filter({hasText:'Cleared model and training examples.'}).waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('learn-ai-model-v1')), null);

    // A real IndexedDB delete failure must be reported and queued for retry.
    const failed = await context.newPage();
    await open(failed, '#home');
    await failed.evaluate(() => sessionStorage.setItem('learn-ai-model-v1', JSON.stringify([{ chunk: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' }])));
    await failed.goto(origin+'/?scenario=retry#tlm');
    await failed.locator('[data-erase]').waitFor();
    await failed.evaluate(() => { IDBObjectStore.prototype.delete = function () { throw Error('simulated delete failure'); }; });
    failed.once('dialog', dialog => dialog.accept());
    await click(failed, '[data-erase]');
    await failed.locator('#status').filter({hasText:/retry deleting stored numbers on your next visit/i}).waitFor();
    const retry = await failed.evaluate(() => JSON.parse(sessionStorage.getItem('learn-ai-checkpoint-retry-v1')));
    assert.deepEqual(retry, ['bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb']);
    await failed.reload();
    await failed.waitForFunction(()=>sessionStorage.getItem('learn-ai-checkpoint-retry-v1')===null);
    await failed.close();

    // Fill an isolated tab's real session storage. The new model should still
    // answer in memory, and the next successful save must recover both rounds.
    const full=await context.newPage();
    await open(full,'#home');
    await full.evaluate(async()=>{
      const { book }=await import('/js/session.js');
      const recipe={id:'quota-test',steps:1,cards:[{words:['a','b'],from:1}],probes:[{text:'a',target:'b'}]};
      // Fill the last gap in smaller chunks after the first rejection.
      for (const size of [1024*1024,32768,1024,32]) {
        const pad='x'.repeat(size);
        for (let i=0;i<64;i++) {
          try { sessionStorage.setItem(`pad-${size}-${i}`,pad); }
          catch(error) { if (error.name!=='QuotaExceededError') throw error; break; }
        }
      }
      await book.train('qa-recovery','Practice one',recipe);
    });
    await open(full,'#tlm');
    await full.locator('[data-rewind]').waitFor({state:'attached'});
    await expectText(full.locator('main'),/could not save some of your work/);
    assert.equal(await full.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1')),null);
    await full.evaluate(async()=>{
      for(const key of Object.keys(sessionStorage)) if(key.startsWith('pad-')) sessionStorage.removeItem(key);
      const { book }=await import('/js/session.js');
      if (book.rounds.length!==1) throw Error('Training was lost in memory when the tab was full');
      await book.train('qa-recovery','Practice two',{...book.last().recipe,id:'quota-retry'});
    });
    await full.reload();
    await full.locator('[data-rewind]').waitFor({state:'attached'});
    assert.equal(await full.evaluate(async()=>(await import('/js/session.js')).book.rounds.length),2);
    assert.doesNotMatch(await full.locator('main').innerText(),/could not save some of your work/);
    await full.close();
  });
} finally {
  await browser.close();
}

async function expectText(locator, pattern) {
  await locator.waitFor();
  assert(pattern.test(await locator.innerText()), `Expected ${pattern} in ${await locator.innerText()}`);
}
