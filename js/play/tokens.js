// A new word stops a model that knows only whole words. The reader compares two fixes, then builds pieces.
// The first key is an experiment on three words. The saved list comes from tools/joins.py.
import { escape } from '../html.js';
import { choice, field, go, look, more, quiet, slip } from '../kit.js';
import { join, letters } from '../lab.js';

const path = ['A word it can’t read', 'Make a key', 'Read the new word'];
const sample = 'tea tea teapot';
const message = 'Your teacup is ready';
// An example list of whole words. The number is the place on the list.
const wholeWords = { Your: 1, is: 2, ready: 3 };
const target = ' teacup';
const sign = piece => piece.replaceAll(' ', '␣');
const row = html => `<div class="row">${html}</div>`;
const numbered = (name, items) => slip(name, `<div class="input-pieces">${items.map(([piece, id]) => `<span${id ? '' : ' class="unknown"'}>${escape(sign(piece))}<b>${id ?? '?'}</b></span>`).join('')}</div>`);
const faces = [' teapot', 'c', ' tea', 'up', ' mug'];

// How often two letters stand side by side in all the notes, counted here.
const counted = new WeakMap();
export const pairCounts = (pages) => {
  if (!counted.has(pages)) {
    const pairs = new Map();
    for (const page of pages) for (const word of letters(page)) for (let i = 1; i < word.length; i += 1) pairs.set(word[i - 1] + word[i], (pairs.get(word[i - 1] + word[i]) || 0) + 1);
    counted.set(pages, pairs);
  }
  return counted.get(pages);
};

// The boxes below are an illustration with a complete byte alphabet, not the recorded model's vocabulary.
const bytes = new TextEncoder();
const alphabets = new WeakMap();
// ByteLevel maps each UTF-8 byte to one initial symbol. The trainer used no
// initial alphabet, so only bytes in the training notes had symbols to merge.
export function missingBytes(text, pages) {
  if (!alphabets.has(pages)) alphabets.set(pages, new Set(bytes.encode(pages.join(''))));
  const known = alphabets.get(pages);
  return [...new Set([...text].filter(c => bytes.encode(c).some(b => !known.has(b))))];
}
const cost = (piece) => (/^[\x00-\x7f]+$/.test(piece) ? 1 : bytes.encode(piece).length);
export const cut = (text, joins) => joins.reduce(join, letters(text));
export const size = (words) => words.flat().reduce((sum, p) => sum + cost(p), 0);
const boxes = (words, recent = '', limit = Infinity) => {
  let i = 0;
  return `<div class="cut print-keys">${words.map(word => `<span class="word">${word.map(piece =>
    `<i class="${++i > limit ? 'over' : piece === recent ? 'new' : piece.length > 1 ? 'old' : ''}">${escape(sign(piece))}${cost(piece)>1 ? `<sub>${cost(piece)}</sub>` : ''}</i>`
  ).join('')}</span>`).join('')}</div>`;
};
const space = quiet('␣ stands for a space. Every box takes one place.');
// The letters stay in place on the paper while the keycaps travel together.
function printer(text, tiles, active = '') {
  const size = tiles.length, step = Math.min(72,636/size);
  const x = i => 352+(i-(size-1)/2)*step;
  const keys = tiles.map((k,i) => {
    const start = tiles.slice(0,i).join('').length;
    const left = 352+(start-(text.length-1)/2)*Math.min(72,636/text.length);
    const combined = k===active;
    const signs = [...sign(k)].map((c,j) => `<text x="${(j-(k.length-1)/2)*16}" y="7" style="--gap:${j===0?-14:14}px">${escape(c)}</text>`).join('');
    return `<g transform="translate(${x(i)} 178)"><g class="stamp-key${combined?' united':''}" style="--from:${left-x(i)+(combined?21:0)}px;--delay:${i*44}ms">
      <path d="M0 -21V-45" stroke="#142f36" stroke-width="5"/><rect x="${3-step/2}" y="-18" width="${step-6}" height="48" rx="8" fill="#142f36"/>
      <rect x="${3-step/2}" y="-24" width="${step-6}" height="47" rx="8" stroke="#142f36" stroke-width="2.6" fill="${combined?'#ffbe48':'#fff9df'}"/>
      ${signs}</g></g>`;
  }).join('');
  return `<figure class="key-press" data-key="typing-${escape(active||text)}"><svg viewBox="0 0 704 244" role="img" aria-label="${escape(text)}. Keys: ${escape(tiles.map(sign).join(', '))}.">
    <rect x="5" y="58" width="694" height="180" rx="23" fill="#142f36"/><rect x="25" y="35" width="654" height="88" rx="20" fill="#356aca" stroke="#142f36" stroke-width="4"/>
    <rect x="72" y="6" width="560" height="125" rx="6" fill="#fff9df" stroke="#142f36" stroke-width="3"/><path d="M84 93H620" stroke="#c9cabc" stroke-width="2" stroke-dasharray="6 4"/>
    <text class="ink-line" x="352" y="75">${escape(text)}</text>
    <path d="M18 127Q18 110 38 110H666Q686 110 686 127V208Q686 224 666 224H38Q18 224 18 208Z" fill="#96d7c2" stroke="#142f36" stroke-width="3"/>
    <rect x="53" y="120" width="598" height="10" rx="5" fill="#142f36"/>
    <g class="carriage"><path d="M0 113l-10 15h20z" fill="#ee6a3f" stroke="#142f36" stroke-width="2"/></g>${keys}</svg></figure>`;
}
const metal = (act,v,face,label,on) => `<button type="button" class="metal-key" data-act="${act}" data-value="${escape(v)}" aria-label="${escape(label)}"${on===undefined?'':` aria-pressed="${on}"`}>${escape(face)}</button>`;
function keyboard(s) {
  const keys = letters(sample), after = s.pair && join(keys,[...s.pair]);
  const options = `<div class="key-bed">${['te','po'].map(p=>metal('pair',p,p,'Make a “'+p+'” key',s.pair===p)).join('')}</div>`;
  const replaced = after && after.flat().filter(p => p === s.pair).length;
  return {
    goal: 'Give two letters that often stand together one key.',
    hint: 'A pretend printing machine · one key per piece',
    board: look(printer(sample,(after||keys).flat(),s.pair) + quiet('␣ prints a space. The sheet stays the same as the keys change.')) +
      `<p>${after ? 'Compare the other key or keep this one.' : 'Which pair could you reuse more often on this line?'}</p>` + options +
      (after ? go('step','new','Read “teacup” with a longer list') : ''),
    head: !after ? 'What if a key could print two letters?' : s.pair === 'te' ? 'One key helped three times.' : 'Your new key helped once.',
    copy: !after ? '<p>Start with single letters, so nothing is missing. Then join a pair that often stands together. The text gets shorter to read.</p>' :
      `<p>Your “${s.pair}” key saved ${replaced===1 ? 'one number. “te” would save three because it also starts both copies of “tea”.' : 'three numbers. “po” would save just one, inside “teapot”.'}</p><p><b>The text stayed the same.</b> Join the next pair, and the next, and whole words like “tea” become one piece.</p>`
  };
}

// Show the actual merges that applied to this word, in training order.
export function trail(line, joins) {
  const used = [];
  let current = letters(line);
  for (const [a,b] of joins) {
    const next = join(current,[a,b]);
    if (next.flat().length !== current.flat().length) used.push([a,b]);
    current = next;
  }
  return used;
}
const joinLog = joins => more('How did “␣mug” get its own key?',
  '<p>The builder kept joining the most common neighbours in the notes. These are the joins that made this key.</p>' +
  trail(' mug',joins).map(([a,b])=>`<p>${escape(sign(a))} + ${escape(sign(b))} → <b>${escape(sign(a+b))}</b></p>`).join(''));
function stuck(s) {
  const list = message.split(' ').map(w => [w, wholeWords[w]]);
  const spelled = cut(message, []), many = size(spelled);
  const options = `<p>${s.fix ? 'Try the other idea or go on.' : 'How would you fix it?'}</p>` +
    row([['words', 'Put every word on the list'], ['letters', 'Use single letters']].map(([id, words]) => choice('fix', id, words, { on: s.fix === id })).join(''));
  const seen = s.fix === 'letters' ? slip('The message in single letters', boxes(spelled) + space) :
    s.fix === 'words' ? slip('Still missing from the list', '<div class="cut"><span class="word"><i class="over">teacups</i></span><span class="word"><i class="over">Teaccup</i></span><span class="word"><i class="over">Zoë</i></span><span class="word"><i class="over">brrr</i></span></div>') : '';
  return {
    goal: 'The model has no number for “teacup”. Choose how you would fix that.',
    hint: 'A list of whole words, like the one your own model has',
    board: numbered('What the model gets', list) + (seen && look(seen)) + options + (s.fix ? go('step', 'key', 'Look for something in between') : ''),
    head: !s.fix ? 'It can’t read “teacup”.' : s.fix === 'words' ? 'The list would never be finished.' : 'Now it can read anything, slowly.',
    copy: !s.fix ? '<p>A model works with numbers. Each word on its list has one.</p><p>“teacup” isn’t on the list, so the model gets nothing for it.</p>' :
      s.fix === 'words' ? '<p>People make typos, use names and invent words. However long the list is, the next message can bring a word that isn’t on it.</p>' :
        `<p>There are only a few letters, so nothing is missing. But this short message now takes ${many} numbers instead of ${list.length}. Every text would be that much longer to read.</p>`
  };
}

function invent(s,{joins:{joins,demo}}) {
  const printed = s.parts.join(''), result = printed === target;
  if (!result) return {
    goal: 'Build “␣teacup” from pieces that are on the list.',
    board: slip('The word it couldn’t read, with its space', '␣teacup') +
      look(slip('Your pieces so far', s.parts.length ? boxes([s.parts]) : 'Nothing yet') +
        (s.miss ? `<p>“${escape(sign(printed+s.miss))}” would take you away from “␣teacup”. Try a key that matches the next letters.</p>` : '')) +
      '<p>Which piece comes next?</p>' + `<div class="key-bed">${faces.map(part => metal('key',part,sign(part),'Print '+part.replace(' ','space then '))).join('')}</div>` + space +
      choice('example','show','Show me') + joinLog(joins),
    hint: 'A real list, built from thousands of notes',
    head: '“teacup” isn’t on this list either.',
    copy: '<p>We joined pairs about a thousand times, as you just did. The list has common words, parts of words and single letters.</p>'
  };
  const own = cut(s.line,joins);
  // The recorded pieces and numbers of the message from the first step.
  const [ready] = Object.values(demo), at = (item, i) => [item.pieces[i], item.ids[i]];
  const sentence = [at(ready,0), ...demo[target].pieces.map((_,i) => at(demo[target],i)), at(ready,2), at(ready,3)];
  return {
    goal: 'Compare this with the first step. Every piece has a number now.',
    board: look(numbered('What the model gets now', sentence)) +
      slip('Try your own text',field('line','Text to split into tokens',s.line) +
        (s.line ? boxes(own) + `<p class="round-trip">Back together → ${escape(own.flat().join(''))}</p>` : quiet('Type a word to see its pieces.'))) +
      more('What happens to letters outside these notes?',quiet('This illustration keeps every letter. A small number under a symbol counts its bytes. The original tokenizer had a limited alphabet. See What happened for the difference.')),
    hint: 'The same list of pieces',
    head: 'Now it can read “teacup”.',
    copy: `<p>The word still isn’t on the list, but its pieces are. ${s.worked ? '' : 'You found all three. '}The model gets their numbers.</p><p>A piece with its number is a <b>token</b>. The program that cuts text into tokens is a <b>tokenizer</b>. With one, no word can stop the model.</p>`, done:true,
  };
}

export const pieces = {
  needs: ['joins','pages'],
  puzzle: [
    {commit:['fix'], reveals:[{text:'The list would never be finished', invented:true}]},
    {commit:['pair'], reveals:[{text:'The text stayed the same', invented:true}]},
    {commit:['key','example'], reveals:[{text:'Now it can read “teacup”', invented:true}]}
  ],
  start: () => ({ at:0, fix:'', pair:'', parts:[], miss:'', worked:false, line:'Your teacup is ready.' }),
  act(s,name,value,which,data) {
    if (s.at===0) {
      if (name==='fix' && ['words','letters'].includes(value) && value!==s.fix) return {...s,fix:value};
      if (name==='step' && value==='key' && s.fix) return {...s,at:1};
    }
    if (s.at===1) {
      if (name==='pair' && ['po','te'].includes(value) && value!==s.pair) return {...s,pair:value};
      if (name==='step' && value==='new' && s.pair) return {...s,at:2};
    }
    if (s.at===2 && s.parts.join('')!==target) {
      if (name==='key' && faces.includes(value)) {
        const word=s.parts.join('')+value;
        return target.startsWith(word) ? {...s,parts:[...s.parts,value],miss:''} : {...s,miss:value};
      }
      if (name==='example' && value==='show') return {...s,parts:[...data.joins.demo[target].pieces],worked:true,miss:''};
    }
    if (s.at===2 && s.parts.join('')===target && name==='line') return {...s,line:value.slice(0,70)};
    return s;
  },
  draw(s,data) {
    return {path,at:s.at,actions:'',done:false,...[stuck,keyboard,invent][s.at](s,data)};
  },
  tell(s,data) {
    const v=pieces.draw(s,data);
    return [v.head,s.miss && 'That key does not fit.',s.parts.length ? 'Printed '+s.parts.join('') : '', v.copy.replace(/<[^>]+>/g,' ')].filter(Boolean).join(' ');
  },
};
