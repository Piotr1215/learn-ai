// Plot only the points the learner has measured. The centre is the original weight.
const ways = ['lower','higher'];
const step = (a,b) => a===b?'Same loss':a<b?'Less loss':'More loss';
export function chart(x,seen,now,after) {
  const values = [now,...seen.map(i=>x[i]),...(after?[after]:[])];
  const span = Math.max(0.05,...values.map(v=>Math.abs(v.weight-x.weight)));
  const high = Math.max(1e-14,...values.map(v=>Math.abs(v.loss-now.loss)).filter(Number.isFinite));
  const xx = v => 245+164*(v.weight-x.weight)/span;
  const yy = v => v.loss===now.loss ? 107 : !Number.isFinite(v.loss) ? 40 : !Number.isFinite(now.loss) ? 174 : 107-67*(v.loss-now.loss)/high;
  const tests = ways.filter(i=>seen.includes(i)).map(i=>x[i]);
  const points = [now,...tests].sort((a,b)=>a.weight-b.weight).map(v=>`${xx(v)},${yy(v)}`).join(' ');
  const axes = ways.map((id,i)=>`<div><b>${i?'Larger':'Smaller'} weight</b><span>${seen.includes(id)?step(x[id].loss,now.loss):'Untested'}</span></div>`);
  const marker = v=>`<circle cx="${xx(v)}" cy="${yy(v)}" r="9" stroke-width="4" stroke="var(--act)" fill="var(--card)"/>`;
  const shift = after ? `<g class="kept-weight"><path d="M245 107L${xx(after)} ${yy(after)}" stroke="var(--good)" stroke-width="7"/><path transform="translate(${xx(after)} ${yy(after)})" d="M0 -15L15 0 0 15 -15 0Z" fill="var(--gold)" stroke="var(--ink)" stroke-width="3"/></g>` : '';
  return `<figure class="change-line">
    <figcaption>Higher on the chart means more loss.</figcaption>
    <svg viewBox="0 0 490 207" aria-hidden="true">
      <path d="M24 13V187H466 M16 23L24 13 32 23 M456 179L466 187 456 195" stroke="var(--edge)" stroke-width="3" fill="none"/>
      <path d="M24 107H466 M245 27V187" stroke="var(--edge)" stroke-width="2" stroke-dasharray="6 7"/>
      <polyline points="${points}" stroke="var(--act)" stroke-width="4" fill="none"/>
      ${tests.map(marker).join('')}${shift}${marker(now)}
    </svg>
    <div>${axes[0]}<div><b>Original weight</b><span>Start</span></div>${axes[1]}</div>
    ${after?'<figcaption><span class="new-value" aria-hidden="true">◆</span> The new weight after training</figcaption>':''}
  </figure>`;
}
