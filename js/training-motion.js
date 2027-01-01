// Real predictions are available at update boundaries. Between them only
// the playhead, the route through the diagram and the dials move.
export const duration = [3400, 4400, 5200, 4300];
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => x*x*(3-2*x);

export function motion(root) {
  const part=s=>root.querySelector(s);
  const rail=part('.tl-rail'), range=rail.querySelector('input');
  const work=part('.tl-work'), path=part('.tl-pulse'), dials=[...root.querySelectorAll('.tl-dial')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let segment, lastWidth;

  // The paths stand for rows entering the model. Their width marks the row
  // we're following, never an attention score. Wrapped text uses even spacing.
  const joins=part('.tl-joins'), words=[...root.querySelectorAll('.tl-word')];
  const group=[...joins.querySelectorAll('g')];
  function connect() {
    const box=joins.getBoundingClientRect();
    if (!box.width) return;
    const positions=words.map(word=>word.getBoundingClientRect());
    const single=positions.every(p=>Math.abs(p.y-positions[0].y)<2);
    const x=box.width/2+1.5, y=box.height*.60;
    positions.forEach((p,i)=>{
      const start=single?p.x-box.x+p.width/2:box.width*(i+.5)/words.length;
      const d=`M${start} 4 C${start} ${y*.72} ${x} ${y*.36} ${x} ${y}`;
      for (const path of group[i].children) path.setAttribute('d',d);
    });
    const joint=joins.querySelector('circle');
    joint.setAttribute('cx',x);
    joint.setAttribute('cy',y);
    segment=undefined;
  }
  const sizing=new ResizeObserver(connect);
  sizing.observe(joins);
  sizing.observe(part('.tl-paper strong'));
  connect();

  // Measure only at the start of a stage, or when the layout changes.
  function route(stage, hit) {
    const box=work.getBoundingClientRect();
    const rect=selector=>{
      const {x,y,width,height}=part(selector).getBoundingClientRect();
      return {x:x-box.x,y:y-box.y,w:width,h:height};
    };
    const from=rect('.tl-down'), model=rect('.tl-model'), guess=rect('.tl-guess');
    const x=from.x+from.w/2, y=model.y+model.h/2;
    const predict=`M${x} ${from.y+3} V${model.y-8} M${model.x+model.w} ${y} H${guess.x-5}`;
    if (stage===0 || stage===3) return predict;
    const grade=rect('.tl-grade'), gx=grade.x+grade.w/2, gy=grade.h/2;
    if (stage===1) return `M${gx} 3 V${gy} M${gx} ${guess.y} V${gy}`;
    const right=box.width*1.04-1.5, back=rect('.tl-back');
    const u=parseFloat(getComputedStyle(part('.tl-back')).fontSize);
    const low=back.y+back.h-1.25*u+1.5, r=Math.min(u*1.2,low-back.y-u*.5);
    const start=hit?`M${gx} ${gy} H${right-r} Q${right} ${gy} ${right} ${gy+r} V${low-r} Q${right} ${low} ${right-r} ${low}`:`M${box.width*.68} ${low}`;
    return start+` H${x+r} Q${x} ${low} ${x} ${low-r} V${back.y+u*.58}`;
  }

  function paint(update, stage, fraction, moving) {
    const still=reduced.matches || !moving || stage===4;
    const position=stage+(still?0:fraction);
    range.value=String(position);
    rail.style.setProperty('--pos',position*25+'%');
    const again=stage===3 && !still && fraction>=.68;
    root.classList.toggle('tl-testing',again);
    const merging=(stage===0 || again) && !still;
    const progress=again?(fraction-.68)/.32:fraction;
    if (merging) {
      const focus=clamp(progress/.36);
      const others=clamp((progress-.18)/.35);
      joins.style.setProperty('--focus-row',String(.26-1.26*focus));
      joins.style.setProperty('--context-row',String(.26-1.26*others));
      root.style.setProperty('--signal',String(Math.sin(Math.PI*clamp((progress-.12)/.5))));
    } else {
      joins.style.removeProperty('--focus-row');
      joins.style.removeProperty('--context-row');
      root.style.removeProperty('--signal');
    }
    if (stage===3) {
      const t=still?1:ease(clamp(fraction/.64));
      dials.forEach((dial,i)=>{
        const a=update.before.angles[i], b=update.after.angles[i];
        dial.style.setProperty('--now',(a+(b-a)*t)+'deg');
      });
    }
    const show=!still && (stage!==3 || again);
    path.style.visibility=show?'visible':'hidden';
    if (!show) { segment=undefined; return; }
    if (segment!==stage || lastWidth!==work.clientWidth) {
      path.setAttribute('d',route(stage,update.hits>0));
      segment=stage;
      lastWidth=work.clientWidth;
    }
    const t=merging?clamp((progress-.5)*2):progress;
    path.style.strokeDashoffset=String(.17-1.17*t);
  }
  return { paint, reduced, disconnect:()=>sizing.disconnect() };
}
