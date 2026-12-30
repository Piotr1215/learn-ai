// The faces follow the two actual predictions. Each mark on the trail is
// the result of a training step on the same pair of sentences.
import { endings } from '../data.js';
import { rehearse } from '../lab.js';
import { choice, go, look } from '../kit.js';

const path = ['Predict a leap', 'Watch the correction', 'Choose a stride'];
const gaits = { leap: ['Giant leap', 10], tiptoe: ['Tiny step', 0.05], walk: ['Walking step', 2] };
export const laps = Object.fromEntries(Object.entries(gaits).map(([id,[,rate]]) => [id, rehearse(endings, rate, 4)]));
const cats = ['cat','dog'];
const names = { cat: 'Cat', dog: 'Dog' };
const words = ['barking','purring'];
const finishes = run => run.slice(-2).every(t => t.lines.every(l => l.guess === l.printed));
const label = gait => gaits[gait][0];
const quote = pair => pair[0] === pair[1] ? `both ${pair[0]}` : `the cat ${pair[0]} and the dog ${pair[1]}`;
const faces = {
  cat: '<path fill="#ECA558" d="M12 27L8 4 25 14Q32 12 39 14L56 4 52 27Q62 55 32 57Q2 55 12 27Z"/><path fill="#FFDAC7" d="M13 11l9 7-6 4zM51 11l-9 7 6 4z"/><path d="M31 15l1 7m-8-6 2 5m14-5-2 5M18 38L3 35m15 8L4 46m42-8 15-3M46 43l14 3" fill="none"/>',
  dog: '<path fill="#FFF2CD" d="M10 28Q10 10 32 10Q54 10 54 28V39Q54 56 32 57Q10 56 10 39Z"/><path fill="#AF633F" d="M22 12Q8 5 3 28T15 39Z M42 12Q56 5 61 28T49 39Z"/><path fill="#D98D57" d="M34 28Q40 15 46 23T45 40Q31 39 34 28Z" stroke="none"/>',
};
export const face = kind => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#122C36" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${faces[kind]}<g fill="#122C36"><circle cx="23" cy="31" r="2"/><circle cx="41" cy="31" r="2"/><path d="M28 37h8l-4 4z"/></g><path fill="none" d="M24 44q4 5 8-2 4 7 8 2"/></g></svg>`;
const paw = '<svg aria-hidden="true" viewBox="0 0 30 27" fill="currentColor"><ellipse cx="4" cy="11" rx="3" ry="4"/><ellipse cx="11" cy="5" rx="3" ry="4"/><ellipse cx="19" cy="5" rx="3" ry="4"/><ellipse cx="26" cy="11" rx="3" ry="4"/><path d="M6 22q0-4 5-9t9 0q8 8 3 12c-3 2-6-2-9-1s-8 4-8-2"/></svg>';
const heading = '<div class="word-gates"><b>Barking</b><b>Purring</b></div>';
function guesses(s) {
  const ready = s.cat && s.dog;
  const rows = cats.map(kind => `<div class="pick-ending"><span>${face(kind)}${names[kind]}</span>${words.map(word => `<button type="button" data-act="${kind}" data-value="${word}" aria-label="${names[kind]} will be ${word}" aria-pressed="${s[kind] === word}">${paw}${word}</button>`).join('')}</div>`).join('');
  return {
    goal: 'Both sentences end in “barking”. Predict where each will land if we make one huge correction.',
    board: look(`<div class="paw-board"><p>The cat <mark>is</mark> barking. The dog <mark>is</mark> barking.</p>${rows}</div>`)
      + (ready ? go('step','leap','Try the giant correction') : '<p class="sub">Put one paw print in each row to mark your prediction.</p>'),
    head: ready ? 'Test your prediction.' : 'Can fixing the cat make the dog purr?',
    copy: ready ? `<p>You expect ${quote([s.cat,s.dog])}. We’ll train on “The cat is purring” and “The dog is barking” together.</p>`
      : '<p>The cat is wrong. The dog is right. Both use a shared clue, <b>“is”</b>. Pushing that clue towards “purring” helps the cat but also pulls the dog along.</p><p>The <b>learning rate</b> sets how far the training program moves the weights for the same push. We’ll start with an unusually large rate.</p>',
  };
}
function race(s) {
  const run = laps[s.gait], now = run[s.round];
  const lanes = now.lines.map(({chance,guess}, i) => {
    const marks = run.slice(0, s.round).map(t => `<i style="left:${t.lines[i].chance*100}%">${paw}</i>`).join('');
    return `<div class="animal-lane"><div><span>${names[cats[i]]} is <b>${guess}</b></span><span class="sub">Target · ${now.lines[i].printed}</span></div><div class="animal-field" aria-hidden="true"><div>${marks}<span style="left:${100*chance}%">${face(cats[i])}</span></div></div></div>`;
  }).join('');
  return `<div class="animal-race${s.at === 1 && !s.began ? ' first-leap' : ''}" style="--before:${laps.leap[0].lines[0].chance*100}%">${heading}${lanes}</div>`;
}
const trail = (id, upto) => `<div class="paw-trail">${cats.map((kind,i) => `<span>${names[kind]}</span><div>${laps[id].slice(0,upto+1).map(t => `<span class="${t.lines[i].guess}">${t.lines[i].guess === 'purring' ? 'Purr' : 'Bark'}</span>`).join('')}</div>`).join('')}</div>`;
const controls = s => `<div class="row">${choice('play',s.running ? 'pause':'resume', s.running ? 'Pause' : 'Resume')}${choice('play','finish','See the whole trail')}</div>`;
function leap(s) {
  const arrived = s.round === 4, once = s.round === 1 && !s.began;
  const matched = s.cat === 'purring' && s.dog === 'purring';
  return {
    goal: 'Each animal moves towards the ending the model favours. The middle line is where its choice changes.',
    board: look(race(s) + trail(s.gait,s.round)) + (once ? go('play','resume','Let it correct itself again') : arrived ? go('step','coach','Try a different stride') : controls(s)),
    head: once ? (matched ? 'You saw the overshoot coming.' : 'The dog crossed over too.') : arrived ? 'Back to barking. Again.' : 'Watch the dog pull the cat back.',
    copy: once ? `<p>You predicted ${quote([s.cat,s.dog])}. After the leap both are purring. The cat is fixed, but the shared change went too far for the dog.</p><p>Now the dog needs a correction in the other direction. What will the same big rate do?</p>`
      : '<p>Both cats and dogs get a vote on every step. The bigger mistake pushes harder. Each leap swings the shared weights too far the other way.</p><p>Follow the trail from left to right. The model keeps swapping which sentence it gets wrong.</p>',
  };
}
function coach(s) {
  const finished = s.round === 4, active = s.round > 0 && !finished;
  const compare = s.tried.length === 3;
  const done = compare && Boolean(s.kept) && finishes(laps[s.kept]);
  const start = s.round === 0;
  const small = s.gait === 'tiptoe';
  const actions = Object.keys(gaits).filter(id => !s.tried.includes(id)).map(id => {
    const gap = id === 'walk' ? 42 : 13;
    return `<button type="button" class="stride-choice" data-act="run" data-value="${id}"><span aria-hidden="true">${[0,1,2].map(i=>`<i style="left:${i*gap}%">${paw}</i>`).join('')}</span>${label(id)}</button>`;
  }).join('');
  return {
    goal: done ? 'Same examples. Same starting model. Only the learning rate changed.' : 'Compare two smaller strides. Give each copy the same practice time as the giant leaps.',
    board: look((compare ? '' : race(s)) + (compare ? s.tried.map(id=>`<div class="run-record"><b>${label(id)}</b>${trail(id,4)}</div>`).join('') : start ? '' : trail(s.gait,s.round)))
      + (active ? controls(s) : done ? '' : compare ? `<p>Which copy would you keep for both sentences?</p><div class="row">${s.tried.map(id=>choice('keep',id,label(id),{on:id===s.kept})).join('')}</div>` : `<div class="stride-options">${actions}</div>`),
    head: done ? 'Walking steps kept both endings right.' : compare ? (s.kept ? 'Check the end of that trail.' : 'Which pair stays right?') : start ? 'Will a smaller step help?' : active ? label(s.gait) : small ? 'The cat is still barking.' : 'This stride separates them.',
    copy: done ? '<p>With tiny steps the cat moved towards purring but ran out of practice time. Giant leaps kept undoing the last correction. Walking steps got both endings right and kept them apart.</p><p>That’s why people tuning a model watch how its mistakes change over time. A rate that works here could be too high or too low for a different model.</p>'
      : compare ? (s.kept === 'tiptoe' ? '<p>You chose tiny steps. Both trails still end in a bark. The cat needed more practice time.</p>' : s.kept === 'leap' ? '<p>You chose giant leaps. Notice how the dog purrs every time the cat does. A different animal is wrong at every step.</p>' : '<p>Follow each pair of trails from left to right. Find the one where the cat keeps purring and the dog keeps barking after another correction.</p>')
      : start ? '<p>Each stride starts from the same barking pair. Choose a trail to run first. Look for an ending that stays right after the next correction.</p>'
      : active ? '<p>The same two lines teach the model each time. The paw prints show its earlier predictions.</p>'
      : small ? '<p>The cat moved a little on every step, but never got far enough to change its answer. Try a longer stride.</p>'
      : '<p>The cat crossed the line and the dog stayed on its side. Would an even smaller step work in the same time?</p>',
    done,
  };
}
function advance(s,round) {
  return {...s, round, running:round<4, tried:round === 4 && !s.tried.includes(s.gait) ? [...s.tried,s.gait] : s.tried};
}
export const stride = {
  needs: [],
  puzzle: { commit:['step'], reveals:[{text:'After the leap both are purring', invented:true}] },
  start: () => ({at:0,cat:'',dog:'',gait:'leap',round:0,began:false,running:false,tried:[]}),
  act(s,action,value) {
    if (!s.at) {
      if (cats.includes(action) && words.includes(value) && value !== s[action]) return {...s,[action]:value};
      if (action === 'step' && value === 'leap' && s.cat && s.dog) return {...s,at:1,round:1};
      return s;
    }
    if (action === 'step' && value === 'coach' && s.at === 1 && s.round === 4) return {...s,at:2,round:0};
    if (action === 'run' && s.at === 2 && [0,4].includes(s.round) && Object.hasOwn(gaits,value) && !s.tried.includes(value)) return {...s,gait:value,round:1,began:true,running:true};
    if (action === 'keep' && s.at === 2 && s.tried.length === 3 && s.tried.includes(value) && s.kept !== value && (!s.kept || !finishes(laps[s.kept]))) return {...s,kept:value};
    if (action === 'tick' && s.running) return advance(s,s.round+1);
    if (action === 'play' && s.round > 0 && s.round < 4) {
      if (value === 'resume' && !s.running) return {...s,running:true,began:true};
      if (value === 'pause' && s.running) return {...s,running:false};
      if (value === 'finish' && (s.at === 2 || s.began)) return advance(s,4);
    }
    return s;
  },
  draw(s) { return {path,at:s.at,actions:'',done:false,hint:'Two endings · trained in your browser',pulse:s.running ? 1210 : 0,...[guesses,leap,coach][s.at](s)}; },
  tell(s) { const view = this.draw(s); return view.head+' '+(s.at ? quote(laps[s.gait][s.round].lines.map(l=>l.guess))+'. ' : '') + view.copy.replace(/<[^>]*>/g,''); },
};
