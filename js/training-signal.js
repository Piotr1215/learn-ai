// A closer look at the same dials. This experiment never enters the training queue.
import { needle } from './training-dial.js';
import { decimal, pct } from './model-report.js';
import { oneWeight, wordName } from './training-steps.js';

export function signalBoard() {
  return `<section class="ts-board" hidden>
    <div class="ts-heading"><h3>What does one weight do?</h3>
      <p>Move one weight on a copy from the start of your run. See which words gain or lose ground. Your saved model stays the same.</p></div>
    <div class="ts-example" aria-live="off"><span data-ts-prompt></span> <mark data-ts-winner></mark></div>
    <div class="ts-fork" aria-hidden="true"></div>
    <div class="ts-input">
      <div class="ts-dial" aria-hidden="true">${needle}</div><label><span data-ts-label></span> <span data-ts-number aria-hidden="true"></span>
        <input type="range" min="-100" max="100" step="1" value="0" data-ts-range>
      </label>
      <div class="ts-ends"><span>Smaller</span><button type="button" data-ts-reset>Reset weight</button><span>Larger</span></div>
    </div>
    <svg viewBox="0 0 640 96" class="ts-paths" aria-hidden="true" preserveAspectRatio="none">
      <path d="M320 0 C320 52 160 40 160 96"/><path d="M320 0 C320 52 480 40 480 96"/>
    </svg>
    <div class="ts-words">${[0,1].map(()=>`<div><strong></strong><div class="ts-bar"><i></i><b></b></div><span></span></div>`).join('')}</div>
    <p class="ts-feedback" aria-live="polite" aria-atomic="true"></p>
    <p class="sub">The two paths show how the chances change. The marks show where they started. Every other weight stays fixed and the model still compares all the words.</p>
    <button class="choice" type="button" data-tl="loop">Back to the training loop</button>
  </section>`;
}

export function mountSignal(root, round, scene, slot) {
  const part=selector=>root.querySelector(selector);
  const control=part('[data-ts-range]'), reset=part('[data-ts-reset]');
  const lab=oneWeight(round,slot), dial=part('.ts-dial');
  const startAngle=scene.updates[0].before.angles[slot];
  dial.style.setProperty('--old',startAngle+'deg');
  const name=w=>wordName(scene.model,w);
  const title=`Weight ${slot+1} of the five · “${name(lab.input)}”`;
  part('[data-ts-label]').textContent=title;
  // Keep the label stable. The changing number is the slider's value.
  control.setAttribute('aria-label',title);
  part('[data-ts-prompt]').textContent=scene.prefix;
  const rows=[...root.querySelectorAll('.ts-words>div')], paths=root.querySelectorAll('.ts-paths path');

  const span=Math.max(2,Math.abs(lab.first)*3);
  // Keep the scale fixed unless an intermediate value would clip the bar.
  let scale=Math.min(1,1.15*Math.max(.01,...lab.initial,...lab.evaluate(lab.first+span).shares,...lab.evaluate(lab.first-span).shares));
  // A screen reader can ask for the new value inside the input event.
  // Only the more expensive prediction needs to wait for the next frame.
  let weight;
  const setWeight=()=>{
    dial.style.setProperty('--now',(startAngle+Number(control.value)*.95)+'deg');
    weight=lab.first+Number(control.value)*span/100;
    const value=decimal(weight);
    part('[data-ts-number]').textContent=value;
    control.setAttribute('aria-valuetext',value);
  };
  const update=()=>{
    const result=lab.evaluate(weight);
    part('[data-ts-winner]').textContent=name(result.word);
    let largest=0;
    if (result.shares.some(p=>p>scale)) scale=Math.min(1,1.15*Math.max(...result.shares));
    const max=scale;
    for(const [i,row] of rows.entries()){
      const current=result.shares[i], old=lab.initial[i], difference=current-old;
      if(Math.abs(difference)>Math.abs(result.shares[largest]-lab.initial[largest])) largest=i;
      row.querySelector('strong').textContent=name(lab.words[i]);
      row.querySelector('span').textContent=`${pct(old)} → ${pct(current)}`;
      row.querySelector('i').style.width=`${Math.min(100,current*100/max)}%`;
      row.querySelector('b').style.left=`${old*100/max}%`;
      const direction=difference===0?'same':difference>0?'up':'down';
      row.dataset.change=paths[i].dataset.change=direction;
      paths[i].style.strokeWidth=String(2+16*Math.sqrt(Math.abs(difference)/max));
    }
    const feedback=part('.ts-feedback');
    if (control.value==='0') feedback.textContent='Try both directions. Does the first choice hold?';
    else {
      const change=result.shares[largest]-lab.initial[largest];
      const message=change===0?'The two chances stayed the same.':
        `“${name(lab.words[largest])}” became ${change>0?'more':'less'} likely.`;
      feedback.textContent=`${message} The model now puts “${name(result.word)}” first (${pct(result.share)}).${lab.words.includes(result.word)?'':' A third word leads.'}`;
    }
  };
  const restore=()=>{
    cancelAnimationFrame(control._nextPaint);
    control._nextPaint=0;
    control.value='0';
    setWeight();
    update();
    control.focus({preventScroll:true});
  };
  control.oninput=()=>{
    setWeight();
    if (!control._nextPaint) control._nextPaint=requestAnimationFrame(()=>{ control._nextPaint=0; if (root.isConnected && !root.hidden) update(); });
  };
  reset.onclick=restore;
  restore();
}
