// Play the same paths as the storyboard through Chrome, including touch and the presentation view.
// Serve only files from the checkout. Nothing is sent to the public site.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { start, teach, pack, unpack, ask } from '../js/shared-model.js';
import { pct } from '../js/model-report.js';
import { exerciseRecipe, openProblem, questions } from '../js/model-path.js';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { background } from '../js/instructions.js';
import { course, allActivities, parts, lessonLabel } from '../js/course.js';
import { examples } from '../js/examples.js';
import { changed } from '../js/notebook.js';
import { execute, runtime } from '../js/sandbox.js';
import { along, recordings, text } from './teaching.mjs';
import { walk } from './storyboard.mjs';
import { ways } from './ways.mjs';

const origin = 'https://course.test';
const root = new URL('../', import.meta.url);
const python = new WebAssembly.Module(readFileSync(new URL(runtime, new URL('js/', root))));
const shared = process.argv[2] === 'shared';
// 2/3 plays the second third of the lessons. CI plays the thirds at the same time.
const third = process.argv[2]?.match(/^(\d+)\/(\d+)$/);
const picked = shared ? ['library'] : third ? allActivities.filter((_, i) => i % third[2] === third[1] - 1).map(l => l.slug) : process.argv.slice(2);
assert(!third || picked.length, 'That part holds no lessons');
const lessons = allActivities.filter(l => !picked.length || picked.includes(l.slug));
for (const slug of picked) assert(lessons.some(l => l.slug === slug), `Unknown lesson: ${slug}`);
const paths = lessons.map(({ play, slug, number }) => {
  const data = recordings(play.needs ?? []);
  const path = ways[slug] ? along(play, data, ways[slug]) : walk(play, data);
  assert(path.at(-1)?.view.done, `Add a path for ${slug} to tools/ways.mjs`);
  return { slug, number, path, play, data };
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
function inspect({ first, stage, exercise = true }) {
  const q = s => document.querySelector(s), problems = [];
  const source = matchMedia('(max-width:980px)').matches ? '.artboard' : '.task';
  if (exercise && (!q(`${source} > .hint:first-child`) || document.querySelectorAll('.stage .hint').length !== 1)) problems.push('Missing or misplaced lesson hint');
  if (first && !stage) {
    if (q('#terms')?.textContent !== 'Concepts you will learn' || !q('.new-words dt') || !q('.new-words + .paper')) problems.push('Missing concepts above the exercise');
    if (q('.new-words')?.getBoundingClientRect().top < q('header').getBoundingClientRect().bottom - 1) problems.push('Header covers the concepts');
  }
  // Check real line starts, including the text node after the concept.
  // Comparing span boxes alone can miss a line wrapping under its label.
  if (exercise && q('#try .concept')) {
    const rows = [q('#try').lastChild, ...document.querySelectorAll('.goal p > span')];
    const starts = rows.map(node => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return [...range.getClientRects()].filter(r => r.width > 0).map(r => r.left);
    });
    const across = !stage || innerWidth < 981;
    if (starts.some(line => !line.length || line.some(x => Math.abs(x - (across ? starts[0][0] : line[0])) > 1)))
      problems.push('Exercise text does not align with the title or wraps under a label');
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
  for (const el of document.querySelectorAll(':is(.paper,.inside,.explain,.facts) *')) {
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
  if (stage && document.documentElement.scrollHeight > innerHeight) problems.push(`Presentation is ${document.documentElement.scrollHeight - innerHeight}px too tall`);
  for (const el of document.querySelectorAll(':is(.paper,.inside,.explain,.facts) :is(button,input,select,.slip,.label,.task,.artboard,mark,.row,.sub,svg,.choice,.primary)')) {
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

async function readerModel(page) {
  const saved=await page.evaluate(async()=>{
    const {ModelHistory}=await import('/js/model-history.js');
    const {pack}=await import('/js/shared-model.js');
    const book=new ModelHistory();
    await book.ready;
    if(book.invalid) throw Error('The saved model did not reopen');
    return pack(book.model);
  });
  return unpack(saved);
}

// Read the actual saved run so this also exercises a changed cutoff or model size.
async function checkReplay(page,bar,touch,exercise=true) {
  const panel=bar.locator('[data-training-loop]');
  const saved=()=>page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1'));
  const original=await saved(), {trace}=JSON.parse(original).at(-1);
  const control=name=>panel.locator(`[data-tl="${name}"]`).first();
  const use=async item=>touch?item.tap():item.press('Enter');
  const angles=()=>panel.locator('.tl-dial').evaluateAll(nodes=>nodes.map(el=>parseFloat(el.style.getPropertyValue('--now'))));
  const move=async n=>use(panel.locator('[data-tl=phase]').nth(n));
  const target=panel.locator('[data-tl-target]');
  assert.equal(await target.innerText(),'?');
  assert.equal(await panel.locator('.tl-dial').count(),trace.weights.length);
  const links=panel.locator('.tl-joins g path:first-child');
  assert.equal(await links.count(),trace.prompt.length);
  assert(await links.evaluateAll(paths=>paths.every(p=>p.getTotalLength()>0 && getComputedStyle(p).visibility==='visible')),'Each word has a visible path into the model');
  assert(await panel.locator('.tl-join-text').isVisible());
  const old=await angles(), frame=trace.frames[1];
  await move(1);
  assert(await panel.locator('.tl-join-text').isHidden());
  assert.equal((await target.innerText()).toLowerCase(),trace.target);
  await move(2);
  assert.deepEqual(await angles(),old,'Trace leaves the needles where they were');
  assert.deepEqual(await panel.locator('.tl-dial').evaluateAll(nodes=>nodes.map(el=>Number(el.dataset.turn))),
    frame.slopes.map(n=>n===0?0:-Math.sign(n)),'Trace shows the direction for this batch');
  assert.deepEqual(await page.evaluate(inspect,{stage:false,first:false,exercise}),[]);
  await move(3);
  const changed=await angles();
  assert.deepEqual(changed.map((a,i)=>Math.sign(a-old[i])),
    frame.values.map((a,i)=>Math.sign(a-trace.frames[0].values[i])),'Each dial moves the same way as the weight');
  const rail=panel.locator('.tl-rail input');
  await rail.press('ArrowRight');
  assert.deepEqual(await angles(),changed,'Repeat uses the corrected model');
  assert.equal(await panel.getAttribute('data-phase'),'4');
  assert.match(await control('play').innerText(),/Play update 2/);
  const shown=panel.locator('.tl-ranking .tl-target');
  assert(await shown.isVisible());
  assert.equal(await shown.getAttribute('data-word'),trace.target);
  for (const kind of ['file','weights','batch','choices']) {
    await use(control(kind));
    const details=panel.locator('dialog[open]');
    await details.waitFor();
    if (kind==='file') assert.equal((await details.locator('.tl-windows tr.tl-selected td').last().innerText()).toLowerCase(),trace.target);
    if (kind==='batch') assert.equal(await details.locator('details').count(),frame.batch.length);
    if (kind==='weights') {
      await use(details.locator('summary').first());
      assert.match(await details.innerText(),/learning rate × slope/);
    }
    assert(await details.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Training details fit on the screen');
    if (touch) await use(control('close'));
    else await page.keyboard.press('Escape');
    await details.waitFor({state:'hidden'});
  }
  await use(panel.locator('[data-tl=update]').last());
  assert.match(await panel.locator('.tl-skip').innerText(),/2 to 299/);
  await use(control('restart'));
  await rail.press('End');
  await rail.press('Home');
  assert.deepEqual(await angles(),old);
  await use(panel.locator('.tl-dial').nth(1));
  assert.match(await panel.locator('[data-ts-label]').innerText(),/Weight 2/);
  const knob=panel.locator('[data-ts-range]'), number=panel.locator('[data-ts-number]');
  const initial=await number.textContent();
  await knob.press('End');
  await page.waitForFunction(old=>document.querySelector('[data-ts-number]').textContent!==old,initial);
  assert.deepEqual(await page.evaluate(inspect,{stage:false,first:false,exercise}),[]);
  await use(panel.locator('[data-ts-reset]'));
  assert.equal(await number.textContent(),initial);
  await use(panel.locator('.ts-board [data-tl=loop]'));
  assert.equal(await saved(),original,'Testing one weight and replaying leave the real training unchanged');
}

async function sampleAt(browser,width) {
  const {page,errors,touch}=await surface(browser,width,width===360?740:900,width===360?'light':'dark');
  const use=selector=>touch?page.locator(selector).tap():page.locator(selector).press('Enter');
  const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('learn-ai-model-v1')||'[]'));
  try {
    await page.goto(`${origin}/#tlm`);
    const train=page.getByRole('button',{name:'Train on sample data'});
    await train.waitFor();
    assert.equal(await page.locator('[data-first-actions] a').getAttribute('href'),'#library');
    assert.deepEqual(await page.evaluate(inspect,{exercise:false}),[]);
    if (!touch) {
      await use('.train-size summary');
      await page.locator('[data-model-width]').selectOption({index:1});
      await use('.train-size summary');
      await train.evaluate(button=>{
        button.click();
        document.querySelector('[data-cancel-training]').click();
      });
      await page.locator('[data-sample-status]').filter({hasText:'Training cancelled'}).waitFor();
    }
    const size=Number(await page.locator('[data-model-width]').inputValue());
    assert.deepEqual(await saved(),[]);
    await use('[data-train-sample]');
    await page.locator('[data-training-loop]').waitFor({timeout:30000});
    assert(await page.locator('[data-tl=play]').evaluate(el=>
      el===document.activeElement && el.getBoundingClientRect().bottom<=innerHeight+1),
      'Play update is visible and ready for the keyboard');
    assert.equal(await train.count(),0);
    const rounds=await saved();
    assert.equal(rounds.length,1);
    const [round]=rounds;
    assert.equal(round.slug,'sample');
    assert.equal(round.width,size);
    assert.equal(round.recipe.cards.length,5);
    assert.equal(round.trace.frames.at(-1).step,300);
    assert.match(await page.locator('.tl-heading').innerText(),/sample sentences/);
    const preview=async()=>{
      await use('header [data-go=help]');
      const prompt=await page.locator('[data-prompt]').inputValue();
      await page.keyboard.press('Escape');
      return prompt;
    };
    const covered=await preview();
    assert.match(covered,/real training run on five sample sentences/);
    assert.doesNotMatch(covered,/Tested line|noon|After update 300/);
    await use('[data-tl=update][data-index="1"]');
    await use('[data-tl=phase][data-index="3"]');
    const adjust=await preview();
    assert.match(adjust,/Training engine: WebAssembly/);
    assert.match(adjust,/Update 2 of 300, Adjust/);
    assert.match(adjust,/“The train leaves at” → “noon”.*line 1/);
    assert.match(adjust,/previous guess until Repeat/);
    assert.ok(adjust.includes(round.trace.source));
    const model=await readerModel(page);
    const score=f=>{
      const chance=f.chances[model.words.indexOf(round.trace.target)];
      return pct(chance)+' (rank '+(1+f.chances.filter(p=>p>chance).length)+')';
    };
    const frames=round.trace.frames;
    assert.ok(adjust.includes(`before this run: ${score(frames[0])}. After update 300: ${score(frames.at(-1))}`));
    assert.ok(adjust.includes(`Update 2 alone: ${score(frames[1])} → ${score(frames[2])}`));
    await use('.tl-tabs [data-tl=signal]');
    assert.match(await preview(),/In Signal paths I can move one weight/);
    await use('.tl-tabs [data-tl=loop]');
    await use('[data-tl=restart]');
    await use('[data-tl=file]');
    assert.match(await page.locator('dialog[open]').innerText(),/Sample training file/);
    assert.doesNotMatch(await page.locator('dialog[open]').innerText(),/you kept/i);
    await page.keyboard.press('Escape');
    await checkReplay(page,page.locator('.inside'),touch,false);
    await page.reload();
    await page.locator('[data-training-loop]').waitFor();
    assert.deepEqual(await saved(),rounds);
    // Older runs have real scores but no record of the engine or site version.
    await page.evaluate(()=>{
      const key='learn-ai-model-v1', old=JSON.parse(sessionStorage.getItem(key));
      delete old[0].trace.engine;
      delete old[0].trace.source;
      sessionStorage.setItem(key,JSON.stringify(old));
    });
    await page.reload();
    await page.locator('[data-training-loop]').waitFor();
    assert.match(await preview(),/Training engine: not recorded.*\nThe original training version was not recorded/);
    await page.goto(`${origin}/#library`);
    await page.locator('.stage .task').waitFor();
    assert.equal(await page.locator('.training-result,[data-go=revert]').count(),0);
    await page.goto(`${origin}/#tlm`);
    page.once('dialog',dialog=>dialog.accept());
    await use('[data-rewind]');
    await train.waitFor();
    assert.deepEqual(await saved(),[]);
    assert.deepEqual(errors,[]);
    console.log(`${width} px: sample training, replay, reload, lesson entry and undo`);
  } finally { await page.context().close(); }
}

async function playAt(browser, width, height, colorScheme) {
  const {page, errors, touch} = await surface(browser,width,height,colorScheme);
  const stage = width === 1920;
  let here = '';
  try {
    for (const { slug, number, path: example, play, data } of paths) {
      here = slug;
      await page.goto(`${origin}/#${slug}-${stage ? 'stage' : 'try'}`);
      const lesson = allActivities.find(x=>x.slug===slug);
      await page.waitForFunction(name => document.querySelector('.lesson .kicker')?.textContent===name && document.querySelector('.artboard'), `${lessonLabel(lesson)} · ${lesson.name}`);
      if (!stage) {
        assert(await page.evaluate(()=>document.activeElement===document.querySelector('.new-words h2')),
          `${slug}-try should put keyboard focus on the concepts heading`);
        assert.equal(await page.locator('.steps summary').innerText(), `Stage ${lesson.part+1} of ${parts.length} · ${parts[lesson.part].title}`);
        assert(await page.locator('header .model-link').isVisible());
        assert(await page.locator('header [data-go=help]').isVisible(), 'Help must be available before the first choice');
      }
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('html').evaluate(el => el.classList.contains('dark')), colorScheme === 'dark');
      // Earlier training can reverse the helpful direction. Walk the
      // choices on this model as well as reading its final heading.
      const current = play.usesModel && !stage ? { ...data, model:await readerModel(page) } : null;
      const path = !current ? example : ways[slug] ? along(play,current,ways[slug]) : walk(play,current);
      assert(path.at(-1)?.view.done, `No route through ${slug} from this reader’s model`);
      let placeTraining;
      for (const [i, { state, view, press: move }] of path.entries()) {
        here = `${slug} screen ${i + 1}${move ? ' before ' + move.join(' ') : ''}`;
        const issues = await page.evaluate(inspect, { first: i === 0, stage });
        assert.deepEqual([...errors, ...issues], []);
        if (!stage) {
          // A background lesson says so and has no bar, because nothing in it changes the model.
          assert.equal(await page.locator('.model-section > summary').count(), background[slug] ? 0 : 1);
          const note = await page.locator('.model-now').innerText();
          if (lesson.part === parts.length - 1) assert.match(note,/Inference keeps your weights fixed/);
          else assert.match(note, background[slug] ? /doesn’t train your model/ : /train/i);
          if (!view.done) assert.equal(await page.locator('.after-work [data-go=read]').count(), 0, 'The explanation is offered after the exercise');
        }
        for (const selector of ['.goal-purpose','.instructions-now']) {
          const line = page.locator(selector);
          assert(await line.isVisible() && (await line.innerText()).trim(), `Missing instructions at ${selector}`);
        }
        const discuss = stage && view.done && !state.quiz;
        assert.equal(await page.locator('.task-label').innerText(), discuss ? 'Discuss' : 'What to do');
        if (discuss) assert.equal(await page.locator('.instructions-now').innerText(), questions[slug]);
        if(slug==='attention' && await page.locator('.look-words').count()) {
          const widths=await page.locator('.look-words .chance-bar').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().width));
          assert(widths.length===18 && Math.max(...widths)-Math.min(...widths)<1,'Every word uses the same scale for both attention bars');
        }
        if(slug==='transformer' && await page.locator('.trail').count()) {
          const whole=await page.locator('.trail th').evaluateAll(nodes=>nodes.every(el=>el.clientHeight<parseFloat(getComputedStyle(el).lineHeight)*2));
          assert(whole,'Headers fit on one line');
        }
        if (slug==='exam' && await page.locator('.exam-options').count()) {
          const order = width<=980 ? '.task .copy + .exam-options' : '.artboard > .exam-options';
          assert(await page.locator(order).isVisible(), 'The learner sees the explanation before the next choice on a phone');
        }
        if (move) {
          await press(page, move, touch);
          if (!stage && ['practise','prime'].includes(move[0]) && ['loss','exam','descent','backpropagation','attention'].includes(slug)) {
            if (slug==='attention') {
              placeTraining=await page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1'));
              const last=JSON.parse(placeTraining).at(-1);
              assert.equal(last.slug,'attention');
              assert.equal(last.recipe.id,'banks');
            }
            assert(!await page.locator('.model-section').evaluate(el=>el.open),'An intermediate training stays at the next decision');
            assert(await page.evaluate(()=>document.activeElement.matches('.goal, .stage .task-head') && document.activeElement.getBoundingClientRect().top < innerHeight),'The next step stays in view');
          }
        }
        else {
          // Some findings depend on what the reader's model practised in the lessons before.
          let expected = view.head;
          if (play.usesModel && !stage) {
            expected = play.draw(state, { ...data, model:await readerModel(page) }).head;
          }
          assert.equal(text(await page.locator('.stage .task-head').innerText()), text(expected));
          if (!stage) {
            const train = page.locator('[data-go=teach]');
            if (await train.count()) {
              here = `${slug} trains on the exercise`;
              assert.doesNotMatch(await page.locator('.after-work').innerText(),/Exercise complete/);
              await (touch ? train.tap() : train.click());
              await page.locator('.exercise-model .training-result').waitFor();
              assert(await page.locator('.exercise-model').evaluate(el=>el === document.activeElement));
              assert.deepEqual([...errors,...await page.evaluate(inspect,{stage,first:false})],[]);
              here = `${slug} shows the result without another click`;
              const bar = page.locator('.model-section');
              if (await bar.count()) {
                assert(await bar.evaluate(el => el.open), 'Training opens the bar');
                await bar.locator(':scope > summary').click();
              }
            }
            assert.match(await page.locator('.after-work').innerText(), /Exercise complete/);
            assert(await page.locator('.after-work [data-go=read]').isVisible(), 'A finished exercise leads to the explanation');
            if (lesson.optional) {
              assert.equal(await page.locator('.next-problem p').nth(1).textContent(),openProblem[slug],slug+' continues from this experiment');
              if (lesson.part !== course[number].part)
                assert.match(await page.locator('.next-problem .measure-caption').innerText(),/Next stage/);
            }
            if (slug==='scale') {
              const lines=page.locator('.exercise-model .training-check');
              assert.match(await lines.innerText(),/red coat/);
              assert.match(await lines.innerText(),/blue key/);
              assert(await lines.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'training comparison fits');
            }
            if(placeTraining) {
              assert.equal(await page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1')),placeTraining,'Blocking a link changes no weight');
              assert(await page.locator('.model-section').evaluate(el=>el.open));
              assert(await page.locator('.exercise-model .view-model').isVisible());
            }
            if (slug==='rows') {
              here='change just the embedding in a copy';
              const original=await page.locator('.row-answer mark').innerText();
              const weights=await page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1'));
              for (const word of ['bus','cat','kitten']) {
                const option=page.locator(`[data-go=embedding][data-value="${word}"]`);
                await (touch?option.tap():option.click());
                assert.equal(await option.getAttribute('aria-pressed'),'true');
                assert.equal(await page.evaluate(()=>sessionStorage.getItem('learn-ai-model-v1')),weights);
                assert(await page.locator('.row-answer mark').isVisible());
              }
              assert.equal(await page.locator('.row-answer mark').innerText(),original);
            }
            if (['library','model'].includes(slug)) {
              here = `${slug} opens the training round under the exercise`;
              const opener = page.locator('.exercise-model [data-inside]');
              assert.match(await opener.innerText(),slug==='library' ? /Watch how my model learned/ : /View my model/);
              assert(await opener.evaluate(el => el.classList.contains('primary') && el.getBoundingClientRect().height >= 44),'The model has a distinct button next to the result');
              const round = Number(await opener.getAttribute('data-inside'));
              assert(round>0);
              await (touch ? opener.tap() : opener.press('Enter'));
              const bar = page.locator('.model-section');
              assert(await bar.evaluate(el => el.open && el.contains(document.activeElement)), 'The bar opens and takes the focus');
              assert.equal(await page.locator('[data-view=end]').inputValue(),String(round-1));
              assert(await bar.locator(slug==='library' ? '[data-training-loop]' : '.comparison').isVisible());
              assert(!await page.locator('[data-view=end]').isVisible(),'The menus stay closed');
              const gap = await bar.evaluate(el => { const box = el.getBoundingClientRect(); return Math.min(...[...el.querySelectorAll('.model-inside :is(h2,h3,p,input,.said,.practice-list)')].map(x => x.getBoundingClientRect()).filter(r => r.width).flatMap(r => [r.left - box.left, box.right - r.right])); });
              assert(gap >= 12, `The report touches the edge of its panel (${gap}px)`);
              assert.deepEqual([...errors,...await page.evaluate(inspect,{stage,first:false})],[]);
              if (slug==='library') {
                here='replay the training file, then try changing just one number';
                await checkReplay(page,bar,touch);
              }
              await bar.locator(':scope > summary').click();
            }
            if (slug==='backpropagation' || slug==='descent') {
              here = `${slug} exports the step only inside the optional Jupyter notebook`;
              assert.equal(await page.locator('[data-python-step]').count(),0);
              await page.locator('.notebook:not(.model-section) > summary').click();
              assert(!await page.locator('[data-cell=download]').isVisible());
              await page.locator('.file-notebook summary').click();
              assert(await page.locator('[data-step-note]').isVisible());
              const [file] = await Promise.all([page.waitForEvent('download'),page.locator('[data-cell=download]').click()]);
              const notebook = JSON.parse(readFileSync(await file.path(),'utf8'));
              const code = notebook.cells.find(c=>c.id==='run-my-step').source;
              assert.match(code,/import math/);
              if (slug==='descent') assert.match(code,/Only the one weight tested/);
              await page.locator('.notebook:not(.model-section) > summary').click();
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

// One tab from the start page through two trainings, the model page, help,
// facts and the quiz. Only training may change the model.
async function modelAt(browser, width, height, colorScheme) {
  const {page,errors,touch} = await surface(browser,width,height,colorScheme);
  const names = ['iced coffee','gin & tonic'];
  const tap = async selector => {
    const button = page.locator(selector).first();
    await (touch ? button.tap() : button.press('Enter'));
  };
  const clean = async () => assert.deepEqual([...errors,...await page.evaluate(inspect,{exercise:false})],[]);
  const snapshots = () => page.evaluate(()=>JSON.parse(sessionStorage.getItem('learn-ai-model-v1')||'[]'));
  let here = 'entry';
  try {
    await page.goto(`${origin}/#home`);
    await page.locator('.course-route').waitFor();
    assert.deepEqual(await page.locator('.course-route b').allTextContents(),parts.map(p=>p.title));
    assert.equal(await page.locator('.course-route a').last().getAttribute('href'),'#next');
    await clean();
    await tap('.hero .primary');
    await page.locator('.lesson .stage .task').waitFor();
    assert.equal(await page.evaluate(()=>location.hash),'#library');
    assert(await page.locator('.lesson .real .sources').isVisible());
    assert.equal(await page.locator('.foot .primary').getAttribute('href'),'#pieces');
    await tap('.model-section > summary');
    await page.locator('.model-inside').filter({hasText:'haven’t trained your model in this lesson yet'}).waitFor();
    here='weights';
    await page.goto(`${origin}/#model`);
    for(const [i,clue] of ['morning','cold'].entries()) await page.locator(`#f-${clue}`).fill(names[i]);
    await tap('[data-act=train]');
    await page.locator('[data-act=teach]').first().waitFor();
    const first = teach(start(),exerciseRecipe(start(),'train',{drinks:names,at:1})).model;
    assert.deepEqual(pack(await readerModel(page)).weights,pack(first).weights,'Chrome and Node must learn the same weights');
    await tap('[data-act=teach]');
    await page.locator('[data-act=ask]').first().waitFor();
    const second = teach(first,exerciseRecipe(first,'teach',{drinks:names,at:2,trained:0})).model;
    assert.deepEqual(pack(await readerModel(page)).weights,pack(second).weights);
    assert.match(await page.locator('.voice-map').innerText(),/1\s*→\s*1\.5/);
    assert.match(await page.locator('[data-model-round]').innerText(),/Trained in this lesson/);
    await page.locator('[data-act=ask]').nth(1).click();
    await tap('[data-act=finish]');
    await tap('[data-go=revert]');
    await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('learn-ai-model-v1')).length===1);
    assert.equal((await snapshots()).length,1);
    const rounds = 1, learned = await snapshots();
    await tap('header a[href="#tlm"]');
    await page.locator('.model-link[aria-current="page"]').waitFor();
    assert.equal(await page.locator('.model-back a').getAttribute('href'),'#model-try');
    here='model history';
    await page.locator('.inside .model-answer').waitFor();
    await page.reload();
    await page.locator('.inside .model-answer').waitFor();
    await clean();
    assert.equal(await page.locator('[data-view=end]').inputValue(),String(rounds-1));
    assert(!await page.locator('[data-view=end]').isVisible(),'The page opens on the result, with the menus closed');
    assert.equal(await page.locator('[data-largest]').count(),0,'The folded comparison does no weight-table work');
    here='try words in the middle';
    await tap('.gap-trial > summary');
    await page.locator('[data-gap-ending]').selectOption({label:names[0]});
    const filled=await page.locator('.gap-line').allTextContents();
    assert.equal(filled.length,2);
    assert(filled.some(s=>s.includes('On a cold morning I drink iced coffee.')));
    assert(filled.some(s=>s.includes('On a cold evening I drink iced coffee.')));
    assert.deepEqual(await snapshots(),learned);
    await clean();
    await tap('.gap-trial > summary');
    here='model history';
    await tap('.deeper > summary');
    await page.locator('[data-largest]').waitFor();
    await clean();
    await tap('[data-cut="2"]');
    assert.equal(await page.locator('[data-cut="2"]').getAttribute('aria-pressed'),'true');
    for(const table of ['word','place','ask','offer','give','say']) {
      await page.locator('[data-view=table]').selectOption(table);
      await tap('[data-largest]');
      await clean();
    }
    here='build a line from the vocabulary';
    const submit='[data-ask] button[type=submit]', filter=page.locator('[data-word-search]');
    if(await page.locator('.other-words').count()) await tap('.other-words > summary');
    await tap('[data-clear-line]');
    assert(await page.locator(submit).isDisabled());
    await filter.fill('not-in-the-vocabulary');
    await filter.press('Enter');
    assert.match(await page.locator('[data-matches]').innerText(),/No match/);
    assert.equal(await page.locator('[data-add]').count(),0);
    await filter.fill('tonic');
    await tap('[data-add]');
    assert.equal(await page.locator('[data-remove]').count(),1);
    assert.match(await page.locator('.line-words').innerText(),/gin & tonic/i);
    assert.equal(await filter.inputValue(),'');
    await clean();
    await tap('[data-remove="0"]');
    for (const word of ['in','the','morning','I','drink']) {
      await filter.fill(word);
      if (touch) await page.getByRole('button',{name:word,exact:true}).and(page.locator('[data-add]')).tap();
      else await filter.press('Enter');
    }
    await filter.press('Escape');
    assert(!await filter.isVisible());
    await tap(submit);
    await page.locator('.asked .model-line').waitFor();
    assert.match(await page.locator('.asked .model-line').innerText(),/In the morning I drink/);
    assert(await page.evaluate(()=>document.querySelector('.asked').getBoundingClientRect().top>=document.querySelector('[data-ask] button[type=submit]').getBoundingClientRect().bottom),'The answer stands under the button');
    await tap('[data-remove="3"]');
    assert.equal(await page.locator('.asked').innerText(),'');
    await tap('[data-reset-line]');
    assert.equal(await page.locator('[data-remove]').count(),5);
    await clean();
    assert.deepEqual(await snapshots(),learned,'Inspecting an old round must leave every weight, example and random state alone');
    here='help';
    await tap('[data-go=help]');
    await page.locator('dialog[open]').waitFor();
    assert.match(await page.locator('[data-prompt]').inputValue(),/In the morning I drink/);
    assert.match(await page.locator('[data-prompt]').inputValue(),/Explain what changed/);
    await page.locator('[data-own-question]').fill('Why did these two chances differ?');
    assert.match(await page.locator('[data-prompt]').inputValue(),/^Why did these two chances differ/);
    assert.doesNotMatch(await page.locator('[data-prompt]').inputValue(),/Explain what changed|one hint/);
    assert.doesNotMatch(await page.locator('[data-prompt]').inputValue(),/learn-ai-model|savedQuiz|\\n/);
    await clean();
    await page.keyboard.press('Escape');
    here='facts';
    await page.goto(`${origin}/#facts`);
    await page.locator('[data-find-fact]').fill('backpropagation');
    assert(await page.locator('[data-fact="backpropagation"]').isVisible());
    assert.equal(await page.locator('[data-fact]').count(),allActivities.length);
    await clean();
    here='final quiz';
    await page.goto(`${origin}/#whole-quiz`);
    await page.locator('#try').filter({hasText:'Final quiz'}).waitFor();
    await tap('[data-go=help]');
    const quizPrompt=await page.locator('[data-prompt]').inputValue();
    assert(quizPrompt.includes('Final quiz\nhttps://learn-ai.cloudrumble.net/#whole-quiz\n'));
    assert(quizPrompt.includes(await page.locator('.stage .draft').innerText()));
    await page.keyboard.press('Escape');
    assert.deepEqual([...errors,...await page.evaluate(inspect,{stage:false})],[]);
    assert(!await page.locator('.opening').isVisible());
    assert.equal(await page.locator('[data-act=quiz][data-value=open],[data-go=read]').count(),0);
    assert.equal(await page.locator('[data-act=quiz][data-value=close]').count(),1);
    // The quiz trains nothing and has one instruction. Leaving it brings the rows of lesson 29 back.
    const rows = () => page.locator('.goal b').filter({visible:true}).allInnerTexts();
    assert.deepEqual(await rows(),['What to do']);
    assert.equal(await page.locator('.place').textContent(),'','The quiz isn’t lesson 29');
    await tap('[data-act=quiz][data-value=close]');
    await page.locator('[data-act=ask]').first().waitFor();
    assert.deepEqual(await rows(),['Your goal','What to do','Your model']);
    assert.match(await page.locator('.place').textContent(),/^Lesson 29 of 29$/);
    await page.goto(`${origin}/#whole-quiz`);
    await page.locator('#try').filter({hasText:'Final quiz'}).waitFor();
    await page.locator('[data-act=answer]').first().waitFor();
    assert.deepEqual(await rows(),['What to do']);
    await tap('[data-act=answer][data-value="0"]');
    assert.match(await page.locator('.stage .task-head').innerText(),/Not quite/);
    const reason=await page.locator('.task .copy p').nth(1).boundingBox();
    const onward=await page.locator('[data-act=next]').boundingBox();
    assert(reason.y+reason.height<=onward.y+1,'Show the reason before the next question');
    await tap('[data-act=next]');
    await page.reload();
    await page.locator('.hint').filter({hasText:'Question 2 of 25'}).waitFor();
    assert.deepEqual(await snapshots(),learned,'A quiz never changes the model');
    console.log(`${width}×${height} ${colorScheme}: the reader’s model, help, facts and quiz`);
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
    await page.setViewportSize({width:360,height:740});
    // Keep the catalogue in its loading state until the reader opens the prompt.
    let release;
    const loading=new Promise(resolve=>{ release=resolve; });
    await page.route('**/js/notebook.js*',async route=>{
      await loading;
      await route.fallback();
    },{times:1});
    for (const route of ['home','about','curriculum','glossary','facts','python']) {
      await page.goto(`${origin}/#${route}`);
      const panel=['about','curriculum','glossary'].includes(route);
      if (route==='python') await page.locator('.catalogue [role=status]').waitFor();
      const open=page.locator(panel?'[data-go=panel-help]':'header [data-go=help]');
      await open.click();
      const preview=await page.locator('[data-prompt]').inputValue();
      assert.ok(preview.includes(`https://learn-ai.cloudrumble.net/#${route}\n`),route);
      assert.match(preview,/large language models/);
      assert.doesNotMatch(preview,/Inside your model/);
      assert.deepEqual(await page.evaluate(inspect,{exercise:false}),[]);
      await page.keyboard.press('Escape');
      if (route==='python') {
        release();
        await page.locator('.catalogue a').first().waitFor();
        await open.click();
        assert((await page.locator('[data-prompt]').inputValue()).includes('https://learn-ai.cloudrumble.net/#python\n'));
        await page.keyboard.press('Escape');
      }
    }
    await page.setViewportSize({width:1440,height:900});
    await page.goto(`${origin}/?private=omit#tlm`);
    await page.locator('[data-go=help]').click();
    const prompt=page.locator('[data-prompt]');
    const own=page.locator('[data-own-question]');
    const initial=await prompt.inputValue();
    assert.match(initial,/one hint/);
    assert.match(initial,/No training yet/);
    assert.match(initial,/Train on sample data/);
    assert.doesNotMatch(initial,/Compare the same line|course\.test|private=omit/);
    await own.fill('How does the browser train this model?');
    await page.locator('[data-copy-help]').click();
    const copied=await page.evaluate(()=>window.copied);
    assert.equal(copied,await prompt.inputValue());
    assert.match(copied,/^How does the browser train this model\?/);
    assert.doesNotMatch(copied,/one hint|Don’t solve|check my understanding/);
    assert(copied.includes('https://learn-ai.cloudrumble.net/#tlm\n'));
    assert.match(copied,/https:\/\/github\.com\/Piotr1215\/learn-ai\/blob\/(main|[a-f0-9]{40})\/js\/shared-model\.js/);
    assert.match(copied,/JavaScript.*WebAssembly/);
    await own.fill('');
    assert.equal(await prompt.inputValue(),initial);
    await prompt.fill(initial.replace('No training yet','[removed]'));
    await own.fill('How do weights work?');
    assert.doesNotMatch(await prompt.inputValue(),/No training yet/);
    await page.keyboard.press('Escape');
    await page.goto(`${origin}/#backpropagation`);
    await page.locator('[data-go=help]').click();
    assert((await prompt.inputValue()).includes('https://learn-ai.cloudrumble.net/#backpropagation\n'));
    assert.match(await prompt.inputValue(),/stage 3, “Pretrain it”/);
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
    await press(page,['ask','cold'],false);
    await press(page,['finish','now'],false);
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
    assert.deepEqual(await saved(),cold);
    assert.deepEqual(errors,[]);
    console.log('Optional help, exercise undo, training undo and startup recovery passed');
  } finally { await page.context().close(); }
}

// A star builds a new question, a teach button alone changes the model.
// A refresh and Undo must recover the whole previous prediction.
// A connector behind another option reads as a different sentence.
function pathClear() {
  const box=document.querySelector('.star-network');
  const path=Array.from(box.querySelectorAll('path')).find(p=>getComputedStyle(p).display!=='none');
  const avoid=[...box.querySelectorAll('[aria-pressed=false]')].map(node=>node.getBoundingClientRect());
  const transform=path.getScreenCTM(),length=path.getTotalLength();
  for(let i=0;i<length;i+=.25) {
    const {x,y}=path.getPointAtLength(i).matrixTransform(transform);
    if(avoid.some(r=>x>r.left && x<r.right && y>r.top && y<r.bottom)) return false;
  }
  return true;
}

async function correctAt(browser,width) {
  const height=width===360?740:850;
  const {page,errors,touch}=await surface(browser,width,height,width===360?'light':'dark');
  const pressButton=selector=>touch?page.locator(selector).tap():page.locator(selector).press('Enter');
  const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('learn-ai-model-v1')||'[]'));
  try {
    await page.goto(`${origin}/#tlm`);
    await pressButton('.train-size > summary');
    const firstSize=page.locator('[data-model-width]');
    const standard=await firstSize.inputValue();
    await firstSize.selectOption({index:1});
    assert(await firstSize.evaluate(el=>el.closest('details').open && el===document.activeElement));
    await firstSize.selectOption(standard);
    await page.goto(`${origin}/#rows-try`);
    const {play}=course.find(l=>l.slug==='rows'), data=recordings(play.needs??[]);
    const screens=ways.rows?along(play,data,ways.rows):walk(play,data);
    for(const {press:move} of screens) if(move) await press(page,move,touch);
    const sizing=page.locator('.exercise-model .train-size');
    await pressButton('.exercise-model .train-size > summary');
    const choose=sizing.locator('select');
    const initial=await choose.inputValue();
    await choose.selectOption({index:1});
    assert(await sizing.evaluate(el=>el.open && el.querySelector('select')===document.activeElement));
    assert.match(await sizing.locator('summary').innerText(),/300,000 weights/);
    await choose.selectOption(initial);
    await pressButton('.exercise-model .train-size > summary');
    assert.match(await sizing.locator('summary').innerText(),/100,000 weights/);
    assert.deepEqual(await saved(),[]);
    await pressButton('[data-go=teach]');
    await page.locator('.star-network').waitFor();
    await pressButton('[data-show-map]');
    assert(await page.locator('.try-line h2').evaluate(el=>el===document.activeElement));
    const map=await page.locator('.star-network').boundingBox();
    const trainButton=await page.locator('[data-train-again]').boundingBox();
    assert(map.y>=0 && map.y+map.height<=height,'Open the word map in view');
    assert(trainButton.y+trainButton.height<=height,`Training button ends at ${trainButton.y+trainButton.height} px on a ${height} px screen`);
    assert(await page.evaluate(pathClear),'The gold line touches only the selected stars');
    const earlier=await saved(), first=await readerModel(page);
    assert.equal(earlier.length,1);
    assert(earlier[0].chunk,'The browser kept the large weight arrays outside sessionStorage');
    await pressButton('[data-twinkle="1-1"]');
    const sentence='The kitten in the car drinks';
    const before=ask(first,sentence);
    assert.equal(before.word,'milk');
    assert.equal(await page.locator('.practice-guess mark').innerText(),before.word);
    assert.deepEqual(await saved(),earlier);
    await page.locator('[data-ending]').selectOption({label:'water'});
    await pressButton('[data-train-again]');
    await page.locator('[data-undo-example]').waitFor();
    const newer=await saved(), updated=await readerModel(page);
    assert.equal(newer.length,2);
    assert.equal(ask(updated,sentence).word,'water');
    assert.match(await page.locator('.teach-result').innerText(),/from “milk” to “water”/);
    assert.equal(await page.locator('.star-network strong small').innerText(),'Was milk');
    const column = first.words.indexOf('water');
    const actual = await page.locator('.correction-bar i').evaluateAll(nodes=>nodes.map(el=>parseFloat(el.style.width)));
    const expected = [before,ask(updated,sentence)].map(a=>100*a.shares[column]);
    assert.equal(actual.length,2);
    assert.ok(actual.every((x,i)=>Math.abs(x-expected[i])<0.001));
    assert.equal(await page.locator('.transfer-test mark').innerText(),ask(updated,'The kitten drinks').word);
    assert.deepEqual(await page.evaluate(inspect,{exercise:false}),[]);
    // Change our mind in the same place. Undo just the second example.
    await page.locator('[data-ending]').selectOption({label:'milk'});
    await pressButton('[data-train-again]');
    await page.locator('.star-network strong small').filter({hasText:'Was water'}).waitFor();
    assert.equal(await page.locator('.practice-guess mark').innerText(),'milk');
    assert.equal((await saved()).length,3);
    await pressButton('[data-undo-example]');
    await page.locator('.star-network strong small').filter({hasText:'Was milk'}).waitFor();
    assert.deepEqual(await saved(),newer);
    assert.equal(await page.locator('.practice-guess mark').innerText(),'water');
    await pressButton('[data-twinkle="0-0"]');
    assert.equal(await page.locator('.practice-guess mark').innerText(),ask(updated,'The cat in the car drinks').word);
    assert.deepEqual(await saved(),newer);
    await page.goto(`${origin}/#tlm`);
    await page.locator('h1').filter({hasText:'Inside your model'}).waitFor();
    await page.reload();
    await page.locator('.teach-result').waitFor();
    assert.equal(await page.locator('.practice-guess mark').innerText(),'water');
    await pressButton('[data-undo-example]');
    await page.locator('[data-undo-example]').waitFor({state:'detached'});
    assert.deepEqual(await saved(),earlier);
    assert.deepEqual(pack(await readerModel(page)),pack(first));
    assert.match(await page.locator('.practice-guess').innerText(),/kitten in the car drinks milk/);
    await page.goto(`${origin}/#neuron-try`);
    const mail=course.find(l=>l.slug==='neuron').play;
    const files=recordings(mail.needs??[]);
    const actions=ways.neuron?along(mail,files,ways.neuron):walk(mail,files);
    for(const {press:move} of actions) if(move) await press(page,move,touch);
    await pressButton('[data-go=teach]');
    await page.locator('.star-network').waitFor();
    await pressButton('header a[href="#tlm"]');
    const maps=page.locator('[data-word-map]');
    const afterMail=await saved();
    assert.equal(await maps.inputValue(),'neuron');
    await maps.selectOption('rows');
    await pressButton('[data-twinkle="1-1"]');
    assert.match(await page.locator('.practice-guess').innerText(),/The kitten in the car drinks/);
    assert.equal(await page.locator('.practice-guess mark').innerText(),ask(await readerModel(page),sentence).word);
    assert.deepEqual(await saved(),afterMail);
    await page.locator('[data-ending]').selectOption({label:'water'});
    await pressButton('[data-train-again]');
    await page.locator('.teach-result').waitFor();
    assert.equal((await saved()).at(-1).slug,'rows');
    assert.equal(await maps.inputValue(),'rows');
    await pressButton('[data-undo-example]');
    await page.locator('[data-undo-example]').waitFor({state:'detached'});
    assert.deepEqual(await saved(),afterMail);
    assert.equal(await maps.inputValue(),'rows');
    await maps.selectOption('neuron');
    await pressButton('[data-twinkle="0-1"]');
    await pressButton('[data-twinkle="1-2"]');
    assert(await page.evaluate(pathClear),'The path for a broken mug stays clear of the other words');
    const test=await page.locator('.practice-guess').innerText();
    assert.match(test,/My mug is snapped and broken[.]/);
    assert.deepEqual(await page.locator('[data-ending] option').allTextContents(),['send a mug','no mug']);
    assert.deepEqual(await saved(),afterMail);
    assert.deepEqual(await page.evaluate(inspect,{exercise:false}),[]);
    assert.deepEqual(errors,[]);
    console.log(`${width} px: new line, correction, transfer, reload, another lesson and both maps`);
  } finally {await page.context().close();}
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
      assert.equal(await cell.locator('.cell-intro h3').textContent(), examples[slug].title, 'Opened the Python cell for ' + slug);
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

// Local reviews share the laptop with the reader. Keep one page active at a
// time there. Independent pages can run together on a CI machine.
async function pages(jobs) {
  if (process.env.CI) return Promise.all(jobs.map(run=>run()));
  for (const run of jobs) await run();
}
const browser = await chromium.launch({ channel: 'chrome' });
try {
  if (!picked.length || shared) await pages([()=>helpAndUndo(browser), ()=>modelAt(browser, 360, 740, 'dark'), ()=>modelAt(browser, 1440, 900, 'light')]);
  if (!picked.length || shared) for (const width of [360,1440]) await correctAt(browser,width);
  if (!picked.length || shared) for (const width of [360,1440]) await sampleAt(browser,width);
  if (!shared) await pages([()=>cellsAt(browser, 360, 760, 'dark'), ()=>cellsAt(browser, 1440, 900, 'light')]);
  for (const [w, h] of shared ? [] : [[360, 760], [1440, 900], [1920, 1080], [768, 1024], [1024, 768]]) {
    const themes = w === 768 || w === 1024 ? ['dark'] : ['light', 'dark'];
    await pages(themes.map(theme => ()=>playAt(browser, w, h, theme)));
  }
} finally { await browser.close(); }
