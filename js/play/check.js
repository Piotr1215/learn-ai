// Reward functions: a program checks answers, the model practises what passes, and a loose check rewards a shortcut.
// The four answers are recorded Qwen3 0.6B replies (data/tram.json, tools/tram.py). The practice runs here (js/lab.js).
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';
import { reinforce } from '../lab.js';

const path = ['Check the answers', 'Reward what passes', 'Close the loophole'];
export const START = 'Zoo', PICKED = [4, 5, 0, 7], ROUNDS = 6; // Which recorded attempts from Zoo the exercise shows.

export function trip(names, start) {
  const i = names.indexOf(start);
  return [1, 2].map((n) => names[(i + n) % names.length]);
}
// The first lines of a reply up to the first empty line, without the markdown signs.
export const clean = (text) => text.replaceAll('*', '').trim().split(/\n\s*\n/)[0].split('\n').map((x) => x.replace(/^\s*(?:-|\d\.)\s*/, '').trim().replace(/\.$/, '')).join(', ');
export const stops = (stations, text) => text.match(new RegExp(`\\b(${stations.join('|')})\\b`, 'g')) ?? [];
export const rules = {
  names: (seen) => seen.length >= 2,
  end: (seen, route) => seen.at(-1) === route.at(-1),
  start: (seen, route, start) => seen[0] === start && seen.at(-1) === route.at(-1),
  route: (seen, route, start) => { const ride = seen.filter((x, i) => x !== seen[i - 1]); return (ride[0] === start ? ride.slice(1) : ride).join() === route.join(); },
};
export function attempts({ stations, runs }) {
  const route = trip(stations, START), run = runs.find((r) => r.start === START);
  return PICKED.map((i) => {
    const text = clean(run.trace[i]), seen = stops(stations, text);
    return { id: String(i), text, passes: (rule) => rules[rule](seen, route, START) };
  });
}
export function practised(list, rule) {
  let chances = list.map(() => 1 / list.length);
  for (let i = 0; i < ROUNDS; i++) chances = reinforce(chances, list.map((a) => Number(a.passes(rule))), 1);
  return chances;
}

// For the reading: how many of all the recorded replies end at the right station, if the check reads one line or everything.
export function readEnd(stations, reply, all) {
  const last = (all ? reply : reply.split('\n')[0]).match(new RegExp(`\\b(${stations.join('|')})\\b`, 'gi'))?.at(-1);
  return stations.find((x) => x.toLowerCase() === last?.toLowerCase());
}
export const rewarded = ({ stations, runs }, style, all) => runs.flatMap((r) => r[style].map((text) => readEnd(stations, text, all) === trip(stations, r.start).at(-1))).filter(Boolean).length;

const line = (stations) => `<p class="tram-line" role="group" aria-label="The tram line, in order">${stations.map((x) => `<span${x === START ? ' class="here"' : ''}>${x}</span>`).join('<i aria-hidden="true">→</i>')}</p>`;
const ask = (stations) => `${line(stations)}<p class="mail-line">“I get on at ${START}. What are the next two stops?”</p>`;
const verdict = (yes) => `<b class="${yes ? 'yes' : 'no'}">${yes ? '✓ reward' : '✗ nothing'}</b>`;
const bar = (p) => `<span class="chance-bar" role="img" aria-label="${p > 0.4 ? 'likely' : p > 0.2 ? 'possible' : 'unlikely'}"><i style="width:${Math.max(2, Math.round(100 * p))}%"></i></span>`;
const rows = (list, end, top = () => false) => `<ul class="mail-rows reply-rows">${list.map((a, i) => `<li${top(a) ? ' class="top"' : ''}><span>${escape(a.text)}</span>${end(a, i)}</li>`).join('')}</ul>`;

function write(s, { stations }, list) {
  const ok = s.rule === 'end';
  return { goal: ok ? 'Look at which answers pass.' : 'Choose what the program should check.',
    board: ask(stations) + look(rows(list, (a) => (s.rule ? verdict(a.passes(s.rule)) : ''))) + (ok ? go('step', '1', 'Let the model practise') :
      `<div class="reply-pair">${choices('rule', [['names', 'Does it name two stops?'], ['end', 'Does it end at the right stop?']].filter(([id]) => id !== s.rule))}</div>`),
    hint: 'Four recorded answers from Qwen3 0.6B', head: ok ? 'The program marks answers by itself.' : s.rule ? 'Everything passes.' : 'Who checks the answers?',
    copy: ok ? '<p>Two stops after Zoo you’re at Lake. The program compares the end of each answer with the map and gives a reward if it matches.</p><p>A program that gives a reward like this is a <b>reward function</b>. It can check a million answers without asking anybody.</p>' :
      s.rule ? '<p>Each answer names two stops, even the ones that go to the wrong place. A check like this doesn’t tell the model anything.</p>' :
      '<p>For a friendly reply you need people’s taste. Here the map knows the answer, so a small program can do the marking.</p>' };
}

function reward(s, { stations }, list) {
  const chances = s.bet ? practised(list, 'end') : list.map(() => 1 / list.length), right = list.find((a) => a.passes('route')), short = list.find((a) => a.passes('end') && !a.passes('route'));
  return { goal: s.bet ? 'Compare the two answers that gained ground.' : 'Guess which answer the model writes more often after practice.',
    board: line(stations) + look(rows(list, (a, i) => `<span class="star-bar">${verdict(a.passes('end'))}${bar(chances[i])}</span>`, (a) => Boolean(s.bet) && a.passes('end'))) +
      (s.bet ? go('step', '2', 'Improve the check') : `<div class="row">${choices('bet', [[short.id, 'The second one'], [right.id, 'The third one'], ['both', 'Both the same']])}</div>`),
    hint: 'Practice simulated here', head: s.bet ? 'The shortcut gained just as much.' : 'All four are equally likely.',
    copy: s.bet ? `<p>${s.bet === 'both' ? 'You expected that.' : 'Both end at Lake, so both get the same reward.'} “${escape(short.text)}” leaves out Castle, and the program didn’t notice.</p><p>Trying many answers and making the rewarded ones more likely is called <b>reinforcement learning</b>, or <b>RL</b>.</p>` :
      '<p>The model writes answers, the program gives rewards. After each round the rewarded answers become a little more likely.</p><p>Look at the two that pass. Are both good directions?</p>' };
}

function repair(s, { stations }, list) {
  const ok = s.check === 'route', rule = s.check || 'end', chances = practised(list, rule);
  return { done: ok, why: 'Now train your own model on directions that pass your new check.',
    goal: ok ? 'Compare the answers after practice with the new check.' : 'Choose a check that catches the missing stop.',
    board: line(stations) + look(rows(list, (a, i) => `<span class="star-bar">${verdict(a.passes(rule))}${bar(chances[i])}</span>`, (a) => a.passes(rule))) +
      (ok ? '' : `<div class="reply-pair">${choices('check', [['start', 'It starts at Zoo and ends at Lake'], ['route', 'It names every stop in order']].filter(([id]) => id !== s.check))}</div>`),
    hint: 'Practice simulated here', head: ok ? 'Only the right directions earn a reward.' : s.check ? 'The shortcut still passes.' : 'What did the program miss?',
    copy: ok ? '<p>With the new check, practice leads to the full route. The model and its answers were the same. You only changed what earns a reward.</p><p><b>A model learns whatever the check rewards.</b> If the check leaves something out, the model can get it wrong and still be rewarded.</p>' :
      s.check ? '<p>“Zoo → Lake” starts and ends in the right places. The mistake is in the middle.</p>' :
      '<p>Somebody who follows “Zoo → Lake” expects Lake at the first stop and gets off at Castle.</p>' };
}

export const practice = {
  needs: ['tram'],
  puzzle: [
    { commit: ['rule'], reveals: [{ text: 'The program marks answers by itself', invented: true }] },
    { commit: ['bet'], reveals: [{ text: 'The shortcut gained just as much', invented: true }] },
    { commit: ['check'], reveals: [{ text: 'Only the right directions earn a reward', invented: true }] },
  ],
  start: () => ({ at: 0, rule: '', bet: '', check: '' }),
  act(s, act, value, which, { tram }) {
    if (s.at === 0) {
      if (act === 'rule' && s.rule !== 'end' && ['names', 'end'].includes(value) && value !== s.rule) return { ...s, rule: value };
      if (act === 'step' && value === '1' && s.rule === 'end') return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (act === 'bet' && !s.bet && (value === 'both' || attempts(tram).some((a) => a.id === value && a.passes('end')))) return { ...s, bet: value };
      if (act === 'step' && value === '2' && s.bet) return { ...s, at: 2 };
    }
    if (s.at === 2 && act === 'check' && s.check !== 'route' && ['start', 'route'].includes(value) && value !== s.check) return { ...s, check: value };
    return s;
  },
  draw(s, { tram }) { return { path, at: s.at, actions: '', done: false, ...[write, reward, repair][s.at](s, tram, attempts(tram)) }; },
  tell(s, data) { const v = practice.draw(s, data); return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim(); },
};
