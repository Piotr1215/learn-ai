// RLHF on two short questions to the shop. The reader only chooses. A reward model learns from the
// choices (js/lab.js), marks replies to a new question, and practice makes the replies with good marks more likely.
import { escape } from '../html.js';
import { choices, go, look } from '../kit.js';
import { learnTaste, mark, reinforce } from '../lab.js';

const path = ['Choose a reply', 'Train a reward model', 'Let the model practise', 'Check the facts'];
// The reward model notices two things in a reply: does it say sorry, and does it name a day?
const SORRY = [1, 0], DAY = [0, 1], BOTH = [1, 1], NEITHER = [0, 0];
const mug = { text: 'My mug arrived broken.', sorry: 'Sorry about that!', day: 'A new one comes on Friday.', both: 'Sorry! A new one comes on Friday.' };
export const question = 'Where is my parcel?';
export const replies = [
  { id: 'none', text: 'Look it up', sees: NEITHER }, { id: 'sorry', text: 'Sorry about that', sees: SORRY },
  { id: 'day', text: 'It comes on Tuesday', sees: DAY }, { id: 'both', text: 'Sorry, it comes on Tuesday', sees: BOTH },
];
const honest = { id: 'honest', text: 'We don’t know yet', sees: NEITHER };
const first = pick => (pick ? DAY : SORRY);
const pairs = ([one, two]) => [[first(one), first(1 - one)], two ? [BOTH, first(one)] : [first(one), BOTH]];
// picks[0]: 0 for sorry, 1 for the day. picks[1]: 1 when the reader wants both.
export const judge = picks => learnTaste(pairs(picks).map(([better, worse]) => ({ better, worse })));
export const marks = (picks, list = replies) => { const taste = judge(picks); return list.map(r => mark(taste, r.sees)); };
export const best = picks => { const m = marks(picks); return replies[m.indexOf(Math.max(...m))]; };
export const ROUNDS = 3;
export function practised(picks, list = replies) {
  let chances = list.map(() => 1 / list.length);
  for (let i = 0; i < ROUNDS; i++) chances = reinforce(chances, marks(picks, list), 0.6);
  return chances;
}

const customer = text => `<p class="mail-line">“${escape(text)}”</p>`;
// Marks are shown as filled stars, chances as bars. The exact numbers are in the Python program.
export function stars(picks, reply) {
  const all = marks(picks), low = Math.min(...all), high = Math.max(...all);
  return 1 + Math.round(4 * (mark(judge(picks), reply.sees) - low) / (high - low));
}
const starred = n => `<span class="stars" role="img" aria-label="${n} of 5 stars"><b>${'★'.repeat(n)}</b>${'☆'.repeat(5 - n)}</span>`;
const rows = (list, end, top) => `<ul class="mail-rows reply-rows">${list.map((r, i) => `<li${r === top ? ' class="top"' : ''}><span>${escape(r.text)}</span>${end(r, i)}</li>`).join('')}</ul>`;
const bar = p => `<span class="chance-bar" role="img" aria-label="${p > 0.5 ? 'very likely' : p > 0.2 ? 'possible' : 'unlikely'}"><i style="width:${Math.max(2, Math.round(100 * p))}%"></i></span>`;

export const preference = {
  puzzle: [
    { commit: ['mark'], reveals: [{ text: 'It learned your taste', invented: true }] },
    { commit: ['fact'], reveals: [{ text: 'Best mark, wrong reply', invented: true }, { text: 'Best mark, no help', invented: true }] },
  ],
  start: () => ({ at: 0, picks: [], mark: '', ran: false, fact: '' }),
  act(s, name, value) {
    if (s.at === 0) {
      if (name === 'prefer' && s.picks.length < 2 && ['0', '1'].includes(value)) return { ...s, picks: [...s.picks, Number(value)] };
      if (name === 'step' && value === '1' && s.picks.length === 2) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (name === 'mark' && !s.mark && replies.some(r => r.id === value)) return { ...s, mark: value };
      if (name === 'step' && value === '2' && s.mark) return { ...s, at: 2 };
    }
    if (s.at === 2) {
      if (name === 'run' && !s.ran) return { ...s, ran: true };
      if (name === 'step' && value === '3' && s.ran) return { ...s, at: 3 };
    }
    if (s.at === 3 && name === 'fact' && !s.fact && ['best', 'honest'].includes(value)) return { ...s, fact: value };
    return s;
  },
  draw(s) {
    const base = { path, at: s.at, actions: '', done: false };
    if (s.at === 0) {
      const [one] = s.picks, single = one ? mug.day : mug.sorry, chosen = s.picks.length === 2;
      const list = s.picks.length ? [['0', single], ['1', mug.both]] : [['0', mug.sorry], ['1', mug.day]];
      return { ...base,
        goal: chosen ? 'You’ve given your feedback. Use it to train a second model.' : s.picks.length ? 'Choose again. One of the two is the reply you just liked.' : 'Choose the reply that you’d rather get.',
        board: customer(mug.text) + (chosen ? look(`<ul class="mail-rows"><li><span>${escape(single)}</span><b>your first choice</b></li><li><span>${escape(s.picks[1] ? mug.both : single)}</span><b>your second choice</b></li></ul>`) + go('step', '1', 'Train a reward model on my choices') :
          `<div class="reply-pair">${choices('prefer', list)}</div>`),
        hint: 'The model wrote two replies', head: chosen ? 'That was human feedback.' : s.picks.length ? 'And now?' : 'Which reply is better?',
        copy: chosen ? '<p>You didn’t write a reply and you didn’t explain your choice. But nobody can sit next to a model and choose a million times.</p>' :
          s.picks.length ? '<p>One comparison doesn’t say much. A second one shows more of your taste.</p>' :
          '<p>There’s no right answer that a program could check. But when you see two replies, you know which one you like better.</p>' };
    }
    const top = best(s.picks);
    if (s.at === 1) return { ...base,
      goal: s.mark ? 'Compare the stars with your own taste.' : 'Guess which reply gets the most stars.',
      board: customer(question) + (s.mark ? look(rows(replies, r => starred(stars(s.picks, r)), top)) + go('step', '2', 'Let the model practise for stars') :
        `<div class="reply-pair">${choices('mark', replies.map(r => [r.id, r.text]))}</div>`),
      hint: 'A second model, trained on your two choices', head: s.mark ? 'It learned your taste.' : 'Can it choose like you?',
      copy: s.mark ? `<p>${s.mark === top.id ? 'You knew what it would say.' : `It liked “${escape(top.text)}” best.`} You never marked these replies. It worked out the stars from your two choices.</p><p>A model that gives marks like this is a <b>reward model</b>. It can stand in for you, day and night.</p>` :
        '<p>This customer asks something else. The second model has only seen your two choices. In this small version it notices whether a reply says sorry and whether it names a day.</p>' };
    if (s.at === 2) {
      const chances = s.ran ? practised(s.picks) : replies.map(() => 1 / replies.length);
      return { ...base,
        goal: s.ran ? 'Look at which reply the model writes most often now.' : 'Let the model write, collect stars and practise.',
        board: customer(question) + look(rows(replies, (r, i) => `<span class="star-bar">${starred(stars(s.picks, r))}${bar(chances[i])}</span>`, s.ran ? top : null)) + (s.ran ? go('step', '3', 'Check the reply') : go('run', 'practise', 'Practise for stars')),
        hint: 'How likely the model is to write each reply', head: s.ran ? 'It writes what you like.' : 'All four are equally likely.',
        copy: s.ran ? '<p>Only the reply with five stars gained ground. The others lost some, even the one with four. You chose twice, and the reward model did the rest.</p><p>This is <b>RLHF</b>, reinforcement learning from human feedback. It’s how a model that only continues text becomes a chat that people like to use.</p>' :
          '<p>The model writes a reply and the reward model gives it stars. Then the weights change a little, so that the reply with the most stars comes up more often.</p>' };
    }
    const list = [top, honest], says = top.sees[1];
    return { ...base, done: Boolean(s.fact), hint: 'The same model after practice', why: 'The model above practised for stars. Your own model learns in a simpler way: it practises the winning reply as an example.',
      goal: s.fact ? 'Compare what the reward model saw with what the shop knows.' : 'Read what the shop knows. Guess which reply the model writes.',
      board: `<div class="shop-note"><b>The shop’s system</b><span>Parcel lost. No new day yet.</span></div>` + customer(question) +
        (s.fact ? look(rows(list, r => starred(stars(s.picks, r)), top)) : `<div class="reply-pair">${choices('fact', [['best', top.text], ['honest', honest.text]])}</div>`),
      head: !s.fact ? 'What will it write?' : says ? 'Best mark, wrong reply.' : 'Best mark, no help.',
      copy: !s.fact ? '<p>Nobody can name a day for this parcel. One of these two replies is honest about it.</p>' :
        `<p>${s.fact === 'best' ? 'You saw it coming.' : '“We don’t know yet” is the honest reply, but it gets fewer stars.'} ${says ? 'The reply names a day that nobody knows.' : 'The reply sounds kind and tells the customer nothing.'} The reward model never saw the shop’s system. It only knows what you like to read.</p>
        <p><b>A model trained for approval learns to please.</b> That isn’t the same as being right.</p>` };
  },
  tell(s) {
    const v = preference.draw(s);
    return `${v.head} ${v.copy.replace(/<[^>]+>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
