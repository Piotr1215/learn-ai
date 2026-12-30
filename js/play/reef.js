// The labels are invented. The cameras really do classify each fish in the browser.
import { choice, go, look } from '../kit.js';
import { score, train } from '../math.js';

const path = ['Choose a test', 'Open the field tag', 'Change the picture', 'A fresh dive'];
const photo = (gold, striped, fork) => ({ clues: [+gold, +striped, +fork], reef: !!fork });
export const album = [photo(1,1,1), photo(0,0,1), photo(1,0,0), photo(0,1,0)];
export const dive = photo(1,1,0), fresh = photo(0,1,1);
const home = reef => reef ? 'Reef' : 'Cove';
const closest = (x, y) => x.clues.reduce((d, v, i) => d + (v !== y.clues[i] ? (i === 2 ? 1 : 2) : 0), 0);
export const cameras = set => {
  const w = train([0,0,0,0], set, 'reef', 1, 120);
  return {
    jade: x => score(w, x.clues) >= .5,
    amber: x => set.reduce((best,p) => closest(x,p) < closest(x,best) ? p : best).reef,
  };
};
const first = cameras(album), taught = cameras([...album,dive]);
export const swap = (fish, i) => photo(...fish.clues.map((x,j) => i === j ? 1-x : x));
const names = ['Colour','Markings','Tail'];
function fish(photo) {
  const [gold, stripes, fork] = photo.clues;
  const name = [gold ? 'gold' : 'blue', stripes ? 'striped' : 'spotted', fork ? 'forked tail' : 'round tail'].join(', ');
  const colour = gold ? '#FFBE48' : '#83CEF6';
  return `<svg class="reef-fish" role="img" aria-label="${name}" viewBox="0 0 220 124"><g stroke="#113846" stroke-width="3.5" stroke-linejoin="round" fill="${colour}">
    <path d="M75 41Q67 14 92 8Q110 10 151 38M95 92L87 113Q132 114 142 88"/>
    <path class="reef-tail" d="${fork ? 'M56 61Q25 23 5 19L23 61 5 103Q25 98 56 66Z' : 'M56 61Q20 -8 6 59Q16 136 56 66Z'}"/>
    <path d="M39 62Q85 6 160 31Q193 42 204 60L197 67 202 72Q133 128 39 62Z"/>
    <g fill="#205566" stroke="none">${stripes ? '<path d="M66 39q6-5 15-7q13 28 2 54l-14-6q14-18-3-41m33-12l16-2q13 33 0 70l-15-3q10-37-1-65m34 0l11 1q14 30 3 65l-12 2q10-35-2-68"/>' : '<circle cx="77" cy="58" r="10"/><circle cx="107" cy="44" r="8"/><circle cx="107" cy="76" r="8"/><circle cx="135" cy="57" r="10"/>'}</g>
    <path d="M155 39q-12 23 4 43M121 60Q86 53 89 71q9 13 32-11" fill="${colour}"/>
    <circle cx="177" cy="52" r="9" fill="#FFFCE7"/><circle cx="180" cy="53" r="3" fill="#143044"/>
  </g></svg>`;
}
const dives = (f, field = '', caption = '') => `<div class="reef-tank"><span>${caption}</span><div class="reef-swim">${fish(f)}</div>${field ? `<strong>Field tag · ${field}</strong>` : ''}</div>`;
const albumCards = shuffled => `<div class="reef-album">${(shuffled ? [album[3],album[2],album[0],album[1]] : album).map(f => `<div>${fish(f)}<b>${home(f.reef)}</b></div>`).join('')}</div>`;
const results = (model, f) => `<div class="reef-results">${Object.entries(model).map(([id, fn]) => `<div><span>${id === 'jade' ? 'Jade' : 'Amber'} camera</span><strong>${home(fn(f))}</strong></div>`).join('')}</div>`;
const line = words => `<div class="row">${words}</div>`;

function choose(s) {
  return { goal: 'Two cameras label fish pictures by where they were taken. How would you find out which camera to take on a dive?',
    board: look('<p class="label">Practice album · locations recorded by the diver</p>' + albumCards(s.again) + '<p>Both cameras get every label in this album right.</p>') +
      line((s.again ? '' : choice('test','old','Try the album in a new order')) + choice('test','new','Open a sealed dive photo')),
    hint: 'Invented fish · both models run in this browser', head: s.again ? 'Same fish. Still a tie.' : 'A perfect score for both.',
    copy: s.again ? '<p>Shuffling the photos leaves every picture familiar. Even a camera that just remembers the labels would pass. What could catch it out?</p>' : '<p>One camera may have learned something that works on new fish. The other might simply recognise the photos. You have a sealed photo from a dive neither camera saw.</p><p>Which test could tell them apart?</p>' };
}
function inspect(s) {
  const verdict = s.pick === 'jade', picked = !!s.pick;
  const work = dives(dive, s.open ? home(dive.reef) : '', 'From the sealed envelope') + results(first, dive);
  return { goal: 'Each camera sees the same fish. The diver wrote the location on a tag before sealing the envelope.',
    board: look(work) + (!s.open ? go('field','show','Turn over the diver’s tag') : picked ? go('step','2','Find what the cameras noticed') :
      '<p>Which camera does this new evidence favour?</p>' + line(choice('choose','jade','Jade') + choice('choose','amber','Amber'))),
    hint: 'Held-out data · outside the practice album', head: !s.open ? 'The cameras disagree.' : !picked ? 'The diver saw it in the cove.' : verdict ? 'Jade recognised a new fish.' : 'Amber was right in practice.',
    copy: !s.open ? '<p>The gold stripes look familiar. The cameras point to different places. The tag is an independent way to check them.</p>' : !picked ? '<p>Now you have evidence the practice album couldn’t give you. Compare the tag with each camera’s answer.</p>' :
      `<p>${verdict ? 'Your camera’s label matches the field tag.' : 'Your camera chose the reef, but the tag says Cove.'} One new photo breaks the tie. It can’t tell you if Jade was just lucky.</p><p>Try changing one feature of the fish at a time.</p>` };
}
function edit(s) {
  const changed = s.changed !== null, f = changed ? swap(dive,s.changed) : dive;
  const ready = s.seen.includes(2) && s.seen.some(i => i !== 2);
  const variants = names.map((word,i) => choice('swap',String(i),word,{on:s.changed === i})).join('');
  return { goal: 'Make a new fish. Change either the tail or the coat, each time starting from the same photo.',
    board: look(dives(f,'',changed ? names[s.changed] + ' changed' : 'Original photo') + results(first,f) + (changed ? `<p class="reef-original">${fish(dive)} Original · Jade chose Cove, Amber chose Reef</p>` : '')) + line(variants)
      + (ready ? go('teach','add','Add the missed photo to the album') : ''),
    hint: 'A drawing · no diver’s tag for the edits',
    head: !changed ? 'Which feature moves which camera?' : s.changed === 2 ? 'Jade changed its answer.' : 'Amber changed its answer.',
    copy: !changed ? '<p>For the original, Jade said “Cove” and Amber said “Reef”. See if you can change each camera’s mind separately.</p>' :
      `<p>${s.changed === 2 ? 'The forked tail moved Jade from Cove to Reef. Amber still sees a gold, striped fish.' : 'The new coat moved Amber from Reef to Cove. Jade still sees a round tail.'}</p>${ready ? '<p>Amber copies the most similar picture, giving the coat more weight than the tail. It fits the album perfectly and fails on the dive. Can we fix it by adding that missed photo?</p>' : s.changed === 2 ? '<p>Now keep the original tail and change the colour or markings.</p>' : '<p>Now keep the original coat and change the tail.</p>'}` };
}
function testAgain(s) {
  const end = s.check === 'fresh', f = end ? fresh : dive;
  return { goal: 'The old test photo is now a training example. Where can you still get an independent check?',
    board: look(dives(f,home(f.reef),end ? 'Another dive · sealed until now' : 'Former test photo · now in the album') + results(taught,f)) +
      (end ? '' : line((s.check ? '' : choice('check','same','Use the same dive again')) + choice('check','fresh','Open a different dive'))),
    hint: 'After more training', head: end ? 'The tie disappears again.' : s.check ? 'That test is part of the lesson now.' : 'Both cameras now get the cove right.',
    copy: end ? '<p>Jade followed the forked tail to the reef. Amber copied the label of the blue striped fish from the cove. The new one came from the reef.</p><p><b>Overfitting means fitting the practice examples so closely that the pattern fails on fresh ones.</b> Keep some examples out of training. Once you use a test to fix a model, you need a fresh test to judge the fix.</p>' :
      s.check ? '<p>Amber can recognise its new photograph. That tells you it remembers the photo. What happens on a dive neither camera saw?</p>' :
      '<p>Amber learned the exact photo that used to catch it out. Has it learned a better way to recognise fish, or just a longer list?</p>',
    done:end };
}
export const exam = {
  start: () => ({at:0,again:false,open:false,pick:'',changed:null,seen:[],check:''}),
  puzzle: [{ commit:['test'], reveals:[{text:'The cameras disagree',invented:true}] },
    {commit:['swap'],reveals:[{text:'Amber copies the most similar picture',invented:true}]}],
  act(s,name,v) {
    if (s.at === 0 && name === 'test') {
      if (v === 'old' && !s.again) return {...s,again:true};
      if (v === 'new') return {...s,at:1};
    }
    if (s.at === 1) {
      if (name === 'field' && v === 'show' && !s.open) return {...s,open:true};
      if (name === 'choose' && ['jade','amber'].includes(v) && s.open && !s.pick) return {...s,pick:v};
      if (name === 'step' && v === '2' && s.pick) return {...s,at:2};
    }
    if (s.at === 2) {
      const i = Number(v);
      if (name === 'swap' && /^[012]$/.test(v) && i !== s.changed) return {...s,changed:i,seen:[...new Set([...s.seen,i])].sort()};
      if (name === 'teach' && v === 'add' && s.seen.includes(2) && s.seen.some(j => j !== 2)) return {...s,at:3};
    }
    if (s.at === 3 && name === 'check' && s.check !== 'fresh' && (v === 'fresh' || (v === 'same' && !s.check))) return {...s,check:v};
    return s;
  },
  draw(s) { return {path,at:s.at,actions:'',done:false,...[choose,inspect,edit,testAgain][s.at](s)}; },
  tell(s) { const v = exam.draw(s); return [v.head,v.copy.replace(/<[^>]*>/g,' '),v.goal].join(' '); },
};
