// An action is a decision. A step is a distinct screen in one simulation.
// Snapshots let a learner inspect earlier work without changing a draw or
// retraining. A new decision replaces only the abandoned part of the run.
import { escape } from './html.js';

const stops = new WeakMap();
const runs = new WeakMap();

export function push(session, next, replace = false, restart = false) {
  if (!replace) session.past.push(session.state);
  session.future.length = 0;
  runs.set(next, restart ? {} : runs.get(session.state));
  session.state = next;
}

// Choose the first thing a reader needs to see after an action. A tall phone
// view must never be scrolled straight to the explanation below the evidence.
export function readingArea({ stepChanged, stacked, goal, board, result, task, room }) {
  if (stacked && stepChanged && goal.height) return { top: goal.top, bottom: board.bottom, height: board.bottom - goal.top };
  if (board.height <= room) return board;
  if (!stacked) return task;
  const top = result?.top ?? board.top;
  return { top, bottom: task.bottom, height: task.bottom - top };
}

// The latest completed view in each previous step and the saved view
// in each following step. A retraining loop can visit a step twice.
function destinations(session) {
  const here = stops.get(session.state);
  const links = new Map();
  if (!here) return links;
  for (const [stack, sign] of [[session.past, -1], [session.future, 1]]) {
    for (let i = stack.length - 1; i >= 0; i--) {
      const stop = stops.get(stack[i]);
      if (!stop || stop.path !== here.path || runs.get(stack[i]) !== runs.get(session.state)) break;
      if ((stop.at - here.at) * sign <= 0) continue;
      if (links.has(stop.at) && (sign < 0 || stops.get(stack[i + 1])?.at !== stop.at)) continue;
      links.set(stop.at, sign * (stack.length - i));
    }
  }
  return links;
}

export function travel(session, direction, target) {
  let jump;
  if (direction === 'undo' || direction === 'redo') jump = direction === 'undo' ? -1 : 1;
  else {
    const links = destinations(session);
    if (direction === 'visit') jump = links.get(Number(target));
    else if (direction === 'previous' || direction === 'forward') {
      const sign = direction === 'previous' ? -1 : 1;
      jump = [...links.values()].find(n => sign * n > 0);
    }
  }
  if (!jump) return false;
  const from = jump < 0 ? session.past : session.future;
  const to = jump < 0 ? session.future : session.past;
  if (from.length < Math.abs(jump)) return false;
  for (let i = 0; i < Math.abs(jump); i++) {
    to.push(session.state);
    session.state = from.pop();
  }
  // An old in-flight frame is now a paused experiment. Each timed
  // simulation offers Resume and can also compute the final state at once.
  if (session.state.running) {
    const paused = { ...session.state, running: false };
    stops.set(paused, stops.get(session.state));
    runs.set(paused, runs.get(session.state));
    session.state = paused;
  }
  return true;
}

export function pathBar(session, view) {
  if (!view.path || view.path.length < 2) return '';
  const here = { at: view.at, path: view.path.join('|') };
  stops.set(session.state, here);
  const links = destinations(session);
  // Independent experiments share the learner’s latest work. Returning to an
  // experiment keeps edits made in the others instead of restoring an old copy.
  if (view.freeSteps) {
    return `<ol class="chapters" aria-label="Task steps">${view.path.map((label, i) => view.availableSteps && !view.availableSteps[i]
      ? `<li><span aria-disabled="true"><i>${i + 1}</i> ${escape(label)}</span></li>`
      : `<li><button type="button" data-act="stage" data-value="${i}" data-stay${view.at === i ? ' aria-current="step"' : ''}><i>${i + 1}</i> ${escape(label)}</button></li>`
    ).join('')}</ol>`;
  }
  const dots = view.path.map((s, i) => {
    const current = i === view.at, label = escape(s);
    const attrs = current ? 'aria-current="step"' : links.has(i) ? `data-go="visit" data-value="${i}"` : '';
    const n = `<i>${i + 1}</i>`;
    return `<li class="${current ? 'current' : links.has(i) ? 'visited' : ''}">${links.has(i)
      ? `<button type="button" ${attrs} title="${label}" aria-label="Go to step ${i + 1}. ${label}">${n}</button>`
      : `<span ${attrs} title="${label}">${n}<span class="sr"> ${label}</span></span>`}</li>`;
  }).join('');
  const back = [...links.keys()].some(n => n < view.at) ? '<button data-go="previous" type="button" aria-label="Previous step">← Previous</button>' : '';
  const forward = [...links.keys()].some(n => n > view.at) ? '<button data-go="forward" type="button" aria-label="Next step">Next →</button>' : '';
  const enter = view.nextStep && !forward && view.at + 1 < view.path.length
    ? `<button type="button" data-act="stage" data-value="${view.at + 1}">${escape(view.path[view.at + 1])} →</button>` : '';
  return `<ol class="rail" aria-label="Task steps">${dots}</ol><p><span>Step ${view.at + 1} of ${view.path.length}</span> <b>${escape(view.path[view.at])}</b></p>${back}${forward}${enter}`;
}
