// A two-way autocomplete. The text selects the inputs. Only the training
// examples update the weights. The optional Qwen comparison is a recording.
import { escape } from '../html.js';
import { keyboard } from '../data.js';
import { score, step } from '../math.js';
import { choice, look, more, table } from '../kit.js';

const { clues, examples, extra, line, asks } = keyboard;
const path = ['Your examples', 'One more example', 'Another message', 'What it learned'];
const local = 'A model with two weights. It trains in this tab with no API key.';
const initials = [0,0];
export const inputs = text => {
  const tokens = text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  return clues.map(word => Number(tokens.includes(word)));
};
// The shared trainer supports a bias and a third input. Both stay frozen at
// zero here, so one clue cannot change the prediction when it is absent.
export function trainKeyboard(weights, sentences, vocabulary) {
  const batch = sentences.map(([text, answer]) => ({
    clues: [...inputs(text), 0], first: answer === vocabulary[0]
  }));
  return step([...weights, 0, 0], batch, 'first', 2 * batch.length).slice(0, 2);
}
export function suggest(weights, text) {
  const active = inputs(text);
  const p = score([...weights, 0, 0], [...active, 0]);
  return { active, pick: p === .5 ? null : p > .5 ? 0 : 1 };
}
const same = values => values[0].trim().toLowerCase() === values[1].trim().toLowerCase();
const problem = values => values.some(v => !v.trim()) ? 'Fill in both examples so the model can learn from each.'
  : same(values) ? 'Use two different drinks. Otherwise we can’t tell which clue wins.' : '';
const recorded = d => more('How does this compare with a large model?', '<p>In a separate recording we set one weight for “Paris” to zero in Qwen3 0.6B.</p>' +
  d.lines.slice(0,2).map((text, i) => {
    const a = d.baseline[i], b = d.edits[0].changed[i];
    return `<p>${escape(text)} …<br>With the weight, “${escape(a.first.trim())}”. Without it, “${escape(b.first.trim())}”.</p>`;
  }).join('') + '<p>Many weights contribute to each guess. A change can affect how likely a word is without changing which word comes first.</p>');

const submit = (act, label, ok) => `<button type="submit" class="primary" data-act="${act}" data-value="now"${ok ? '' : ' disabled'}>${label}</button>`;
const words = text => text.split(/([\p{L}\p{M}]+)/u).map(part => clues.includes(part.toLowerCase()) ? `<mark>${escape(part)}</mark>` : escape(part)).join('');
const trainingLine = (drink, i) => `<label class="drink-row" for="f-${clues[i]}">
  <span>${words(examples[i])}</span>
  <input type="text" id="f-${clues[i]}" data-act="${clues[i]}" aria-describedby="drink-note" maxlength="24" autocomplete="off" value="${escape(drink)}">
</label>`;
function teach(s) {
  const issue = problem(s.drinks);
  return {
    goal: 'Keep these drinks or type your own. Then train the model and watch the two weights.',
    board: `<form class="drink-examples">${s.drinks.map(trainingLine).join('')}
      <p class="sub" id="drink-note">${issue || 'The highlighted words are the two clues.'}</p>
      ${submit('train', 'Train on my examples', !issue)}</form>${voices(s, '')}`,
    hint: local, head: 'Both weights are 0.',
    copy: '<p>A <b>weight</b> is a number. It says how strongly a word pushes the model towards an answer.</p><p>The two weights here start at zero.</p><p class="sub">Your tiny language model also practises four variations with your drinks, so it can learn the words around each clue.</p>'
  };
}

// The mouth of each horn grows in proportion to the magnitude of the weight.
// Only the waves respond when a clue enters or leaves the current sentence.
function speaker(size) {
  return `<svg class="drink-horn" viewBox="0 0 160 60" aria-hidden="true" style="--volume:${size || .3}">
    <g stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round">
      <path d="M5 30H36" stroke="var(--edge)" stroke-width="3"/><circle cx="6" cy="30" r="4.25" fill="var(--horn)"/>
      <rect x="28" y="21" rx="4" width="21" height="18" fill="var(--horn)"/>
      <g class="drink-cone"><path d="M43 23Q63 22 82 13V47Q63 38 43 37Z" fill="var(--horn)"/>
        <ellipse cx="82" cy="30" rx="6" ry="17" fill="#FFF9DF"/>
        <path d="M82 21Q89 30 82 39" stroke-width="3.5" fill="none"/></g>
    </g>
    <g class="drink-rings" fill="none" stroke="var(--act)" stroke-width="3" stroke-linecap="round">
      <path d="M98 23Q104 30 98 37"/><path d="M113 20Q122 30 113 40"/><path d="M130 16Q143 30 130 44"/>
    </g>
    <path class="drink-muted" d="M111 22L127 38M111 38L127 22" fill="none" stroke="var(--muted)" stroke-linecap="round" stroke-width="3"/>
  </svg>`;
}
// Show the size and the direction. A plus or minus sign would look like a mark
// for good or bad, but it only says which of the two drinks the word favours.
const amount = n => n ? String(+Math.abs(n).toFixed(1)) : '0';
const untold = s => trainKeyboard(initials, examples.map((text,i) => [text,s.drinks[i]]), s.drinks);
function voices(s, text) {
  const before = s.trained === null ? initials : untold(s);
  const { active, pick } = suggest(s.weights, text);
  const speakers = s.weights.map((weight, i) => {
    const size = Math.abs(weight);
    const from = Math.abs(before[i]), grew = size !== from;
    return `<div class="voice${active[i] ? ' heard' : ''}${active[i] && i === pick ? ' leads' : ''}${size>1?' louder':''}">
      <b>${clues[i]}</b><span>${speaker(size)}<small>Weight <b class="weight">${grew ? `<s>${amount(from)}</s> → ` : ''}${amount(size)}</b>${text && !active[i] ? '<br>Not in this message' : ''}</small></span>
      <strong>${size ? `<small>towards</small> ${escape(s.drinks[weight > 0 ? 0 : 1])}` : '<small>no push yet</small>'}</strong>
    </div>`;
  });
  return `<div class="voice-map" role="group" aria-label="Each word, its weight and the drink it pushes towards">${speakers.join('')}</div>`;
}
const preview = (s, text) => {
  const { pick, active } = suggest(s.weights, text);
  const next = pick !== null ? `<b>${escape(s.drinks[pick])}</b>` :
    `<em>${active.some(Boolean) ? 'Both fit equally' : 'No clue recognised'}</em>`;
  return `<div class="typeahead"><span>${words(text) || '…'}${pick === null && text ? ' …' : ''}</span>${next}</div>`;
};
// The whole lesson in one picture: what training changed, and what each
// message did with the result.
const learned = s => table(['Word','Before','After training','Pushes towards'],
  ...s.weights.map((n,i) => [clues[i],'0',`<b>${amount(n)}</b>`,escape(s.drinks[n > 0 ? 0 : 1])]));
function verdict(s, text) {
  const { active, pick } = suggest(s.weights, text);
  const pushes = s.weights.flatMap((n,i) => active[i] ? `${amount(n)} towards ${escape(s.drinks[n > 0 ? 0 : 1])}` : []);
  return `${preview(s, text)}<p class="sub">${pushes.join(' against ')}${pushes.length > 1 ? `. The stronger push wins, so it’s ${escape(s.drinks[pick])}.` : '. Nothing pushes back.'}</p>`;
}
function conflict(s) {
  const cards = s.drinks.map((drink, i) => choice('teach', clues[i],
    `<small>Train on this example</small>${words(extra[i])} <b>${escape(drink)}</b>.`));
  return {
    goal: 'Give the model one more line to practise. Watch which weight changes.',
    board: look(preview(s, line) + voices(s, line)) +
      `<div class="training-notes">${cards.join('')}</div>`,
    hint: 'After training on two lines', head: 'Training changed both weights.',
    copy: `<p>“${clues[0]}” now pushes towards ${escape(s.drinks[0])}. “${clues[1]}” pushes just as hard towards ${escape(s.drinks[1])}.</p><p>On a cold morning it’s a tie. One more example will break it.</p><p class="sub">Your tiny model also practises “Every cold morning I drink …” and “On this cold morning I drink …” with the drink you choose.</p>`
  };
}
function test(s) {
  const other = 1 - s.trained, goal = escape(s.drinks[other]), voted = escape(s.drinks[s.trained]);
  const { active, pick } = suggest(s.weights, s.message);
  const changed = pick === other, sent = s.message !== line;
  const cards = asks.map((text, i) => choice('ask', clues[i], `<small>Send this message</small>${words(text)} …`, { on: s.message === text }));
  const said = !active.some(Boolean) ? 'Neither “morning” nor “cold” is in this message, so no weight counts.'
    : active.every(Boolean) ? `Both words are in this message, and “${clues[s.trained]}” pushes harder. It’s still ${voted}.`
      : changed ? `Only “${clues[other]}” is in this message, so only its weight counts. No weight changed.`
        : `Only “${clues[s.trained]}” is in this message, and it pushes towards ${voted}.`;
  return {
    goal: `Pick the message that gets ${s.drinks[other]}. The weights stay as they are.`,
    board: `<form class="test-drink">${look(preview(s, s.message) + voices(s, s.message))}
      ${changed || !sent ? '' : pick !== null ? `<p>Still ${voted}. Try the other message.</p>` : ''}
      <div class="training-notes">${cards.join('')}</div>
      ${changed ? submit('finish', 'See what your model learned', true) : ''}
      ${more('Or write your own message', `<label class="field" for="f-message"><span class="label">Your message</span>
      <input type="text" value="${escape(s.message)}" id="f-message" data-act="message" aria-describedby="drink-help" maxlength="80" autocomplete="off" enterkeyhint="done"></label>
      <p class="sub" id="drink-help">This model knows only two words, “morning” and “cold”.</p>`, { keepOpen: true })}</form>`,
    hint: 'Training is over',
    head: changed ? 'Same weights, different answer.' : !sent ? `The weight of “${clues[s.trained]}” grew.` : pick === null ? 'It has no suggestion.' : `It still suggests ${voted}.`,
    copy: sent ? `<p>${said}</p>` : `<p>Now it pushes harder than “${clues[other]}”, so a cold morning means ${voted}.</p><p>How could you still get ${goal} without any more training?</p>`
  };
}
function finish(s, data) {
  return { done: true, goal: 'Training sets the weights. Your message decides which of them count.',
    board: learned(s) + look(verdict(s, line)) + look(verdict(s, s.message)),
    below: recorded(data.wordweights),
    hint: 'What your model learned', head: 'It learned two numbers.',
    copy: `<p>Your sentences aren’t stored in this model. Training turned them into <b>weights</b>.</p><p>Your message decides which weights count. The answer with the stronger push wins.</p>`
  };
}
export const model = {
  needs: ['wordweights'],
  puzzle: [
    { commit: ['train'], reveals: [{ text: 'Training changed both weights', invented: true }] },
    { commit: ['teach'], reveals: [{ text: 'pushes harder than', invented: true }] },
    { commit: ['ask', 'message'], reveals: [{ text: 'Same weights, different answer', invented: true }] },
    { commit: ['finish'], reveals: [{ text: 'It learned two numbers', invented: true }] }
  ],
  start: () => ({ at: 0, drinks: [...keyboard.drinks], weights: [...initials], trained: null, message: line }),
  act(s, name, value) {
    if (s.at === 0) {
      if (clues.includes(name)) return { ...s, drinks: s.drinks.map((v,i) => i === clues.indexOf(name) ? value.slice(0,24) : v) };
      if (name === 'train' && value === 'now' && !problem(s.drinks)) {
        const drinks = s.drinks.map(v => v.trim());
        return { ...s, at: 1, drinks, weights: trainKeyboard(s.weights, examples.map((text,i) => [text,drinks[i]]), drinks) };
      }
    }
    if (s.at === 1 && name === 'teach' && clues.includes(value)) {
      const i = clues.indexOf(value);
      return { ...s, at: 2, trained: i, weights: trainKeyboard(s.weights, [[extra[i],s.drinks[i]]], s.drinks) };
    }
    if (s.at === 2) {
      if (name === 'ask' && clues.includes(value)) return { ...s, message: asks[clues.indexOf(value)] };
      if (name === 'message') return { ...s, message: value.slice(0,80) };
      if (name === 'finish' && value === 'now' && suggest(s.weights, s.message).pick === 1 - s.trained) return { ...s, at: 3 };
    }
    return s;
  },
  draw(s, data) {
    return { path, at: s.at, actions: '', done: false, ...[teach, conflict, test, finish][s.at](s,data) };
  },
  tell(s, data) {
    const v = model.draw(s, data);
    return `${v.head} ${v.copy.replace(/<[^>]+>/g, ' ')}`;
  },
};
