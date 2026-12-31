// Read the responses at the last position, where the model chooses the
// next word. Keep the order fixed between rows so signals can be compared.
import { escape as e } from './html.js';
import { ask, neuronsOf } from './shared-model.js';
import { promptText } from './word-picker.js';
import { replyCards, write } from './model-report.js';

export function signals(model,answer) {
  const size=neuronsOf(model);
  return size ? Array.from(answer.neurons.slice(-size)) : [];
}

export function lights(row, scale=Math.max(...row)) {
  const active=row.filter(x=>x>0).length;
  return `<span class="live-neurons" aria-hidden="true">${row.map(x=>
    `<i style="--level:${scale ? x/scale : 0}">${x>0?'<b></b>':''}</i>`
  ).join('')}</span><span class="active-count">${active} of ${row.length} active</span>`;
}

// This is the language model. The diagram of two neurons in the exercise
// is a different network that readers can work out by hand.
export function compareSignals(model,tokens,path,recipe) {
  if (!neuronsOf(model) || !path) return '';
  const other=path.controls[0].find(c=>!c.selected);
  if (!other) return '';
  const cards=replyCards(recipe);
  const versions=[tokens,other.tokens].map(line=>{
    const a=ask(model,line);
    return {text:promptText(model,line),row:signals(model,a),reply:write(model,a,cards)};
  });
  const scale=Math.max(...versions.flatMap(v=>v.row));
  const [a,b]=versions;
  const flips=a.row.filter((n,i)=>(n>0)!==(b.row[i]>0)).length;
  const same=a.reply===b.reply;
  const finding=flips ? `${flips} ${flips===1?'neuron switched':'neurons switched'} on or off.` : 'The same neurons stayed active.';
  return `<section class="neuron-test"><h3>What changed with “not”?</h3>
    <p class="sub">Each bar is one neuron in your model. Taller bars mean a stronger signal. The same neuron sits in the same place in both rows.</p>
    ${versions.map(v=>`<div class="signal-line"><p>${e(v.text)} <strong>${e(v.reply)}</strong></p>${lights(v.row,scale)}</div>`).join('')}
    <p>${finding} ${same?'The model still gave both messages the same reply.':'The model gave the two messages different replies.'}</p>
  </section>`;
}
