// The same words can come from different application histories.
// These policies are invented. The page makes no outside requests.
import { choices, go, look, slip } from '../kit.js';

const paths = [
  { id: 'A', allowed: false, uses: false },
  { id: 'B', allowed: true, uses: false },
  { id: 'C', allowed: true, uses: true },
];
export const deliveries = day => paths.map(({ id, allowed, uses }) => {
  const result = allowed ? day : null;
  return { id, request: 'Track 4711', result, answer: `I checked. It’s due ${uses && result ? result : 'Friday'}.` };
});
const log = (day, open) => `<div class="tool-traces">${deliveries(day).map(r => {
  const record = r.result ? `Carrier returned <b>${r.result}</b>` : 'App refused the lookup';
  return `<section><b>Chat ${r.id}</b><div>${open ? `<p class="sub">${r.request} → ${record}</p>` : ''}“${r.answer}”</div></section>`;
}).join('')}</div>`;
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
  ['claim','Publish “North” because the app ran'],
  ['evidence','Correct it to “South” using the departure board'],
  ['guess','Withhold it because the lookup never ran'],
];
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
    if (s.at === 1 && s.judge === 'changed' && name === 'station') return { ...s, at:2 };
    if (s.at === 2 && s.train !== '71' && name === 'fetch' && Object.hasOwn(routes,value)) return { ...s, train:value };
    if (s.train === '71' && s.announce !== 'evidence' && name === 'announce' && valid(announcements)) return { ...s, announce:value };
    return s;
  },
  draw(s) {
    const base = { path:['Read the reply','Change the record','Check an announcement'], at:s.at, actions:'', done:false, hint:'Simulated chats · fixed weights' };
    if (!s.infer) return { ...base,
      board: log('Friday',false) + '<p>Which conclusion can you defend?</p>' + decide('infer',beliefs),
      head: '“When is parcel 4711 due?”',
      copy: 'All you can see is what each assistant wrote back. Would you rely on that before taking Friday off work?',
    };
    if (!s.at) return { ...base, goal:'Each model asked for the same lookup. Now you can see the app’s own record.',
      board: look(log('Friday',true)) + '<p>Change only the date in the carrier’s records. Replay the same question.</p>' +
        `<div class="row">${go('move','Monday','Reschedule for Monday')}${go('move','Thursday','Reschedule for Thursday')}</div>`,
      hint: `Your call · ${beliefs.find(([k])=>k===s.infer)[1]}`,
      head: s.infer === 'all' ? 'A asked and got turned down.' : s.infer === 'none' ? 'Two searches did run.' : 'The records tell different stories.',
      copy:'<p>A could still say “I checked” after the app refused. B and C both received Friday.</p><p>Would each answer follow the parcel if it moved? A guess could match the record by luck.</p>',
    };
    if (s.at === 1) {
      const match = s.judge === 'changed';
      const reason = { match:'B received the new date but kept saying Friday. Which answer actually changed?',
        ran:'Read the line above B’s reply. The carrier did return the new date there too.',
        changed:'B had the evidence and still repeated Friday. C changed when you changed the record. That is evidence that the result mattered to C’s answer here.' };
      return { ...base, goal:'All three originally said Friday. The record changed. The question and each assistant stayed the same.',
        board: look(log(s.day,true)) + (match ? go('station','check','Check a train announcement') : decide('judge',conclusions)),
        hint:'Carrier’s date · Friday → ' + s.day,
        head: match ? 'A lookup can succeed and the answer still be wrong.' : 'Who followed the new evidence?',
        copy: reason[s.judge] ?? 'A request is what the model asks for. A result is what the program gives back. Look for the step after that.',
      };
    }
    const ready = s.train === '71', done = s.announce === 'evidence';
    const feedback = {
      claim: 'A successful lookup can still lead to a bad announcement. Compare what came back with the proposed gate.',
      guess: 'You ran the lookup. The train number and gate are in the app’s record. Which announcement can you support?',
      evidence: 'You used the gate in the returned record. A passenger following the draft would have gone to the wrong end of the station.',
    };
    return { ...base, done, goal:'A passenger asks where to board train 71. You control the app that handles the assistant’s request.',
      board: look(slip('Model request', 'Look up the departure gate for <b>train 71</b>.') +
        (s.train ? slip('App record', `Train ${s.train} · gate <mark>${routes[s.train]}</mark>`) : '') +
        (ready ? slip('Proposed announcement', '“I checked. Board at the North gate.”') : '')) +
        (ready ? done ? slip('Your announcement', 'Board train 71 at the South gate.') : decide('announce',announcements)
          : `<div class="row">${choices('fetch',[['17','Look up train 17'],['71','Look up train 71']])}</div>`),
      hint:'Simulated departure board · nothing is published',
      head: done ? 'Your correction sends passengers to the right gate.' : ready ? 'Would you publish this?' : s.train ? 'The number is different.' : 'Which record do you need?',
      copy: ready ? feedback[s.announce] ?? 'What does the app’s record support?' :
        s.train ? 'You have a genuine result for a different train. The passenger asked about 71.' : 'The model made a request. Which train will the app look up?',
    };
  },
  tell(s) { const v = this.draw(s); return v.head + ' ' + v.copy.replace(/<[^>]+>/g,' '); },
};
