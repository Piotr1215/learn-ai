// Ask twice and find out what differed, meet six identical notices that prove little, then take the draw away.
import { escape } from '../html.js';
import { choice, choices, go, look, more, slip } from '../kit.js';

const path = ['Ask again', 'Six the same', 'Change the chances'];
const clean = (text) => text.replace(/[\s\p{Cc}]+/gu, ' ').trim();
export const steady = ({ asks }) => asks.every((a) => a.text === asks[0].text);
// The piece under a ticket. The strip shows the likeliest ones, and the rest stands for all others.
export const under = (row, ticket) => { let sum = 0; return row.strip.find((x) => (sum += x.share) > ticket)?.text ?? null; };
// Two recorded days with six fixed tickets each, at the low setting (0.25), at zero and at a higher one (0.75).
const LOW = 1, ZERO = 0, HIGH = 3;
// Text and setting are the same on both days, so the chances are, too. Only the first recording holds them.
const day = (n, t, { draws, second }) => ({ strip: draws.draws[t].strip, ...(n ? { asks: second.draws.notice.draws[t].asks, tickets: second.draws.notice.tickets } : { asks: draws.draws[t].asks, tickets: draws.tickets }) });

const strip = (row, tickets) => {
  const width = row.strip[0].share;
  // Leave the ticket exactly where it landed, even when two arrows nearly overlap.
  const arrows = tickets.map((x, i) => {
    const near = tickets.slice(0, i).some(other => Math.abs(x - other) < .06);
    return `<i${near ? ' class="raised"' : ''} style="left:${100 * x}%"></i>`;
  });
  return `<div class="raffle" role="img" aria-label="Each arrow marks one draw. ${tickets.filter(x=>x<width).length} of ${tickets.length} land on open."><div class="mix"><span class="open" style="flex:0 0 ${100*width}%"><b>open</b></span>${width<1?'<span class="rest" style="flex-grow:1"></span>':''}</div>${arrows.join('')}</div>`;
};
const notices = (row) => `<ol class="notices">${row.asks.map((x) => { const word = clean(x.word), text = clean(x.text); return `<li><mark>${word ? escape(word) : 'a space'}</mark>${word ? '' : ' '}${escape(text.slice(word.length))} …</li>`; }).join('')}</ol>`;
const start = (text) => `<p class="draft still">${escape(text)} <span class="unwritten">…</span></p>`;

function again(s, data) {
  const row = day(0, LOW, data), odd = row.asks.findIndex((x) => clean(x.word) === 'currently'), word = clean(row.asks[odd].word);
  const board = start(data.draws.text);
  const base = { hint: 'Qwen3 0.6B · six requests, one setting' };
  if (!s.why) return { ...base, goal: 'Six customers asked for the same notice. Find out why they didn’t all get it.',
    board: board + notices(row) + `<p>What changed before the first word was picked?</p><div class="row">${choices('why', [['mind', 'The model’s chances for the next word'], ['draw', 'Only what was drawn']])}</div>`,
    head: 'Same request, different notices.', copy: '<p>Read the first words. Most start with “open”, but not all of them.</p><p>Nothing about the request changed. Did the model change its mind?</p>' };
  const shown = board + look(`<p>One strip for all six · gold means “open”</p>${strip(row, row.tickets)}`);
  if (!s.swap) return { ...base, goal: 'The gold part gives “open”. The striped part gives other words. Each arrow is one draw.',
    board: shown + `<p>Customer ${odd + 1} got “${escape(word)}”. If customer 1 had drawn that ticket, how would their notice start?</p><div class="row">${choices('swap', [['open', 'With “open”'], ['currently', `With “${escape(word)}”`]])}</div>`,
    head: 'The strip is the same for everybody.', copy: `<p>${s.why === 'draw' ? 'As you said, the chances didn’t change.' : 'You expected other chances. But the text was the same, and so were they.'} The model gives every piece a place on the strip. A random ticket picks the place.</p><p>Now test what a ticket decides.</p>` };
  return { ...base, goal: 'The first word is settled by the strip and the ticket. What does that mean for tomorrow?',
    board: shown + `<div class="page-line"><b>Customer 1, with the ticket of customer ${odd + 1}</b><p>${escape(data.draws.text)} <mark>${escape(word)}</mark> <span class="unwritten">…</span></p></div>` + go('step', '1', 'Draw six new tickets'),
    head: `Customer 1 would get “${escape(word)}”.`, copy: `<p>${s.swap === 'currently' ? 'Yes.' : '“open” is much wider, but the ticket falls where it falls.'} The ticket picks a spot on the strip. Same strip and same ticket, same word.</p><p>After it, the text is longer, so there’s a new strip and a new ticket for the next piece.</p>` };
}

function six(s, data) {
  const row = day(1, LOW, data), old = day(0, LOW, data);
  if (!s.promise) return { goal: 'The shop wants every notice to start with “open”. Decide whether it can rely on that now.',
    board: start(data.draws.text) + notices(row) + `<p>Six out of six. Would you promise that customer 7 gets “open”, too?</p><div class="row">${choices('promise', [['yes', 'Yes, it’s settled now'], ['no', 'No, I wouldn’t']])}</div>`,
    hint: 'New tickets, nothing else changed', head: 'Every notice starts with “open”.', copy: '<p>Yesterday two customers got something else. Today nobody did. We changed nothing in the model and nothing in the setting.</p>' };
  return { goal: 'Compare the two days. Look at the strip, then at the arrows.',
    board: look(`<p>Yesterday</p>${strip(old, old.tickets)}<p>Today</p>${strip(row, row.tickets)}`) + go('step', '2', 'Make it reliable'),
    hint: 'Same strip on both days', head: 'The strip hasn’t moved.', copy: `<p>${s.promise === 'no' ? 'Good reason to hold back.' : 'Six in a row look convincing.'} The other words still have their places. Today no ticket happened to fall there.</p><p><b>Six equal answers show what was drawn. They don’t show that nothing else can come.</b></p>` };
}

function change(s, data) {
  const temperature = s.change === 'zero' ? ZERO : s.heat ? HIGH : LOW;
  const row = day(s.today,temperature,data);
  const goal = 'Get one repeatable notice. You can change which tickets are drawn or how much space each word gets.';
  if (s.change !== 'zero') {
    const pick = `<div class="row">${choice('change','again',s.today?'Replay yesterday’s draws':'Replay today’s draws')}${choice('change','higher',s.heat?'Lower the temperature':'Raise the temperature')}${choice('change','zero','Set temperature to zero')}</div>`;
    const opening = row.asks.map(a => clean(a.word) || 'a space');
    const changed = s.change==='again' ? 'The arrows moved. The strip stayed put.' :
      s.change==='higher' ? 'The arrows stayed put. The strip changed.' : 'Which change would make the result repeatable?';
    return { goal,
      board: look(`<p>${s.today?'Today':'Yesterday'} · ${s.heat?'higher':'lower'} temperature</p>` + strip(row,row.tickets) +
        slip('First pieces in draw order', opening.map(w => `<b>${escape(w)}</b>`).join(' · '))) +
        pick + more('Read these six notices',notices(row)),
      hint:'Qwen3 0.6B · two recorded sets of tickets', head:changed,
      copy:`<p>Higher temperature spreads the chances across more words. Lower temperature favours the leader.</p><p>${s.today && !s.heat ? 'All six draws landed on gold, but the striped part is still there. Even these six notices differ after “open”.' : 'As long as the striped part is there, a ticket can still land on another word.'}</p>`,
    };
  }
  const both = steady(row) && steady(day(!s.today,ZERO,data));
  const result = look(strip(row,row.tickets) + `<div class="page-line"><b>All twelve customers, on both days</b><p>${escape(data.draws.text)}${escape(row.asks[0].text)} …</p></div>`);
  if (!s.send) return { goal:'Every draw now gives the same opening. Would you publish the notice?',
    board:result + `<div class="reason-options">${choices('send',[['yes','Publish it because all twelve agree'],['no','Check the opening hours first']])}</div>`,
    hint:'Temperature zero', head:both ? 'One word fills the strip.' : 'The notices still differ.',
    copy:'In this run, zero takes the likeliest piece at every step. The ticket has nothing left to decide.' };
  const gifts = data.gifts;
  const sample = t => gifts.draws[t].asks.map(x=>clean(x.word)).join(' · ');
  return { goal:'The shop opens Wednesday to Saturday. What should the notice say?', done:s.send==='no',
    board: result + (s.send==='yes' ? go('send','no','Check the opening days and correct the notice') :
      slip('Your checked notice','Your order is ready. The shop is open Wednesday to Saturday.') +
      more('What if you want variety?',`<p>${escape(gifts.text)} …</p>${slip('Zero · first pieces',escape(sample(ZERO)))}${slip('Higher temperature · same tickets',escape(sample(HIGH)))}<p>More variety can help when looking for ideas. It gives no guarantee that the ideas will work.</p>`)),
    hint:'Invented opening days · Qwen3 0.6B recording', head:'A repeatable mistake.',
    copy:`<p>${s.send==='yes' ? 'A customer reading this could arrive on Sunday to a locked door.' : 'The timetable gives you a fact the draw could never check.'} Nobody told the model when the shop is open. “100% of the time” came from repeatedly choosing the leading piece.</p><p>A new draw can vary the wording. Changing temperature changes the chances. Neither checks the facts.</p>` };
}

export const chances = {
  needs: ['draws', 'second', 'gifts'],
  puzzle: [
    { commit: ['why'], reveals: [{ text: 'One strip for all six', invented: true }] },
    { commit: ['swap'], reveals: [{ text: 'Same strip and same ticket', invented: true }] },
    { commit: ['promise'], reveals: [{ text: 'The strip hasn’t moved', invented: true }] },
    { commit: ['change'], reveals: [{ text: 'All twelve customers, on both days', invented: true }] },
    { commit: ['send'], reveals: [{ text: 'Nobody told the model when the shop is open', invented: true }] },
  ],
  start: () => ({ at: 0, why: '', swap: '', promise: '', change: '', today:false, heat:false, send: '' }),
  act(s, act, value) {
    const answer = (key, list, ready = true) => (act === key && ready && list.includes(value) ? { ...s, [key]: value } : null);
    if (s.at === 0) return (act === 'step' && s.swap && { ...s, at: 1 }) || (!s.why && answer('why', ['mind', 'draw'])) || (!s.swap && answer('swap', ['open', 'currently'], Boolean(s.why))) || s;
    if (s.at === 1) return (act === 'step' && s.promise && { ...s, at: 2 }) || (!s.promise && answer('promise', ['yes', 'no'])) || s;
    if (s.change !== 'zero' && act === 'change' && ['again','higher','zero'].includes(value)) {
      return { ...s, change:value, today:value==='again' ? !s.today : s.today, heat:value==='higher' ? !s.heat : s.heat };
    }
    return answer('send',['yes','no'],s.change==='zero' && s.send!=='no') || s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[again, six, change][s.at](s, data) };
  },
  tell(s, data) {
    const view = chances.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
