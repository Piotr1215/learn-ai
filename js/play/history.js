// A guided line through four ideas. The dated collection stays open for browsing.
import { escape } from '../html.js';
import { bits, choice, go, look, reply, slip } from '../kit.js';
import { rich, plain } from '../text.js';
import { history as lesson } from '../lessons/history.js';

const { stops } = lesson;
const early = i => stops[i].year.startsWith('19');
const sides = [['Before 2000', true], ['2012 and later', false]];
const right = i => stops[i].options.findIndex(([, , yes]) => yes);
const example = parts => bits(parts.map(x => ({ text: x.replace('*', ''), tone: x.startsWith('*') ? 'new' : 'bare' })));
const button = (act, value, on, words) => `<button type="button" class="choice" data-act="${act}" data-value="${value}" data-stay aria-pressed="${on}">${words}</button>`;

function archive(s) {
  const stop = stops[s.date], pick = s.picks[s.date];
  const option = stop.options[pick], yes = pick === right(s.date);
  const result = option && (stop.results?.[pick] ?? (yes ? stop.result : null));
  const years = sides.map(([title, side]) => `<div class="history-side" role="group" aria-label="${title}"><h4>${title}</h4><div class="history-years">${stops.map((x, i) => early(i) !== side ? '' :
    button('date', i, s.date === i, `${escape(x.year)}${s.solved.includes(i) ? ' ✓<span class="sr"> predicted</span>' : ''}`)).join('')}</div></div>`).join('');
  const card = slip(`${escape(stop.year)} · ${escape(stop.name)}`,
    `<p>${escape(stop.gain)}</p>${example(result || stop.job)}<p id="history-ask"><b>${escape(stop.ask)}</b></p>` +
    `<div class="history-options" role="group" aria-labelledby="history-ask">${stop.options.map(([say], i) => button('pick', i, pick === i, escape(say))).join('')}</div>` +
    (option ? reply({ right: yes, say: yes ? escape(option[1]) : `Not quite. ${escape(option[1])} Try another answer.` }) : ''));
  const story = `<p>By ${rich(stop.who)}. ${rich(stop.what)}</p>`;
  return { goal: 'Choose a year to explore. These examples are invented. The links lead to the original work.',
    board: look(`<div class="history-dates">${years}</div>${card}`) + choice('archive','close','Return to the scarf experiment'),
    hint: 'Timeline · explore in any order', head: stop.year + ' · ' + stop.name, copy: story, done: s.finish };
}

const frames = [['1948','Count'], ['2017','Look back'], ['2022','Answer'], ['Today','Check']];
const reel = (at) => `<ol class="museum-reel">${frames.map(([date, job], i) => `<li${at === i ? ' aria-current="step"' : ''}><b>${date}</b>${job}</li>`).join('')}</ol>`;
const row = html => `<div class="row">${html}</div>`;
const swatch = (colour) => `<span class="scarf-piece ${colour}">${colour}</span>`;
const slips = [['Nora','blue'],['Ben','gold']];
const note = () => `<div class="old-note">${slips.map(([name, colour]) => `<span>${name} wears ${swatch(colour)}</span>`).join('')}</div>`;
function count(s) {
  const tapes = slips.map(([name,colour]) => `<div class="ticker-line"><span>${name}’s scarf</span> <b>is</b> ${s.ink ? swatch(s.ink) + `<strong>${colour === s.ink ? 'Fits' : 'Wrong scarf'}</strong>` : '<em>…</em>'}</div>`).join('');
  const choose = row(choice('ink','blue','Print blue after “is”') + choice('ink','gold','Print gold after “is”'));
  const tryAgain = row((s.tried ? '' : choice('change','more','Give it more endings for “is”')) + choice('change','name','Let it use the name'));
  return { goal: 'Finish both lines with one printing rule. The little window only shows the last word.',
    board: look(note() + `<div class="ticker">${tapes}</div>`) + (s.ink ? '<p>What would help the machine tell the lines apart?</p>' + tryAgain : choose),
    hint: '1948 · a paper version of a word table', head: !s.ink ? 'Can one ending fit both scarves?' : s.tried ? 'Still the same window.' : `${s.ink === 'blue' ? 'Ben' : 'Nora'} got the wrong scarf.`,
    copy: !s.ink ? `<p>${rich('[Claude Shannon](shannon)')} showed how a table of word pairs can produce English. Imagine its favourite ending for “is” is a colour. You get to set it.</p>` :
      s.tried ? '<p>More examples could change the favourite colour. Both lines still end in “is”, so both get the same favourite. What information is missing?</p>' :
      '<p>You can see the names. This table sees “is” twice. It uses exactly the same row for both lines, even if the endings you wanted were different.</p>' };
}
function attend(s) {
  const linked = s.link === 'Nora', wrong = s.link === 'Ben';
  const lines = slips.map(([name,colour]) => `<button type="button" class="choice" data-act="link" data-value="${name}" aria-pressed="${s.link === name}">${name} wears ${swatch(colour)}</button>`).join('');
  const wire = s.link ? `<svg class="memory-wire" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="M${linked ? 24 : 76} 0 Q50 7 50 24"/></svg>` : '<span class="wire-space"></span>';
  return { goal: 'Bring the right clue to the end of the line. Pick which part of the old note to connect to Nora.',
    board: look(`<div class="scarf-choice">${lines}</div>${wire}<p class="scarf-result">Nora’s scarf is ${s.link ? swatch(linked ? 'blue' : 'gold') : '…'}</p>`) + (linked ? go('step','2','Show it a question') : ''),
    hint: '2017 · the transformer', head: linked ? 'The name can change the ending.' : wrong ? 'You brought Ben’s colour across.' : 'The window can now reach back.',
    copy: linked ? `<p>You supplied the connection. In a ${rich('[transformer](transformer)')}, training shapes which earlier pieces contribute to each new one. This way of drawing on context is called <b>attention</b>.</p><p>Will a model that can do this answer a question?</p>` :
      wrong ? '<p>Gold belongs to Ben. The line still ends in “is”. Keep that word and change the connection.</p>' :
      '<p>Reading more of the text helps only if the right information travels along it. Earlier translation programs already used attention. Transformers made it central to how words use each other.</p>' };
}
function teach(s) {
  const options = ['What colour is Ben’s scarf?', 'Your scarf is blue.'];
  return { goal: 'A sheet of questions is good practice for writing more questions. Which continuation would help Nora?',
    board: look(note() + '<p class="draft">Nora asks, “Which scarf is mine?”</p>' + `<div class="scarf-answers">${options.map((opt,i) => choice('teach', String(i), opt, {on:s.reply === String(i)})).join('')}</div>`)
      + (s.reply === '1' ? go('step','3','Try the same note tomorrow') : ''),
    hint: '2022 · the arrival of ChatGPT', head: s.reply === '1' ? 'You gave a preference.' : s.reply === '0' ? 'That continues the list.' : 'A good continuation can be a poor answer.',
    copy: s.reply === '1' ? `<p>Both lines fit the page. You preferred the one that answered Nora. The team behind ${rich('[ChatGPT](chatgpt)')} used example replies and people’s preferences to train for helpful answers.</p><p>Your choice here illustrates one piece of that work.</p>` :
      s.reply === '0' ? '<p>A sheet of questions could go on that way. Nora still doesn’t know what to wear. Which reply actually helps?</p>' :
      '<p>Reading a great deal of text teaches a model to continue patterns. Here it could write another question just as easily as a reply. Give it an example of what you want.</p>' };
}
function check(s) {
  const done = s.finish;
  return { goal: 'The children could have traded scarves. How would you find out what Nora is wearing now?',
    board: look('<p class="label">Yesterday’s note</p>' + note() + (done ? '<p class="label">Today’s note</p><div class="old-note fresh-note"><span>Ben wears ' + swatch('blue') + '</span><span>Nora wears ' + swatch('gold') + '</span></div>' : s.stale ? '<p class="scarf-result">Yesterday’s answer · ' + swatch('blue') + '</p>' : ''))
      + (done ? '' : row((s.stale ? '' : choice('source','old','Read yesterday’s note again')) + choice('source','new','Fetch today’s note'))),
    hint: 'Today · an invented lookup in this page', head: done ? 'The machine stayed the same. The evidence changed.' : s.stale ? 'That tells you about yesterday.' : 'Can yesterday’s page tell you?',
    copy: done ? '<p>Today Nora wears gold. An outside program can fetch a fresh page for a model to read. A better guess alone couldn’t tell you the scarves had changed hands.</p><p>Through every change the model still adds a piece at a time. <b>What changed was the text it could use and what it had practised doing with it.</b></p>' :
      '<p>The old note, even read perfectly, fits two possibilities. They kept their scarves or they swapped. Which source could settle it?</p>', done };
}
export const history = {
  start: () => ({ at:0, ink:'', tried:false, link:'', reply:'', stale:false, finish:false, date:null, picks:{}, solved:[] }),
  puzzle: [{commit:['ink'],reveals:[{text:'got the wrong scarf',invented:true}]},
    {commit:['source'],reveals:[{text:'Today Nora wears gold',invented:true}]}],
  act(s, name, value) {
    if (name === 'archive' && value === 'close' && s.date !== null) return {...s, date:null};
    const n = Number(value);
    if (name === 'date' && /^\d+$/.test(value) && stops[n] && n !== s.date) return {...s,date:n};
    if (s.date !== null) {
      if (name !== 'pick' || !/^\d+$/.test(value) || !stops[s.date].options[n] || n === s.picks[s.date]) return s;
      const fresh = n === right(s.date) && !s.solved.includes(s.date);
      return { ...s, picks: { ...s.picks, [s.date]: n }, solved: fresh ? [...s.solved, s.date] : s.solved };
    }
    if (s.at === 0) {
      if (name === 'ink' && ['blue','gold'].includes(value) && !s.ink) return {...s,ink:value};
      if (name === 'change' && s.ink && value === 'more' && !s.tried) return {...s,tried:true};
      if (name === 'change' && s.ink && value === 'name') return {...s,at:1};
    }
    if (s.at === 1 && name === 'link' && ['Ben','Nora'].includes(value) && s.link !== value) return {...s,link:value};
    if (s.at === 1 && name === 'step' && value === '2' && s.link === 'Nora') return {...s,at:2};
    if (s.at === 2 && name === 'teach' && ['0','1'].includes(value) && value !== s.reply) return {...s,reply:value};
    if (s.at === 2 && name === 'step' && value === '3' && s.reply === '1') return {...s,at:3};
    if (s.at === 3 && !s.finish) {
      if (name === 'source' && value === 'old' && !s.stale) return {...s,stale:true};
      if (name === 'source' && value === 'new') return {...s,finish:true};
    }
    return s;
  },
  draw(s) {
    const view = s.date !== null ? archive(s) : [count, attend, teach, check][s.at](s);
    const board = s.date !== null ? view.board : reel(s.at) + view.board + row(choice('date',String([0,8,11,13][s.at]),'Explore all dates and sources'));
    return { actions:'', done:false, ...view, board };
  },
  tell(s) {
    if (s.date === null) {
      const v = history.draw(s);
      return [v.head,v.copy.replace(/<[^>]*>/g,' ')].join(' ');
    }
    const stop = stops[s.date], option = stop.options[s.picks[s.date]];
    return plain(stop.year + '. ' + stop.name + '. ' + (option ? option[1] : stop.ask));
  },
};
