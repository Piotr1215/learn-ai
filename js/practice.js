// The stars are sentence choices. The word at the end and the bars under
// it come from a fresh forward pass. No answer key lives in the drawing.
import { escape as e } from './html.js';
import { ask, encode, unknown, widthOf, sizes } from './shared-model.js';
import { count } from './tiny.js';
import { promptText, choices } from './word-picker.js';
import { asLine, display } from './model-path.js';
import { compareSignals } from './signals.js';
import { compareGap, complete, equal } from './personal.js';
import { pct, sample, resultLine, replyCards, write, changedWeights } from './model-report.js';

const pretty = n=>n.toLocaleString('en-US');
const text = (model,words)=>asLine(model,words);
const paths = {
  rows: {titles:['Animal','Place'], left:['The cat','The kitten'], right:['','in the car','on the bus'], tail:'drinks'},
  model: {titles:['When','Who'], left:['On a cold morning','On a warm morning','On a cold evening'], right:['I drink','the cat drinks','the kitten drinks']},
  neuron: {titles:['Message','Condition'], left:['My mug arrived','My mug is'], right:['broken.','whole.','snapped and broken.']},
  layer: {titles:['Message','Condition'], left:['My mug is','My mug is not'], right:['broken.','whole.']},
};

export function pathsFor(slug,model,tokens) {
  const scheme=Object.hasOwn(paths,slug) && paths[slug];
  if(!scheme) return null;
  const {left,right,tail='',titles}=scheme;
  const valid=part=>!unknown(model,part).length;
  const groups=[left.filter(valid),right.filter(valid)];
  const build=(first,second)=>encode([first,second,tail].join(' '));
  for (const first of groups[0]) for (const second of groups[1]) {
    const current=build(first,second);
    if (tokens && !equal(current,tokens)) continue;
    const controls=groups.map((options,i)=>options.map(part=>({
      label:part || 'No place',
      selected:part === (i?second:first),
      tokens:i ? build(first,part) : build(part,second),
    })));
    return {controls,titles,tail,tokens:current};
  }
  return null;
}

function constellation({controls,titles,tail},answer) {
  const y=group=>(group.findIndex(x=>x.selected)+.5)*100/group.length;
  const [a,b]=controls.map(y);
  const fields=controls.map((group,i)=>`<div class="star-list" role="group" aria-label="${titles[i]}">${
    group.map(({label,selected},j)=>`<button type="button" class="test-star" aria-pressed="${selected}" data-twinkle="${i}-${j}">${e(label)}</button>`).join('')
  }</div>`).join('');
  return `<p class="star-instruction">Pick a star to change the sentence. Your model answers straight away.</p>
    <div class="sentence-sky"><div class="star-titles"><b>${titles[0]}</b><b>${titles[1]}</b><b>${tail?'Drinks …':'Model’s reply'}</b></div>
      <div class="star-network">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M17 ${a} L50 ${b} L83 50" vector-effect="non-scaling-stroke"/></svg>
        ${fields}<strong>${e(answer)}</strong>
      </div>
    </div>`;
}

const endings = recipe => recipe.cards.map(c=>c.from == null ? c.slice(-1) : c.words.slice(c.from));
export function targets(rounds,mapped=false) {
  const last=rounds.at(-1), model=last.after;
  const result=[];
  const add=words=>{
    if(words.length && words.length<=20 && !unknown(model,words).length && !result.some(r=>equal(r,words))) result.push(words);
  };
  if (last.recipe.personal) add(endings(last.recipe)[0]);
  if(last.slug==='rows' || last.slug==='model') {
    if(last.slug==='model') {
      const drinks=model.learned.find(r=>r.id==='drinks');
      for(const row of drinks?.cards.slice(0,2)??[]) add(row.slice(-1));
    }
    for (const word of ['milk','water','tea']) add([word]);
  }
  if(last.slug==='neuron' || last.slug==='layer') {
    for(const answer of ['send a mug','no mug']) add(encode(answer));
  }
  if (mapped && result.length>1) return result;
  const relevant=rounds.filter(r=>r.slug===last.slug).reverse();
  for(const r of relevant) for(const words of endings(r.recipe)) add(words);
  for(const {id} of choices(model)) add([model.words[id]]);
  return result;
}

const prefixOf=(c,tokens)=>{
  const words=c.words ?? c;
  return words.length>tokens.length && (!c.from || tokens.length>=c.from) &&
    equal(words.slice(0,tokens.length),tokens);
};
function source(rounds,tokens,mapped) {
  const {after:model}=rounds.at(-1);
  const known=rounds.flatMap(r=>r.recipe.cards);
  if (known.some(c=>prefixOf(c,tokens))) return 'It practised this beginning. Change a word to test a new line.';
  const closest=known.map(c=>{
    const words=c.words ?? c;
    const score=tokens.reduce((s,w,i)=>s+Number(words[i]===w)+Number(words.includes(w)),0);
    return {score,words};
  }).sort((a,b)=>b.score-a.score)[0];
  const example=closest?.score && closest.words.length<=13 ? ` It practised “${promptText(model,closest.words)}”.` : '';
  return mapped?`This line is new.${example}`:`It knows the words, but it never practised this combination.${example}`;
}
export function practiceKind(rounds) {
  return rounds.findLast(r=>!r.recipe.personal)?.recipe ?? rounds.at(-1)?.recipe;
}

// A second prediction checks whether the effect reached a related line.
// For the kitten, keep the animal and change just its location. Prefer a
// new phrase to one that has already appeared in an example.
function neighbour(rounds,tokens,path) {
  const {slug,after}=rounds.at(-1), candidates=[];
  if (slug==='neuron') candidates.push(encode('My mug is cracked and broken.'));
  if (path) {
    for(const group of [path.controls[1],path.controls[0]]) {
      for(const row of group) if(!row.selected) candidates.push(row.tokens);
    }
  }
  const known=rounds.flatMap(r=>r.recipe.cards);
  const choices=candidates.filter(t=>!equal(t,tokens) && !unknown(after,t).length);
  const fresh=choices.find(t=>!known.some(card=>prefixOf(card,t)));
  return {other:fresh ?? choices[0],fresh:!!fresh};
}

function secondLine(rounds,tokens,path) {
  const {other,fresh}=neighbour(rounds,tokens,path);
  if (!other) return '';
  const {before,after}=rounds.at(-1);
  const examples=replyCards(practiceKind(rounds));
  const then=write(before,ask(before,other),examples);
  const now=write(after,ask(after,other),examples);
  return `<div class="transfer-test"><p class="measure-caption">${fresh?'A line it never practised':'Another line it practised'}</p>
    ${sample(promptText(after,other),now)}
    <p class="sub">${then===now?'The top answer stayed the same.':`Before this example it wrote “${e(then)}”.`} Testing this line leaves the weights alone.</p></div>`;
}

const bar=(label,p)=>`<div class="correction-bar"><span>${label}</span>
  <span class="meter" aria-hidden="true"><i style="width:${100*p}%"></i></span><b>${pct(p)}</b></div>`;
function change(rounds,tokens,expected,elapsed,path) {
  const round=rounds.at(-1), {before,after}=round;
  const target=expected[0], j=after.words.indexOf(target);
  const examples=replyCards(practiceKind(rounds));
  // A reply such as “no mug” is shorter than “send a mug”.
  const compare=m=>examples.length ? write(m,ask(m,tokens),examples) : text(m,complete(m,tokens,expected.length));
  const a=compare(before), b=compare(after);
  const old=ask(before,tokens).shares[j], now=ask(after,tokens).shares[j];
  const right=equal(complete(after,tokens,expected.length),expected);
  const finding=right ? a===b?'It still gives the ending you chose.':`Its answer changed from “${e(a)}” to “${e(b)}”.` :
    (now>old?'It moved towards your answer. The full answer still differs.':'It still missed your answer. Try another example.');
  const detail=expected.length>1 ? 'Chance of starting with' : 'Chance of';
  const {changed}=changedWeights(before,after);
  const earlier=round.missed ? ` It missed “${e(promptText(after,round.missed))}”.` : '';
  return `<div class="teach-result"><p>${finding}</p><p class="measure-caption">${detail} “${e(display(after,target))}”</p>
    ${bar('Before',old)}${bar('After',now)}
    <p class="sub">${pretty(changed)} of ${pretty(count(after))} weights changed${elapsed!=null?' in '+pretty(elapsed)+' ms':''}.</p>
    ${round.checked>0 ? `<p class="sub">It kept ${round.checked-round.lost} of ${round.checked} earlier answers.${round.lost?earlier+' Undo training to get the previous weights back.':''}</p>`:''}
    ${secondLine(rounds,tokens,path)}</div>`;
}

const option=(value,label,selected)=>`<option value="${value}"${selected?' selected':''}>${e(label)}</option>`;
export function sizePicker(model) {
  const options=sizes.map(({width,about})=>option(width,`About ${typeof about==='number'?pretty(about):about} weights`,width===widthOf(model))).join('');
  return `<details class="train-size"><summary>Model size</summary>
    <label>Start with<select data-model-width>${options}</select></label>
    <p class="sub">Bigger models take more time and memory. More weights alone can’t supply missing examples. Each new word adds weights, so the exact count changes.</p>
  </details>`;
}
function teachControls(rounds,state,mapped,actual) {
  const round=rounds.at(-1), model=round.after;
  const answers=targets(rounds,mapped);
  const active=state.ending ?? Math.max(0,answers.findIndex(a=>text(model,a)===actual));
  const lines=answers.map((answer,i)=>option(i,text(model,answer),i===active)).join('');
  return `<div class="teach-controls">
    <div class="teach-choices">
      <label>Ending to teach<select data-ending>${lines}</select></label>
      <button class="primary" data-train-again type="button">Train and test again</button>
      ${round.recipe.personal?'<button type="button" class="text-button" data-undo-example>Undo training</button>':''}
    </div>
    <div data-training-status role="status"></div>
  </div>`;
}

export function practiceView(rounds,probe,state,latest) {
  const round=rounds.at(-1), {after,before,slug,recipe}=round;
  const trained=recipe.personal && equal(probe.tokens,recipe.probes[0].tokens);
  const original=practiceKind(rounds);
  const expected=trained && endings(recipe)[0];
  const path=!state.free && pathsFor(slug,after,probe.tokens);
  const actual=trained && !replyCards(original).length ? text(after,complete(after,probe.tokens,expected.length)) :
    write(after,ask(after,probe.tokens),replyCards(original));
  const result=path || trained ? sample(probe.text,actual) : resultLine(before,after,probe,original,true);
  return `${path ? constellation(path,actual) : ''}
    <div class="practice-guess" tabindex="-1">${result}</div>
    ${trained?'':`<p class="practice-source sub">${e(source(rounds,probe.tokens,path))}</p>`}
    ${latest ? teachControls(rounds,state,!!path,actual) : '<p class="sub">This is an earlier version. Open the latest model to teach a new example.</p>'}
    ${trained ? change(rounds,probe.tokens,expected,state.elapsed,path) : ''}
    ${slug==='layer'?compareSignals(after,probe.tokens,path,original):''}`;
}

export function gapView(model,last) {
  const drinks=model.learned.find(r=>r.id==='drinks')?.cards.slice(0,2).map(c=>c.at(-1));
  if(!drinks || unknown(model,'On a cold morning evening I drink').length) return '';
  const picked=drinks.includes(last) ? last : drinks[1];
  const results=compareGap(model,[...encode('On a cold morning I drink'),picked],3,['morning','evening']);
  const best=results[0].score>results[1].score;
  return `<details class="gap-trial"><summary>Which word fits in the middle?</summary>
    <p>At “On a cold …” the model can’t see the end yet. Try both words. We score each sentence by asking for one word at a time, including the drink.</p>
    <label>End the sentence with<select data-gap-ending>${drinks.map(w=>option(model.words.indexOf(w),display(model,w),w===picked)).join('')}</select></label>
    ${results.map(({line},i)=>`<p class="gap-line">On a cold <mark>${line[3]}</mark> I drink ${e(display(model,picked))}. ${!i&&best?'<strong>Higher score</strong>':''}</p>`).join('')}
    ${best?'':'<p>The scores are tied.</p>'}
    <p class="sub">This compares two possible sentences. A model like <a href="#bert">BERT</a> can use both sides of the gap in one prediction.</p>
  </details>`;
}
