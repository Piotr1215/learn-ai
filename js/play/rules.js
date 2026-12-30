// An exact phrase is a run of whole words. Keep the original spelling for the highlights.
import { escape } from '../html.js';
import { choice, choices, go, look, slip } from '../kit.js';

const mail = [
  ['First complaint', 'The handle snapped off.', true],
  ['Another complaint', 'My mug’s handle snapped off in the parcel.', true],
  ['An ordinary question', 'How do I get the sticker off the handle?', false],
];
const words = text => [...text.matchAll(/[\p{L}\p{N}]+/gu)];
export function match(text, phrase) {
  const tokens = words(text);
  const target = words(phrase.toLowerCase()).map(m => m[0]);
  if (!target.length) return null;
  const start = tokens.findIndex((_, i) => target.every((word, j) => tokens[i + j]?.[0].toLowerCase() === word));
  if (start < 0) return null;
  const end = tokens[start + target.length - 1];
  return [tokens[start].index, end.index + end[0].length];
}

const path = ['Read the messages', 'Try Find', 'Break the rule'];
const request = ['The handle snapped off.', 'My mug is not broken. Can I buy a lid?'];
const searchFor = (text, phrase) => {
  const pos = match(text, phrase);
  if (!pos) return { found: false, text: escape(text) };
  const [a,b] = pos;
  return { found: true, text: escape(text.slice(0,a)) + '<mark>' + escape(text.slice(a,b)) + '</mark>' + escape(text.slice(b)) };
};
const run = (text, phrase) => {
  const original = searchFor(text, 'broken');
  const match = original.found ? original : searchFor(text, phrase);
  return { offer: match.found, message: match.text };
};
const checks = phrase => mail.map(([,text]) => searchFor(text, phrase));
const fits = phrase => checks(phrase).every(({ found }, i) => found === mail[i][2]);
const samples = { paint: 'The paint has chipped off.', crack: 'There’s a crack in the base.' };
const input = (act, label, value, note) => `<label class="field" for="f-${act}"><span class="label">${label}</span>
  <input id="f-${act}" type="text" data-act="${act}" value="${escape(value)}" aria-describedby="${note}" maxlength="90" autocomplete="off"></label>`;
// The same spare mug can be placed by a person or dispatched by a match.
const mug = `<svg class="spare-cup" viewBox="0 0 94 76" aria-hidden="true" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round">
  <ellipse cx="46" cy="68" rx="39" ry="5" stroke="none" fill="#132f3644"/>
  <path d="M66 21C99 10 99 55 65 54L62 46C86 47 88 23 64 30Z" fill="var(--gold)"/>
  <path d="M9 13Q38 2 69 13L65 57Q64 68 39 68T13 57Z" fill="var(--gold)"/>
  <path d="M17 28L19 52" stroke="white" stroke-linecap="round"/>
  <ellipse cx="39" cy="13" rx="30" ry="8" fill="#FFFAE4"/>
  <path d="M29 40L38 30L47 40L38 50Z" fill="var(--mint)"/></svg>`;
const dispatch = (label, text, found) => `<div class="rule-letter${found?' assigned':''}"><div><b>${label}</b><p>${text}</p></div>
  <div class="mug-seat" aria-hidden="true">${found?mug:''}</div></div>`;
const reader = (s) => {
  if (!s.read) return {
    goal: 'You have one spare mug. Who needs it? Then see who would get it from a search for “broken”.',
    board: `<div class="spare-counter"><div data-carry="spare" data-value="cup" aria-hidden="true" class="spare">${mug}</div>
      <p>Slide the mug onto a message or tap the message.</p></div>
      <div class="read-mail">${request.map((text,i) => `<button type="button" class="rule-letter" data-act="read" data-value="${i}" data-drop="spare">
      <span><b>${i ? 'Jo' : 'Sam'}</b><span>“${text}”</span></span><i class="mug-seat" aria-hidden="true"></i></button>`).join('')}</div>`,
    hint: 'First you decide · then the search runs', head: 'Could you leave this to a word search?',
    copy: '<p>Imagine hundreds of messages arriving every hour. To save time you could offer a replacement whenever a message contains the word “broken”.</p><p>Would that reach the same people?</p>'
  };
  const findings = request.map(text => searchFor(text, 'broken'));
  const sam = s.read === '0';
  return {
    goal: 'You read for meaning. Find looked for the word “broken”.',
    board: look(dispatch('You picked ' + (sam ? 'Sam' : 'Jo'), request[Number(s.read)],true) +
      dispatch('Find picked Jo', findings[1].text, findings[1].found) + dispatch('Find missed Sam', findings[0].text, findings[0].found))
      + go('step','find','Try a different search'),
    hint: 'The exact search for “broken”', head: 'Find picked the intact mug.',
    copy: (sam ? '<p>You spotted a broken mug without seeing the word “broken”.</p>' : '<p>You and Find picked Jo. Read the word just before “broken”. Jo only wants a lid.</p>') +
      '<p>Two mistakes from one search. It ignored “not” in Jo’s message and missed the snapped handle in Sam’s.</p>'
  };
};

function feedback(phrase, [first, second, question]) {
  const word = escape(phrase.trim());
  if (!words(phrase).length) return ['What should Find look for?', 'Type a word or choose one of the searches below.'];
  if (question) return ['The sticker question gets an offer too.', `“${word}” is in a request for advice. Look for an action that damaged the mug.`];
  if (first && second) return ['This search separates the three.', `“${word}” appears in both complaints. The sticker question doesn’t contain it.`];
  if (first || second) return [first ? 'Only the first complaint matches.' : 'Only the second complaint matches.', 'The customers used different words around the same fault. Try a shorter part of the highlighted text.'];
  if (phrase.trim().toLowerCase() === 'damaged') return ['You can see damage. Find can’t.', '“Damaged” describes both mugs. Neither person actually wrote “damaged”. Find needs the very words on the page.'];
  return ['No literal match.', 'Nobody wrote those exact words. Both complaints say “snapped off”.'];
}

function find(s) {
  const results = checks(s.phrase);
  const [head, why] = feedback(s.phrase, results.map(x=>x.found));
  const ok = fits(s.phrase);
  const rows = results.map(({ found, text }, i) => `<li><div><span class="label">${mail[i][0]}</span>“${text}”</div><b class="find-send">${found ? mug : ''}<span>${found ? 'Found · offer a mug' : 'No match · no offer'}</span></b></li>`).join('');
  return {
    goal: 'Which words do both complaints have in common? Try a search that skips the sticker question.',
    board: `<div class="rule-maker">${input('phrase', 'Type an exact search or choose a phrase below', s.phrase, 'rule-result')}
      <div class="row find-chips">${['damaged','handle','snapped off'].map(word => choice('try', word, word, { on: word === s.phrase })).join('')}</div>
      <p id="rule-result" role="status">${why}</p></div>` + look(`<ul class="rule-tests">${rows}</ul>`)
      + (ok ? go('step','break','Keep both searches and try a new complaint') : choice('solution','show','Show a working search and why it works')),
    hint: 'Find checks every message as you type', head,
    copy: ok ? `<p>Now you can look for “broken” or “${escape(s.phrase.trim())}”. Would that catch every damaged mug?</p>`
      : '<p>Just like Find in a browser, this checks the text. It offers a mug when it finds the search phrase. Capital letters and punctuation don’t matter here.</p>'
  };
}

function breakRule(s) {
  const tried = run(s.sample,s.phrase);
  if (s.finished) return {
    goal: 'You found both ways a word rule can fail.', done: true,
    board: look(dispatch('Missed real damage · no matching words', tried.message,false)
      + dispatch('Offered a mug by mistake · matched “broken”', run(request[1],s.phrase).message,true)),
    hint: 'Same rule · opposite mistakes', head: 'A word search can’t check the meaning.',
    copy: `<p>You told us the first message describes damage. It contains neither “broken” nor “${escape(s.phrase.trim())}”. The second contains “broken” but says the opposite.</p><p>What if we showed a model examples of who actually needed help? That gives it a chance to learn patterns beyond the exact words.</p>`
  };
  const ready = words(s.sample).length > 0;
  return {
    goal: 'Be the next customer. Describe a fault that this search will miss.',
    board: slip('An offer goes out if the message contains', `“broken” or “${escape(s.phrase.trim())}”`) +
      `<form class="rule-maker">${input('sample', 'Write a complaint or use one of these examples', s.sample,'rule-case')}
       <div class="row find-chips">${choices('use', [['paint','Chipped paint'],['crack','A cracked base']])}</div>
       <div id="rule-case" aria-live="polite">${!ready ? '<p>Find will highlight anything it recognises.</p>' : look(`${dispatch(tried.offer ? 'Found · a replacement goes out.' : 'No match · no replacement.', tried.message, tried.offer)}`)}</div>
       ${ready && !tried.offer ? '<button type="submit" class="primary" data-act="confirm" data-value="damage">This describes damage · finish the test</button>' : ''}</form>`,
    hint: 'You judge the meaning · Find checks the words',
    head: !ready ? 'Can you break your own rule?' : tried.offer ? 'The highlighted words triggered an offer.' : 'Would you still need help?',
    copy: tried.offer ? 'Can you describe the same damage another way? Or try a different fault, like a chip in the paint.' : ready
      ? 'If your message reports damage, you’ve found a real complaint this rule would miss. Only you can decide that here.'
      : 'Your rule worked for two broken handles. Think about other ways a mug could arrive damaged. You can try your own wording or pick an example.'
  };
}

export const rules = {
  puzzle: [
    { commit: ['read'], reveals: [{ text: 'Find picked the intact mug', invented: true }] },
    { commit: ['try','solution','phrase'], reveals: [{ text: 'This search separates the three', invented: true }] },
    { commit: ['sample','use'], reveals: [{ text: 'Would you still need help', invented: true }] }
  ],
  start: () => ({ at: 0, read: '', phrase: 'damaged', sample: '', finished: false }),
  act(s,name,value) {
    if (s.at === 0) {
      if (!s.read && name === 'read' && ['0','1'].includes(value)) return { ...s, read: value };
      if (s.read && name === 'step' && value === 'find') return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (value !== s.phrase && (name === 'phrase' || (name === 'try' && ['damaged','handle','snapped off'].includes(value)))) return { ...s, phrase: value.slice(0,90) };
      if (name === 'solution' && value === 'show') return { ...s, phrase: 'snapped off' };
      if (name === 'step' && value === 'break' && fits(s.phrase)) return { ...s, at: 2 };
    }
    if (s.at === 2 && !s.finished) {
      if (name === 'sample') return { ...s, sample: value.slice(0,90) };
      if (name === 'use' && Object.hasOwn(samples,value)) return { ...s, sample: samples[value] };
      if (name === 'confirm' && value === 'damage' && words(s.sample).length && !run(s.sample,s.phrase).offer) return { ...s, finished: true };
    }
    return s;
  },
  draw(s) { return { path, at:s.at, actions:'', done:false, ...[reader,find,breakRule][s.at](s) }; },
  tell(s) { const v = rules.draw(s); return `${v.head} ${v.copy.replace(/<[^>]+>/g, ' ')}`; },
};
