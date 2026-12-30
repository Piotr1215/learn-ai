// A comic for two: the reader decides what happens, and an illustrator draws the last picture.
// The illustrator sees only what is in a small frame. Older pictures slide out of it, and nobody says so.
import { choice, go, look } from '../kit.js';

const path = ['Start a comic', 'See what the illustrator sees', 'Pack the frame', 'Retrieve a picture'];
export const hats = { red: 'red', gold: 'yellow', blue: 'blue' };
export const friends = { bird: 'bird', snail: 'snail', cat: 'cat' };
export const scenes = { sea: 'Across the sea', camp: 'A night in a tent', snow: 'Through the snow', cave: 'Into a dark cave' };
// The same visible input produces the same drawing. A missing detail
// uses a stock picture independent of the hidden choices.
const hatName = { ...hats, green: 'green' };
const friendName = { ...friends, rabbit: 'rabbit' };

// What the illustrator can draw from a set of pictures. Whatever is missing gets filled in with something that would suit a comic.
export function drawn(s, seen) {
  const card = seen.includes('card') ? s.card : [], has = (panel, note) => seen.includes(panel) || card.includes(note);
  return { hat: has('hat', 'hat') ? s.hat : 'green', friend: has('friend', 'friend') ? s.friend : 'rabbit', place: seen.includes('scene2') ? s.places[2] : 'town' };
}
export const correct = (s, d) => d.hat === s.hat && d.friend === s.friend && d.place === s.places[2];

const ink = { green: '#178568', red: '#D4523C', gold: '#EDB53F', blue: '#3C78B5' };
const hero = (hat, x = 34, y = 0) => `<g transform="translate(${x} ${y})"><path d="M-13 92c0-16 5-24 13-24s13 8 13 24z" fill="#6B4E71"/><path d="M12 74l10-13" stroke="#6B4E71" stroke-width="5" stroke-linecap="round"/><circle cx="23" cy="59" r="3.6" fill="#F3C9A5"/><circle cy="55" r="13" fill="#F3C9A5"/><circle cx="-4" cy="55" r="1.6"/><circle cx="5" cy="55" r="1.6"/><path d="M-3 61q3.500 3 7 0" fill="none" stroke="#142F36" stroke-width="1.6" stroke-linecap="round"/><path d="M-20 47q20-9 40 0l-1 3q-19-7-38 0z" fill="${ink[hat]}"/><path d="M-11 45c0-20 22-20 22 0q-11-4-22 0z" fill="${ink[hat]}"/><path d="M-11 45q11-4 22 0v-4q-11-4-22 0z" fill="#142F36" opacity=".45"/></g>`;
const pals = {
  rabbit: '<path fill="#FAF2DF" stroke="#483743" stroke-width="1" d="M-10 4 Q-14 -1 -7 -8 Q-14 -25 -8 -24 Q-4 -24 -2 -10 L1 -10 Q4 -25 8 -24 Q13 -22 6 -8 Q13 -1 9 4Z"/><g fill="#382939"><circle cx="-4" cy="-2" r="1.5"/><circle cx="4" cy="-2" r="1.5"/><path d="M-2 0h4l-2 2z"/></g>',
  bird: '<path d="M-9 -7c0-9 13-11 16-3l6 2-6 3c-1 8-9 9-13 5l-8 2z" fill="#4C8D7A"/><circle cx="3" cy="-10" r="1.3" fill="#fff"/><path d="M-2 1v6M3 1v6" stroke="#142F36" stroke-width="1.6"/>',
  snail: '<path d="M-14 6c10 1 18 1 24 0 5-1 5-9 3-15l-3 1c0 6-4 9-9 9z" fill="#D9B382"/><circle cx="-3" cy="-4" r="9" fill="#A65E3A"/><path d="M-3 -4m-5 0a5 5 0 1 1 5 5a3 3 0 1 1-2-5" fill="none" stroke="#F3DCC0" stroke-width="1.8"/><path d="M12 -8l3-6M9 -8l-1-6" stroke="#D9B382" stroke-width="1.6"/>',
  cat: '<path d="M-9 7c-2-10 2-15 9-15s10 6 9 15z" fill="#33424B"/><path d="M-7 -18l3 5h7l4-5 1 9c0 7-15 7-15 0z" fill="#33424B"/><circle cx="-3" cy="-10" r="1.3" fill="#EDB53F"/><circle cx="4" cy="-10" r="1.300" fill="#EDB53F"/><path d="M9 4c8 0 6-9 10-9" fill="none" stroke="#33424B" stroke-width="3" stroke-linecap="round"/>',
};
const pal = (id, x = 70, y = 84, size = 1.25) => `<g transform="translate(${x} ${y}) scale(${size})">${pals[id]}</g>`;
const grounds = {
  road: '<rect width="100" height="100" fill="#CFE6EE"/><circle cx="82" cy="18" r="9" fill="#F7E3A1"/><path d="M0 74q26-13 52-3t48-2v31H0z" fill="#A9C98B"/>',
  sea: '<rect width="100" height="100" fill="#BFE0EA"/><path d="M0 62h100v38H0z" fill="#4E93B0"/><path d="M0 70q8-6 16 0t16 0 16 0 16 0 16 0 20 0M0 82q8-6 16 0t16 0 16 0 16 0 16 0 20 0" fill="none" stroke="#BFE0EA" stroke-width="2"/>',
  camp: '<rect width="100" height="100" fill="#27385C"/><circle cx="78" cy="20" r="8" fill="#F5EBC4"/><path d="M14 18h2M36 10h2M54 26h2M24 38h2M90 42h2" stroke="#F5EBC4" stroke-width="2"/><path d="M0 78h100v22H0z" fill="#3E5B4A"/>',
  snow: '<rect width="100" height="100" fill="#D6DFEA"/><path d="M0 56l22-24 18 18 20-28 40 36v42H0z" fill="#9FB0C6"/><path d="M0 70q50-13 100 0v30H0z" fill="#FBFDFF"/>',
  cave: '<rect width="100" height="100" fill="#6A5A52"/><path d="M8 100C4 40 26 14 52 14s46 28 40 86z" fill="#241D1F"/>',
  town: '<rect width="100" height="100" fill="#F3DDBB"/><path d="M4 80V40l14-12 14 12v40zM36 80V30h22v50zM64 80V46l15-13 15 13v34z" fill="#C98F6B"/><path d="M12 50h8v9h-8zM43 40h8v9h-8zM75 55h8v9h-8z" fill="#FBEFD6"/><path d="M0 80h100v20H0z" fill="#B9A58C"/>',
};
const far = { // the scenes on the way: the hero is there, and too far off to show the hat or the friend
  sea: '<path d="M34 62h32l-6 9H40z" fill="#7A4A34"/><path d="M50 60V30l17 25H50z" fill="#FBF4E4"/>',
  camp: '<path d="M22 82l28-38 28 38z" fill="#D88C4A"/><path d="M50 44l9 38H41z" fill="#FCE3A0"/>',
  snow: '<g fill="#8FA2BA"><ellipse cx="18" cy="92" rx="4" ry="2"/><ellipse cx="29" cy="88" rx="3.600" ry="1.800"/><ellipse cx="39" cy="83" rx="3" ry="1.600"/><ellipse cx="48" cy="79" rx="2.600" ry="1.400"/><ellipse cx="56" cy="75" rx="2" ry="1.200"/></g>',
  cave: '<circle cx="54" cy="66" r="19" fill="#EDB53F" opacity=".25"/><circle cx="54" cy="66" r="9" fill="#EDB53F" opacity=".45"/><circle cx="54" cy="66" r="3" fill="#FFF3CC"/>',
};
const svg = (body, words) => `<svg viewBox="0 0 100 100" role="img" aria-label="${words}">${body}</svg>`;
const pictures = {
  hat: (s) => svg(`${grounds.road}${hero(s.hat, 50)}`, `The hero sets out in a ${hats[s.hat]} hat`),
  friend: (s) => svg(`${grounds.road}${pal(s.friend, 50, 78, 2.1)}`, `A ${friends[s.friend]} comes along`),
  scene: (s, i) => svg(`${grounds[s.places[i]]}${far[s.places[i]]}`, scenes[s.places[i]]),
};
const lastOne = ({ hat, friend, place }) => svg(`${grounds[place]}${hero(hat)}${pal(friend, 72)}`, `The last picture: a ${hatName[hat]} hat, a ${friendName[friend]}, and ${place === 'town' ? 'a town' : scenes[place].toLowerCase()}`);
export const panels = ['hat', 'friend', 'scene0', 'scene1', 'scene2'];
const names = { hat: 'The hero sets out', friend: 'The friend', scene0: 'The first stop', scene1: 'The second stop', scene2: 'The last stop', card: 'Your note' };
const picture = (s, id) => (id.startsWith('scene') ? pictures.scene(s, Number(id[5])) : pictures[id](s));
const note = (s) => `<span class="note" role="img" aria-label="Note with ${s.card.map(k => k === 'hat' ? hats[s.hat] + ' hat' : k === 'friend' ? friends[s.friend] : scenes[s.places[0]]).join(' and ')}">${s.card.includes('hat') ? `<svg viewBox="-24 26 48 28" aria-hidden="true"><path d="M-20 47q20-9 40 0l-1 3q-19-7-38 0z" fill="${ink[s.hat]}"/><path d="M-11 45c0-20 22-20 22 0q-11-4-22 0z" fill="${ink[s.hat]}"/></svg>` : ''}${s.card.includes('friend') ? `<svg viewBox="-18 -20 38 30" aria-hidden="true">${pals[s.friend]}</svg>` : ''}${s.card.includes('stop') ? `<svg viewBox="0 0 100 100" aria-hidden="true">${grounds[s.places[0]]}${far[s.places[0]]}</svg>` : ''}</span>`;
const cel = (body, tone = '') => `<div class="cel ${tone}"${tone === 'rolled' ? ' aria-hidden="true"' : ''}>${body}</div>`;
const have = (s) => [s.hat && 'hat', s.friend && 'friend', ...s.places.map((_, i) => `scene${i}`)].filter(Boolean);

function begin(s) {
  const made = have(s), all = made.length === 5, count = made.length + (s.shown ? 1 : 0), shift = Math.max(0, count - (all && !s.shown ? 2 : 3));
  const reel = `<div class="reel" style="--shift:${shift}"><div class="film">${made.map((id,i) => cel(picture(s, id), i < shift ? 'rolled' : '')).join('')}${s.shown ? cel(lastOne(drawn(s, ['scene1', 'scene2'])), 'new') : all ? cel('<span>?</span>', 'blank') : made.length ? '' : cel('', 'blank')}</div></div>`;
  const pick = (act, list, draw) => `<div class="props">${list.map(([id, words]) => `<button type="button" class="prop" data-act="${act}" data-value="${id}" aria-label="${words}">${draw(id)}</button>`).join('')}</div>`;
  const ask = !s.hat ? pick('hat', Object.entries(hats).map(([id, w]) => [id, `A ${w} hat`]), (id) => `<svg viewBox="-24 26 48 28" aria-hidden="true"><path d="M-20 47q20-9 40 0l-1 3q-19-7-38 0z" fill="${ink[id]}"/><path d="M-11 45c0-20 22-20 22 0q-11-4-22 0z" fill="${ink[id]}"/></svg>`)
    : !s.friend ? pick('friend', Object.entries(friends).map(([id, w]) => [id, `A ${w}`]), (id) => `<svg viewBox="-18 -20 38 30" aria-hidden="true">${pals[id]}</svg>`)
    : !all ? pick('place', Object.entries(scenes).filter(([id]) => !s.places.includes(id)), (id) => svg(`${grounds[id]}${far[id]}`, scenes[id]))
    : !s.shown ? go('ask', 'last', 'Ask the illustrator for the last picture') : go('step', '1', 'Find out what went wrong');
  const text = !s.hat ? ['Who sets out?', '<p>You make up the story. A cartoon illustrator here in your browser will draw the ending. Pick a hat you’ll recognise.</p>']
    : !s.friend ? [`Who comes along with the ${hats[s.hat]} hat?`, '<p>Choose a friend for the journey. The two will stay together to the end.</p>']
    : !all ? [s.places.length ? `${scenes[s.places.at(-1)]}. And then?` : `Where do the hero and the ${friends[s.friend]} go first?`, '<p>The new picture goes to the end of the strip. Hat and friend are too far off to see here, but you know they’re there.</p>']
    : !s.shown ? ['How does it end?', `<p>You tell the illustrator: “They’ve reached the last stop. Draw the hero and the friend there, waving.”</p><p>Imagine the picture before you ask for it. What has to be in it?</p>`]
    : ['The place is right. Who are these two?', `<p>You had chosen a ${hats[s.hat]} hat and a ${friends[s.friend]}. The illustrator drew a green hat and a rabbit. You can still scroll back through the story. What could the illustrator see?</p>`];
  return { goal: 'Make up a short comic. The illustrator draws the last picture.', board: look(reel + ask), hint: 'A comic for two', head: text[0], copy: text[1] };
}

function sides(s) {
  const theirs = s.side === 'theirs', both = s.sides.length === 2;
  const page = `<div class="bothways${theirs ? ' shut' : ''}">${panels.map((id,i) => cel(picture(s, id), theirs && i < 3 ? 'rolled' : '')).join('')}${cel(lastOne(drawn(s, ['scene1', 'scene2'])), 'new')}<div class="shutter" aria-hidden="true"></div></div><p class="sr" role="status">${theirs ? 'Only the last two stops and the new picture can be seen.' : 'All six pictures can be seen.'}</p>`;
  return { goal: 'Look at the comic from both sides of the table.',
    board: look(page + `<div class="row">${choice('side', 'yours', 'Your whole comic', { on: !theirs })}${choice('side', 'theirs', 'The illustrator’s view', { on: theirs })}</div>`) + (both ? go('step', '2', 'Help the illustrator') : ''),
    hint: 'One comic, two places at the table', head: theirs ? 'The first pictures aren’t there.' : 'You can see the whole story.',
    copy: theirs ? '<p>The illustrator works through a frame with room for three pictures, and the new one needs a place, too. Once the frame was full, each new picture pushed the oldest one out.</p><p>Nobody told either of you. So the illustrator filled in a hat and a friend that would suit a comic.</p>' : '<p>The hat and the friend are in your strip. Why didn’t they turn up in the last picture? Look through the illustrator’s frame.</p>' };
}

function pack(s) {
  const seen = s.frame, d = s.result && drawn(s, seen), ok = d && correct(s, d);
  const slots = [0, 1, 2].map((i) => (d && i === seen.length ? cel(lastOne(d), 'new') : seen[i] ? `<button type="button" class="cel" data-act="take" data-value="${seen[i]}" aria-label="${names[seen[i]]}. Take it out of the frame">${seen[i] === 'card' ? note(s) : picture(s, seen[i])}</button>` : cel('', 'blank'))).join('');
  if (ok) return { goal: 'Your note saved a space for the last scene.', board: look(`<div class="slots">${slots}</div>`) + go('step','3','Make a postcard from the first stop'),
    hint: 'The strip is the saved chat', head: 'The frame is the context window.',
    copy: '<p>The model can use the text the app puts in the frame. The answer needs room there too.</p><p>You kept the hat and the friend together in a summary. What if the next question needs a detail you left out?</p>' };
  const drawer = panels.filter((id) => !seen.includes(id)).map((id) => `<button type="button" class="cel" data-carry="panel" data-act="put" data-value="${id}" aria-label="${names[id]}. Put it into the frame">${picture(s, id)}</button>`).join('');
  const held = seen.includes('card'), full = seen.length === 3;
  const place = !s.card.length ? '<p class="sub">Pick what to write on it.</p>' : held ? '<p class="sub">Your note is in the frame. It takes one of the three places.</p>'
    : full ? '<p class="sub">The frame is full. Take a picture out to make room for the note.</p>'
    : `<button type="button" class="note-in" data-carry="panel" data-act="put" data-value="card"><span class="cel">${note(s)}</span><b>Put this note in the frame</b><small>Takes one place</small></button>`;
  const writing = `<div class="note-desk"><div class="row jot"><span>Draw a note with two things:</span>${[['hat', 'the hat'], ['friend', 'the friend'], ['stop', 'the first stop']].map(([id, words]) => choice('jot', id, words, { on: s.card.includes(id) })).join('')}</div>${place}</div>`;
  const wrong = d && [d.hat !== s.hat && 'the hat', d.friend !== s.friend && 'the friend', d.place !== s.places[2] && 'the place'].filter(Boolean).join(' and ');
  const text = d ? [`This time ${wrong} ${wrong.includes(' and ') ? 'are' : 'is'} made up.`, '<p>Look at what was in the frame. What wasn’t there had to be filled in. Take something out and try another way.</p>']
    : s.full ? ['There’s no room left to draw.', '<p>The new picture needs a place in the frame, too. Something has to come out.</p>']
    : ['What does the illustrator need?', '<p>Drag or tap pictures to put them in the frame. Tap one inside to remove it. If you can’t fit what matters, you can draw a small note with two things on it.</p>'];
  return { goal: 'Pack the frame so that the last picture comes out right.', board: look(`<div class="slots" data-drop="panel">${slots}</div><div class="drawer"><span class="label">Your drawer</span><div class="stock">${drawer}</div></div>${writing}`) + (seen.length && !d ? go('ask', 'again', 'Ask for the last picture again') : ''),
    hint: 'Three places in the frame', head: text[0], copy: text[1] };
}

// Retrieval selects an old panel for the new request. Only the note
// and that panel reach the illustrator. The request reserves a reply slot.
function postcard(s) {
  const panel = s.fetched, result = panel && s.places[Number(panel[5])];
  const d = { ...drawn(s, ['card']), place: result || 'town' };
  const done = panel === 'scene0';
  const page = `<div class="slots" data-drop="retrieve">${cel(note(s))}${panel ? cel(picture(s,panel)) : cel('?', 'blank')}<div class="cel new" data-key="post-${d.place}">${lastOne(d)}</div></div>`;
  const strip = panels.slice(2).map((id,i) => `<button type="button" class="cel" data-carry="retrieve" data-act="fetch" data-value="${id}" aria-pressed="${panel === id}" aria-label="Fetch ${scenes[s.places[i]]}">${picture(s,id)}</button>`).join('');
  return { goal: 'Send a postcard from the first stop. The illustrator still has your summary. Fetch one picture to go with it.',
    board: look(`<div class="post-strip"><div class="label">Saved journey · in order</div><div class="stops">${strip}</div></div>
      <div class="post-strip"><div class="label">Sent to the illustrator → postcard</div>${page}</div>`),
    hint: 'Retrieval · bringing a saved detail back into view', done,
    head: done ? 'Same illustrator, different context.' : panel ? 'That place is on the journey, but it came later.' : 'Where did that town come from?',
    copy: done ? '<p>You found an earlier picture and sent it with your question. A chat app can do the same with a passage from a document. The model’s weights stay fixed.</p><p>If a chat misses a detail, paste that passage in and ask again. If the answer gets it right now, the detail may have been out of view before.</p>'
      : panel ? '<p>The postcard matches the place you sent. Look back at the saved strip. Which stop belongs in the frame?</p>'
      : '<p>Your note says who travelled, but leaves out where they started. The illustrator filled the gap with a town. Tap an earlier picture to put that scene back into the request.</p>' };
}

export const memory = {
  needs: [],
  puzzle: [{ commit: ['ask'], reveals: [{ text: 'Who are these two?', invented: true }] }, { commit: ['side'], reveals: [{ text: 'a frame with room for three pictures', invented: true }] }],
  start: () => ({ at: 0, hat: '', friend: '', places: [], shown: false, side: 'yours', sides: ['yours'], frame: [], card: [], result: false, full: false }),
  act(s, act, value) {
    const all = have(s).length === 5;
    if (act === 'hat' && s.at === 0 && !s.hat && Object.hasOwn(hats, value)) return { ...s, hat: value };
    if (act === 'friend' && s.at === 0 && s.hat && !s.friend && Object.hasOwn(friends, value)) return { ...s, friend: value };
    if (act === 'place' && s.at === 0 && s.friend && !all && Object.hasOwn(scenes, value) && !s.places.includes(value)) return { ...s, places: [...s.places, value] };
    if (act === 'ask' && value === 'last' && s.at === 0 && all && !s.shown) return { ...s, shown: true };
    if (act === 'step' && ((value === '1' && s.at === 0 && s.shown) || (value === '2' && s.at === 1 && s.sides.length === 2))) return { ...s, at: Number(value) };
    if (act === 'side' && s.at === 1 && ['yours', 'theirs'].includes(value) && value !== s.side) return { ...s, side: value, sides: ['yours', 'theirs'] };
    if (s.at === 3 && act === 'fetch' && panels.slice(2).includes(value) && s.fetched !== value) return { ...s, fetched: value };
    if (s.at !== 2) return s;
    if (act === 'step' && value === '3' && s.result && correct(s, drawn(s, s.frame))) return { ...s, at: 3, fetched: '' };
    const again = { ...s, result: false, full: false };
    if (act === 'put' && !s.frame.includes(value) && (panels.includes(value) || (value === 'card' && s.card.length))) return s.frame.length < 3 ? { ...again, frame: [...s.frame, value] } : s;
    if (act === 'take' && s.frame.includes(value)) return { ...again, frame: s.frame.filter((x) => x !== value) };
    if (act === 'jot' && ['hat', 'friend', 'stop'].includes(value)) {
      const card = s.card.includes(value) ? s.card.filter((x) => x !== value) : [...s.card, value].slice(-2);
      return { ...again, card, frame: card.length ? s.frame : s.frame.filter((x) => x !== 'card') };
    }
    if (act === 'ask' && value === 'again' && s.frame.length) return s.frame.length === 3 ? { ...s, full: true } : { ...s, result: true, full: false };
    return s;
  },
  draw(s) { return { path, at: s.at, actions: '', done: false, ...[begin, sides, pack, postcard][s.at](s) }; },
  tell(s) { const view = memory.draw(s); return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
