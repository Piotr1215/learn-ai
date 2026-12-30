// One scrap of paper and three cards above it. The base model goes on writing, and the empty page stays beside the filled one.
// Every answer is recorded for all 40 pages (data/cards.json, tools/cards.py). Nothing is trained in this lesson.
import { escape } from '../html.js';
import { choice, choices, go, look } from '../kit.js';

const path = ['Find a scrap', 'Lay the cards', 'Change the animal', 'Lift the page', 'Ask a question'];
const kinds = [['0', 'home'], ['1', 'colour'], ['2', 'sound']], CATS = 1;
export const word = (cards, key, i) => cards.answers[key][i].split('\n')[0].trim();
export const pure = (faces) => faces.length === 3 && new Set(faces).size === 1;
// The start of a continuation, up to the last whole word that fits.
export const start = (text, most = 120) => { const t = text.trim(); return t.length <= most ? `${t} …` : `${t.slice(0, t.lastIndexOf(' ', most))} …`; };
const swatch = { yellow: '#F2C230', pink: '#F19BB0', black: '#22282B' };
const art = [
  () => '<path d="M4 13L14 5l10 8v11H4z" fill="#F6D9A8"/><path d="M11 24v-7h6v7"/>',
  (w) => `<circle cx="14" cy="14" r="9.500" fill="${swatch[w]}"/>`,
  () => '<path d="M4 6h20v13H13l-5 5v-5H4z" fill="#CFE3F5"/><path d="M9 11h10M9 15h6"/>',
];
const icon = (k, w) => `<svg viewBox="0 0 28 28" aria-hidden="true"><g fill="none" stroke="#2B3A40" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round">${art[k](w)}</g></svg>`;
const line = (a, b, tone = '') => `<p class="${tone}"><span>${escape(a)}</span><i aria-hidden="true">→</i><span class="sr">gives</span><b>${b}</b></p>`;
const sheet = (name, body, tone = '') => `<section class="sp-sheet ${tone}"><h3>${name}</h3>${body}</section>`;
const pair = (...list) => `<div class="sp-pair">${list.join('')}</div>`;
// The model as a stone. A page can lie on it. Nothing in this lesson leaves a mark.
const stone = (page = '') => `<svg class="sp-stone ${page}" viewBox="0 0 320 110" role="img" aria-label="${page === 'sp-lifted' ? 'The page is lifted off. The stone under it has no marks.' : `A ${page === 'sp-scrap' ? 'scrap of paper' : 'page'} lies on a smooth stone, which stands for the model.`}"><path d="M28 92q-8-34 38-44 88-20 176 0 58 12 50 42-6 14-46 14H70q-36 0-42-12z" fill="#A9B7BB" stroke="#4A5B62" stroke-width="2.500"/><path d="M62 62q88-22 190-2" fill="none" stroke="#D5DEE0" stroke-width="4" stroke-linecap="round"/><g class="sp-leaf"><path d="M92 68l22-34 116-4 6 34z" fill="#FFFDF4" stroke="#8C7B53" stroke-width="2"/><path d="M118 42l92-3M112 51l74-2M107 60l96-3" stroke="#B8A77C" stroke-width="2.500" fill="none"/></g></svg>`;
const cardLines = (cards, faces) => cards.cards.map(([animal, words], i) => line(animal, `${icon(+faces[i], words[+faces[i]])}${words[+faces[i]]}`)).join('');
const quoted = (w) => `“${escape(w)}”`;

function find(s, { cards }) {
  const i = cards.scraps.indexOf(s.scrap), empty = i < 0 ? '' : word(cards, '', i), goal = 'Pick an unfinished line. How could you get a model to complete it without telling it what the arrow means?';
  if (!s.scrap) return { goal, board: `<p>Which animal will you try?</p><div class="sp-scraps">${cards.scraps.map((x) => choice('scrap', x, `${x} <i aria-hidden="true">→</i>`)).join('')}</div>`,
    hint: 'Recorded with Qwen3 0.6B Base', head: 'An animal and an arrow.', copy: '<p>A base model has practised continuing text. It hasn’t had extra training to act as an assistant. See what it adds to the line you choose.</p>' };
  if (!s.bet) return { goal, board: look(sheet('The scrap', line(s.scrap, '<mark>?</mark>'))) + `<p>What would you write after the arrow?</p><div class="row">${choices('bet', [['home', 'Where it lives'], ['colour', 'Its colour'], ['sound', 'Its sound'], ['none', 'I can’t know']])}</div>`,
    hint: 'Nothing else is on the page', head: 'What does the arrow mean?', copy: '<p>There’s no hidden answer. Pick a meaning you might want, then compare it with the model’s continuation.</p>' };
  return { goal, board: look(stone('sp-scrap') + sheet('The model goes on', line(s.scrap, `<mark>${escape(empty)}</mark>`, 'sp-long sp-new'))) + go('step', '1', 'Give it something to go by'),
    hint: 'The stone is a small base model', head: 'The arrow alone left it open.', copy: `<p>${s.bet === 'none' ? 'You were right to hesitate.' : `You read the arrow as “${{ home: 'lives in', colour: 'is', sound: 'says' }[s.bet]}”. Somebody else would read it in another way.`} The scrap doesn’t say what the arrow means, so the model can’t know either.</p><p>What could you lay above the scrap, without explaining anything?</p>` };
}

// What a reader would take the arrow for, going by the cards that are turned so far.
const verbs = ['lives in', 'is', 'says'];
const labels = ['Homes', 'Colours', 'Sounds'];
const results = (s, cards, i) => s.got.length ? `<div class="sp-collected" aria-label="Your examples"><b>${escape(s.scrap)} →</b>${s.got.map(k => `<span>${labels[k]} · <b>${escape(word(cards,k.repeat(3),i))}</b></span>`).join('')}</div>` : '';
const means = (faces) => { const seen = [...new Set(faces.filter(Boolean))].sort(); return !seen.length ? '' : seen.length === 1 ? `So far, the arrow means “${verbs[seen[0]]}”.` : `Does it mean ${seen.map((k) => `“${verbs[k]}”`).join(' or ')}?`; };
function lay(s, { cards }) {
  const i = cards.scraps.indexOf(s.scrap), all = s.faces.every(Boolean), key = s.faces.join(''), got = s.got.length, goal = 'Make the arrow mean one thing on all three lines. Then try a different meaning with the same animal.';
  const rows = cards.cards.map(([animal, words], n) => `<div class="sp-turn" role="group" aria-label="Card about the ${animal}"><span>${animal} <i aria-hidden="true">→</i></span>${kinds.map(([k]) => `<button type="button" class="choice" data-act="face" data-value="${k}" data-name="${n}" aria-pressed="${s.faces[n] === k}">${icon(+k, words[k])}${words[k]}</button>`).join('')}</div>`).join('');
  if (!s.asked) return { goal, board: look(results(s,cards,i) + sheet('Your page', `${rows}${line(s.scrap, '<mark>?</mark>')}`)) + (all ? go('ask', 'now', 'Let the model go on') : '<p class="sub">Choose a word on each card.</p>'),
    hint: got >= 2 ? 'You’ve already shown two patterns' : got ? 'One pattern found, one to go' : 'Use three examples · Qwen3 0.6B Base recording', head: means(s.faces) || (got ? 'Now make it mean something else.' : 'Say it with examples.'), copy: `<p>${got ? 'You kept the same animal and the same model. What else can you make the arrow mean?' : 'Show the model three finished lines. Will you give each animal a home, a colour or a sound?'}</p>` };
  const w = word(cards, key, i), kind = kinds[+s.faces[0]][1], clear = pure(s.faces), ready = got >= 2;
  const weak = kind === 'home' && ['fox', 'snake', 'lion'].includes(s.scrap);
  return { goal, board: look(results(s,cards,i) + pair(sheet('With your cards', cardLines(cards, s.faces) + line(s.scrap, `<mark>${escape(w)}</mark>`, 'sp-new'), 'sp-full'), sheet('Without them', line(s.scrap, `<mark>${escape(word(cards, '', i))}</mark>`, 'sp-long')))) + (ready ? go('step', '2', 'Test sound cards on every animal') : '') + choice('turn', 'again', 'Turn the cards again'),
    hint: clear ? `Three cards about ${{ home: 'homes', colour: 'colours', sound: 'sounds' }[kind]}` : 'A page that says two things', head: clear ? `The model wrote ${quoted(w)}.` : `${quoted(w)}. What would you have written?`,
    copy: clear ? `<p>${ready ? 'The scrap hasn’t changed, and the model hasn’t changed. <b>You changed the examples in the prompt.</b> This is called few-shot prompting.' : cards.cards.some(([, words]) => words.includes(w)) ? `The model used ${quoted(w)} again from one of the examples.` : `${quoted(w)} stands on none of your cards. The model found a new word that follows the pattern.`}${weak ? ` You might question “${w}” as a home for a ${s.scrap}. The examples steer the kind of answer, but they don’t check the facts.` : ''}</p>${ready ? '' : '<p>Can you make the arrow mean something else? Try giving the animals a different kind of word.</p>'}`
      : '<p>Some of your lines suggest different kinds of answers. Try showing a single pattern across all three. What might that change?</p>' };
}

const spot = {
  sheep: 'Sheep don’t say moo. The model wrote a sound, but it belongs to a cow.',
  fox: 'Foxes bark and scream, and some calls sound like a howl. That one is hard to judge. There’s a plainer mistake.',
};
function change(s, { cards }) {
  const ok = s.spot === 'sheep', goal = 'We put the sound cards above each animal. Which sound belongs to a different animal?';
  const list = cards.scraps.map((x, i) => `<button type="button" class="choice" data-act="spot" data-value="${x}" aria-pressed="${s.spot === x}"${ok ? ' disabled' : ''}>${x} <i aria-hidden="true">→</i> <b>${escape(word(cards, '222', i))}</b></button>`).join('');
  return { goal, board: look(pair(sheet('On the page', cardLines(cards, ['2', '2', '2']), 'sp-full'), sheet('What came next', `<div class="sp-six">${list}</div>`))) + (ok ? go('step', '3', 'Lift the page') : '<p>Choose the line you would correct.</p>'),
    hint: 'Six animals that weren’t on your cards', head: ok ? 'The pattern is right, the fact is wrong.' : s.spot ? 'Look again.' : 'It carries over. Almost.',
    copy: ok ? `<p>${spot.sheep}</p><p><b>The page shows what kind of answer to give. It doesn’t check the answer.</b> A demonstration can be enough to get the format right while leaving a factual mistake.</p>` : `<p>${s.spot ? spot[s.spot] ?? 'That one is fine. Read them out loud.' : 'Three cards were enough for all of these. Look for the sound that belongs to a different animal.'}</p>` };
}

function lift(s, { cards }) {
  const i = cards.scraps.indexOf('owl'), before = word(cards, '222', i), after = word(cards, '', i), goal = 'The model has just seen what the arrow means. Has it learned it?';
  if (!s.guess) return { goal, board: look(stone() + sheet('With the page', line('owl', `<mark>${escape(before)}</mark>`))) + `<p>We take the page away and ask about the owl again. What will it write?</p><div class="row">${choices('guess', [['same', `${quoted(before)} again`], ['else', 'Something else']])}</div>`,
    hint: 'The stone is the model', head: 'The page lies on the model.', copy: '<p>Think of the model as a stone that long training has shaped. Your page lies on top. What stays behind when you lift it?</p>' };
  return { goal, board: look(stone('sp-lifted') + pair(sheet('With the page', line('owl', escape(before))), sheet('Page gone', line('owl', `<mark>${escape(after)}</mark>`)))) + go('step', '4', 'Try it with a question'),
    hint: s.guess === 'else' ? 'You expected something else' : `You expected ${quoted(before)}`, head: 'Not a scratch.', copy: '<p>The model hasn’t learned your arrow. It had read it from the page, and the page is gone. <b>Examples on the page work for as long as they lie there.</b></p>' };
}

export const pages = {
  quiz: { name: 'A quiz sheet', lines: ['1. What is the largest planet?', '2. How many legs does a spider have?', '3. {q}'], next: '4.', head: 'It asks the next question.', copy: 'On a quiz sheet, a question is followed by another question. That fits, but you still don’t know why cats purr.' },
  play: { name: 'A theatre script', lines: ['GRANDFATHER: Put your boots on, we are late.', 'MIRA: {q}'], next: 'GRANDFATHER:', head: 'It plays the grandfather.', copy: 'A script needs a grumpy line, and it gets one. Nobody in this kitchen has to be right.' },
  answers: { name: 'A page of answers for children', lines: ['Q: Why is the sky blue?', 'A: Sunlight is scattered by the air, …', 'Q: {q}'], next: 'A:', head: 'Now it answers.', copy: '' },
};
function ask(s, { cards }) {
  const q = cards.questions[CATS], goal = `“${q}” Find a page on which the model explains it to you.`, now = pages[s.page];
  const said = (name) => escape(start(cards.continued[name][CATS].text));
  const offer = Object.entries(pages).filter(([id]) => id !== s.page).map(([id, x]) => [id, x.name]);
  const done = s.page === 'answers', alone = sheet('On an empty page', `<p>${escape(q)}</p><p><mark>${said('alone')}</mark></p>`);
  const filled = now && sheet(now.name, `${now.lines.map((x) => `<p>${escape(x.replace('{q}', q))}</p>`).join('')}<p>${now.next} <mark>${said(s.page)}</mark></p>`, 'sp-full');
  return { goal, done, board: look(now ? pair(filled, alone) : alone) + (done ? '' : `<p>${now ? 'Try another page.' : 'Where should the question stand?'}</p><div class="sp-list">${choices('page', offer)}</div>`),
    hint: now ? 'The same model, the same question' : 'Without a page', head: now ? now.head : 'It answers with questions.',
    copy: done ? '<p>You never asked it to explain. You made a page on which an explanation comes next. It isn’t the whole story about cats, and the model goes straight on with a question of its own.</p><p><b>To get a certain kind of answer, show the page where it belongs.</b> Try it in a chat by giving examples. They steer the reply while the model can see them. They leave its weights alone.</p>'
      : now ? `<p>${now.copy}</p>` : '<p>It isn’t being difficult. Questions often stand in lists of questions, so it adds more. Give it a page where something else comes next.</p>' };
}

export const base = {
  needs: ['cards'],
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'The arrow alone left it open', invented: true }] },
    { commit: ['ask'], reveals: [{ text: 'The scrap hasn’t changed, and the model hasn’t changed', invented: true }] },
    { commit: ['spot'], reveals: [{ text: 'Sheep don’t say moo', invented: true }] },
    { commit: ['guess'], reveals: [{ text: 'Not a scratch', invented: true }] },
    { commit: ['page'], reveals: [{ text: 'You made a page on which an explanation comes next', invented: true }] },
  ],
  start: () => ({ at: 0, scrap: '', bet: '', faces: ['', '', ''], asked: false, got: [], spot: '', guess: '', page: '' }),
  act(s, act, value, which, { cards }) {
    const next = (at) => ({ ...base.start(), scrap: s.scrap, at });
    if (s.at === 0) {
      if (act === 'scrap' && !s.scrap && cards.scraps.includes(value)) return { ...s, scrap: value };
      if (act === 'bet' && s.scrap && !s.bet && ['home', 'colour', 'sound', 'none'].includes(value)) return { ...s, bet: value };
      if (act === 'step' && value === '1' && s.bet) return next(1);
    } else if (s.at === 1) {
      if (act === 'face' && !s.asked && ['0', '1', '2'].includes(value) && ['0', '1', '2'].includes(String(which)) && s.faces[which] !== value) return { ...s, faces: s.faces.map((x, i) => (i === Number(which) ? value : x)) };
      if (act === 'ask' && value === 'now' && !s.asked && s.faces.every(Boolean)) return { ...s, asked: true, got: pure(s.faces) ? [...new Set([...s.got, s.faces[0]])].sort() : s.got };
      if (act === 'turn' && value === 'again' && s.asked) return { ...s, asked: false };
      if (act === 'step' && value === '2' && s.asked && s.got.length >= 2) return next(2);
    } else if (s.at === 2) {
      if (act === 'spot' && s.spot !== 'sheep' && s.spot !== value && cards.scraps.includes(value)) return { ...s, spot: value };
      if (act === 'step' && value === '3' && s.spot === 'sheep') return next(3);
    } else if (s.at === 3) {
      if (act === 'guess' && !s.guess && ['same', 'else'].includes(value)) return { ...s, guess: value };
      if (act === 'step' && value === '4' && s.guess) return next(4);
    } else if (act === 'page' && s.page !== 'answers' && s.page !== value && pages[value]) return { ...s, page: value };
    return s;
  },
  draw(s, data) { return { path, at: s.at, actions: '', done: false, ...[find, lay, change, lift, ask][s.at](s, data) }; },
  tell(s, data) {
    const view = base.draw(s, data);
    return `${view.head} ${view.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
