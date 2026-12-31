// A spin replays a recorded draw. A new rim changes temperature while the pointer stays pinned.
import { escape } from '../html.js';
import { choices, go, look, more, slip } from '../kit.js';

const path = ['Spin again', 'Pin the pointer', 'A run of matches', 'Take away chance'];
const clean = text => text.replace(/[\s\p{Cc}]+/gu, ' ').trim();
const ZERO = 0, COOL = 1, WARM = 3, HOT = 4;
const first = 4, second = 1;
export const steady = ({ asks }) => asks.every(a => a.text === asks[0].text);
export const under = (row, draw) => {
  let sum = 0;
  return row.strip.find(x => (sum += x.share) >= draw)?.text ?? null;
};
const pieces = row => row.asks.map(a => clean(a.word) || 'a space');
const prompt = (draws, word) => `<p class="spin-prompt">${escape(draws.text)} <mark>${escape(word)}</mark> …</p>`;
const words = row => `<ol class="wheel-words">${pieces(row).map(w => `<li>${escape(w)}</li>`).join('')}</ol>`;
const replies = row => `<ol class="notices">${row.asks.map(x => `<li>${escape(clean(x.text))} …</li>`).join('')}</ol>`;
const wedges = row => {
  const open = row.strip[0].share;
  return `--gold-end:${open * 360}deg;--blue-end:${(open + (row.strip[1]?.share ?? 0)) * 360}deg`;
};

// Radial distance has no effect on a draw. Stagger near neighbours so even a
// run of very similar spins leaves a separate mark for each one.
export function pinRows(draws) {
  const rows = [];
  for (const [i, x] of draws.entries()) {
    const near = draws.slice(0, i).map(y => Math.min(Math.abs(x - y), 1 - Math.abs(x - y)));
    const taken = near.flatMap((distance, j) => distance < .08 ? [rows[j]] : []);
    let row = 0;
    while (taken.includes(row)) row++;
    rows.push(row);
  }
  return rows;
}

function wheel(row, tickets, mode, label, before = '') {
  const rows = pinRows(tickets);
  const pointer = mode === 'zero' ? '' : mode === 'pins' ?
    tickets.map((x, i) => `<i class="word-pin" style="--bearing:${360*x}deg;--rise:${rows[i]*11}%;--landing:${i*80}ms"></i>`).join('') :
    `<span class="word-needle" style="--bearing:${360*tickets[0]}deg"></span>`;
  const desc = mode === 'zero' ? 'Only the most likely word remains.' : 'Gold for open, blue for now, striped for all other words together.';
  return `<div class="word-dial ${mode}" style="${wedges(row)};${before}" role="img" aria-label="${desc} ${escape(label)}">
    <i class="word-face"></i>${pointer}<i class="word-cap"></i></div>`;
}

const key = '<div class="wheel-key"><b>open</b><b>now</b><b>other words</b></div>';
const start = ({ draws }, spin) => pieces(draws.draws[WARM])[spin];
const preview = (row, index) => {
  const ask = row.asks[index];
  return `<p><mark>${escape(clean(ask.word))}</mark>${escape(clean(ask.text).slice(clean(ask.word).length))} …</p>`;
};

function again(s, data) {
  const { draws } = data, row = draws.draws[WARM];
  const index = s.spun ? second : first;
  const dial = wheel(row, [draws.tickets[index]], s.spun ? 'spinning' : '', `Pointer on ${start(data, index)}.`, `--previous:${360*draws.tickets[first]}deg`);
  const control = s.spun ? dial : `<button type="button" class="turn-wheel" data-act="spin" data-value="next" aria-label="Spin the pointer again">${dial}<b>Spin again ↻</b></button>`;
  const result = s.spun ? `<div class="spin-slips"><b>First spin</b>${preview(row, first)}<b>Next spin</b>${preview(row, second)}</div>` :
    '<p>The wider the slice, the easier it is to land there. Try another spin on this wheel.</p>';
  return {
    goal: s.spun ? 'Compare both spins. Which part changed?' : 'The pointer landed on “open”. Can the same wheel give you a different word?',
    board: prompt(draws, start(data, index)) + `<div class="wheel-bench">${control}<div>${key}${result}</div></div>` +
      (s.spun ? go('step', '1', 'Keep this spin and change the wheel') : ''),
    hint: 'Recorded Qwen3 0.6B · replay two real draws',
    head: s.spun ? 'The wheel stayed the same.' : 'One wheel for the next piece.',
    copy: s.spun ? '<p>You got “now” instead of “open” from the same prompt. The model gave both spins the same chances. The pointer landed somewhere else.</p><p>Picking a piece by chance is <b>sampling</b>. The new piece joins the text. The model makes the next wheel from that longer text.</p>' :
      '<p>Each possible next piece gets a slice. Gold belongs to “open”, blue to “now”. The stripes group the rest.</p><p>Spin the pointer to replay another recorded answer. The model has exactly the same text and weights.</p>',
  };
}

function pin(s, { draws }) {
  const t = s.rim === 'cool' ? COOL : s.rim === 'hot' ? HOT : WARM;
  const row = draws.draws[t], word = pieces(row)[second], changed = t !== WARM;
  const rim = (id, label, temp) => `<button type="button" class="fit-rim" data-act="fit" data-value="${id}" data-carry="rim" aria-pressed="${s.rim === id}">
    <i class="word-face" style="${wedges(draws.draws[temp])}"></i>${label}</button>`;
  return {
    goal: s.rim === 'cool' ? 'What would happen if you tried a hotter wheel instead? You can swap them as often as you like.' : 'Which wheel will put “open” under the pinned pointer? Compare the sizes of the gold slices.',
    hint: 'Recorded Qwen3 0.6B · same draw each time',
    board: prompt(draws, word) + `<div class="wheel-bench"><div class="rim-slot" data-drop="rim">${wheel(row, [draws.tickets[second]], 'pinned ' + s.rim, `Pointer fixed. Now on ${word}.`, wedges(draws.draws[s.from]).replaceAll('--', '--old-'))}</div>
      <div>${key}<p>${changed ? `Same spin · “now” became <b>“${escape(word)}”</b>` : 'The pointer is locked on “now”.'}</p>
      <div class="wheel-options">${rim('hot','Hotter',HOT)}${rim('cool','Cooler',COOL)}</div></div></div>` +
      (s.rim === 'cool' ? go('step', '2', 'Try a batch of spins on the cooler wheel') : ''),
    head: !changed ? 'Can you change the answer without spinning?' : s.rim === 'hot' ? 'The gold slice shrank.' : 'The gold slice reached the pointer.',
    copy: !changed ? '<p>Here you control <b>temperature</b>. It changes the sizes of the slices. Fit one of the two wheels by tapping it or dragging it onto the large wheel.</p>' :
      `<p>${s.rim === 'hot' ? 'Your hotter wheel gave more room to unlikely words. This spin landed on “in”, one of the striped choices. Try the other wheel.' : 'Cooling gave the favourite more of the wheel. The spin that gave “now” lands on “open” instead.'}</p><p>The model’s weights stayed put. You changed how we use its scores to pick a word. Using a trained model like this is called <b>inference</b>. It doesn’t teach the model anything.</p>`,
  };
}

function run(s, { draws, second: other }) {
  const batch = other.draws.notice;
  const old = draws.draws[COOL], fresh = batch.draws[COOL];
  const sample = (title, row, tickets) => `<div>${wheel(old, tickets, 'pins', pieces(row).join(', '))}<b>${title}</b>${words(row)}</div>`;
  return {
    goal: s.promise ? 'Compare the landing places on two identical wheels.' : 'These spins all gave “open”. Does that mean the same prompt must always give “open”?',
    board: `<div class="wheel-pair">${sample('One batch',fresh,batch.tickets)}${s.promise ? sample('Another batch',old,draws.tickets) : ''}</div>` +
      (s.promise ? go('step', '3', 'Make the answer repeatable') :
        `<p>Would you promise the same opening every time?</p><div class="row">${choices('promise',[['yes','Yes, they all agree'],['no','No, there’s room for other words']])}</div>`) +
      more('Read the replies behind these first words', replies(fresh) + (s.promise ? replies(old) : '')),
    hint: 'Recorded Qwen3 0.6B · one pin per spin',
    head: s.promise ? 'Same wheel, different batch.' : 'Every pin landed on gold.',
    copy: s.promise ? `<p>${s.promise === 'yes' ? 'You trusted the streak. A fresh set breaks that promise.' : 'You spotted the remaining slices. Another set of spins lands on them.'} This wheel can still produce “currently” or “now”.</p><p>Matching answers tell you what happened on those spins. They leave open what could happen next.</p>` :
      '<p>This batch started with the same text each time. The gold slice is very wide. Check whether it fills the whole wheel.</p>',
  };
}

function publish(s, { draws, second: other, gifts }) {
  const row = draws.draws[ZERO], repeated = steady(row) && steady(other.draws.notice.draws[ZERO]) && row.asks[0].text === other.draws.notice.draws[ZERO].asks[0].text;
  const checked = s.send === 'no';
  const giftsAt = t => pieces(gifts.draws[t]).map(escape).join(' · ');
  return {
    goal: 'Temperature zero picks the most likely piece every time. Is the resulting notice safe to publish?',
    board: `<div class="wheel-bench wheel-zero">${wheel(row, [], 'zero', 'Always open for this first piece.')}<div>${slip('Every recorded start', escape(draws.text + row.asks[0].text) + ' …')}</div></div>` +
      (!s.send ? `<p>What would you do with this notice?</p><div class="row">${choices('send',[['yes','Publish it because it repeats'],['no','Check against the timetable']])}</div>` :
        look(slip('The actual timetable in this example', 'Open Wednesday to Saturday.') +
          (checked ? slip('Checked notice', 'Your order is ready. The shop is open Wednesday to Saturday.') : '')) +
        (checked ? more('When might variety help?',`<p>${escape(gifts.text)} …</p>${slip('Always take the leader',giftsAt(ZERO))}${slip('A warmer wheel',giftsAt(HOT))}<p>These are first pieces of recorded gift suggestions. Variety can help with ideas. You still need to check each one.</p>`) : go('send','no','Use the timetable to correct it'))),
    hint: 'Recorded Qwen3 0.6B · invented timetable',
    head: !s.send ? (repeated ? 'Identical every time we tried.' : 'The notices still differ.') : 'A repeatable mistake.',
    copy: !s.send ? '<p>We stopped spinning. At zero this program always picks the leader. Both batches produced exactly the same words, even past the first one.</p><p>Did the model have the opening hours?</p>' :
      `<p>${checked ? 'Using the timetable gives you opening days you can trust.' : 'You would have sent someone there on Sunday, when the doors are locked.'} Nobody supplied the opening hours. Picking the likeliest piece made the error repeatable.</p><p>Sampling moves the pointer. Temperature reshapes the wheel. Neither operation checks the facts.</p>`,
    done: checked,
  };
}

export const chances = {
  needs: ['draws', 'second', 'gifts'],
  puzzle: [
    { commit: ['spin'], reveals: [{ text: 'The wheel stayed the same.', invented: true }] },
    { commit: ['fit'], reveals: [{ text: 'The gold slice reached the pointer.', invented: true }] },
    { commit: ['promise'], reveals: [{ text: 'Same wheel, different batch.', invented: true }] },
    { commit: ['send'], reveals: [{ text: 'Nobody supplied the opening hours.', invented: true }] },
  ],
  start: () => ({ at: 0, spun: false, from: WARM, rim: '', promise: '', send: '' }),
  act(s, act, value) {
    if (s.at === 0) {
      if (!s.spun && act === 'spin' && value === 'next') return { ...s, spun: true };
      if (s.spun && act === 'step' && value === '1') return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'fit' && ['hot', 'cool'].includes(value) && s.rim !== value) return { ...s, from: s.rim === 'cool' ? COOL : s.rim === 'hot' ? HOT : WARM, rim: value };
      if (s.rim === 'cool' && act === 'step' && value === '2') return { ...s, at: 2 };
    }
    if (s.at === 2) {
      if (!s.promise && act === 'promise' && ['yes', 'no'].includes(value)) return { ...s, promise: value };
      if (s.promise && act === 'step' && value === '3') return { ...s, at: 3 };
    }
    if (s.at === 3 && act === 'send' && s.send !== 'no' && (value === 'no' || (!s.send && value === 'yes'))) return { ...s, send: value };
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[again, pin, run, publish][s.at](s, data) };
  },
  tell(s, data) {
    const view = chances.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
