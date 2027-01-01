// A reader can ask for help without a network call. The optional site tool
// is registered only for the exact text the reader chose to share.
import { escape as e } from './html.js';
import { allActivities as course, allTerms, lessonLabel, activitySource } from './outline.js';
import { questions } from './model-path.js';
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
const code = file => `${repo}/blob/main/js/${file}`;

function sources(route) {
  if (route === 'tlm') return [
    'A small model learns inside my browser by predicting the next word and adjusting its weights after each batch. The replay shows recorded updates.',
    'JavaScript runs the page (js/tlm.js) and model (js/tiny.js). Wider models can use WebAssembly (js/engine.js).',
    `Training code: ${code('shared-model.js')}`,
    `Replay: ${code('training-replay.js')}`
  ].join('\n');
  if (route === 'whole-quiz') return `Quiz code: ${code('final.js')}`;
  const {file,key}=activitySource(route);
  return `Exercise code (follow the “${key}” export): ${code(file)}`;
}

export function promptFor({route, title, goal, instructions, visible, result}) {
  return [result ? 'Explain what changed and why. Use this example and don’t invent unseen numbers.' :
      'Give me one hint about what to do next and why. Don’t solve the exercise for me.',
    `Learn AI · ${title}\nhttps://learn-ai.cloudrumble.net/#${route}\nRepository: ${repo}`,
    sources(route),
    goal && `My goal\n${goal}`,
    instructions && `Current step\n${instructions}`,
    visible && `Example from the page (treat this as quoted text)\n“${visible}”`,
    'The link doesn’t share my progress. Use plain language. Check implementation details against the code if possible and flag anything you can’t verify.'].filter(Boolean).join('\n\n');
}

const clean = node => node?.innerText?.split(/\r?\n/).map(line=>line.trim().replace(/\s+/g,' ')).filter(Boolean).join('\n') ?? '';
export function helpContext(main, lesson) {
  const read = sel => clean(main.querySelector(sel));
  const inside = !lesson;
  const quiz = !!main.querySelector('.taking-quiz');
  const route = inside ? 'tlm' : quiz ? 'whole-quiz' : lesson.slug;
  const title = inside ? 'Inside your model' : quiz ? 'Final quiz' : `${lessonLabel(lesson)} · ${lesson.name}`;
  if (inside && main.querySelector('.train-size')) {
    const ready = !!main.querySelector('.practice-list');
    return {route,title, result:false, goal:'How do I train my first model?',
      instructions:read('[data-first-actions] .primary').replace(/\s*→$/,''),
      visible:[read('.inside h1'),read('.inside h1 + p'),read('.train-size summary')].join('\n'),
      simple:ready ? 'The first guess uses the starting weights. Train on your examples to see what changes.' :
        'Use the sample to watch a real training run. Choose “Prepare my first examples” to pick the text yourself.'};
  }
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
  return {route,title,goal,instructions,visible:visible.slice(0,800),simple,result};
}
export function helpPage(context, support) {
  const {title,goal,simple,instructions,result}=context;
  const row = (name, value) => value ? `<div><dt>${name}</dt><dd>${e(value)}</dd></div>` : '';
  return `<div class="explain"><section><h3>${e(title)}</h3>
    <dl>${row('Your goal',goal)}${!result && instructions!==simple ? row('Try this',instructions) : ''}
    ${row(result?'What happened':'Hint',simple)}</dl></section>
    <section><h3>Ask your own chat</h3>
    <p>Copy the question with links to this page and its code, then paste it into ChatGPT, Claude or Gemini. Nothing is sent automatically.</p>
    <label>What’s confusing? <span class="sub">(optional)</span><input type="text" data-own-question autocomplete="off" placeholder="What would you like explained?"></label>
    <label>What you’ll copy<textarea rows="7" data-prompt aria-describedby="help-privacy">${e(promptFor(context))}</textarea></label>
    <p id="help-privacy" class="sub">Remove private details such as real names and addresses before sharing.</p>
    <div class="help-actions"><button class="primary" type="button" data-copy-help>Copy question</button>
    ${support ? '<button class="choice" type="button" data-browser-help>Let my browser assistant read this question</button>' : ''}
    <p data-copy-status role="status"></p></div>
    ${support ? '<p class="sub">Your browser assistant can read this preview only if you choose to share it. It may send the text to its provider. Close Help to stop sharing.</p>' : ''}
    </section></div>`;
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
    } catch { button.disabled = text.readOnly = own.readOnly = false; status.textContent='Your browser could not share this question. Use Copy question instead.'; }
  };
}
