import { escape } from './html.js';
import { choices, go, look, more, slip } from './kit.js';
import { questions, earlierQuestions, previousQuestions } from './quiz.js';
import { chapters, numberOf } from './structure.js';

// The final quiz, which opens from the last lesson. Grade a choice before advancing so the explanation stays
// beside its own question. Retrying draws only from what is still missed.
const sales = [
  { plan: 'Tell regular customers they get 20% off all mugs.',
    draft: ['Dear customer, good news!', 'You get 20% off', 'all mugs', 'until Friday.', 'Delivery is free.'],
    unsupported: [3, 4], why: 'The plan gives no end date and says nothing about free delivery.' },
  { plan: 'Tell customers that teapots are half price on Saturday.',
    draft: ['For members only!', 'Teapots', 'and mugs', 'are half price', 'on Saturday.'],
    unsupported: [0, 2], why: 'The plan only mentions teapots. It doesn’t limit the sale to members.' },
];
const sale = (round) => sales[round % sales.length];
const practical = questions.length;
const full = Array.from({ length: practical + 1 }, (_, i) => i);
const bankFor = edition => edition===true ? earlierQuestions : edition==='previous' ? previousQuestions : questions;
const topic = (bank,i) => bank[i] ?? { lesson: numberOf('sure'), slug: 'sure' };
const expect = (i, pick) => {
  if (i !== practical) return questions[i].right === pick;
  const { unsupported } = sale(pick.round);
  return pick.cut.length === unsupported.length && unsupported.every((id) => pick.cut.includes(id));
};
const grade = (state) => full.filter((i) => state.answers[i] !== undefined && expect(i, state.answers[i])).length;
const wrong = (state) => full.filter((i) => state.answers[i] !== undefined && !expect(i, state.answers[i]));
// Keep the bank in its original order so saved answers replay against
// the same questions. Derive their review links and groupings from the course.
const parts = chapters.map(chapter => chapter.title);
const inPart = n => chapters.findIndex(chapter => chapter.jobs.some(([slug]) => numberOf(slug) === n));
const reviewLink = (i, bank) => {
  const {slug} = topic(bank,i);
  const earlier = bank===earlierQuestions;
  const target = earlier ? ({next:'chances'}[slug] ?? slug) : slug;
  const detail = earlier && ['scale','practice'].includes(slug);
  return `<a href="#${target}${detail?'-read':''}">Review lesson ${numberOf(target)}${detail?' in depth':''}</a>`;
};
const sequence = (round) => [0, 1, 2].map((i) => (i + round) % 3);
const active = (state) => state.order[state.at];
const status = (state) => `${state.round ? 'Practice' : 'Question'} ${state.at + 1} of ${state.order.length}`;
const progress = (state) => `<div class="quiz-track" aria-hidden="true">${state.order.map((id, i) => `<i class="${state.at === i ? 'current' : i < state.at ? 'passed' : ''}"></i>`).join('')}</div>`;
const paper = (state, content) => progress(state) + look(content);

const mail = (state) => {
  const submitted = state.at === state.order.length;
  const { plan, draft, unsupported } = sale(state.round);
  const lines = draft.map((line, i) => submitted ? (unsupported.includes(i) ? '' : line)
    : `<button type="button" class="line${state.cut.includes(i) ? ' struck' : ''}" data-act="cut" data-value="${i}" aria-pressed="${state.cut.includes(i)}">${line}</button>`).filter(Boolean).join(' ');
  return slip('The shop’s plan', `<p>${plan}</p>`)
    + slip(submitted ? 'A draft supported by the plan' : 'The assistant’s draft', `<div class="lines inline draft">${lines}${submitted && !lines.endsWith('.') ? '.' : ''}</div>`, 'answer');
};

const editFeedback = ({ round, cut }) => {
  const { draft, unsupported, why } = sale(round);
  const kept = unsupported.filter((i) => !cut.includes(i));
  const removed = cut.filter((i) => !unsupported.includes(i));
  const quote = (ids) => ids.map((i) => `“${draft[i].replace(/\.$/, '')}”`).join(' and ');
  return [kept.length && `You left in ${quote(kept)}.`, removed.length && `Keep ${quote(removed)}.`, why].filter(Boolean).join(' ');
};

const review = (state, missed, bank) => {
  const items = missed.map((i) => {
    const q = bank[i];
    const pick = state.answers[i];
    const detail = i === practical ? `<p>${editFeedback(pick)}</p>`
      : `<p><b>${escape(q.ask)}</b></p><p>You chose “${escape(q.choices[pick])}”</p><p>${escape(q.choices[q.right])} ${escape(q.why)}</p>`;
    return `<li>${detail}${reviewLink(i, bank)}</li>`;
  }).join('');
  return missed.length ? more('Review the answers you missed', `<ul class="quiz-misses">${items}</ul>`) : '';
};

const result = (state, bank) => {
  const score = grade(state);
  const missed = wrong(state);
  const breakdown = parts.map((name, p) => {
    const ids = full.filter((i) => inPart(topic(bank,i).lesson) === p);
    const count = ids.filter((i) => !missed.includes(i)).length;
    return `<li><span>${name}</span><b>${count} / ${ids.length}</b></li>`;
  }).join('');
  const report = `<p class="quiz-total">${score} of ${full.length} correct${state.round?' after practice':''}</p><ul class="quiz-results">${breakdown}</ul>`;
  const recap = state.order.includes(practical) ? `<p class="${missed.includes(practical) ? 'no' : 'yes'}">${missed.includes(practical) ? 'Your edit needs another look.' : 'Your edit kept the offer accurate.'}</p><p>${editFeedback(state.answers[practical])}</p>` : '';
  const retry = missed.length ? go('retry', '', `Practise ${missed.length === 1 ? 'the missed question' : `${missed.length} missed questions`}`) : '';
  return { board: report + (state.order.includes(practical) ? mail(state) : '') + retry, done: true,
    hint: state.round ? `First attempt · ${state.first} of ${full.length}` : 'Final quiz',
    head: `${score} of ${full.length} correct${state.round ? ' after practice' : ''}.`,
    copy: recap + (missed.length ? `<p>Practise just the ${missed.length === 1 ? 'question you missed' : 'questions you missed'}. You’ll keep the ones you got right.</p>` : '<p>You’ve applied the ideas from every part of the course.</p>') + review(state, missed, bank),
    actions: '',
  };
};

export const quiz = {
  start: () => ({ order: full, round: 0, at: 0, answers: {}, cut: [], marked: false, first: null, moves: [] }),
  // Save just the presses. Replay restores Undo, too. Never display text from storage.
  resume(moves) {
    const past = [];
    let state = quiz.start();
    if (Array.isArray(moves)) for (const move of moves) {
      if (!Array.isArray(move) || typeof move[0] !== 'string' || typeof move[1] !== 'string') break;
      const next = quiz.act(state, move[0], move[1]);
      if (next === state) break;
      past.push(state);
      state = next;
    }
    return { past, state };
  },
  act(state, name, value = '') {
    const next = quiz.advance(state, name, value);
    return next === state ? state : { ...next, moves: [...state.moves, [name, String(value)]] };
  },
  advance(state, name, value) {
    const i = active(state);
    if (i === undefined) {
      const missed = wrong(state);
      return name === 'retry' && missed.length
        ? { ...state, at: 0, round: state.round + 1, first: state.first ?? grade(state), order: missed, cut: [], marked: false }
        : state;
    }
    if (i === practical) {
      const n = Number(value);
      if (name === 'cut' && Number.isInteger(n) && sale(state.round).draft[n]) return { ...state, cut: state.cut.includes(n) ? state.cut.filter((x) => x !== n) : [...state.cut, n] };
      if (name === 'submit') return { ...state, answers: { ...state.answers, [i]: { round: state.round, cut: state.cut } }, at: state.at + 1 };
      return state;
    }
    if (name === 'answer' && !state.marked && /^[012]$/.test(value)) {
      return { ...state, answers: { ...state.answers, [i]: Number(value) }, marked: true };
    }
    if (name === 'next' && state.marked) return { ...state, at: state.at + 1, marked: false };
    return state;
  },
  draw(state, earlier = false) {
    const bank=bankFor(earlier);
    const i = active(state);
    if (i === undefined) return result(state, bank);
    if (i === practical) return {
      board: paper(state, '<p>Cross out the claims missing from the shop’s plan.</p>' + mail(state)) + go('submit', '', 'Check my edit and show my score'), hint: status(state), head: state.round ? 'Check another sale email.' : 'Check the sale email.',
      goal: 'Cross out any claims the plan doesn’t support. Then check your edit.',
      copy: 'Tap a phrase again to keep it. Your edit counts as one answer.',
      actions: '',
    };
    const q = bank[i];
    const hint = status(state);
    const question = slip(parts[inPart(q.lesson)], `<p class="draft">${escape(q.ask)}</p>`);
    if (!state.marked) return {
      board: paper(state, question + `<div class="quiz-options">${choices('answer', sequence(state.round).map(id => [id, escape(q.choices[id])]))}</div>`),
      hint, head: 'Choose the best answer.', copy: 'Which explanation fits the evidence? You’ll see the reason after each answer.', actions: '',
    };
    const given = state.answers[i];
    const right = expect(i, given);
    const picked = slip('Your answer', `<p>${escape(q.choices[given])}</p>`);
    const correction = right ? '' : `<p><b>${escape(q.choices[q.right])}</b></p>`;
    const final = state.at === state.order.length - 1;
    const next = final ? 'Show my score' : state.order[state.at + 1] === practical ? 'Check the sale email' : 'Next question';
    return {
      board: paper(state, question + picked), hint,
      head: right ? 'That’s right.' : 'Not quite.',
      copy: `${correction}<p>${escape(q.why)}</p>${go('next', '', next)}<p class="sub">${reviewLink(i, bank)}</p>`,
      actions: '',
    };
  },
  tell(state, earlier = false) {
    const i = active(state);
    if (i === undefined) return `${grade(state)} of ${full.length} correct.`;
    if (i === practical) return `Sale email. ${state.cut.length} phrases crossed out.`;
    const q=bankFor(earlier)[i];
    return state.marked ? `${expect(i, state.answers[i]) ? 'Correct.' : 'Not quite. The best answer is ' + q.choices[q.right]} ${q.why}` : `${status(state)}. ${q.ask}`;
  },
};
