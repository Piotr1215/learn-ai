// A deliberately small attention calculation. A matching name gets a
// larger logit. Both contributions reach the screen and add to one.
import { choice, go } from '../kit.js';
const labels = ['blicket','dax'];
export function light(cue, swapped = false) {
  const rays = labels.map(key => Math.exp(key === cue ? 2 : 0));
  return labels.map((key,i) => ({
    key, value: (i === 0) !== swapped ? 'wug' : 'toma', share:rays[i]/(rays[0]+rays[1]),
  }));
}

const figures = {
  wug: '<path fill="#ffc14a" d="M-25-38Q-44-66-52-43Q-51-26-39-21C-66 16-38 37-15 38L-22 49H-1L1 39L10 38L18 49H35L26 34C55 20 57-3 40-24Q54-38 46-54Q28-60 25-42Q0-54-25-38Z"/><circle cx="-16" cy="-9" r="13" fill="#fff9df"/><circle cx="16" cy="-9" r="13" fill="#fff9df"/><g fill="#20333a"><circle cx="-12" cy="-8" r="4"/><circle cx="20" cy="-8" r="4"/></g><path fill="none" d="M-13 14Q0 24 13 14"/>',
  toma: '<path fill="#77d4c2" d="M-33 10Q-75-22-47 20L-37 25L-49 42L-17 37L-14 49H4L5 38L18 36L25 48H43L31 31L49 32L35 11Q54-25 30 1L4-49Q0-54-4-49Z"/><circle cy="-4" r="14" fill="#fff9df"/><circle cx="-3" cy="-4" r="5" fill="#20333a"/><path d="M-16 18Q0 26 15 18M0-51V-60" fill="none"/><circle cy="-64" r="4" fill="#ffb043"/>',
};
const ink = 'stroke="#112f36" stroke-linejoin="round" stroke-linecap="round" stroke-width="3"';
function slide(ray,x) {
  return `<g class="lamp-${ray.value}" transform="translate(${x} 94)" ${ink}>
    <rect x="-55" y="-70" width="110" height="140" rx="8" fill="#fff4d9"/>
    <path d="M-35-70V-89H35V-70M-41 70L-53 93M41 70L53 93" fill="none" stroke-width="6"/>
    <g transform="scale(.68)">${figures[ray.value]}</g>
    <text y="57" class="lamp-slide" text-anchor="middle" stroke="none">${ray.value}</text>
  </g>`;
}
function theatre(cue,swapped) {
  const lamps = light(cue,swapped);
  const x = [73,527];
  const winner = lamps.find(l=>l.key===cue);
  const alt = lamps.map(l=>`${l.key} holds ${l.value}`).join('. ') + (winner ? `. The ${winner.value} is bright. The other picture is faint.` : '. Both pictures shine equally.');
  return `<div class="lantern-theatre"><div class="lamp-names">${lamps.map(l=>`<b class="${cue===l.key ? 'lit' : ''}">${l.key}</b>`).join('')}</div>
    <svg viewBox="0 0 600 200" role="img" aria-label="${alt}">
      <rect x="177" y="13" width="246" height="166" fill="#15242c" stroke="#f8d7a4" stroke-width="5" rx="15"/>
      ${lamps.map((l,i)=>`<path class="light-ray" d="M${x[i]} 70L300 22V170L${x[i]} 120Z" fill="${l.value==='wug'?'#ffcd68':'#90e9d8'}" fill-opacity="${l.share*.6}"/>`).join('')}
      ${lamps.map((l,i)=>`<g class="light-image" transform="translate(${i ? 337:263} 104)" opacity="${l.share}" ${ink}>${figures[l.value]}</g>`).join('')}
      ${lamps.map((l,i)=>slide(l,x[i])).join('')}
    </svg>
    <p>${winner ? `Cue “${cue}” · ${winner.value} brighter, ${lamps.find(l=>l!==winner).value} faint` : 'Both pictures shine equally'}</p></div>`;
}

export function lights(s,swapped=false) {
  const cue = swapped ? s.again : s.cue, both=s.seen.length===2, target=swapped||!s.seen.includes('blicket') ? 'wug' : 'toma';
  const right = swapped ? cue === 'dax' : both;
  const ask = `<p>Which cue will bring <b>${target}</b> to the front?</p><div class="row">${labels.map(key=>choice(swapped?'again':'cue',key,`Send “${key}”`,{on:cue===key})).join('')}</div>`;
  const board = theatre(cue,swapped) + (right ? (swapped ? '' : go('step','1','Try the names with a language model')) : ask);
  const hint = swapped ? 'Attention · the lantern model' : 'Lanterns first · Qwen3 0.6B recording next';
  if (swapped) return { board,hint,done:right,
    goal:'The stagehand swapped the pictures inside the lanterns. The nameplates stayed put. Bring wug back.',
    head:right ? 'The same cue can bring back a different picture.' : cue ? 'The old cue now projects toma.' : 'What changed inside?',
    copy:right ? '<p>“Dax” still lights the same lantern. Now that lantern holds wug. The label helped select a source. The picture determined what came through.</p><p>In a language model, <b>attention</b> mixes information from tokens in view. The words around a token can change what it carries into the next part of the model.</p>' : '<p>Follow the label to the picture behind it. The cue matches a label. The lantern sends whatever is inside.</p>' };
  return { board,hint,
    goal:both ? 'You changed the picture on stage by changing only the cue.' : !cue ? 'Meet wug, the round one, and toma, the pointy one. Both lanterns are on. Make wug brighter.' : `Now bring ${target} forward. The same two slides stay in place.`,
    head:both ? 'The brighter lantern still shares the screen.' : !cue ? 'Which picture should stand out?' : cue==='blicket' ? '“Blicket” brings wug forward.' : '“Dax” brought toma forward first.',
    copy:both ? '<p>The cue you sent is the <b>query</b>. Each lantern’s label is a <b>key</b>. The picture inside is its <b>value</b>.</p><p>Attention compares a query with several keys at once. Better matches contribute more of their values. Watch for both pictures, even when one nearly disappears.</p>' : `${cue ? '' : '<p>“Blicket”, “dax”, “wug” and “toma” are made-up words, and we invented the two creatures as well. You don’t have to know them.</p>'}<p>Above each lantern is its name. Send a cue to both lanterns at once. The better a name matches the cue, the brighter that picture shines.</p><p>Each picture stands for information from an earlier word. The screen stands for the word using it now.</p>`,
  };
}
