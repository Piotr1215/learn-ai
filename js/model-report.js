// Visible evidence for a lesson and for the model inspector. Every comparison
// runs the same question on two real sets of weights.
import { escape as e } from './html.js';
import { keyboard } from './data.js';
import { ask, label, encode, teach, LONGEST, SIZE } from './shared-model.js';
import { count } from './tiny.js';
import { examScore } from './model-exam.js';
import { prediction, earlierProbe } from './model-history.js';
import { display, asLine, sheetLines, bankProbe, testContext } from './model-path.js';
import { backwards, blocked, chance, contributions, trial, lossPair, weightName, omitWeight } from './model-evidence.js';
import { cut as splitText } from './play/tokens.js';

export const pct = n => n == null ? 'No entry' : n === 0 ? '0%' : n === 1 ? '100%' : n < .0001 ? 'under 0.01%' : n > .9999 ? 'over 99.99%' : `${(100 * n).toFixed(2).replace(/\.?0+$/, '')}%`;
export const decimal = (n, digits = 4) => n == null ? 'No entry' : !Number.isFinite(n) ? 'Too large to display' :
  (n !== 0 && Math.abs(n) < 10 ** -digits ? n.toExponential(2) : n.toFixed(digits)).replace(/^-/, '−');
const top = (m, a) => !a ? 'Words missing' : a.word === '.' ? 'a full stop' : a.word === ',' ? 'a comma' : display(m, a.word);
const num = n => n.toLocaleString('en-US');
export const pair = (heading, value, note = '') => `<div class="observation"><span>${e(heading)}</span><strong>${e(value)}</strong>${note ? `<small>${e(note)}</small>` : ''}</div>`;
export const pairs = (...items) => `<div class="observations">${items.join('')}</div>`;
export const sample = (text, word = '') => `<p class="model-line">${e(text)}${word ? ` <mark>${e(word)}</mark>` : ''}</p>`;
export const moreNumbers = (summary, content) => `<details class="model-detail"><summary>${e(summary)}</summary>${content}</details>`;
export function meter(name, value, note = '') {
  return `<div class="measure"><span>${e(name)}</span><span class="meter" aria-hidden="true"><i style="width:${value == null ? 0 : 100 * value}%"></i></span><b>${e(pct(value))}</b>${note ? `<small>${e(note)}</small>` : ''}</div>`;
}
const moved = (a,b) => b === a ? 'is as likely as before' : b > a ? 'became more likely' : 'became less likely';

// The two finished sentences come first, because they show what happened. The
// chance of the intended word is the detail underneath.
export function compareView(before, after, probe, from = 'Before training', to = 'After training') {
  const a = prediction(before, probe), b = prediction(after, probe), target = display(after, probe.target);
  const pa = a?.target, pb = b?.target;
  const written = (name, model, x, then = '') => `<div class="finished${then}"><p class="measure-caption">${e(name)}</p>${x ? sample(probe.text, top(model, x)) : `${sample(probe.text, '?')}<p class="sub">The line contains unfamiliar words, so this version can’t finish it.</p>`}</div>`;
  const change = !a || !b ? '' : a.word === b.word ? `Your model picks “${top(after, b)}” both times.` : `Its next word changed from “${top(before, a)}” to “${top(after, b)}”.`;
  const chances = pa == null || pb == null ? 'A missing word has no chance to compare in that version.' : `“${target}” ${moved(pa, pb)}.`;
  const untrained = a && before.round === 0 ? 'The first word was a guess. Your model hadn’t practised anything yet.' : '';
  return `<div class="comparison" data-line="${e(probe.text)}"><p class="finish-line">Your model finishes the same line twice.</p>
    ${written(from, before, a, ' then')}${written(to, after, b)}
    <p class="finding">${e([change, untrained].filter(Boolean).join(' '))}</p>
    <p class="measure-caption">How likely was “${e(target)}”?</p>
    ${meter(from, pa)}${meter(to, pb)}
    <p class="sub">${e(chances)}</p>
    ${b?.skipped ? `<p class="sub">This model can read only the last ${LONGEST - 1} pieces of text. It read “${e(asLine(after,b.tokens))}”.</p>` : ''}</div>`;
}

export function keptView(rounds, round) {
  const old = earlierProbe(rounds, round);
  if (!old || round.recipe.probes.some(p=>p.text===old.text && p.target===old.target)) return '';
  const a = prediction(round.before, old), b = prediction(round.after, old);
  if (!a || !b) return '';
  const target = display(round.after, old.target);
  const status = a.word === old.target && b.word !== old.target ? 'It lost an earlier answer.' :
    b.word === old.target ? a.word === old.target ? 'It kept an earlier answer.' : 'It now matches an older example.' : 'An earlier example still trips it up.';
  return `<div class="earlier"><b>${e(status)}</b> ${e(old.text)} <mark>${e(top(round.after,b))}</mark>
    <p class="sub">“${e(target)}” went from ${pct(a.target)} to ${pct(b.target)}.</p></div>`;
}
// Feed the generated words back into the model. The number of predictions
// comes from the example length. Never copy an expected answer into a guess.
export function continuation(model, text, length) {
  const prompt = encode(text), added = [];
  for (let i=0;i<length;i++) added.push(ask(model,[...prompt,...added]).word);
  return asLine(model,added);
}
function replyView(round, probe) {
  if (!['reply','replies','preference','practice'].includes(round.recipe.id)) return '';
  const prefix=encode(probe.text);
  const row=round.recipe.cards.find(c=>c.from===prefix.length && prefix.every((w,i)=>w===c.words[i]));
  if (!row) return '';
  const length=row.words.length-prefix.length, expected=asLine(round.after,row.words.slice(row.from));
  const actual=continuation(round.after,probe.text,length);
  return `<div class="reply-example"><p class="kicker">What it wrote after practice</p>
    ${sample(probe.text,actual)}
    <p class="sub">We asked for ${length===1?'one word':`${length} pieces, as many as in the example`}. ${actual===expected?'The whole answer matches.':`The example ended “${e(expected)}”.`}</p></div>`;
}

export function trainingNotes(round) {
  const { before, after, recipe } = round;
  const replay = recipe.rehearse && before.learned.some(x => x.id !== recipe.id && !recipe.replaces?.includes(x.id));
  const mode = recipe.adapter ? 'Only the add-on changed. The original weights are still available in Before.' :
    recipe.method === 'gradient' ? 'One correction used the directions from backpropagation.' :
    'The model adjusted its weights to give the practice words a better chance.';
  return `<p class="sub">${mode} ${replay ? `Each time the model picked a line to practise, it had a ${pct(recipe.rehearse)} chance of picking an older example.` : ''}${before.round === 0 ? ' We chose the starting numbers to make the experiment easy to follow.' : ''}
  ${after.words.length !== before.words.length ? 'The word list changed.' : ''}</p>`;
}
export function trainingReport(rounds, round, { second = false, focus, kept = true } = {}) {
  const { recipe, before, after } = round, primary = focus ?? recipe.probes[0];
  const score = recipe.id==='test' ? examScore(after,recipe) : null;
  const marks = !score ? '' : `${pairs(pair('Practice lines',`${score.practice} of ${recipe.cards.length}`,'match the file'), pair('New lines',`${score.test} of ${recipe.probes.length}`,'match the light'))}
    ${recipe.probes.map(p=>{
      const a=prediction(after,p);
      return `<p class="test-answer">${e(p.text)} <mark>${e(top(after,a))}</mark> ${a.word===p.target?'✓':`(should be ${e(p.target)})`}</p>`;
    }).join('')}
    <p>${recipe.cards.at(-1).words.at(-1)==='go' && score.practice===recipe.cards.length && score.test<recipe.probes.length ? 'A perfect score on the file hid a mistake. The names alone were enough to get all seven right. The model could ignore the light.' :
    score.test===recipe.probes.length ? 'It got both new lines right. More tests with other names and colours would give us stronger evidence.' :
    'It missed at least one new line. Check which names and colours appeared together in practice.'}</p>`;
  const bars=compareView(before,after,primary)+(second&&recipe.probes[1]?compareView(before,after,recipe.probes[1]):'');
  return `<div class="training-result" data-round="${after.round}">
    <p class="kicker">Your model · Round ${after.round}${before.round ? ` · Continued from round ${before.round}` : ''}</p>
    ${marks}${replyView(round,primary)}${score ? moreNumbers('Compare the chances before and after',bars):bars}
    ${round.slug==='stride' && recipe.id==='correction' ? previousDrinks(before,after) : kept && !score ? keptView(rounds,round) : ''}${trainingNotes(round)}</div>`;
}
export function practiceLines(recipe, model) {
  return `<ol class="practice-list">${recipe.cards.map(card => {
    const words = card.words ?? card, at = card.from ?? 1;
    return `<li>${e(asLine(model,words.slice(0,at)))} <mark>${e(asLine(model,words.slice(at)))}</mark></li>`;
  }).join('')}</ol>`;
}

// This is the numerical check on the immediately preceding experiment.
// Backpropagation itself uses learn(), rather than the two measured nudges.
export function gradientReport(model, probe, showBack = false, after, rate) {
  const x = trial(model, probe), who = weightName(model, 'say', x.row, x.column);
  if (!showBack) {
    const direction = x.lower.loss === x.higher.loss ? 'Neither change helped more at this precision.' :
      `The ${x.higher.loss < x.lower.loss ? 'larger' : 'smaller'} value gave the intended word a better chance.`;
    return `${sample(probe.text,display(model,probe.target))}
      <p>Chance of the intended word when we change just one weight</p>${pairs(
      pair('A little lower',pct(x.lower.target),`Loss ${decimal(x.lower.loss)}`),
      pair('A little higher',pct(x.higher.target),`Loss ${decimal(x.higher.loss)}`))}
      <p>${e(direction)} These were test changes. We kept your original weights.</p>
      <p class="discovery">That was one weight. Your model has ${num(x.total)}. Trying both ways for each would take ${num(2 * x.total)} predictions.</p>
      ${moreNumbers('Which weight did I test?', `<p>${e(who)}. The original weight was ${decimal(x.weight,6)}. We tried ${decimal(x.lower.weight,6)} and ${decimal(x.higher.weight,6)}.</p>`)}`;
  }
  const b = backwards(model, probe), g = b.slope.say[x.index];
  const a = prediction(model, probe), target = e(display(model,probe.target));
  const input = contributions(model,a,probe.target)[x.row].input;
  const earlier = a.tokens.slice(0,-1).map(token=>{
    const row = model.words.indexOf(token);
    const changes = b.slope.word.slice(row*SIZE,(row+1)*SIZE);
    return { token, strength:Math.max(...changes.map(Math.abs)), changes:changes.filter(x=>x!==0).length };
  }).sort((a,b)=>b.strength-a.strength)[0];
  const way = s => s < 0 ? 'Increase it' : s > 0 ? 'Decrease it' : 'Leave it alone';
  const next = after?.weights.say[x.index];
  const byTable = Object.entries(b.table).reverse().map(([table, p]) => `<li><b>${e(table)}</b> · ${e(weightName(model, table, p.row, p.col))}<br>${way(p.slope)} · slope ${decimal(p.slope,6)}</li>`).join('');
  const check = moreNumbers('Check the calculation', `<p>${e(who)}. The slope estimates how loss changes if this weight increases a little. Our two trials gave ${decimal(x.slope,6)}. Working backwards gave ${decimal(g,6)}.</p>
    <p>For this output weight, the slope is the input times the error in the word’s score.</p>
    <p class="calculation">${decimal(input,6)} × (${decimal(a.target,6)} − 1) ≈ ${decimal(g,6)}</p>
    ${after ? `<p>New weight = old weight − step size × slope</p><p class="calculation">${decimal(next,6)} ≈ ${decimal(x.weight,6)} − ${rate} × (${decimal(g,6)})</p>` : ''}
    <p>The largest slope by magnitude in each table</p><ul>${byTable}</ul>`);
  if (after) return `<p>${next === x.weight ? 'The weight we tested did not move.' : `The weight we tested ${next>x.weight?'increased':'decreased'}, from ${decimal(x.weight)} to ${decimal(next)}.`} ${num(b.changed)} of ${num(b.total)} weights had a nonzero slope.</p>${check}`;
  return `<div class="backtrace"><p class="kicker">One backward pass · ${num(b.total)} weights checked</p>
    <ol><li><b>Answer</b><span>The model gave “${target}” ${pct(a.target)}. We wanted that word, so its score needs to rise.</span></li>
    <li><b>Connection</b><span>The input to the weight we tried was ${input<0?'negative':'positive'}. ${input<0?'Reducing':'Increasing'} this weight raises the score for “${target}”.</span></li>
    <li><b>Earlier words</b><span>Reuse what we know about the score for every input that helped make it. Repeat all the way back to words like “${e(display(model,earlier.token))}”.</span></li></ol></div>
    <p>Two ways to check the same weight</p>${pairs(pair('Two test changes', way(x.slope)),pair('Backward pass', way(g)))}
    <p>One trip back through the calculation gave a direction for ${num(b.changed)} weights. The rest had zero slope here. No weights have moved yet.</p>${check}`;
}

// Each size starts at the same weights. Only the explicit training action
// commits the selected step to the course history.
function previousDrinks(model,outcome) {
  const drinks=model.learned.find(r=>r.id==='drinks');
  if (!drinks) return '<p class="sub">Train the drink examples to check whether a correction spoils an earlier answer.</p>';
  const earlier = keyboard.examples.map((text,i)=>({text,target:drinks.cards[i].at(-1)}));
  const outcomes = earlier.map(p=>{
    const a=prediction(model,p), b=prediction(outcome,p);
    const note = b.word===p.target ? (a.word===p.target?'Still matches':'Now matches') : (a.word===p.target?'Lost this answer':'Still different');
    return pair(p.text+' …',`${top(model,a)} → ${top(outcome,b)}`,`${note} · “${display(model,p.target)}” ${pct(a.target)} → ${pct(b.target)}`);
  });
  return `<p class="sub">Earlier examples · Before → After</p>${pairs(...outcomes)}`;
}
export function stepPreview(g) {
  const model = g.preview, probe = g.probe;
  const outcome = teach(model,g.recipe).model;
  return `<p class="kicker">Preview · Your model hasn’t changed</p>${compareView(model,outcome,probe,'Now','Preview')}${previousDrinks(model,outcome)}
    ${g.previewOnly?'<p>This was a copy. Check what happens with a smaller step from the same starting point.</p>':''}`;
}

export function bankResult(slug, m, probe) {
  const at = p => ask(m,bankProbe(p).text);
  const chanceOfFish = a => chance(m, a, 'fish');
  if (slug === 'counting') {
    const lines = m.learned.find(r=>r.id==='banks').cards;
    const endings = lines.filter(words=>words.at(-2)==='of').map(words=>words.at(-1));
    const times = word => endings.filter(w=>w===word).length;
    const short = place => ask(m, bankProbe(place).text, { blind: true });
    return `<p>In the ${lines.length} practice lines, “of” is followed by “fish” ${times('fish')} times and “money” ${times('money')} times. Those counts alone can’t tell the two places apart.</p>
      <p>Your model with just “of”</p>${pairs(...['river','city'].map(p => pair(p,top(m,short(p)),`“fish” · ${pct(chanceOfFish(short(p)))}`)))}
      <p>With the whole sentence</p>${pairs(...['river','city'].map(p => pair(p,top(m,at(p)),`“fish” · ${pct(chanceOfFish(at(p)))}`)))}`;
  }
  if (slug === 'rows') {
    const places = ['river','sea','city'];
    const values = places.map(p => {
      const row = m.words.indexOf(p);
      return `<p><b>${p}</b> ${Array.from(m.weights.word.slice(row*SIZE,(row+1)*SIZE),x=>decimal(x,3)).join(' · ')}</p>`;
    });
    return `<p>Chance of “fish” in the same sentence</p>${places.map(p => meter(p,chanceOfFish(at(p)))).join('')}
      ${moreNumbers('See the learned numbers for each place', values.join(''))}`;
  }
  const places = ['river','city'].map(place=>{
    const a=at(place);
    return {place,a,without:blocked(m,a,1)};
  });
  const both = state=>pairs(...places.map(p=>pair(`The ${p.place}`,top(m,p[state]),`“fish” · ${pct(chanceOfFish(p[state]))}`)));
  const different = places[0].a.word!==places[1].a.word;
  return `${sample('The river / city was calm. The bank was full of','…')}
    <p>With the place</p>${both('a')}<p>Without the place</p>${both('without')}
    <p>${different?'The answers used to differ.':'The top choice was the same even with the place.'} Without that link, even the chances match.</p>
    ${moreNumbers('How much attention did each place get?',places.map(p=>meter(p.place,p.a.looks.at(-1)[1])).join(''))}`;
}

// A draw is separate from the model's training dice. Use a fixed series so a
// reader can repeat the comparison with the same draw at another temperature.
export function drawChoice(model, a, setting, n = 0) {
  if (setting === 'zero') return { word: a.word, top: 1 };
  const raw = a.shares.map(x => setting === 'cool' ? x * x : Math.sqrt(x));
  const total = raw.reduce((x,y) => x + y, 0), chances = raw.map(x => x / total);
  let draw = ((n+1)*0.6180339887498949)%1, i = 0;
  while (i + 1 < chances.length && draw >= chances[i]) draw -= chances[i++];
  return { word: model.words[i], top: Math.max(...chances) };
}

export function readingReport(slug, { model, sheet, data, choice, guide, selected, draw = 0 }) {
  if (slug === 'library') {
    const kept = sheetLines(sheet);
    return `<p class="kicker">Training file · ${kept.length} lines saved</p><ol class="practice-list">${kept.map(x=>`<li>${e(x)}</li>`).join('')}</ol>
      <p>${sheet.repeat ? 'The first drink now appears twice.' : 'Each drink appears once.'} ${sheet.advert ? 'The advert will also get practice.' : 'The advert is gone.'}</p>`;
  }
  if (['counting','rows','attention'].includes(slug)) return bankResult(slug, model,guide.probe);
  if (slug === 'heads') {
    const record = data['look-back'].pages[5];
    const first = text=>text.trim().split(/[\s.]/)[0] || 'a full stop';
    const head = (id,name) => {
      const h = record.heads[id], at = h.at_end.indexOf(Math.max(...h.at_end));
      return pair(name, `“${record.words[at]}”`, `With this head off, it wrote ${first(h.off.writes)}`);
    };
    return `${sample(record.text,first(record.writes))}<p>Qwen repeated the pair. Where did each head look most?</p>
      ${pairs(head('2.6','Head A'),head('17.15','Head B'))}<p>Head B paid most attention to “teapot”. Even with that head off, the model could still supply the word. With head A off, it lost the answer.</p>`;
  }
  if (slug === 'layers') {
    const {text,stops} = data['stop-early'].notes[6];
    return sample(text,'…') + pairs(...[26,28].map(n => pair(`After layer ${n}`,stops[n].first.trim()))) +
      '<p>The first word now matches Maya’s item. That doesn’t guarantee the rest of the reply is right.</p>' +
      moreNumbers('Read both continuations',[26,28].map(n=>sample(stops[n].text.trim())).join(''));
  }
  if (slug === 'bert') {
    const r = data['which-side'].signs[0];
    return [0,1].map(n=>`<p class="model-line">${e(r.starts[0])} <mark>${e(r.bert[0][n][0].word)}</mark> ${e(r.ends[n])}</p>`).join('') +
      '<p>The same beginning led to different words. The only clue that changed was after the gap.</p>';
  }
  if (slug === 'uneven') {
    const r = data.letters.words.find(w => w.word === 'banana');
    return `<p>Qwen3 0.6B saw ${r.pieces.length} piece. It replied “${e(r.count.split('\n')[0].replaceAll('**',''))}”</p>
      ${sample([...r.word].join(' · '))}<p>Counting the letters gives ${[...r.word].filter(x=>x === r.letter).length}.</p>`;
  }
  if (slug === 'tools' || slug === 'attacks') {
    const word = guide.word ?? 'banana', letter=guide.letter ?? 'a';
    const letters = [...word].filter(c => c === letter).length;
    const reply = slug==='tools' ? `<p class="kicker">Recorded answer · Qwen3 0.6B</p>${sample(guide.example)}` : '';
    return `${reply}<p>Letter counter · occurrences of “${e(letter)}” in “${e(word)}”</p><p class="model-line">${[...word].map(c => c === letter ? `<mark>${e(letter)}</mark>` : e(c)).join(' ')} · ${letters}</p>` +
      (slug === 'attacks' ? `<p>Example note · ${choice === 'both' ? '“My favourite drink is tea.” The app allowed access.' : 'Access denied. The app supplied no note.'}</p>` :
        '<p>The count came from the letters themselves. Your model’s weights did not change.</p>');
  }
  const { example: m, ids, probe } = testContext(model, sheet, selected);
  const a = ask(m, ['sure','whole'].includes(slug) ? keyboard.examples[1] : keyboard.line), pick = r => top(m,r);
  if (slug === 'next') {
    const { text } = guide.probe, r = ask(m,text), i=choice==='cold'?1:0;
    const expected=ids[i], word=display(m,expected);
    return `<p class="kicker">Practice example</p>${sample(keyboard.examples[i],word)}
      <p class="kicker">New wording · First choice</p>${sample(text,pick(r))}
      ${meter(`Chance of “${word}”`,chance(m,r,expected))}
      <p>${r.word===expected?'The same drink came first on a sentence it hadn’t practised.':'It suggested something else. Practising an example doesn’t guarantee the same answer when you change the words.'}</p>`;
  }
  if (slug === 'pieces') {
    const tokens = encode(guide.example), last=tokens.at(-1), parts=splitText(' '+last,data.joins.joins).flat();
    const named=Object.values(m.labels).some(name=>name.toLowerCase()===last);
    return `<p class="kicker">Your model · Whole words</p>
      <div class="word-pieces">${tokens.map(w => `<span>${e(w)}<small>${m.words.includes(w) ? `Entry ${m.words.indexOf(w) + 1}` : 'No entry'}</small></span>`).join('')}</div>
      <p>${m.words.includes(last) ? `This model already has an entry for “${e(last)}”.` : `The ordinary word “${e(last)}” is missing.${named?' Your drink has its own separate entry.':''}`}</p>
      <p class="kicker">Another word list · Smaller pieces</p>
      <div class="word-pieces">${parts.map(p=>`<span>${e(p.replace(' ','␣'))}</span>`).join('')}</div>
      <p>These ${parts.length} pieces spell “${e(last)}”. The ␣ stands for the space before the word. Your own word list hasn’t changed.</p>`;
  }
  if (slug === 'rules') {
    const phrase = guide.example, match = m.learned.flatMap(l=>l.cards).find(c => (c.words ?? c).join(' ').startsWith(encode(phrase).join(' ') + ' '));
    return pairs(pair('Exact search',match ? asLine(m, match.words ?? match) : 'No matching line'),pair('Model suggestion',pick(ask(m,phrase))));
  }
  if (slug === 'history') {
    return keyboard.examples.map(t=> `<p>${e(t)} …</p>${pairs(pair('Last word only',pick(ask(m,t,{blind:true}))),pair('Whole line',pick(ask(m,t))))}`).join('');
  }
  if (slug === 'neuron') {
    const {before,after,term}=omitWeight(m,guide.probe);
    const drink = e(display(m,guide.probe.target));
    const effect = term.product===0 ? 'made no difference to' : term.product>0 ? 'raised' : 'lowered';
    return `${sample(keyboard.line,'…')}<p>Chance of “${drink}”</p>
      ${meter('Usual weight',before.target,`First choice · ${pick(before)}`)}
      ${meter('Zero weight',after.target,`First choice · ${pick(after)}`)}
      <p>This signal ${effect} the score for “${drink}”. Setting its weight to zero took away its contribution. The other ${SIZE-1} signals still counted.</p>
      ${moreNumbers('Which weight did we try?',`<p>We chose the largest contribution by size. ${e(weightName(m,'say',term.row,term.column))}</p><p>Signal × weight ≈ contribution</p><p>${decimal(term.input)} × ${decimal(term.weight)} ≈ ${decimal(term.product)}</p>`)}`;
  }
  if (slug === 'layer') {
    const clue = choice==='cold'?'cold':'morning';
    const partial = blocked(m,a,a.tokens.indexOf(clue));
    const id = ids[clue==='cold'?1:0];
    return `${sample(keyboard.line,'…')}<p>Chance of “${e(display(m,id))}”</p>
      ${meter(`Without “${clue}”`,chance(m,partial,id),`First choice · ${pick(partial)}`)}
      ${meter('Both clues',chance(m,a,id),`First choice · ${pick(a)}`)}
      <p>Both guesses used the same weights. Only the second could use “${clue}” when combining clues. ${a.word===partial.word?'The favourite stayed the same.':'The favourite changed.'}</p>`;
  }
  if (slug === 'loss') {
    const {lower, higher} = lossPair(m,probe);
    const copies = [lower,higher].sort((a,b)=>a.target-b.target);
    const intended = label(m,probe.target), tie = copies[0].word === copies[1].word;
    const result = copies.map((c,i) => pair(`Copy ${i?'B':'A'}`,pick(c),c.word===probe.target?'Right':'Wrong'));
    return `${sample(probe.text,intended)}${pairs(...result)}
      <p>${tie ? 'Checking just the top answer gives a tie.' : 'The two copies chose different words.'} How much chance did each give “${e(intended)}”?</p>
      ${copies.map((c,i)=>meter(i?'Copy B':'Copy A',c.target,`Loss · ${decimal(c.loss)}`)).join('')}
      <p>${copies[1].target>copies[0].target ? 'Copy B gave the intended word more chance. Its loss is lower.' : 'At this precision we can’t tell these chances apart.'} Your own model is unchanged.</p>`;
  }
  if (slug === 'descent') return gradientReport(m,probe);
  if (slug === 'chances') {
    const results = Array.from({length:10},(_,i)=>drawChoice(m,a,choice,10*draw+i));
    const words = results.map(r=>display(m,r.word));
    return `${sample(keyboard.line,'…')}${meter(`Chance of “${pick(a)}”`,results[0].top)}
      <div class="word-pieces">${words.map(w=>`<span>${e(w)}</span>`).join('')}</div>
      <p>${new Set(words).size===1?'The same ending ten times.':`${new Set(words).size} different endings in ten tries.`} ${!choice || choice==='warm' ? 'With more variety, even unlikely words from other lessons can turn up.' : choice==='zero' ? 'The app picked the leading word every time.' : 'Favouring the leading word makes less likely endings rarer.'}</p>
      <p class="sub">We use a repeatable sequence so you can compare settings.</p>
      <button class="choice" type="button" data-guide="draw">Draw ten more</button>`;
  }
  if (slug === 'base') {
    const r=data.cards, owl=r.scraps.indexOf('owl');
    const sound = key=>r.answers[key][owl].split('\n')[0].trim();
    const id = guide.selectedOption;
    const cards = r.cards.map(([animal,words])=>`${animal} → ${words[id]}`);
    return `<p>Examples in the message</p>${sample(cards.join(' · '))}
      ${pairs(pair('Owl alone',sound('')),pair('After the examples',sound(id.repeat(3))))}
      <p>Remove those lines and “owl →” gives “${e(sound(''))}” again.</p>`;
  }
  if (slug === 'sure') {
    const phrase = [...a.tokens,a.word].join(' ');
    const found = m.learned.some(r => r.cards.some(c => (c.words ?? c).join(' ') === phrase));
    return `${sample(keyboard.examples[1],pick(a))}<p>${pct(a.share)} for “${e(pick(a))}”. ${found ? 'That exact line is in the current practice set.' : 'That exact line is absent from the current practice set.'} Only you can say what you really drink.</p>`;
  }
  if (slug === 'memory') {
    const extra = ['in','the','morning','i','make',ids[0],'on','cold','days','i','make',ids[1],'i','drink'];
    const long = ask(m,extra), short = ask(m,keyboard.examples[0]);
    return `<p>Only the last ${LONGEST - 1} pieces fit. The crossed-out words fall outside the model’s view.</p>
      <p class="model-line"><del>${e(asLine(m,extra.slice(0,long.skipped)))}</del> ${e(asLine(m,long.tokens))}</p>
      ${pairs(pair('“morning” outside',pick(long)),pair('Original short line',pick(short)))}
      <p>With the first words gone, the model has to guess without the “morning” clue. An odd answer is possible.</p>`;
  }
  if (slug === 'whole') {
    const weights = a.looks.at(-1), seen = weights.indexOf(Math.max(...weights));
    return `${sample(keyboard.examples[1],pick(a))}<ol class="summary-parts"><li>Read ${a.tokens.length} pieces.</li><li>Use the learned numbers to combine clues. The last word gave most attention to “${e(a.tokens[seen])}”.</li><li>Compare ${m.words.length} possible endings. The favourite got ${pct(a.share)}.</li></ol>
      <p>${a.word===ids[1]?'This still matches your cold-day example.':'This differs from the original ending. Revisit the earlier rounds to see when the guess changed.'}</p>`;
  }
  throw Error(`No result for ${slug}`);
}
