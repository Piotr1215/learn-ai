// Read-only player for the learner’s own file. No training or persistence calls.
// Step selection changes which observations we show, never the active model.
import { escape as e } from './html.js';
import { pct } from './model-report.js';
import { display } from './model-path.js';
import { capital, many, phases, replayOf, wordName } from './training-steps.js';
import { motion, duration } from './training-motion.js';
import { needle } from './training-dial.js';
import { story, readout } from './training-words.js';
import { mountSignal, signalBoard } from './training-signal.js';

const fileIcon=`<svg viewBox="0 0 51 59" width="48" height="56" aria-hidden="true">
  <g stroke="#122d35" stroke-width="1.6" stroke-linejoin="round">
    <rect x="4" y="9" width="35" height="47" rx="3" transform="rotate(-6 20 30)" fill="#86b2b0"/>
    <rect x="8" y="5" width="35" height="48" rx="3" transform="rotate(-3 27 35)" fill="#c6d9cd"/>
    <path d="M15 1h21l12 12v33q0 3-3 3H15q-3 0-3-3V4q0-3 3-3z" fill="#fff6df"/>
    <path d="M36 1v12h12" fill="#c6d9cd"/><path d="M17 33h26" stroke="#ffbe48" stroke-width="6"/>
    <path d="M18 10h12M18 16h14M18 22h24M18 28h20M18 33h24M18 39h20" stroke-linecap="round"/>
  </g></svg>`;
function dials(scene) {
  return scene.weights.map((_,i)=>`<button type="button" class="tl-dial" data-tl="signal" data-slot="${i}"
    aria-label="Try weight ${i+1} on a copy">${needle}</button>`).join('');
}
function steps(scene) {
  return scene.updates.map(({after,skipped},i)=>`${skipped?'<span aria-hidden="true">…</span>':''}<button type="button" data-tl="update" data-index="${i}" aria-label="Show update ${after.step}" aria-pressed="${i===0}">${after.step}</button>`).join('');
}

// The file, prompt and five dials stay in place when the reader moves time.
export function trainingReplay(round) {
  const scene=replayOf(round);
  if (!scene) return '';
  const { source,lines,model,steps:total,input }=scene;
  const prefix=scene.prompt.map((word,i)=>{
    const text=display(model,word), label=e(i?text:capital(text));
    return (i && !/^[.,?!:]/.test(text)?' ':'')+`<span class="tl-word${word===input?' tl-token':''}">${label}</span>`;
  }).join('');
  const joins=scene.prompt.map(word=>`<g class="${word===input?'tl-focus-row':'tl-context-row'}"><path/><path pathLength="1"/></g>`).join('');
  return `<section class="training-loop comparison" data-training-loop aria-label="Your training replay">
    <div class="tl-heading">
      <p>Your browser trained on ${scene.sample?'five sample sentences':'the text you kept'}. One run made ${total} updates. The dials replay the weights at each recorded step. Your saved model keeps its latest weights.</p>
    </div>
    <div class="tl-tabs">
      <button type="button" data-tl="loop" aria-pressed="true">Training loop</button>
      <button type="button" data-tl="signal" aria-pressed="false">Signal paths</button>
    </div>
    <div class="tl-frame">
      <div class="tl-player">
        <div class="tl-tools">
          <div class="tl-picker" role="group" aria-label="Choose a recorded update"><span>Update</span>${steps(scene)}</div>
          <span class="tl-skip"></span>
          <button type="button" data-tl="batch" aria-haspopup="dialog"></button>
        </div>
        <div class="tl-stage">
          <div class="tl-drawing">
            <div class="tl-source">
              <button type="button" data-tl="file" aria-haspopup="dialog">${fileIcon}<span>Training file<small>See ${many(lines.length,'line')}</small></span></button>
              <span class="tl-line">Line ${source+1}<i></i></span>
            </div>
            <div class="tl-paper">
              <div><small>What the model reads</small><strong>${prefix}</strong></div>
              <div><small>Next word in the file</small><strong data-tl-target></strong></div>
            </div>
            <div class="tl-tip"><strong></strong><span></span></div>
            <div class="tl-work">
              <div class="tl-flow">
                <svg class="tl-joins" aria-hidden="true">${joins}<circle r="4.5"/></svg>
                <span class="tl-join-text">Each word has a row of numbers.</span>
                <i class="tl-down"></i><div class="tl-grade"><span><strong>Chance of<span> the word in the file</span></strong><small></small></span><i></i></div>
              </div>
              <div class="tl-blocks">
                <div class="tl-model"><button type="button" data-tl="weights" aria-haspopup="dialog">Model weights</button><small class="tl-which">${scene.weights.length} of ${scene.width} for “${e(wordName(model,input))}”</small><div class="tl-faces">${dials(scene)}</div></div>
                <div class="tl-guess"><span>Model’s guess</span><strong></strong></div>
              </div>
              <div class="tl-back"><span></span></div>
              <svg class="tl-route" aria-hidden="true"><path class="tl-pulse" pathLength="1"/></svg>
            </div>
          </div>
          <div class="tl-ranks">
            <div class="tl-rank-head"><span>Next word</span><span>Chance</span></div>
            <ol class="tl-ranking" aria-label="Most likely next words"></ol>
            <button type="button" data-tl="choices" aria-haspopup="dialog">See all ${many(model.words.length,'choice')}</button>
          </div>
        </div>
        <div class="tl-track">
          <div class="tl-phases">${phases.map((name,i)=>`<button type="button" data-tl="phase" data-index="${i}">${name}</button>`).join('')}</div>
          <div class="tl-rail"><input type="range" min="0" max="4" step="0.001" value="0" aria-label="Step through the training loop"></div>
        </div>
        <div class="tl-lesson">
          <div class="tl-note" role="status" aria-atomic="true"><span class="sr"></span><strong></strong><span></span></div>
          <div class="tl-controls">
            <button type="button" data-tl="restart">Restart</button>
            <button type="button" data-tl="play" class="primary">Play update</button>
          </div>
        </div>
      </div>
      ${signalBoard()}
    </div>
    <div class="tl-foot">
      <button type="button" data-tl="weights" aria-haspopup="dialog">Where did the weights come from?</button>
      <button type="button" data-tl="signal">What if I change just one weight? →</button>
    </div>
    <dialog aria-label="Training details">
      <div class="panelTitle"><h3></h3><button type="button" data-tl="close" autofocus>Close</button></div>
      <div class="panelBody"></div>
    </dialog>
  </section>`;
}

// Re-use the same rows so a word can be followed when its place in the list changes.
// The last visible row follows the answer even when it falls below the short list.
function ranking(list, scene, frame, reveal) {
  const {model,target}=scene, entries=frame.choices.slice(0,9);
  if (reveal && frame.rank>9) entries[8]=frame.choices[frame.rank-1];
  const old=new Map([...list.children].map(node=>[node.dataset.word,node]));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rows=entries.map((entry,i)=>{
    const word=entry.word, right=reveal && word===target;
    const row=old.get(word) ?? document.createElement('li');
    const previous=old.has(word) && !reduced ? row.getBoundingClientRect().top : null;
    row.dataset.word=word;
    row.className=right?'tl-target':'';
    row.toggleAttribute('data-gap',right && frame.rank>i+1);
    row.innerHTML=`<span>${right ? frame.rank : i+1}</span> <b>${e(wordName(model,word))}</b> <span>${pct(entry.share)}</span>`;
    return {row,previous};
  });
  list.replaceChildren(...rows.map(r=>r.row));
  for (const {row,previous} of rows) {
    if (previous===null || !row.offsetHeight) continue;
    const distance=previous-row.getBoundingClientRect().top;
    if (distance && Math.abs(distance)<list.offsetHeight*1.1) row.animate?.([{transform:`translateY(${distance}px)`},{transform:'translateY(0)'}],{duration:480,easing:'ease-out'});
  }
}

function picture(root,scene,update,phase) {
  const part=s=>root.querySelector(s), {before,after,hits}=update;
  const checked=phase>0, moved=phase>=3, now=phase===4 ? after : before;
  const text=story(scene,update,phase);
  root.dataset.phase=String(phase);
  root.dataset.right=String(now.right);
  root.dataset.hit=String(hits>0);
  part('[data-tl-target]').textContent=checked ? scene.answer : '?';
  part('.tl-guess strong').textContent=wordName(scene.model,now.winner);
  part('.tl-guess span').textContent=phase===3?'Previous guess':phase===4?'New guess':'Model’s guess';
  part('.tl-grade small').textContent=checked ? `“${scene.answer}” · ${pct(now.chance)}` : '';
  part('.tl-grade i').textContent=checked ? (now.right?'=':'≠') : '';
  part('.tl-back span').textContent=phase===0 ? (scene.prompt.length>1?'Other weights combine the rows.':'The model scores each ending.') :
    phase===1 ? `Many weights help score “${scene.answer}”.` :
    phase===2 ? (hits?'Errors from this batch':'Errors from other predictions') :
    phase===4 ? text.rank : phase===3 ? 'One update for the whole batch' : '';
  part('.tl-tip strong').textContent=text.label;
  part('.tl-tip span').textContent=text.hint;
  part('[data-tl="weights"]').textContent=moved?'Updated weights':'Model weights';
  root.querySelectorAll('.tl-dial').forEach((dial,i)=>{
    dial.style.setProperty('--old',before.angles[i]+'deg');
    dial.style.setProperty('--now',(moved ? after : before).angles[i]+'deg');
    dial.dataset.turn=phase===2 ? String(update.directions[i]) : '0';
    dial.dataset.moved=String(!!update.moves[i]);
  });
  ranking(part('.tl-ranking'),scene,now,checked);
  part('.tl-note .sr').textContent=`Update ${after.step}. ${phases[phase]}. ${scene.prefix}. The model picked “${wordName(scene.model,now.winner)}”. ${checked?`The file says “${scene.answer}”. `:''}${text.hint} ${text.rank ?? ''} `;
  part('.tl-note strong').textContent=text.heading;
  part('.tl-note span:last-child').textContent=text.body;
}

export function mountTraining(container,round) {
  const root=container.querySelector('[data-training-loop]');
  if (!root || root.dataset.mounted) return;
  const scene=replayOf(round);
  if (!scene) return;
  root.dataset.mounted='true';
  const part=selector=>root.querySelector(selector);
  const player=part('.tl-player'), play=part('[data-tl="play"]'), signal=part('.ts-board');
  const dialog=part('dialog'), range=part('input[type=range]');
  const {paint,reduced,disconnect}=motion(root);
  let index=0, phase=0, fraction=0, playing=false, frame, last, skipped='';
  let manual=false;
  const at=()=>scene.updates[index];
  const next=()=>scene.updates[index+1];
  function label() {
    play.textContent=playing ? 'Pause' : phase===4 ?
      next() ? `Play update ${next().after.step}` : 'Replay last update' :
      phase===0 && fraction===0 ? 'Play update' : manual ? 'Play from here' : 'Resume';
  }
  function stop() {
    playing=false;
    cancelAnimationFrame(frame);
    last=undefined;
    label();
  }
  function show() {
    const update=at();
    picture(root,scene,update,phase);
    root.dataset.update=String(update.after.step);
    part('[data-tl="batch"]').textContent=`${many(update.predictions,'prediction')} in this batch`;
    part('.tl-skip').textContent=skipped || `Update ${update.after.step} of ${scene.steps}`;
    for (const button of root.querySelectorAll('[data-tl="update"]')) button.setAttribute('aria-pressed',String(Number(button.dataset.index)===index));
    for (const button of root.querySelectorAll('[data-tl="phase"]')) {
      const n=Number(button.dataset.index);
      button.setAttribute('aria-current',n===phase?'step':'false');
      button.classList.toggle('tl-past',n<phase);
    }
    range.setAttribute('aria-valuetext',`${phases[phase]}, ${phase+1} of 5`);
    paint(update,phase,fraction,!manual);
    label();
  }
  function select(n) {
    const from=at().after.step;
    index=n;
    const to=at().after.step;
    skipped=to>from+1 ? (to===from+2 ? `Skipped update ${from+1}.` : `Skipped updates ${from+1} to ${to-1}.`) : '';
    phase=0;
    fraction=0;
    manual=false;
  }
  function tick(now) {
    if (!playing) return;
    if (!root.isConnected || root.closest('details:not([open])') || document.hidden) { stop(); return; }
    // A background tab never races through a step that the reader missed.
    if (last===undefined) last=now;
    const elapsed=now-last;
    if (elapsed>=1000/36) {
      last=now;
      fraction+=Math.min(100,elapsed)/duration[phase];
      if (fraction>=1) {
        phase++;
        fraction=0;
        manual=false;
        if (phase===4) stop();
        show();
      } else if (!reduced.matches && !(phase===3 && manual)) {
        paint(at(),phase,fraction,true);
      }
    }
    if (playing) frame=requestAnimationFrame(tick);
  }
  function advance() {
    playing=true;
    if (phase===3 && manual) fraction=.65;
    manual=false;
    label();
    // A phone can be scrolled all the way down to Play. Bring the covered
    // word into view once, before the clock starts. Never chase scrolling.
    const paper=part('.tl-paper').getBoundingClientRect();
    // On a short screen the header scrolls out of view with the page.
    const top=Math.max(0,document.querySelector('header')?.getBoundingClientRect().bottom ?? 0)+8;
    if (paper.top<top || part('.tl-faces').getBoundingClientRect().bottom>innerHeight) {
      window.scrollBy({top:paper.top-top,behavior:'instant'});
    }
    frame=requestAnimationFrame(tick);
  }
  function tab(name) {
    player.hidden=name!=='loop';
    signal.hidden=!player.hidden;
    part('.tl-foot').hidden=player.hidden;
    for (const item of root.querySelectorAll('.tl-tabs button')) item.setAttribute('aria-pressed',String(item.dataset.tl===name));
  }
  function open(kind) {
    const [title,contents]=readout(kind,scene,at(),phase);
    dialog.querySelector('h3').textContent=title;
    dialog.querySelector('.panelBody').innerHTML=contents;
    dialog.showModal();
    dialog.querySelector('.panelBody').scrollTop=0;
  }
  function seek(value,snap) {
    stop();
    const previous=phase;
    phase=snap || reduced.matches ? Math.round(value) : Math.floor(value);
    fraction=snap || reduced.matches ? 0 : value-phase;
    manual=snap;
    label();
    if (phase!==previous || snap || reduced.matches) show();
    else paint(at(),phase,fraction,true);
  }
  range.addEventListener('input',()=>seek(Number(range.value),false));
  range.addEventListener('change',()=>seek(Number(range.value),true));
  range.addEventListener('keydown',event=>{
    const jump={ArrowLeft:phase-1,ArrowDown:phase-1,ArrowRight:phase+1,ArrowUp:phase+1,Home:0,End:4}[event.key];
    if (jump==null) return;
    event.preventDefault();
    seek(Math.min(4,Math.max(0,jump)),true);
  });
  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-tl]');
    if (!button) return;
    const {tl,slot}=button.dataset, selected=Number(button.dataset.index);
    const wasPlaying=playing;
    stop();
    switch (tl) {
      case 'signal':
        tab('signal');
        mountSignal(signal,round,scene,Number(slot ?? 0));
        if (button.closest('.tl-foot,.tl-faces')) root.scrollIntoView({block:'start'});
        return;
      case 'loop':
        tab('loop');
        part('.tl-tabs [data-tl="loop"]').focus({preventScroll:true});
        return;
      case 'phase': seek(selected,true); return;
      case 'update': select(selected); break;
      case 'restart': select(0); break;
      case 'play':
        if (wasPlaying) return;
        if (phase===4) { select(next()?index+1:index); show(); }
        advance();
        return;
      case 'close': dialog.close(); return;
      default: open(tl); return;
    }
    show();
  });
  const bar=root.closest('details');
  const closed=()=>{ if (!bar.open) stop(); };
  bar?.addEventListener('toggle',closed);
  show();
  return ()=>{ stop(); disconnect(); bar?.removeEventListener('toggle',closed); };
}
