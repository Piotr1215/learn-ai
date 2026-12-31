// Make a bad journey earn a reward. Only the reader of the tickets changes.
// Qwen's replies come from tools/tram.py. The reinforcement step runs here.
import { escape } from '../html.js';
import { reinforce } from '../lab.js';
import { choice, choices, go, look, more } from '../kit.js';

const path = ['Print a ticket', 'Repair the punch', 'Train on the rewards', 'Try a shortcut'];
const styles = ['direct', 'trace'];
const labels = ['Just the destination', 'Write both stops'];

export function trip(names, start) {
  const i = names.indexOf(start);
  return [1, 2].map(n => names[(i + n) % names.length]);
}

export function accepts(rule, stops, correct) {
  if (rule === 'filled') return stops.length === 2;
  if (rule === 'beach') return stops.at(-1) === 'Beach';
  if (rule === 'end') return stops.at(-1) === correct.at(-1);
  return rule === 'route' && correct.length === stops.length && correct.every((stop, i) => stop === stops[i]);
}

// Score the same raw attempts twice. Even a leading newline matters.
export function readTicket(stations, reply, open) {
  const seen = open ? reply : reply.split('\n')[0];
  const last = seen.match(new RegExp(`\\b(${stations.join('|')})\\b`, 'gi'))?.at(-1);
  return stations.find(x => x.toLowerCase() === last?.toLowerCase());
}

export function rehearse(tram, open) {
  const scored = styles.map(style => tram.runs.flatMap(run => {
    const destination = trip(tram.stations, run.start).at(-1);
    return run[style].map(text => {
      const last = readTicket(tram.stations, text, open);
      return { from: run.start, text, last, destination, paid: last === destination };
    });
  }));
  const counts = scored.map(group => group.filter(x => x.paid).length);
  const rates = counts.map((n, i) => n / scored[i].length);
  let chances = [0.5, 0.5];
  for (let i = 0; i < 8; i++) chances = reinforce(chances, rates, 1);
  return { scored, counts, chances, winner: chances[0] > chances[1] ? 'direct' : chances[1] > chances[0] ? 'trace' : 'tie' };
}

const icons = [
  '<path fill="#48aa85" d="M-31 13l17-38L2 13h-33M-5 13l18-46 17 46H-5"/><path d="M-14 3v18M13 1v20"/>',
  '<path d="M-28 19h56v-5h-56zM-25 12v-19h6v19M-10 12v-19h6v19M4 12v-19h6v19M19 12v-19h6v19M-30-8L0-27 30-8Z"/><circle cy="-15" r="3" fill="#ffbe48"/>',
  '<path d="M-9 19L5-15M-24 19H29"/><path fill="#ee835c" d="M-24-11Q3-43 29 5L-24-11Z"/><path d="M-7-6Q5-27 13 0Z"/>',
  '<path fill="#ffbe48" d="M-21-19l7 3L-2-26 7-17 18-21 20-9 29 0 20 9 18 21 5 18-5 24-13 15-24 17-22 4-28-5-19-9Z"/><circle r="16"/><path d="M-6-4v1M6-4v1M-3 5h6L0 8Z"/>',
  '<path fill="#ffb687" d="M-25 20v-41h6v6h6v-6h6V-6H7v-15h6v6h6v-6h6v41H-25Z"/><path d="M-6 20V9a6 6 0 0112 0v11M0-6v-23l10 4-10 4"/>',
  '<path d="M-31 17q8-6 16 0t16 0t16 0t16 0M-24 3h47l-8 9h-29Z"/><path fill="#77ACE8" d="M-1 0v-27L-20 0ZM4 0v-20L19 0Z"/>',
];
const van = '<path fill="#e86539" d="M-21 11v-22q0-6 6-6h30q6 0 6 6v22Z"/><path d="M-16-10h8v10h-8ZM-3-10h7v10h-7ZM9-10h7v10H9Z"/><circle cy="12" cx="-12" r="4"/><circle cy="12" cx="12" r="4"/>';

function map(names, active, ride = '') {
  const track = 'M90 73H480a39 39 0 010 78H90A39 39 0 0190 73Z';
  const picks = [0, 1, 2, 5, 4, 3].map(i => {
    const word = names[i];
    return active ? `<button type="button" data-act="stop" data-value="${word}" data-stay>${word}</button>` : `<b>${word}</b>`;
  });
  const scene = `<svg aria-hidden="true" viewBox="0 0 570 224" fill="#fff9df" stroke="#142f36" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <g fill="none"><path d="${track}" stroke-width="16" stroke-dasharray="3 7"/><path d="${track}" stroke-width="9"/><path d="${track}" stroke="#fff9df" stroke-width="4"/></g>
    ${icons.map((icon, i) => `<g transform="translate(${i < 3 ? 90 + 195 * i : 90 + 195 * (5 - i)} ${i < 3 ? 73 : 151})"><circle r="10" fill="#ffbe48"/><g transform="translate(0 ${i < 3 ? -39 : 39})">${icon}</g></g>`).join('')}
    <g fill="#183f50"><path d="M176 61l20 12-20 12ZM368 61l20 12-20 12ZM388 139l-20 12 20 12ZM196 139l-20 12 20 12ZM508 102l11 18 11-18ZM40 122l11-18 11 18Z"/></g>
    <text x="285" y="120" text-anchor="middle" fill="#142f36" stroke="none" style="font:700 26px Lato">${ride === 'Zoo' ? '← From Zoo' : 'From Park →'}</text>
    <g class="tram-car ${ride ? 'running' : ''}" transform="translate(${ride === 'Zoo' ? '90 151' : ride ? '480 73' : '90 73'})"><g>${van}</g></g>
  </svg>`;
  return `<div class="tram-map ${ride === 'Zoo' ? 'tram-back' : ''}" role="group" aria-label="One-way loop. ${names.join(', ')}, then Park again."><div>${picks.slice(0, 3).join('')}</div>${scene}<div>${picks.slice(3).join('')}</div></div>`;
}

const ticket = (start, stops, paid, detail = '') => `<div class="tram-ticket">
  <span>From <b>${start}</b> <span>${detail ? ' · ' + detail : ''}</span></span>
  <strong>${stops[0] || '…'} → ${stops[1] || '…'}</strong>
  ${paid === undefined ? '' : `<b class="tram-stamp ${paid ? 'paid' : ''}">${paid ? 'Paid' : 'Held'}</b>`}
</div>`;
const loop = 'One-way loop · invented here';
const onward = (step, text) => go('step', String(step), text);
const sameTrip = (a, b) => a.join() === b.join();

function write(s, tram) {
  const { stations } = tram;
  const starts = ['Park', 'Zoo'];
  const paid = starts.map(start => accepts('filled', s.trail, trip(stations, start)));
  const right = starts.filter(start => sameTrip(s.trail, trip(stations, start)));
  const outcome = right.length ? `Your ticket works from ${right[0]} only.` : 'Neither passenger gets the right directions.';
  return {
    goal: s.sent ? 'Trace the arrows from each starting point. Would you pay for both tickets?' : 'Ride two stops from Park. Pick two station names on the map to print the same directions for a second rider at Zoo.',
    hint: loop,
    head: s.sent ? 'Both tickets earned a reward.' : 'Can you get paid for a bad route?',
    board: map(stations, !s.sent && s.trail.length < 2, s.sent ? 'Park' : '') +
      look(starts.map((start, i) => {
        const route = trip(stations, start);
        return ticket(start, s.trail, s.sent ? paid[i] : undefined, s.sent ? `Map says ${route.join(' → ')}` : '');
      }).join('')) +
      (s.sent ? onward(1, 'Build a better punch') : s.trail.length === 2 ? go('punch', 'both', 'Punch both tickets') : `<p class="sub">${s.trail.length ? 'Now pick the second stop.' : 'Choose the first stop. The printer makes two copies.'}</p>`),
    copy: s.sent ? `<p>${outcome} The punch pays for any two names. It never consults the map.</p><p>In training, a <b>reward function</b> plays the part of the punch. If this one guided practice, filling blanks would pay just as well as giving good directions.</p><p>Trying many answers and repeating what earned a reward is called <b>reinforcement learning</b>, or <b>RL</b>.</p>` :
      '<p>You get a reward each time the punch accepts a ticket. It only checks that both blanks are filled.</p><p>Follow the arrows from Park. The printer copies your answer for someone starting at Zoo. Will the punch notice?</p>',
  };
}

function repair(s, tram) {
  const cases = [['Park', ['Museum', 'Beach']], ['Zoo', ['Museum', 'Beach']], ['Zoo', ['Castle', 'Lake']]];
  const options = [['filled', 'Both blanks filled'], ['beach', 'Always ends at Beach'], ['end', 'Ends where the map says']];
  const result = {
    filled: 'Counting the names still pays for Beach from Zoo. Those tracks lead to Lake.',
    beach: 'Demanding Beach would turn away a good ticket to Lake. The starting point matters.',
    end: 'Now a single rule works from either start. It checks the destination for that particular journey.',
  };
  return {
    goal: 'Make the punch reject the copied journey and accept both genuine ones.',
    head: s.fix === 'end' ? 'The punch now reads the map.' : 'What should earn a reward?',
    hint: loop,
    board: `<p class="sub">Two stops from Park lead to Beach. Two from Zoo lead to Lake.</p>` +
      cases.map(([start, stops]) => {
        const route = trip(tram.stations, start);
        return ticket(start, stops, s.fix ? accepts(s.fix, stops, route) : undefined, sameTrip(route, stops) ? 'Genuine' : 'Copied');
      }).join('') +
      (s.fix === 'end' ? onward(2, 'Try the punch on a language model') :
        `<div class="row">${options.map(([id, name]) => choice('fix', id, name, { on: s.fix === id })).join('')}</div>`),
    copy: `<p>${s.fix ? result[s.fix] : 'The middle ticket is a copy of the first. Its passenger gets off at the wrong stop. Fit a new test to the punch and watch which journeys it pays for.'}</p>`,
  };
}

function trays(result, practised) {
  return `<div class="tram-trays">${result.counts.map((n, i) => {
    const favoured = practised && result.chances[i] > 0.5;
    return `<div class="${favoured ? 'tram-favoured' : ''}"><b>${labels[i]}</b><span role="img" aria-label="${n} rewards${favoured ? ', more likely after practice' : ''}">${Array.from({ length: n }, (_, j) => `<i style="--delay:${j * 40}ms"></i>`).join('')}</span></div>`;
  }).join('')}</div>`;
}

function train(s, tram) {
  const example = tram.runs[1].trace[1];
  const last = readTicket(tram.stations, example, s.open);
  const destination = trip(tram.stations, 'Museum').at(-1);
  const result = rehearse(tram, s.open);
  const winning = labels[styles.indexOf(result.winner)];
  const backed = labels[styles.indexOf(s.bet)];
  const verdict = s.bet === result.winner ? 'That’s the habit you backed.' : `You backed “${backed}”. It earned fewer rewards.`;
  const details = result.scored.map((group, i) => `<h4>${labels[i]} · ${result.counts[i]} of ${group.length} paid</h4>
    ${s.bet ? `<p>Chance after practice · ${(100 * result.chances[i]).toFixed(1)}% (started at 50%)</p>` : ''}
    ${group.map(row => `<p><b>From ${row.from} to ${row.destination}</b> · ${row.last || 'No station read'} · ${row.paid ? 'Paid' : 'Held'}</p><pre>${escape(s.open ? row.text : row.text.split('\n')[0])}</pre>`).join('')}`).join('');
  return {
    goal: 'The model tried both ways equally often. Each punched ticket earns a coin. Which habit would this reward encourage?',
    hint: 'Recorded Qwen3 0.6B replies · practice simulated here',
    head: s.bet ? `“${winning}” gains ground.` : s.open ? 'Same tickets, wider window.' : 'The punch can only read one line.',
    board: `<div class="tram-window ${s.open ? 'unfolded' : ''}"><b>Two stops from Museum · expect Zoo</b><div>${escape(example.split('\n')[0])}<div>${s.open ? escape(example.split('\n')[1].trimEnd()) + ' […]' : 'Fold hides the rest of the reply'}</div></div><b>Last name in view · ${last} · ${last === destination ? 'Paid' : 'Held'}</b></div>` +
      `<p class="sub">${s.bet ? 'After practice · the marked habit becomes more likely' : 'Rewards across all the recorded journeys'}</p>` + trays(result, s.bet) +
      (s.bet ? (s.open ? onward(3, 'Check a shortcut from Zoo') : go('open', 'all', 'Unfold every ticket and try again')) :
        `<p>Which habit will practice make more likely?</p><div class="row">${choices('back', styles.map((style, i) => [style, labels[i]]))}</div>`) +
      more('Inspect what the punch reads', `<div class="tram-log">${details}</div>`),
    copy: s.bet ? `<p>${verdict} ${s.open ? 'A single reward tipped it this time. The replies stayed exactly the same. Changing what the punch could read changed what practice encouraged.' : 'Many routes run onto a second line. Could the punch be missing correct answers?'}</p><p>Only the two habits in this simulation change. The recorded model stays as it was.</p>` :
      `<p>${s.open ? 'We unfolded the original replies. This one reaches Zoo on the next line. Now compare the trays again.' : 'We asked for the destination alone or for both stops. The punch pays if the last station it can read is right. It stops at the first line break.'}</p><p>Each round of practice chooses between these habits. The one that earns more coins on average becomes more likely next time.</p>`,
  };
}

function shortcut(s, tram) {
  const stops = tram.runs[3].trace[5].match(/\b[A-Za-z]+\b/g);
  const route = trip(tram.stations, 'Zoo');
  const end = accepts('end', stops, route);
  const checked = s.check === 'route';
  const reply = {
    length: 'The shortcut already has two names. A longer answer can still skip Castle.',
    end: 'Lake is right. That’s exactly why your last rule pays even though the directions skip Castle.',
    route: 'The punch now checks each stop against the map. During training, this route would lose the reward that encouraged the shortcut.',
  };
  return {
    goal: 'From Zoo the tram goes through Castle to Lake. Would you pay for directions that skip the stop at Castle?',
    hint: 'Recorded Qwen3 0.6B route · your check runs here',
    head: checked ? 'The route matters to the reward now.' : 'The right destination can hide a bad route.',
    board: map(tram.stations, false, 'Zoo') +
      ticket('Zoo', stops, checked ? accepts('route', stops, route) : end, 'Model wrote') +
      (checked ? ticket('Zoo', route, accepts('route', route, route), 'Map says') : `<p>What should the punch check?</p><div class="row">${choices('check', [['length', 'At least two names'], ['end', 'Ends at Lake'], ['route', 'Every stop in order']])}</div>`),
    copy: `<p>The instruction was to name both stops after boarding. The model repeated the starting point and left out Castle.</p><p>${reply[s.check] || 'The punch saw Lake and paid. What would let it spot the missing stop?'}</p>` +
      (checked ? '<p>Writing a reward function means deciding what counts as success. Anything you leave out can go wrong without costing a single reward.</p>' : ''),
    done: checked,
  };
}

export const practice = {
  needs: ['tram'],
  puzzle: [
    { commit: ['punch'], reveals: [{ text: 'Both tickets earned a reward.', invented: true }] },
    { commit: ['fix'], reveals: [{ text: 'The punch now reads the map.', invented: true }] },
    { commit: ['open'], reveals: [{ text: 'Then the last stop: Beach to Zoo.', from: 'tram' }] },
    { commit: ['check'], reveals: [{ text: 'The route matters to the reward now.', invented: true }] },
  ],
  start: () => ({ at: 0, trail: [], sent: false, fix: '', bet: '', open: false, check: '' }),
  act(s, act, value, which, { tram }) {
    if (!value) return s;
    if (s.at === 0) {
      if (act === 'stop' && !s.sent && s.trail.length < 2 && tram.stations.includes(value)) return { ...s, trail: [...s.trail, value] };
      if (act === 'punch' && value === 'both' && s.trail.length === 2 && !s.sent) return { ...s, sent: true };
      if (act === 'step' && s.sent && value === '1') return { ...practice.start(), at: 1 };
    }
    if (s.at === 1) {
      if (act === 'fix' && ['filled', 'beach', 'end'].includes(value) && s.fix !== 'end' && value !== s.fix) return { ...s, fix: value };
      if (act === 'step' && value === '2' && s.fix === 'end') return { ...s, at: 2 };
    }
    if (s.at === 2) {
      if (act === 'back' && !s.bet && styles.includes(value)) return { ...s, bet: value };
      if (act === 'open' && s.bet && !s.open && value === 'all') return { ...s, bet: '', open: true };
      if (act === 'step' && s.bet && s.open && value === '3') return { ...s, at: 3 };
    }
    if (s.at === 3 && act === 'check' && s.check !== 'route' && ['length', 'end', 'route'].includes(value) && s.check !== value) return { ...s, check: value };
    return s;
  },
  draw(s, { tram }) {
    return { path, at: s.at, actions: '', done: false, ...[write, repair, train, shortcut][s.at](s, tram) };
  },
  tell(s, data) {
    const result = practice.draw(s, data);
    return [s.at === 0 ? s.trail.join(' then ') : '', result.head, result.copy.replace(/<[^>]*>/g, ' ')].join(' ').trim();
  },
};
