// The first key is an experiment on three words. The saved list comes from tools/joins.py.
import { escape } from '../html.js';
import { choice, choices, field, go, look, more, quiet, slip } from '../kit.js';
import { join, letters } from '../lab.js';

const path = ['Make a key', 'Use a saved list', 'Spell a new word'];
const sample = 'tea tea teapot';
const notices = ['Your mug is ready.', 'Your cup is ready.'];
const target = ' teacup';
const sign = piece => piece.replaceAll(' ', '␣');
const row = html => `<div class="row">${html}</div>`;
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
    goal: 'Make a new key that prints two letters at a time. Leave the words on the paper exactly as they are.',
    hint: 'A pretend printing machine · one box per key',
    board: look(printer(sample,(after||keys).flat(),s.pair) + quiet('␣ prints a space. The sheet stays the same as the keys change.')) +
      `<p>${after ? 'Compare the other key or keep this one.' : 'Which pair could you reuse more often on this line?'}</p>` + options +
      (after ? go('step','list','Try a keyboard built from real notes') : ''),
    head: !after ? 'What if a key could print two letters?' : s.pair === 'te' ? 'One key helped three times.' : 'Your new key helped once.',
    copy: !after ? '<p>Look at “tea” and “teapot”. You have room for one shortcut on the keyboard. It will work everywhere that pair appears.</p>' :
      `<p>Your “${s.pair}” key saved ${replaced===1 ? 'one keystroke. “te” would save three because it also starts both copies of “tea”.' : 'three keystrokes. “po” would save just one, inside “teapot”.'}</p><p><b>The text stayed the same.</b> Only the pieces changed. A tokenizer can build a list of useful pieces this way. Each piece on the list is a token.</p>`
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
const known = (line, demo) => demo[line].pieces.map((p,i) => `<span>${escape(sign(p))}<b>${demo[line].ids[i]}</b></span>`).join('');
function compare(s,{joins:{joins,demo}}) {
  const base = { hint: 'A real tokenizer built from sample notes', goal: 'Two messages have exactly the same number of letters. Do they take up the same room in a chat?' };
  if (!s.bet) return { ...base,
    board: slip('Two messages', notices.map(line=>`<p>${line}</p>`).join('')) +
      slip('Saved keys for these messages', boxes([['Your',' mug',' c','up',' is',' ready','.']]) + space) +
      '<p>Imagine five token spaces left in this chat. Which message fits?</p>' +
      row(choices('bet',[['both','Both fit'],['mug','Only the mug'],['cup','Only the cup']])) + joinLog(joins),
    head: 'A whole word can fit on one key.',
    copy: `<p>We built this list once from thousands of notes. It joined frequent pairs, then looked for pairs again. Now its list is fixed.</p><p>Trace each message with the keys shown. The full stop needs a key too. Five spaces is our example. Actual models have different limits.</p>`
  };
  const display = notices.map((line,i) => {
    const words = cut(line,joins);
    return slip(`${line} · ${size(words)} tokens`,boxes(words,'',5) + quiet(i ? 'One extra place for the full stop.' : 'Fits in five places.'));
  }).join('');
  return { ...base, board: look(display + space) +
    more('See the numbers the model gets',notices.map(line=>`<div class="input-pieces">${known(line,demo)}</div>`).join('') +
      quiet('The number is the address of a piece on this tokenizer’s list. A larger number takes no more places.')) +
    go('step','new','Try a word missing from the notes'),
    head: '“Mug” fits. “Cup” needs one more place.',
    copy: `<p>${s.bet==='both'?'You expected a tie. Both words have three letters, but the tokenizer counts pieces.':s.bet==='cup'?'You picked the cup. Look at where “cup” splits.':'You picked the mug. Its whole name has a key.'} “␣mug” is one token. “␣c” and “up” are two.</p><p>The model can take a limited number of tokens at once. A longer list uses more of that room, even when the words look equally long.</p>`
  };
}

function invent(s,{joins:{joins}}) {
  const printed = s.parts.join(''), result = printed === target;
  if (!result) return {
    goal: 'Build “␣teacup” with keys the tokenizer already has. It never saw that word in its notes.',
    board: slip('Word to print, including its space', '␣teacup') +
      look(slip('What you have printed', s.parts.length ? boxes([s.parts]) : 'Nothing yet') +
        (s.miss ? `<p>“${escape(sign(printed+s.miss))}” would take you away from “␣teacup”. Try a key that matches the next letters.</p>` : '')) +
      '<p>Which key prints the next part?</p>' + `<div class="key-bed">${faces.map(part => metal('key',part,sign(part),'Print '+part.replace(' ','space then '))).join('')}</div>` + space +
      choice('example','show','Show how these keys spell the word'),
    hint: 'The same saved list · no new keys',
    head: 'How can it read a word it never saw?',
    copy: '<p>The list has a key for “␣teapot”. There’s no key for “␣teacup”. Can you spell it by combining smaller pieces?</p>'
  };
  const own = cut(s.line,joins);
  return {
    goal: 'The word was new. Every piece was already on the list.',
    board: look(slip(s.worked ? 'A worked example' : 'You used three existing keys', boxes([s.parts]) +
      '<p>Put them together → <b>teacup</b></p>') +
      slip('Try the same list on your own text',field('line','Text to split into tokens',s.line) +
        (s.line ? boxes(own) + `<p class="round-trip">Back together → ${escape(own.flat().join(''))}</p>` : quiet('Type a word to see its pieces.')))) +
      more('What happens to letters outside these notes?',quiet('This illustration keeps every letter. A small number under a symbol counts its bytes. The original tokenizer had a limited alphabet. See What happened for the difference.')),
    hint: 'Fixed vocabulary · calculated here',
    head: 'New word, same keyboard.',
    copy: `<p>${s.worked?'The example uses':'You used'} a key for “␣tea”, one for “c” and one for “up”. The tokenizer can use the same pieces every time “␣teacup” appears.</p><p><b>Training the tokenizer made the keys. Using it splits your text.</b> The chat can then send one number per piece to the model. The wording survives unchanged.</p>`, done:true,
  };
}

export const pieces = {
  needs: ['joins','pages'],
  puzzle: [
    {commit:['pair'], reveals:[{text:'The text stayed the same', invented:true}]},
    {commit:['bet'], reveals:[{text:'“Mug” fits', invented:true}]},
    {commit:['key','example'], reveals:[{text:'New word, same keyboard', invented:true}]}
  ],
  start: () => ({ at:0, pair:'', bet:'', parts:[], miss:'', worked:false, line:'Your teacup is ready.' }),
  act(s,name,value,which,data) {
    if (s.at===0) {
      if (name==='pair' && ['po','te'].includes(value) && value!==s.pair) return {...s,pair:value};
      if (name==='step' && value==='list' && s.pair) return {...s,at:1};
    }
    if (s.at===1) {
      if (!s.bet && name==='bet' && ['mug','cup','both'].includes(value)) return {...s,bet:value};
      if (s.bet && name==='step' && value==='new') return {...s,at:2};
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
    return {path,at:s.at,actions:'',done:false,...[keyboard,compare,invent][s.at](s,data)};
  },
  tell(s,data) {
    const v=pieces.draw(s,data);
    return [v.head,s.miss && 'That key does not fit.',s.parts.length ? 'Printed '+s.parts.join('') : '', v.copy.replace(/<[^>]+>/g,' ')].filter(Boolean).join(' ');
  },
};
