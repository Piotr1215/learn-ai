// Part 1. Finish a note, open the model file, walk through the years, put the stations in order.
import { plain as unmarked, rich } from '../text.js';
import { escape, percent } from '../html.js';
import { bars, bits, choice, choices, count, go, label, look, more, quiet, reply, said, slider, slip } from '../kit.js';
import { history as lesson } from '../lessons/history.js';
import { withTrail } from './trail.js';

export const next = {
  needs: ['writing'],
  start: () => ({ picks: [], saved: null }),
  act(state, name, value) {
    if (state.saved && state.picks.length === 1 && Number(value) === state.saved[1]) return state;
    if (name === 'pick') return { ...state, picks: [...state.picks, Number(value)] };
    if (name === 'branch' && state.picks.length === 3 && !state.saved) return { picks: state.picks.slice(0, 1), saved: state.picks };
    return state;
  },
  draw({ picks, saved }, { writing }) {
    const path = ids => ids.reduce((list, id) => [...list, list.at(-1).next[id]], [writing.tree]);
    const note = (ids, current = false) => {
      const nodes = path(ids);
      const pieces = ids.map((id, i) => nodes[i].top.find(x => x.id === id).text);
      const text = pieces.map((t, i) => {
        const word = t === ' ' ? '<span aria-label="space" role="img">␣</span>' : escape(t.trim());
        return `${t.startsWith(' ') && t !== ' ' ? ' ' : ''}<mark class="${current && i === pieces.length - 1 ? 'new' : ''}">${word}</mark>`;
      }).join('');
      const top = nodes.at(-1).top[0];
      return `<p class="draft still">${escape(writing.tree.text)}${text}…</p>` + (ids.length === 3 ? `<p>Next guess: <b>${said(top.text)}</b> · ${percent(top.chance)}</p>` : '');
    };
    const nodes = path(picks);
    const now = nodes.at(-1);
    const last = nodes.at(-2)?.top.find(x => x.id === picks.at(-1));
    const other = saved ? slip('Your first version', note(saved)) : '';
    const draft = slip(saved ? 'Your new version' : 'Note on the counter', note(picks, true));
    if (picks.length === 3) {
      const best = now.top[0], old = saved && path(saved).at(-1).top[0];
      const same = old && old.id === best.id;
      return { board: look(other + draft), hint: saved ? 'Same start' : 'Your first version', done: Boolean(saved),
        head: saved ? (same ? 'The same piece leads again.' : 'The model has a different next guess.') : `Next it expects ${said(best.text)}.`,
        copy: saved ? `<p>${same ? 'Two different notes can still lead to the same next piece.' : 'You changed the note, so the model gave the next pieces different chances.'} It uses everything written so far and does this again after every piece.</p>`
          : 'Keep this draft. Go back to your second choice and take the note in a different direction.',
        actions: saved ? '' : go('branch', '', 'Save and change the second piece') };
    }
    const change = saved && picks.length === 1;
    const digits = now.top.every(x => /^\d+$/.test(x.text));
    const options = now.top.filter(x => !change || x.id !== saved[1]);
    const pick = x => `<button type="button" class="pick-piece" data-act="pick" data-value="${x.id}"><span>${x.text === ' ' ? '␣ space' : escape(label(x.text))}</span><span class="piece-track" aria-hidden="true"><i style="width:${(100*x.chance/now.top[0].chance).toFixed(2)}%"></i></span><b>${percent(x.chance)}</b></button>`;
    const board = look(draft + `<h3>${digits ? 'Choose the first digit' : 'Choose the next piece'}</h3><div class="piece-list">${options.map(pick).join('')}</div>`);
    const space = options.some(x => x.text === ' ');
    const help = digits ? 'The space you added makes room for a number. For example, 9 could start “9:00”. Pick a digit to add it to the note.'
      : change ? `Last time you picked ${said(now.top.find(x => x.id === saved[1]).text)}. Try a different piece and see what happens to the choices that follow.`
      : space ? 'The symbol ␣ stands for one space. It can be a piece on its own. What might follow it?'
      : 'The model has given each possible piece a chance. Pick any of the five shown and watch the choices change.';
    return { board, hint: change ? 'Rewind to your second choice' : `Piece ${picks.length + 1} of 3`,
      head: digits ? 'Why numbers now?' : change ? 'Try another version.' : last ? `You added ${said(last.text)}.` : 'How does the note go on?',
      copy: `<p>${help}</p>${quiet('These are the model’s chances for the next piece. Other possibilities share the rest.')}`, actions: '' };
  },
  tell: ({ picks }, { writing }) => {
    const now = picks.reduce((node, id) => node.next[id], writing.tree);
    return `Added ${picks.length} pieces. Next guess: ${label(now.top[0].text)} at ${percent(now.top[0].chance)}.`;
  },
};

// Numbers are deleted from a real model, at random places. The slider goes through the recorded states in both directions.
const stages = [
  { deleted: 0, name: '0', head: 'How many can go?', copy: () => '<p>The numbers are deleted at random places. Move the slider, and stop where “Paris” is gone and the text is still English.</p>' },
  { deleted: 1, name: '1', head: 'It still writes Paris.', copy: () => '<p>Removing this one number left the answer unchanged. Try a bigger cut.</p>' },
  { deleted: 1000, name: '1,000', head: 'Still the same text.', copy: () => '<p>A thousand numbers are gone, and you can’t see it in the answer.</p>' },
  { deleted: 100000, name: '100,000', head: 'It still knows Paris.', copy: (now, whole) => `<p>The chance went from ${percent(whole)} to ${percent(now)}. So many small changes can also push it up.</p>` },
  { deleted: 1e6, name: '1 million', head: 'It still knows Paris.', copy: (now, whole) => `<p>One number in 600 is gone. The chance of “Paris” fell from ${percent(whole)} to ${percent(now)}, and it is still the best guess.</p>` },
  { deleted: 6e6, name: '6 million', head: 'Paris is gone, and the English is still there.', copy: () => `<p>This is one number in a hundred. Nobody deleted the word Paris. With this set of weights missing, another word wins.</p>${quiet('We did this with three random draws. In one of them Paris survived this step.')}` },
  { deleted: 6e7, name: '60 million', head: 'Now the language is gone too.', copy: () => '<p>One number in ten is missing. The grammar was in these numbers as well. No programmer ever wrote a rule of English into the model.</p>' },
  { random: true, name: 'all, now random', head: 'The program still runs.', copy: () => '<p>The file is as large as before, and the program that calculates with it is the same. What is missing is everything the model had learned.</p><p>The rest of the course shows how random numbers turn into good ones.</p>' },
];
const goal = 5; // Paris is gone and the text is still English
export const model = {
  needs: ['damage'],
  start: () => ({ at: 0, guess: null, found: false, restored: false }),
  act(state, name, value) {
    if (name === 'guess') return { ...state, guess: value };
    if (name === 'set') return { ...state, at: Number(value), found: state.found || Number(value) === goal, restored: state.found && Number(value) === 0 };
    return state;
  },
  draw({ at, guess, found, restored }, { damage }) {
    const pick = ({ deleted, random }) => damage.steps.find((s) => (random ? s.random : s.deleted === deleted));
    const [whole, now] = [pick(stages[0]), pick(stages[at])];
    const numbers = now.numbers.slice(0, 40);
    const grid = `<div class="numbers" aria-hidden="true">${numbers.map((x, i) => `<i${x === whole.numbers[i] ? '' : ' class="new"'}>${String(x).replace('-', '−')}</i>`).join('')}</div>${quiet(`${numbers.length} of the ${count(damage.weights)} numbers in the file`)}`;
    const writes = slip('What the model writes', `<p class="draft">${escape(damage.text)}${now.text.startsWith(' ') ? ' ' : ''}<mark class="new">${escape(now.text.trim())}</mark></p>`);
    if (!guess) return { board: grid + writes, hint: 'A file of 1.2 gigabytes', head: 'Where in this file is “Paris”?', copy: '<p>The file holds nothing but numbers like these. We searched it for the sentence “The capital of France is Paris”, and it isn’t in there. And yet the model writes it.</p><p>Let us delete some numbers. How many can go before it forgets Paris?</p>', actions: choices('guess', [['one', 'One is enough'], ['thousand', 'About a thousand'], ['million', 'Millions']]) };
    const board = look(writes + bars([{ name: 'Chance of “Paris”', share: now.chance, words: percent(now.chance), tone: 'picked' }]) + slider('gone', 'Numbers deleted', { min: 0, max: stages.length - 1, step: 1, value: at, words: stages[at].name })) + more('Some of the numbers', grid);
    const said = at === goal ? reply({ right: guess === 'million', say: guess === 'million' ? 'You were right, it took millions.' : `You said ${guess === 'one' ? 'one' : 'about a thousand'}. It took millions.` }) : '';
    const back = at > goal && !found ? '<p>You went past the place. Go back to where “Paris” is gone and the text is still English.</p>' : '';
    return { board, hint: restored ? 'Retest complete' : found ? 'Now restore the intact copy and compare' : 'Goal: Paris gone, English still there', done: restored, head: restored ? 'The intact copy writes the original answer again.' : stages[at].head, copy: restored ? `<p>The program and the question stayed the same. Restoring the weights brought “Paris” back, from ${percent(pick(stages[goal]).chance)} to ${percent(whole.chance)}.</p>` : said + stages[at].copy(now.chance, whole.chance) + back,
      actions: found && !restored ? go('set', 0, 'Load the original and ask again') : '' };
  },
  tell: ({ at, guess }, { damage }) => (guess ? `${stages[at].name} deleted. The model writes: ${damage.text}${damage.steps.find((s) => (stages[at].random ? s.random : s.deleted === stages[at].deleted)).text}` : ''),
};

const signs = ['→', '←', '+', 'or', 'and', '?', 'BERT:', 'GPT:'];
const box = (list) => bits(list.map((x) => ({ text: x.replace('*', ''), tone: signs.includes(x) || !x.trim() ? 'bare' : x.startsWith('*') ? 'new' : '' })));
export const history = {
  start: () => ({ at: 0, said: [] }),
  act(state, name, value) {
    if (name === 'say') return { ...state, said: [...state.said, Number(value)] };
    if (name === 'on') return { ...state, at: Math.min(state.at + 1, lesson.stops.length - 1) };
    if (name === 'go') return { ...state, at: Number(value) };
    return state;
  },
  draw({ at, said }) {
    const { year, who, name, what, job, result, results, ask, options } = lesson.stops[at];
    const last = at === lesson.stops.length - 1;
    const pick = said[at];
    const right = (i) => Boolean(lesson.stops[i].options[said[i]]?.[2]);
    const hits = said.filter((_, i) => right(i)).length;
    const rail = `<ol class="rail" aria-hidden="true">${lesson.stops.map((s, i) => `<li class="${i === at ? 'current' : said[i] === undefined ? '' : right(i) ? 'past' : 'missed'}"><i></i></li>`).join('')}</ol>`;
    const fresh = pick === undefined;
    const board = `${rail}<p class="year"${fresh ? ' data-look' : ''}>${year}</p>${slip(rich(who), `<h3>${name}</h3><div class="example"${fresh ? '' : ' data-look'}>${box(fresh ? job : results?.[pick] ?? result)}</div><p>${rich(what)}</p>`)}`;
    const back = at ? choice('go', at - 1, `Back to ${lesson.stops[at - 1].year}`) : '';
    const hint = `Stop ${at + 1} of ${lesson.stops.length}${said.length ? `, ${hits} of ${said.length} predicted` : ''}`;
    if (pick === undefined) return { board, hint, head: 'What will it do?', copy: `<p>${ask}</p>${at ? '' : quiet('The jobs are our own examples. The answers follow from the way each machine was built.')}`, actions: choices('say', options.map(([say], i) => [i, say])) + back };
    const [say, why, yes] = options[pick];
    const other = options.find(([, , x]) => x);
    const copy = `${quiet(ask)}<p>You said: ${say}</p>${reply({ right: yes, say: `${yes ? '' : 'Not quite. '}${why}` })}${yes ? '' : `<p>Better: ${other[0]}</p>`}${last ? `<p>You predicted ${hits} of the ${lesson.stops.length} right. How the story goes on, nobody knows. At the end of this course you will be able to follow it.</p>` : ''}`;
    return { board, hint, done: last, head: yes ? 'That is what happens.' : 'It does something else.', copy, actions: (last ? '' : go('on', '', `On to ${lesson.stops[at + 1].year}`)) + back };
  },
  tell: ({ at, said }) => { const { year, name, what, options } = lesson.stops[at]; return unmarked(said[at] === undefined ? `${year}. ${name}. ${what}` : options[said[at]][1]); },
};

// A classroom simulation. Each choice changes the same reply template. Only
// the two extracts explicitly labelled Qwen are continuations from Qwen.
const broken = 'My order arrived broken. What should I do?';
const workshop = [
  [['full', 'Refund the goods and delivery.'], ['goods', 'Refund the goods only.']],
  [['photo', 'Please send a photo of the damage.'], ['number', 'Please send the order number.']],
  [['warm', 'I’m sorry about your order.'], ['direct', 'I can help with that.']],
  [['goods', 'The price of the goods'], ['full', 'Goods plus delivery']],
];
const answer = (choices, i) => workshop[i].find(([id]) => id === choices[i])?.[1] ?? '';
const extract = text => escape(text.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 25).join(' ')) + '…';
export const route = {
  needs: ['answers', 'growing'],
  start: () => ({ decisions: [] }),
  act({ decisions }, name, value) {
    if (name === 'fix') return { decisions: decisions.slice(0, 3) };
    return name === 'build' && workshop[decisions.length]?.some(([key]) => key === value)
      ? { decisions: [...decisions, value] } : { decisions };
  },
  draw({ decisions: d }, { answers, growing }) {
    const n = d.length;
    const letter = slip('Customer letter', `<p>${broken}</p>`);
    const policy = `Your refund policy · ${answer(d, 0)}`;
    const demo = answer(d, 1);
    const intro = answer(d, 2);
    const build = (options = workshop[n]) => choices('build', options);
    if (!n) return {
      board: letter + slip('Before training · a sample from the shop model', `<p>${escape(growing.moments[0].starts[0].texts[0].slice(0, 76))}</p>`, 'answer'),
      hint: 'First, give it something to read', head: 'What does your shop refund?',
      copy: '<p>Choose the page to put in its library. Keep the rule in mind. You’ll need it to check a refund later.</p>' + quiet('This is a simulation. Your choices shape a sample reply. The recordings show what real models wrote.'),
      actions: build(),
    };
    if (n === 1) return {
      board: letter + look(slip('After reading · Qwen base model, recorded', `<p>${extract(answers.base.questions[broken].text)}</p>`, 'answer')) + quiet(policy),
      hint: 'It kept asking questions', head: 'Give it an example of a useful reply.',
      copy: '<p>Reading taught the model to continue a page. Now give it a conversation to copy. What should a customer send you?</p>',
      actions: build(),
    };
    if (n === 2) return {
      board: letter + look(slip('After your example', `<p>${demo}</p>`, 'answer')) + quiet(policy),
      hint: 'Now it answers', head: 'Which draft would you send?',
      copy: '<p>Both ask for the same thing. Your choice teaches the apprentice how you like to greet a customer.</p>',
      actions: build(workshop[n].map(([key, text]) => [key, text + ' ' + demo])),
    };
    if (n === 3) return {
      board: letter + look(slip('After your preference', `<p>${intro} ${demo}</p>`, 'answer')) + slip('Practice receipt', '<p>Two mugs at €6 each · €3 for delivery</p>') + quiet(policy),
      hint: 'Practice with an answer the till can check', head: 'What should earn a point?',
      copy: '<p>The apprentice tries different refund amounts. Tell the till how to check them. We’ll use the method it rewards on a new order.</p>',
      actions: build(),
    };
    const bill = (goods, postage, rule) => goods + (rule === 'full' ? postage : 0);
    const test = bill(18, 5, d[3]), wanted = bill(18, 5, d[0]);
    const good = wanted === test;
    const practice = bill(12, 3, d[3]);
    return {
      board: slip('New customer', '<p>“My €18 teapot arrived cracked. I also paid €5 for delivery. How much will I get back?”</p>')
        + look(slip('Your simulated assistant', `<p>${intro} ${demo} Your refund will be <mark>€${test}</mark>.</p>`, 'answer')) + quiet(policy),
      hint: 'New order', head: good ? 'The refund fits your policy.' : 'The till rewarded the wrong rule.',
      copy: `<p>You rewarded €${practice} on the mug order. The same calculation gives €${test} here.${good ? '' : ` Your page promised €${wanted}.`}</p>`
        + (good ? '<p>Your example taught it what to ask for. Your preference set the tone. The till checked the amount.</p>'
          + more('What the real chat model wrote', `<p>On the original broken order, Qwen3 0.6B wrote “${extract(answers.chat.questions[broken].text)}”</p>`)
          : '<p>Change what the till rewards. Keep your library and both replies.</p>'),
      actions: choice('fix', '', 'Change the check'), done: good,
    };
  },
  tell(state, data) { return this.draw(state, data).head; },
};

withTrail(next, ['Write a note', 'Change one choice', 'Compare both notes'], (s) => !s.saved ? 0 : s.picks.length < 3 ? 1 : 2);
withTrail(model, ['Predict', 'Test damaged copies', 'Restore the original'], (s) => !s.guess ? 0 : s.found ? 2 : 1);
withTrail(route, ['Library', 'Example', 'Preference', 'Practice', 'New order'], s => s.decisions.length);
