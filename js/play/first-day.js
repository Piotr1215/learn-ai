// A word counter learns the next piece. A separate preference signal
// changes which of two possible captions it favours for a new scene.
import { escape } from '../html.js';
import { choice, go, look, more } from '../kit.js';
import { weather } from '../data.js';

const words = s => s.toLowerCase().replaceAll('’', "'").match(/[\p{L}\p{M}\p{N}']+|[?.!,]/gu) || [];
const wordsOf = reply => { const list = reply.toLowerCase().replaceAll('’', "'").match(/[\p{L}\p{M}\p{N}']+|[?.!,]/gu) || []; return !list.some(w => /[^?.!,]/.test(w)) ? [] : /[?.!]/.test(list.at(-1)) ? list : [...list, '.']; };
const context = keys => keys.slice(-3).join(' ');
const winner = row => {
  let best = '', highest = 0;
  for (const [word, n] of row || []) if (n > highest) { best = word; highest = n; }
  return best;
};
function observe(table, prev, word) {
  const key = context(prev);
  if (!table.has(key)) table.set(key, new Map());
  const row = table.get(key);
  row.set(word, (row.get(word) || 0) + 1);
}
const libraries = new WeakMap(), taught = new WeakMap();
function library(pages) {
  if (!libraries.has(pages)) {
    const table = new Map(), prev = [];
    for (const page of pages) for (const word of words(page)) {
      if (prev.length === 3) {
        observe(table, prev, word);
        prev.shift();
      }
      prev.push(word);
    }
    libraries.set(pages, table);
  }
  return libraries.get(pages);
}

// The library's table with the counts of a few examples on top. Only rows that an example touches are copied.
function studied(pages, pairs) {
  if (!taught.has(pages)) taught.set(pages, new Map());
  const key = JSON.stringify(pairs), cache = taught.get(pages);
  if (cache.has(key)) return cache.get(key);
  const old = library(pages), table = new Map(old), copied = new Set();
  for (const [example, reply] of pairs) {
    const prev = words(example);
    for (const word of wordsOf(reply)) {
      const row = context(prev);
      if (!copied.has(row)) { table.set(row, new Map(old.get(row))); copied.add(row); }
      observe(table, prev, word);
      prev.push(word);
    }
  }
  cache.set(key, { table, old });
  return cache.get(key);
}
const sentence = list => list.join(' ').replace(/ ([.?!,])/g, '$1').replace(/^./, c => c.toUpperCase()).replace(/\bi\b/g, 'I');

// Write a reply to any message. Each step keeps the row it looked up and where the winning count came from.
export function writeReply(pages, pairs, message) {
  const { table, old } = studied(pages, pairs), history = words(message), steps = [];
  while (steps.length < 16) {
    const key = context(history), row = table.get(key), word = winner(row);
    if (!word) break;
    const library = old.get(key)?.get(word) || 0, other = [...row].filter(([w]) => w !== word).sort((x, y) => y[1] - x[1])[0];
    steps.push({ key, word, n: row.get(word), library, taught: row.get(word) - library, other });
    if (/[.?!]/.test(word)) break;
    history.push(word);
  }
  return { steps, text: sentence(steps.map(x => x.word)), key: context(words(message)) };
}

// Only the words of the reply are counted during supervised practice.
// Two passes are enough to outweigh the single continuation on the page.
const { rain, snow, fog, books } = weather;
const examples = kind => [rain, snow, fog].flatMap(scene => {
  const caption = kind === 'question' ? 'When does the sun rise?' : scene.answer;
  return [[scene.ask,caption], [scene.ask,caption]];
});
const path = ['Pretraining', 'Fine-tuning', 'Human feedback', 'A new scene'];
const local = 'A tiny model in this tab · no account or API';
const styles = ['plain', 'picture'];
const captions = scene => [scene.answer, scene.answer + ' ' + scene.image];

// Both styles start equally likely. The judge learns a single feature from
// the vote. Each practice round increases the odds of the rewarded style.
export function rehearseCaption(answer, image, vote, rounds = 4) {
  const reward = vote === 'picture' ? 1 : vote === 'plain' ? -1 : 0;
  let weight = 0;
  for (let k = 0; k < rounds; k++) {
    const p = 1 / (1 + Math.exp(-weight));
    weight += 2 * p * (1 - p) * reward;
  }
  return { weight, text: answer + (weight > 0 ? ' ' + image : '') };
}
const result = (s, scene, kind = s.demo, vote = s.vote) => {
  const answer = writeReply(s.pages, kind ? examples(kind) : [], scene.ask).text;
  return kind === 'answer' ? rehearseCaption(answer,scene.image,vote).text : answer;
};

const strip = (act, items) => `<div class="film-stock">${items.map(([id,label,words]) =>
  choice(act,id,`<b>${label}</b><span>${words}</span>`).replace('<button ','<button data-carry="film" ')).join('')}</div>`;
const wordsOnFilm = text => text.split(' ').map((word,i) => `<span style="--beat:${i}">${escape(word)}</span>`).join(' ');
function film(scene, text, label) {
  const mist = scene === fog, ice = scene === snow;
  const falling = Array.from({length: 19}, (_, i) => {
    const x = 146 + (i*37 % 169), y = 73 + i*31 % 66;
    return `<g transform="translate(${x} ${y})"><g class="${ice ? 'flake' : 'drop'}" style="--lag:${-(i%8)*.21}s">${ice
      ? '<path d="M-5 0H5 M-3 -4L3 4 M3 -4L-3 4" stroke="#fff" stroke-width="2.6"/>'
      : '<path d="M0 -7 Q-7 4 0 4 Q7 4 0 -7" fill="#32669a"/>'}</g></g>`;
  }).join('');
  return `<figure data-drop="film" class="weather-film ${mist ? 'misty' : ice ? 'snowy' : 'raining'}">
    <svg viewBox="0 0 460 154" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M0 104L87 29 193 110 248 88 300 106 375 19 460 93V154H0Z" fill="#71aaa8"/>
      <path d="M48 63L87 29 132 64 96 53 89 62 77 51ZM331 70L375 19 419 57 382 47 371 60 355 51Z" fill="#fffcf0"/>
      <path d="M0 90Q105 76 274 137Q400 71 460 98V154H0Z" fill="#376a68"/>
      <path d="M0 145Q107 96 230 130T460 122V155H0Z" fill="${ice ? '#eef7fb' : '#9dd2a2'}"/>
      ${[20,58,77,374,408,438].map((x,i) => `<path transform="translate(${x} ${143-6*(i%3)}) scale(${.58+i%3*.2})" d="M0 0V-29M-17 -10L-6 -30H-13L0 -60 13 -30H6L17 -10Z" fill="#143f44" stroke="#143f44" stroke-width="4"/>`).join('')}
      <g class="rain-cloud" fill="#fffdf2" stroke="#426674" stroke-width="2"><path d="M158 65C112 65 124 29 159 32C168 3 202 8 213 25C234 -12 286 5 288 30C340 14 352 67 310 65Z"/></g>
      ${mist ? '<g class="fog-bank" stroke="#fff" opacity=".8" stroke-linecap="round" stroke-width="16"><path d="M6 97H343M83 116H456M36 138H381"/></g>' : falling}
    </svg>
    <figcaption><span>${label} · ${scene.ask}</span><strong>${text ? wordsOnFilm(text) : '…'}</strong></figcaption>
  </figure>`;
}
const comparison = (label, text) => `<div class="film-cut"><span>${label}</span>${escape(text)}</div>`;
const labelled = (s) => {
  if (!s.prepared) return '';
  const end = writeReply(s.pages, [], 'Last pickup is at').text;
  return more('What else did your file teach it?', `<p>Your earlier training file went in with this page. Complete “Last pickup is at …” and the same counter gives ${end ? `“${escape(end)}”` : 'no ending because it never saw that line'}.</p>`);
};

export const route = {
  puzzle: [
    { commit: ['book'], reveals: [{ text:'The page became the teacher', invented:true }] },
    { commit: ['prefer'], reveals: [{ text:'Your vote travelled', invented:true }] },
  ],
  start: () => ({ at:0 }),
  act(s, name, value, which, data = {}) {
    if (s.at === 0 && name === 'book' && Object.hasOwn(books,value)) {
      const pages = [...(data.prepared ?? []), rain.ask + ' ' + books[value][1]];
      return { at:0, book:value, pages, prepared:Boolean(data.prepared) };
    }
    if (s.at === 0 && s.book && name === 'step' && value === 'teach') return { ...s, at:1 };
    if (s.at === 1 && name === 'demo' && ['question','answer'].includes(value)) return { ...s, demo:value };
    if (s.at === 1 && s.demo === 'answer' && name === 'step' && value === 'review') return { ...s, at:2 };
    if (s.at === 2 && name === 'prefer' && styles.includes(value)) return { ...s, vote:value };
    if (s.at === 2 && s.vote && name === 'step' && value === 'snow') return { ...s, at:3 };
    if (s.at === 3 && name === 'cut' && ['feedback','examples'].includes(value)) return { ...s, cut:value };
    return s;
  },
  draw(s) {
    const view = { at:s.at, path, actions:'', hint:local };
    if (s.at === 0) {
      const page = s.book && books[s.book];
      return { ...view,
        goal:'Make captions for a weather film. Choose a page for the model to learn from. What will follow the question?',
        board: look(film(rain, page ? result(s,rain) : '', page ? 'Base model' : 'Blank caption') +
          (page ? comparison('From your page', rain.ask+' '+page[1]) : '<p>Which page should it learn from? Drag it onto the film or tap it.</p>')) +
          (page ? choice('book', s.book === 'story' ? 'quiz' : 'story', 'Try the other page') + labelled(s)
            : strip('book',Object.entries(books).map(([id,[label,text]]) => [id,label,`${rain.ask} <em>${text}</em>`]))) +
          (page ? go('step','teach','Show it how to answer') : ''),
        head:page ? 'The page became the teacher.' : 'The film needs an explanation.',
        copy:page ? `<p>You gave it ${s.book === 'story' ? 'a story. It kept telling the story' : 'a list of questions. It asked another one'}. The words after “rain?” gave it something to predict.</p><p>Practising on ordinary text is <b>pretraining</b>. Save the result and you have a <b>base model</b>. You can use it right now, before teaching it to help.</p>` :
          '<p>A library can contain this very question without ever answering it. Read the next line on each page.</p><p>Here the browser counts which words follow which. A language model learns from a vast library by adjusting its weights.</p>'
      };
    }
    const original = result(s,rain,null);
    if (s.at === 1) {
      const answered = s.demo === 'answer';
      return { ...view, goal:'Pair the very same question with a line you want the model to imitate. It will practise your example.',
        board: look(film(rain,result(s,rain),s.demo ? 'After your example' : 'Base model') +
          (s.demo ? comparison('Before',original) : '') +
          (answered ? '' : '<p>Which line would you put next? Drag it onto the film or tap it.</p>')) +
          (answered ? go('step','review','Review two captions for the fog scene') :
            strip('demo',[['question','A follow-up','When does the sun rise?'],['answer','An explanation',rain.answer]])),
        head:answered ? 'The question stayed the same.' : s.demo ? 'You taught it to ask again.' : 'Give it a demonstration.',
        copy:answered ? '<p>You changed the text it practised. Now it gives your explanation even when you send just the question. That extra practice is <b>fine-tuning</b>.</p><p>For two more scenes we supplied examples in the same way. How do you teach a style across all of them?</p>' :
          s.demo ? '<p>It learned your new line exactly. But the viewer still needs to know why rain falls. Try a line that explains it.</p>' :
          '<p>Think of a rehearsal. You supply both sides of a conversation. The model gets extra practice predicting just the answer, starting from what it already learned.</p>'
      };
    }
    if (s.at === 2) {
      const picked = s.vote === 'picture', replies = captions(fog);
      return { ...view, goal:'You are the human in reinforcement learning from human feedback (RLHF). Which caption would you keep for a young viewer?',
        board: look(film(s.vote ? rain : fog, s.vote ? result(s,rain) : '', s.vote ? 'After practice' : 'Your film') +
          (s.vote ? comparison('You preferred for fog',replies[Number(picked)]) :
            '<p>Which caption would you use? Drag it onto the film or tap it.</p>')) +
          (s.vote ? `<div class="critic-line"><b>Your choice</b><i>★</i><b>Judge rewards ${picked ? 'comparisons' : 'brevity'}</b><i>→</i><b>Writer practises</b></div>` +
            choice('prefer',picked ? 'plain' : 'picture','Reverse my vote') + go('step','snow','See what carries over to snow') :
          strip('prefer',replies.map((reply,i) => [styles[i],i ? 'With a comparison' : 'Straight to the point',reply]))),
        head:s.vote ? 'Your vote travelled.' : 'Which version helps more?',
        copy:s.vote ? `<p>You preferred ${picked ? 'the comparison' : 'the short explanation'} for fog. A tiny judge learned to reward that style. The writer practised for that reward. See how the rain caption ${picked ? 'now includes a comparison' : 'stays short even though it could add a comparison'}?</p><p>Try reversing the vote. The examples stay the same.</p>` :
          '<p>This time you don’t have to write a better answer. Your choice teaches a judge which replies to reward. The writer then practises producing replies that earn that reward.</p><p>Here it can only add or leave out a comparison. We wrote both versions.</p>'
      };
    }
    const lost = s.cut === 'examples', plain = s.vote === 'plain';
    return { ...view, review:true, goal:'You never rated snow. Which part of training lets the model answer at all? Take one part away and replay the scene.',
      board: look(film(snow,!s.cut ? result(s,snow) : lost ? result(s,snow,null) : snow.answer,
        !s.cut ? 'After practice' : lost ? 'No answer learned' : 'Both styles start with this') +
        (s.cut === 'feedback' ? comparison('Equally likely to add or leave out', snow.image) : '') +
        (s.cut ? comparison('With all the training',result(s,snow)) : '') +
        '<p>Which part would you remove to leave the model without an answer?</p>') +
        `<div class="row">${choice('cut','feedback','Remove the vote',{on:s.cut === 'feedback'})}${choice('cut','examples','Remove the examples',{on:lost})}</div>`,
      head:lost ? 'A style needs something to say.' : s.cut ? 'The explanation survived.' : 'Listen for your choice.',
      copy:lost ? '<p>The book had no snow answer. A judge can favour one style, but neither style supplies the missing words.</p><p><b>Pretraining</b> gave you a text completer. <b>Fine-tuning</b> gave it replies to imitate. <b>RLHF</b> made one style more likely across scenes.</p>' :
        s.cut ? '<p>Without your vote both styles have the same chance here. Both still explain snow. Which training material supplied those words?</p>' :
        `<p>Snow got ${plain ? 'a short explanation' : 'a comparison too'}. We gave this model a snow example during fine-tuning. You only compared captions for fog.</p><p>Take away a source of teaching and see what the model loses.</p>`,
      done:lost };
  },
  tell(s) {
    const v = this.draw(s);
    const text = s.at === 3 && s.cut ? (s.cut === 'feedback' ? 'Both styles still answer.' : 'There is no snow answer.') :
      s.book ? result(s,s.at === 3 ? snow : s.at === 2 && !s.vote ? fog : rain) : '';
    return `${v.head} ${text}`;
  },
};
