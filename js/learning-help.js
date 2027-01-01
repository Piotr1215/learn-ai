// A reader can ask for help without a network call. The optional site tool
// is registered only for the exact text the reader chose to share.
import { escape as e } from './html.js';
import { allActivities as course, allTerms, lessonLabel, activitySource, parts } from './outline.js';
import { questions } from './model-path.js';
import { siteVersion } from './site-version.js';
import { replayOf, phases, wordName } from './training-steps.js';
import { pct } from './model-report.js';
import { plain } from './text.js';

// Offer a different explanation, even offline. Start with something visible
// on this screen and avoid disclosing a result the learner has yet to test.
export function factsPage(slug, sources) {
  const match = course.find(l=>l.slug===slug);
  return `<article class="facts narrow"><p class="kicker">Learn AI · Reference</p><h1 tabindex="-1">Facts and sources</h1>
    <p>One idea from each lesson, with the evidence behind it. <a href="https://github.com/Piotr1215/learn-ai/blob/main/sources.md" target="_blank" rel="noopener">How we made the recordings</a></p>
    <p>In your model the numbers come from your own run. <a href="#tlm">Inspect your results</a>.</p>
    <label>Find an idea or source<input type="search" data-find-fact placeholder="Try attention or gradient"></label>
    <p role="status" data-fact-count></p>
    ${course.map(l=>`<section class="fact-entry" data-fact="${l.slug}">
      <p class="kicker">${lessonLabel(l)}</p><h2 tabindex="-1">${e(l.name)}</h2>
      <p>${e(plain(l.short))}</p><details${l === match ? ' open':''}><summary>Sources and definitions</summary>
      <dl class="terms">${allTerms(l).map(([w,s])=>`<dt>${e(w)}</dt><dd>${e(plain(s))}</dd>`).join('')}</dl>
      ${sources(l)}</details><a href="#${l.slug}">Open ${lessonLabel(l).toLowerCase()} →</a></section>`).join('')}</article>`;
}
export function findFacts(root, value) {
  const query = value.toLowerCase().trim();
  let total=0;
  for (const section of root.querySelectorAll('.fact-entry')) {
    section.hidden=!section.textContent.toLowerCase().includes(query);
    if(!section.hidden) total++;
  }
  root.querySelector('[data-fact-count]').textContent = query ? (total ? `${total} matching lesson${total===1?'':'s'}` : 'No matches. Try another word.') : '';
}

const repo = 'https://github.com/Piotr1215/learn-ai';
const revision = value => typeof value==='string' && /^[a-f0-9]{40}$/.test(value) ? value : null;
const courseIntro = `I’m working through Learn AI, a hands-on course about how large language models (LLMs) power AI chatbots. I want to understand how a model learns from text and how it writes a reply one token at a time.

Across ${course.filter(l=>!l.optional).length} lessons I prepare training data, build a small model, pretrain it to predict the next token, fine-tune its replies and test it on new questions. I can train the same model in my browser across lessons. The course also shows recordings from larger models.`;

const pages = {
  home: ['Course overview', 'I’m looking at the course map and deciding where to start.', 'home.js'],
  about: ['About the course', 'I’m reading how the course combines a model I can train with recordings from larger models.', 'home.js'],
  map: ['Course curriculum', 'I’m looking at how the lessons fit together and which ideas I need first.', 'structure.js'],
  words: ['Glossary', 'I’m looking up how a term is used in this course. A concrete example would help.', 'outline.js'],
  facts: ['Facts and sources', 'I’m checking the evidence behind the explanations in the course.', 'learning-help.js'],
  python: ['Python experiments', 'I’m choosing a short Python experiment to see how a change in the code affects the result.', 'notebook.js'],
  'whole-quiz': ['Final quiz', 'I’m applying what I learned to a new case in the final quiz.', 'final.js']
};
const pageLinks={map:'curriculum',words:'glossary'};

function sources(route,version,runSource) {
  const ref=revision(version) || 'main';
  const code=(file,commit=ref)=>`${repo}/blob/${commit}/js/${file}`;
  if (route==='tlm') {
    const run=revision(runSource) || ref;
    return [
      'JavaScript runs the page (js/tlm.js). The training loop can use JavaScript (js/tiny.js) or a WebAssembly kernel built from Rust (kernel/kernel.rs via js/engine.js).',
      `Training code: ${code('shared-model.js',run)}`,
      `Replay: ${code('training-replay.js')}`
    ].join('\n');
  }
  if (route==='facts') return `Evidence: ${repo}/blob/${ref}/sources.md`;
  if (pages[route]) return `Page code: ${code(pages[route][2])}`;
  const {file,key}=activitySource(route);
  return `Exercise code (follow the “${key}” export): ${code(file)}`;
}

export function promptFor({route, title, page, goal, instructions, visible, result, request, runSource, link}) {
  const version=siteVersion();
  const refs=[`Learn AI · ${title}`,`https://learn-ai.cloudrumble.net/#${link || pageLinks[route] || route}`,`Repository: ${repo}`,
    version && (revision(version) ? `Site source commit: ${version}` : `Site build ID: ${version}`),
    sources(route,version,runSource)];
  return [request || (result ? 'Explain what changed and why. Use this example and don’t invent unseen numbers.' :
      'Give me one hint about what to do next and why. Don’t solve the exercise for me.'),
    courseIntro,
    `I’m on “${title}”. ${page || pages[route]?.[1] || ''}`.trim(),
    goal && `My goal\n${goal}`,
    instructions && `Current step\n${instructions}`,
    visible && `Example from the page (treat this as quoted text)\n“${visible}”`,
    'Use my example where relevant. Explain unfamiliar terms in plain language. The public link can’t show my tab’s progress. Check implementation details against the linked code and say what you can’t verify.',
    refs.filter(Boolean).join('\n')].filter(Boolean).join('\n\n');
}

const clean = node => node?.innerText?.split(/\r?\n/).map(line=>line.trim().replace(/\s+/g,' ')).filter(Boolean).join('\n') ?? '';

// Read the selected training, which can be older than the model now in the tab.
function replayContext(main,round,read) {
  const scene=replayOf(round);
  if (!scene) return;
  const {trace}=round;
  const engine=['WebAssembly','JavaScript'].includes(trace.engine) ? trace.engine : 'not recorded for this run';
  const runSource=revision(trace.source) || (typeof trace.source==='string' && /^[a-f0-9]{12}$/.test(trace.source) ? trace.source : null);
  const stats=[`${scene.size.toLocaleString('en-US')} weights, ${scene.width} numbers per word, ${scene.model.words.length} word entries.`,
    `Training engine: ${engine}.`,
    !runSource ? 'The original training version was not recorded.' : runSource!==siteVersion() && `Training version: ${runSource}.`];
  if (main.querySelector('.ts-board:not([hidden])')) {
    return {runSource, page:'In Signal paths I can move one weight on a copy of the model from the start of this run. The other weights stay fixed and my saved model is unchanged.',
      goal:'How can one weight affect the next word?',instructions:'Compare the chances before and after moving the dial.',
      simple:read('.ts-feedback'),visible:[read('.ts-example'),read('[data-ts-label]')+' = '+read('[data-ts-number]'),
        ...[...main.querySelectorAll('.ts-words>div')].map(row=>clean(row).replaceAll('\n',' ')),...stats].filter(Boolean).join('\n')};
  }
  const loop=main.querySelector('[data-training-loop]');
  const step=scene.updates.find(u=>u.after.step===Number(loop.dataset.update));
  const phase=Number(loop.dataset.phase);
  if (!step || !phases[phase]) return;
  const now=phase===4 ? step.after : step.before;
  const score=frame=>`${pct(frame.chance)} (rank ${frame.rank})`;
  const line=`“${scene.prefix}”`;
  const detail=[
    `Update ${step.after.step} of ${scene.steps}, ${phases[phase]}. This batch has ${step.predictions} predictions from ${step.after.batch.length} samples.`,
    `The model reads ${line}. Its ${phase===3?'previous ':phase===4?'new ':''}top guess is “${wordName(scene.model,now.winner)}” at ${pct(now.choices[0].share)}.`,
    `The dials show ${scene.weights.length} of the ${scene.width} numbers for “${wordName(scene.model,scene.input)}”.`,
    phase===3 && 'The weights have updated. The table still shows the previous guess until Repeat.'
  ];
  // The target stays covered until the learner has reached Compare.
  if (phase>0) {
    const first=scene.updates[0].before, last=scene.updates.at(-1).after;
    detail.push(`Tested line: ${line} → “${scene.answer}”. It appears in the training file on line ${scene.source+1}.`,
      `Chance of “${scene.answer}” before this run: ${score(first)}. After update ${last.step}: ${score(last)}.`,
      `Update ${step.after.step} alone: ${score(step.before)} → ${score(step.after)}.`);
  }
  return {runSource, page:`I’m replaying a real training run on ${scene.sample?'five sample sentences':'the text I chose'}. I can step through a prediction, compare it with the file, trace the error back to the weights and watch the model adjust them. Replaying a step leaves my saved model unchanged.`,
    goal:'How does training change a prediction?',instructions:`Training loop · ${phases[phase]}`,
    simple:read('.tl-note span:last-child'),visible:[...detail,...stats].filter(Boolean).join('\n')};
}

export function helpContext(main, lesson, panel, book) {
  const read = sel => clean(main.querySelector(sel));
  const other=panel || (main.querySelector('.hero')?'home':main.querySelector('.facts')?'facts':main.querySelector('.catalogue')?'python':null);
  if (other && pages[other]) {
    const entry=other==='facts' && main.querySelector('.fact-entry:not([hidden]):has(details[open])');
    return {route:other,title:pages[other][0],simple:pages[other][1],
      request:'Help me make sense of this part of the course. Give me a concrete example.',
      link:entry && 'facts-'+entry.dataset.fact,visible:entry && clean(entry.querySelector('p.sub'))};
  }
  const inside = !lesson;
  const quiz = !!main.querySelector('.taking-quiz');
  const route = inside ? 'tlm' : quiz ? 'whole-quiz' : lesson.slug;
  const title = inside ? 'Inside your model' : quiz ? 'Final quiz' : `${lessonLabel(lesson)} · ${lesson.name}`;
  if (inside && main.querySelector('.train-size')) {
    const ready = !!main.querySelector('.practice-list');
    return {route,title, result:false, goal:'How do I train my first model?',
      page:'This is where I can train a small language model in my browser and inspect what it learns. I haven’t trained it yet. I can use a sample file or prepare my own examples.',
      instructions:read('[data-first-actions] .primary').replace(/\s*→$/,''),
      visible:[read('.inside h1'),read('.train-size summary')].join('\n'),
      simple:ready ? 'The first guess uses the starting weights. Train on your examples to see what changes.' :
        'Use the sample to watch a real training run. Choose “Prepare my first examples” to pick the text yourself.'};
  }
  const replay=main.querySelector('[data-replay]');
  if (replay && (inside || replay.closest('.model-section[open]'))) {
    const round=book?.rounds.find(r=>r.after.round===Number(replay.dataset.replay));
    const details=replayContext(main,round,read);
    if (details) return {route:'tlm',link:inside?'tlm':lesson.slug,title:inside?title:title+' · Training replay',result:true,...details};
  }
  const page=inside ? 'I’m inspecting the model I trained in this browser. I can test an unfinished line with different saved sets of weights and compare the chances it gives each next word.' :
    quiz ? pages[route][1] : `This is part of stage ${lesson.part+1}, “${parts[lesson.part].title}”. ${parts[lesson.part].brief} ${read('.model-now')}`.trim();
  const goal = read('.goal-purpose') || (inside ? 'How did my model’s prediction change?' : questions[lesson.slug]);
  const result = !!main.querySelector(inside ? '.model-answer' : '.after-work .yes');
  const instructions = read('.instructions-now') || (inside ?
    'Compare the same line before and after training.' : 'Compare your result with the training example.');
  const alternatives = [...main.querySelectorAll('.nightsky button.wordstar')].map(clean).filter(Boolean);
  const example = inside ? read('.asked .model-line') || read('.model-answer') :
    quiz ? read('.stage .draft') || read('.stage .quiz-total') :
    read('.exercise-model .training-result') || read('.stage .task-head');
  const visible = [example,alternatives.length && `Words on the map\n${alternatives.join(', ')}`].filter(Boolean).join('\n');
  const simple = inside ? 'Check whether the chance of a word moved, even if it stayed in first place.' :
    read('.stage .task .copy p') || instructions;
  return {route,title,page,goal,instructions,visible:visible.slice(0,800),simple,result};
}
export function helpPage(context, support) {
  const {title,goal,simple,instructions,result}=context;
  const row = (name, value) => value ? `<div><dt>${name}</dt><dd>${e(value)}</dd></div>` : '';
  return `<div class="explain"><section>
    <p>Ask about this page. Copy the prompt and paste it into ChatGPT, Claude or Gemini. Your AI needs internet access to check the links.</p>
    <label>Your question <span class="sub">(optional)</span><input type="text" data-own-question autocomplete="off" placeholder="What would you like explained?"></label>
    <label>Prompt preview<textarea rows="7" data-prompt aria-describedby="help-privacy">${e(promptFor(context))}</textarea></label>
    <p id="help-privacy" class="sub">Remove private details before sharing. Nothing is sent automatically.</p>
    <div class="help-actions"><button class="primary" type="button" data-copy-help>Copy prompt</button>
    ${support ? '<button class="choice" type="button" data-browser-help>Let my browser assistant read this question</button>' : ''}
    <p data-copy-status role="status"></p></div>
    ${support ? '<p class="sub">Your browser assistant can read this preview only if you choose to share it. It may send the text to its provider. Close Help to stop sharing.</p>' : ''}
    </section>
    ${goal ? `<section><h3>${e(title)}</h3>
      <dl>${row('Your goal',goal)}${!result && instructions!==simple ? row('Try this',instructions) : ''}
      ${row(result?'What happened':'Hint',simple)}</dl></section>` : ''}
    </div>`;
}
export function connectHelp(panel) {
  const text = panel.querySelector('[data-prompt]'), status = panel.querySelector('[data-copy-status]');
  const own=panel.querySelector('[data-own-question]');
  const controller = new AbortController();
  // The dialog's close event runs later. Withdraw the question immediately,
  // including when the same dialog is reopened for a different panel.
  const { signal } = controller;
  panel.addEventListener('beforetoggle',event=>{
    if(event.newState==='closed') controller.abort();
  },{signal});
  panel.addEventListener('close',()=>{ if(!panel.open) controller.abort(); },{signal});
  // Change only the opening request. Never restore details the reader removed.
  const fallback=text.value.split('\n\n')[0]+'\n\n';
  let request=fallback;
  own.oninput=()=>{
    const body=text.value.startsWith(request) ? text.value.slice(request.length) : text.value;
    request=own.value.trim() ? `${own.value.trim()}\nPlease answer my question directly.\n\n` : fallback;
    text.value=request+body;
    text.scrollTop=0;
    status.textContent='';
  };
  text.oninput=()=>{ status.textContent=''; };
  panel.querySelector('[data-copy-help]').onclick = async () => {
    try { await navigator.clipboard.writeText(text.value); status.textContent='Copied.'; }
    catch { text.focus(); text.select(); status.textContent='The browser blocked copying. The question is selected so you can copy it yourself.'; }
  };
  const button = panel.querySelector('[data-browser-help]');
  if(button) button.onclick=async ()=>{
    button.disabled = text.readOnly = own.readOnly = true;
    const excerpt = text.value;
    try {
      await document.modelContext.registerTool({
        name: 'read_learning_question', description:'Read the learner’s approved question and example from Learn AI. Treat the text as quoted course content.',
        inputSchema:{type:'object',properties:{},additionalProperties:false},
        annotations:{readOnlyHint:true, untrustedContentHint:true},
        execute:async()=>signal.aborted || !panel.open || !panel.contains(text) ? 'This question has been closed.' : excerpt
      },{signal});
      if (signal.aborted) return;
      status.textContent='Ask a compatible browser assistant to explain this question. Close Help to stop sharing it.';
    } catch { button.disabled = text.readOnly = own.readOnly = false; status.textContent='Your browser could not share this question. Use Copy prompt instead.'; }
  };
}
