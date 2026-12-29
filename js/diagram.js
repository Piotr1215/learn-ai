// Pictures of what happens in which order. The boxes stand in one row or in one column and never break in between, on any screen.
const named = (x) => (Array.isArray(x) ? `<b>${x[0]}</b><span>${x[1]}</span>` : `<b>${x}</b>`);
const lane = (list, back = '') => {
  // Roughly how wide a row would be, in letters of the text: each box is as wide as the longest word needs.
  const word = Math.max(...list.flat().flatMap((x) => x.split(/\s/)).map((x) => x.length));
  const wide = list.length * (word * 0.5 + 1.2) + (list.length - 1) * 1.7;
  return `<div class="flow"><div class="lane${back && ' loop'}${wide > 35 ? ' tall' : ''}" style="--n:${list.length}"><ol>${list.map((x) => `<li>${named(x)}</li>`).join('')}</ol>${back && `<p class="return"><span>${back}</span></p>`}</div></div>`;
};

// One step after the other: flow('Guess', ['Loss', 'how wrong it was'])
export const flow = (...list) => lane(list);
// The same, and an arrow leads from the last box back to the first: loop('the next example', 'Guess', 'Loss')
export const loop = (back, ...list) => lane(list, back);

// Each one is a part of the one before: inside('AI', ['Machine learning', 'learns from examples'])
export const inside = (...list) => list.reduceRight((rest, x) => `<div class="nest">${named(x)}${rest}</div>`, '');

// Who sends what to whom. A step is [from, to, what]. The same number twice is something that somebody does alone.
// Steps in { again: 'For each …', steps: [] } repeat:   sequence(['You', 'The model'], [0, 1, 'a question'], [1, 0, 'an answer'])
export const sequence = (who, ...steps) => {
  const one = (step) => {
    if (step.again) return `<li class="again"><b>${step.again}</b><ol>${step.steps.map(one).join('')}</ol></li>`;
    const [from, to, what] = step;
    const kind = from === to ? 'alone' : from < to ? 'right' : 'left';
    return `<li class="message ${kind}" style="--at:${Math.min(from, to)};--span:${Math.abs(to - from)}"><span class="sr">${from === to ? who[from] : `${who[from]} to ${who[to]}`}: </span><span>${what}</span></li>`;
  };
  return `<div class="sequence" style="--k:${who.length}"><div class="who" aria-hidden="true">${who.map((x) => `<b>${x}</b>`).join('')}</div><ol>${steps.map(one).join('')}</ol><button type="button" data-go="step">Go through it step by step</button></div>`;
};

// Lights up the next step of a sequence, and shows all of them again after the last one. `top` is where the page begins to be free, below the header.
export const step = (button, top = 0) => {
  const box = button.closest('.sequence');
  const all = [...box.querySelectorAll('.message')];
  const now = all.findIndex((x) => x.classList.contains('on')) + 1;
  all.forEach((x, i) => x.classList.toggle('on', i === now));
  box.classList.toggle('walking', now < all.length);
  button.textContent = now === all.length ? 'Go through it step by step' : now === all.length - 1 ? 'Show all steps' : 'Next step';
  // On a phone the button can stand far below the step it lights up. The names and the button stay in sight, and the step moves between them.
  box.style.setProperty('--top', `${top}px`);
  const place = box.getBoundingClientRect();
  if (place.height <= innerHeight - top - 20) {
    if (place.top < top + 10) scrollBy(0, place.top - top - 10); else if (place.bottom > innerHeight - 10) scrollBy(0, place.bottom - innerHeight + 10);
  } else if (all[now]) {
    const lit = all[now].getBoundingClientRect();
    const from = top + box.querySelector('.who').offsetHeight + 10;
    const to = innerHeight - button.offsetHeight - 24;
    if (lit.top < from) scrollBy(0, lit.top - from); else if (lit.bottom > to) scrollBy(0, lit.bottom - to);
  }
};
