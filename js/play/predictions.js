// The labels and clue below are inputs to the live training calculation.
import { training, unseen } from '../data.js';
import { escape } from '../html.js';
import { choice, go, look, quiet, slip } from '../kit.js';
import { score, train } from '../math.js';

const cases = training.slice(0,2);
const held = [unseen[6], unseen[0], unseen[3]];
const team = cases.map(p => p.onCall);
const path = ['First pair','Second pair','Find a blind spot','Weigh a clue'];
const tools = ['Same writer', 'Similar topic', 'Similar faults'];
const same = verdict => verdict ? 'Together' : 'Apart';
const choices = pair => pair.clues[0] ? 'Same writer' : 'Different writers';
function letters(pair, grouped = null) {
  const state = grouped === null ? '' : grouped ? ' grouped' : ' separated';
  return `<div class="pair${state}">${[pair.a, pair.b].map(([who, text], i) => {
    const clue = grouped === null ? '' : pair.cause[i];
    const message = clue ? escape(text).replace(escape(clue), `<mark>${escape(clue)}</mark>`) : escape(text);
    return slip(escape(who), `<p>${message}</p>`);
  }).join('')}</div>`;
}
export function trainClue(labels, clue, steps) {
  const data = cases.map((pair, i) => ({ ...pair, target:labels[i], clues:pair.clues.map((x,j) => j === clue ? x : 0) }));
  return train([0,0,0,0], data, 'target', 1, steps);
}
function sort(s) {
  const i = s.at, pair = cases[i], selected = s.labels[i], marked = selected !== null;
  const question = i ? 'Did Maya’s two codes fail for the same reason?' : 'Did Maya’s and Leo’s codes fail for the same reason?';
  const actions = `<div class="row" role="group" aria-labelledby="pair-ask">${choice('label', i + ':one', 'Clip together', {on:selected === true})}${choice('label', i + ':two', 'File separately', {on:selected === false})}</div>`;
  return { goal: 'Clip two reports together if one fix would solve both problems. Your filing decisions will teach a tiny model.',
    board: look(`<section class="file-pair">${letters(pair,selected)}<p id="pair-ask">${question}</p>${actions}${marked ? quiet((selected === pair.onCall ? 'Matches the team. ' : 'The team disagrees. ') + escape(pair.why)) : ''}</section>`)
      + (marked ? go('step', i ? 'train':'next',i ? 'Train with my labels':'File the next pair') : ''),
    head: marked ? (selected ? 'One file for this pair.' : 'A file for each report.') : i ? 'Same name. Same problem?' : 'Could one fix help both?',
    copy: marked ? `<p>Your choice is a <b>label</b>. The neuron will practise getting your answer even if you disagree with the team. Change the filing here if you like.</p>`
      : `<p>${i ? 'Both messages came from Maya. Read what happened to each code.' : 'You’re teaching one artificial neuron, a small part of a model that weighs clues to make a prediction. Give it an example of how you’d file these reports.'}</p>` };
}

function blind(s) {
  const pick = s.pins.map(i => held[i]), two = pick.length === 2;
  const hit = two && pick[0].clues[0] === pick[1].clues[0];
  const trained = trainClue(s.labels,0,60);
  const cards = held.map((pair,i) => {
    const on = s.pins.includes(i);
    const line = ([name,msg]) => `<span><b>${name}</b> · ${escape(msg)}</span>`;
    return `<button type="button" class="pin-file" data-act="pin" data-value="${i}" aria-pressed="${on}"><span>${line(pair.a)}${line(pair.b)}</span><strong>${on ? choices(pair) + '<br>→ ' + same(score(trained,pair.clues) > .5) : 'Pin pair'}</strong></button>`;
  }).join('');
  return {
    goal:'The neuron gets only one clue. Do the two names match? Pin two pairs that will look identical to it.',
    board: look(`<div class="pin-board">${cards}</div>`) + (hit ? go('step','balance','See how it weighed the names') : ''),
    hint: 'New reports · invented examples',
    head: hit ? 'Same input, different problems.' : two ? 'Those send different signals.' : 'What can it actually see?',
    copy: hit ? '<p>Both pairs have matching names. Gia reported the same crash twice. Eva reported a delay and a payment sent to the wrong card.</p><p><b>No amount of training can separate them using this clue alone.</b></p>'
      : two ? '<p>One pair has matching names. The other has different names. Unpin one, or choose the remaining pair to swap it in.</p>'
      : '<p>You read the words. The neuron you’ve just trained sees only “same writer” or “different writers”. Find two pairs that send it the same signal, even though you’d file them differently.</p>',
  };
}

// A tile on a pan represents a signed contribution to the sum. A bigger
// contribution makes the tile taller. Tilt is a monotone function of the sum.
export function weigh(labels,clue,off = false) {
  const w = trainClue(labels,clue,60);
  return [held[0],held[2]].map((pair,i) => {
    const x = off ? 0 : pair.clues[clue], push = x*w[clue];
    const g = score(w,off ? [0,0,0] : pair.clues);
    return { writer:pair.a[0], want:pair.onCall, same:g===0.5 ? null : g>0.5, bias:w[3], push, tilt:(g-.5)*36 };
  });
}
function scale({writer, want, same:decision, bias, push, tilt}) {
  const lean = v => v === 0 ? 'no pull' : v > 0 ? 'towards together' : 'towards apart';
  const block = (v, name) => `<span class="mass ${name}" style="--lift:${Math.abs(v)*.49}em">${name}</span>`;
  const pan = sign => `<span class="weigh-pan" style="--tilt:${-tilt}deg">${[[bias,'bias'],[push,'clue']].filter(([v])=>v*sign>0).map(([v,n])=>block(v,n)).join('')}</span>`;
  return `<section class="clue-scale"><strong>${writer} · ${want ? 'one fault' : 'two faults'}</strong>
   <div class="weigh-face" role="img" aria-label="Starting lean ${lean(bias)}. Clue ${lean(push)}."><div class="weigh-arm" style="--tilt:${tilt}deg">${pan(-1)}${pan(1)}</div></div>
   <div class="weigh-ends"><span>Apart</span><span>Together</span></div>
   <p>Neuron · <b>${decision === null ? 'Tied' : same(decision)}</b></p></section>`;
}
function balance(s) {
  const trained = s.corrected ? team : s.labels;
  const results = weigh(trained,s.clue,s.off);
  const mismatch = trained.some((x,i) => x !== team[i]);
  const allRight = results.every(r => r.same === r.want);
  const done = !s.off && allRight && s.lifted;
  const choices = tools.map((x,i) => choice('clue',String(i),x,{on:i===s.clue})).join('');
  const repair = mismatch ? go('fix','team','Compare with the team’s labels') : '';
  const trial = s.off ? 'Put the clue back' : 'Lift the clue off both scales';
  const title = s.off ? 'Only the starting lean is left.' : allRight ? 'Now the scales tip different ways.' : mismatch ? 'Your labels shaped these weights.' : s.clue === 0 ? 'Matching names pull both the same way.' : 'The topics are almost equally close.';
  return { goal:'Find a clue that puts Gia’s reports together and keeps Eva’s apart. Lift it off to see what the neuron starts with.',
    board: look(`<p>Which clue should the neuron weigh?</p><div class="row" role="group" aria-label="Train again using this clue">${choices}</div><div class="scale-pair">${results.map(scale).join('')}</div>
    <div class="row">${choice('lift', s.off ? 'restore':'lift',trial)}${repair}</div>`),
    head:title, done,
    copy: s.off ? '<p>The <b>bias</b> is the starting lean. It applies to every case. The scale with just the bias shows what this neuron decides before adding the clue.</p><p>Restore the clue. Does it outweigh that lean for one pair or both?</p>'
      : done ? '<p>Gia’s reports describe almost the same crash. That signal outweighs the starting lean. Eva’s weaker match doesn’t.</p><p><b>A neuron adds the weighted clues to its bias.</b> Here one clue is enough. A language model combines many of these signals.</p>'
      : mismatch ? '<p>Training used the filing choices you made. Try the team’s labels with the same clue and see which way the weights change.</p>'
      : allRight ? '<p>The stronger signal for Gia tipped the scale. The weaker one for Eva didn’t. Lift the clue away. What’s still on each scale?</p>'
      : '<p>The lower side wins. One block is the starting lean, called <b>bias</b>. The other is the clue, scaled by a learned weight.</p><p>Try training with another clue. We supplied the similarity ratings by hand.</p>' };
}
export const neuron = {
  needs: [],
  puzzle: [{commit:['label'],reveals:[{text:'Your choice is a label',invented:true}]},{commit:['pin'],reveals:[{text:'Same input, different problems.',invented:true}]}],
  start: () => ({at:0,labels:[null,null],pins:[],clue:0,corrected:false,off:false,lifted:false}),
  act(s,name,value) {
    if(name === 'label' && s.at < 2 && /^[01]:(one|two)$/.test(value) && Number(value[0]) === s.at) {
      const labels = [...s.labels]; labels[s.at] = value.endsWith('one');
      return labels[s.at] === s.labels[s.at] ? s : {...s,labels};
    }
    if(name === 'step' && s.at<2 && s.labels[s.at] !== null && value === ['next','train'][s.at]) return {...s,at:s.at+1};
    if(s.at === 2) {
      if(name === 'pin' && /^[012]$/.test(value)) {
        const i = Number(value);
        return {...s,pins:s.pins.includes(i) ? s.pins.filter(x=>x!==i) : [...s.pins,i].slice(-2)};
      }
      if(name === 'step' && value === 'balance' && s.pins.includes(0) && s.pins.includes(2)) return {...s,at:3};
    }
    if(s.at === 3) {
      if(name === 'clue' && /^[012]$/.test(value)) return {...s,clue:Number(value),off:false};
      if(name === 'lift' && value === (s.off?'restore':'lift')) return {...s,off:!s.off,lifted:true};
      if(name === 'fix' && value === 'team' && !s.corrected && s.labels.some((x,i)=>x!==team[i])) return {...s,corrected:true};
    }
    return s;
  },
  draw(s) { return {path,at:s.at,actions:'',done:false,hint:'One neuron · trained in your browser',...[sort,sort,blind,balance][s.at](s)}; },
  tell(s) { const v = neuron.draw(s); return v.head+' '+v.copy.replace(/<[^>]*>/g,' '); },
};
