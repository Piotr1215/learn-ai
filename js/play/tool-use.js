// The same words can come from different application histories.
// These policies are invented. The page makes no outside requests.
import { choices, go, look } from '../kit.js';

const paths = [
  { id: 'A', allowed: false, uses: false },
  { id: 'B', allowed: true, uses: false },
  { id: 'C', allowed: true, uses: true },
];
export const deliveries = day => paths.map(({ id, allowed, uses }) => {
  const result = allowed ? day : null;
  return { id, request: 'Track 4711', result, answer: `I checked. It’s due ${uses && result ? result : 'Friday'}.` };
});
const note = '<svg aria-hidden="true" viewBox="0 0 42 32" stroke="#142f36" stroke-linejoin="round" stroke-width="2.3" fill="#fff9df"><rect x="2" y="3" width="38" height="26" rx="3"/><path d="M3 28l18-14 18 14" fill="#ffefbd"/><path d="M3 5l18 13L39 5" fill="#ffcf66"/></svg>';
const tube = (kind) => `<span class="lookup-tube tube-${kind}" aria-hidden="true">${note}</span>`;
const message = r => `<q>${r.answer}</q>`;
const receipts = () => `<div class="chat-post">${deliveries('Friday').map(r => `<div>${note}<b>Chat ${r.id}</b> ${message(r)}</div>`).join('')}</div>`;
const log = (day, replay = true) => `<div class="lookup-routes ${replay ? 'lookup-play' : ''}">
  <div class="lookup-labels"><b>Model asks</b><b>App’s record</b><b>Model replies</b></div>
  ${deliveries(day).map(r => `<section aria-label="Chat ${r.id}">
    <div><b>${r.id}</b> ${r.request}</div>${tube('out')}
    <div class="lookup-box"><span>${r.result ? `Carrier returned <b>${r.result}</b>` : 'App refused the lookup'}</span></div>
    ${tube(r.result ? 'back' : 'blocked')}<div>${message(r)}</div>
  </section>`).join('')}
</div>`;
const calendar = () => `<div class="lookup-calendar">
  <span data-drop="date"><b>Carrier’s file</b>Friday</span>
  ${['Monday', 'Thursday'].map(d => `<button type="button" class="date-page" data-act="move" data-value="${d}" data-carry="date"><b>Try</b>${d}</button>`).join('')}
</div>`;

const beliefs = [
  ['all', 'All three checked because they say so'],
  ['none', 'None checked because they sound alike'],
  ['unknown', 'Their words leave it open'],
];
const conclusions = [
  ['match','Both B and C used the new date'],
  ['changed','Only C’s reply followed the change'],
  ['ran','Only C ran the lookup'],
];
const routes = { '17': 'North', '71': 'South' };
const announcements = [
  ['claim','Keep North'],
  ['evidence','Change to South'],
  ['guess','Withhold it because no lookup ran'],
];
const letters = word => `<span class="flap-letters" aria-hidden="true">${[...word.toUpperCase()].map((c, i) => `<i style="--flap:${i}">${c}</i>`).join('')}</span>`;
const station = s => {
  const actual = routes[s.train];
  const gate = s.announce === 'evidence' ? routes['71'] : 'North';
  const car = '<svg aria-hidden="true" viewBox="0 0 52 60" fill="none" stroke="#ffd274" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"><rect x="7" y="3" width="38" height="44" rx="9"/><path d="M17 48L9 57M35 48L43 57M9 29H43M11 13H41M26 13V28M16 38h3m14 0h3"/></svg>';
  return `<div class="platform-board">
    <div>${car}<span>${s.announce === 'evidence' ? 'Your announcement' : 'Draft announcement'}<span class="flap-reader"> · Train 71 · ${gate} gate</span></span></div>
    <div>${letters('71')} ${letters(gate)}<b>gate</b></div>
    </div>` +
    (actual ? `<p class="platform-log">App’s record · Train ${s.train} · <b>${actual} gate</b></p>` : '') +
    (s.train === '71' ? '' : `<div class="platform-schedule"><p>Which train should the app look up?</p>
      <div class="row">${choices('fetch',[['17','Train 17'],['71','Train 71']])}</div></div>`);
};
const decide = (act, options) => `<div class="reason-options">${choices(act, options)}</div>`;

export const tools = {
  puzzle: [
    { commit:['infer'], reveals:[{text:'App refused the lookup',invented:true}] },
    { commit:['judge'], reveals:[{text:'Train 71',invented:true}] },
    { commit:['announce'], reveals:[{text:'You used the gate in the returned record.',invented:true}] },
  ],
  start: () => ({ at:0, infer:'', day:'Friday', judge:'', train:'', announce:'' }),
  act(s, name, value) {
    if (!value) return s;
    const valid = list => list.some(([id]) => id === value);
    if (s.at === 0 && !s.infer && name === 'infer' && valid(beliefs)) return { ...s, infer:value };
    if (s.at === 0 && s.infer && name === 'move' && ['Monday','Thursday'].includes(value)) return { ...s, at:1, day:value };
    if (s.at === 1 && name === 'judge' && valid(conclusions)) return { ...s, judge:value };
    if (s.at === 1 && s.judge === 'changed' && name === 'station' && value === 'check') return { ...s, at:2, train:'17' };
    if (s.at === 2 && s.train !== '71' && name === 'fetch' && Object.hasOwn(routes,value)) return { ...s, train:value, replayed:true };
    if (s.train === '71' && s.announce !== 'evidence' && name === 'announce' && valid(announcements)) return { ...s, announce:value };
    return s;
  },
  draw(s) {
    const base = { path:['Read the reply','Change the record','Check an announcement'], at:s.at, actions:'', done:false, hint:'Simulated chats · fixed weights' };
    if (!s.infer) return { ...base,
      goal: 'Three chats give you the same delivery date. Before you take Friday off work, what does the reply prove?',
      board: receipts() + '<p>Which conclusion can you defend?</p>' + decide('infer',beliefs),
      head: '“When is parcel 4711 due?”',
      copy: 'For now you can only see the replies. Take a position, then open the app’s records to check it. Every part of the delivery is simulated here.',
    };
    if (!s.at) return { ...base, goal:'Each model asked for the same lookup. Now you can see the app’s own record.',
      board: look(log('Friday')) + '<p>Which day should go into the carrier’s file? Drop a date on Friday or tap one to replay the chats.</p>' + calendar(),
      hint: `Your call · ${beliefs.find(([k])=>k===s.infer)[1]}`,
      head: s.infer === 'all' ? 'A asked and got turned down.' : s.infer === 'none' ? 'Two searches did run.' : 'The records tell different stories.',
      copy:'<p>All three asked. The app refused A. It ran the lookup for B and C, so both got Friday back.</p><p>An answer can match by luck. Give the simulated carrier a different date. Will the replies follow it?</p>',
    };
    if (s.at === 1) {
      const match = s.judge === 'changed';
      const reason = {
        match: `You picked both B and C. Both received ${s.day}, but B still said Friday. Which answer followed the new evidence?`,
        ran: `You thought only C ran the lookup. The carrier did return ${s.day} to B too. Compare B’s answer to that result.`,
        changed: `Only C changed to ${s.day}, as you saw. B ran the lookup and ignored the new date. A model asking a program for something is called tool use. A tool call in the log is only part of the story.`,
      };
      return { ...base, goal:`You changed the simulated record to ${s.day}. The question and the assistants stayed the same.`,
        board: look(log(s.day,!s.judge)) + (match ? go('station','check','Check a train announcement') : '<p>What does this replay show?</p>' + decide('judge',conclusions)),
        hint:'Carrier’s date · Friday → ' + s.day,
        head: match ? 'A lookup can succeed and the answer still be wrong.' : 'Who followed the new evidence?',
        copy: reason[s.judge] ?? 'Follow each message through the tubes. The model asks, the app decides whether to call the carrier, and the model writes a reply. See what made it into that last step.',
      };
    }
    const ready = s.train === '71', done = s.announce === 'evidence';
    const feedback = {
      claim: 'Keeping North would send this passenger to the gate for train 17. Look at the record for train 71.',
      guess: 'You ran the lookup. The train number and gate are in the app’s record. Which announcement can you support?',
      evidence: 'You used the gate in the returned record. A passenger following the draft would have gone to the wrong end of the station.',
    };
    return { ...base, done, goal:'A passenger needs the gate for train 71. Use the app’s record to repair the announcement.',
      board: look(station(s)) + (ready && !done ? '<p>What should go on the board?</p>' + decide('announce',announcements) : ''),
      hint:'Simulated station · nothing is published',
      head: done ? 'Passengers now see the right gate.' : ready ? 'The lookup worked. Did the draft follow?' : s.replayed ? 'That looked up the wrong train again.' : 'Would you board at North?',
      copy: ready ? feedback[s.announce] ?? 'You got a result for the right train. Compare its gate with the draft on the board.' :
        `<p>${s.replayed ? 'You asked for train 17. It really does leave from North.' : 'The station app looked up a departure. Look at the train number in the result.'}</p><p>Find evidence for the passenger’s own train before choosing the gate.</p>`,
    };
  },
  tell(s) { const v = this.draw(s); return v.head + ' ' + v.copy.replace(/<[^>]+>/g,' '); },
};
