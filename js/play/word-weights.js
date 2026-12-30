// A two-way autocomplete. The text selects the inputs. Only the training
// examples update the weights. The optional Qwen comparison is a recording.
import { escape } from '../html.js';
import { keyboard } from '../data.js';
import { score, step } from '../math.js';
import { choice, look, more, slip } from '../kit.js';

const { clues, examples, extra, line } = keyboard;
const path = ['Your examples', 'A cold morning', 'Your message', 'Finished'];
const local = 'Trains in this tab · no API key or data sent';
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
    goal: 'What do you drink in the morning? What about on a cold day? Keep these examples or use your own.',
    board: `<form class="drink-examples">${s.drinks.map(trainingLine).join('')}
      <p class="sub" id="drink-note">${issue || 'The model will practise these two lines. It can use the two highlighted words as clues.'}</p>
      ${submit('train', 'Train the model on these two lines', !issue)}</form>`,
    hint: local, head: 'What if it’s cold in the morning?',
    copy: '<p>This little model suggests your next word, like a phone does while you type. It can suggest just your two drinks. On a cold morning both clues would speak at once. Imagine each clue speaking through a horn.</p><p>The model learns a <b>weight</b> for each clue. Picture it as the volume setting that decides how strongly that clue favours a drink.</p>'
  };
}

// The mouth of each horn grows in proportion to the magnitude of the weight.
// Only the waves respond when a clue enters or leaves the current sentence.
function speaker(size) {
  return `<svg class="drink-horn" viewBox="0 0 160 60" aria-hidden="true" style="--volume:${size}">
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
function voices(s, text) {
  const { active, pick } = suggest(s.weights, text);
  const speakers = s.weights.map((weight, i) => {
    const size = Math.abs(weight);
    const volume = size > 1 ? 'Stronger' : 'Original';
    const status = !active[i] ? 'Silent' : s.trained === null ? 'Equal weight' : volume + ' voice';
    return `<div class="voice${active[i] ? ' heard' : ''}${active[i] && i === pick ? ' leads' : ''}${size>1?' louder':''}">
      <b>${clues[i]}</b><span>${speaker(size)}<small>${status}</small></span>
      <strong>${escape(s.drinks[weight > 0 ? 0 : 1])}</strong>
    </div>`;
  });
  return `<div class="voice-map" role="group" aria-label="Clues, learned strengths and the drinks they favour">${speakers.join('')}</div>`;
}
const preview = (s, text) => {
  const { pick, active } = suggest(s.weights, text);
  const next = pick !== null ? `<b>${escape(s.drinks[pick])}</b>` :
    `<em>${active.some(Boolean) ? 'Both fit equally' : 'No clue recognised'}</em>`;
  return `<div class="typeahead"><span>${words(text) || '…'}${pick === null && text ? ' …' : ''}</span>${next}</div>`;
};
const exact = s => more('See the two numbers this model learned', `<p>Each connection started at zero. Training gave the “morning” connection a positive number, which favours ${escape(s.drinks[0])}. The “cold” connection got a negative one, favouring ${escape(s.drinks[1])}.</p>
  <div class="handover"><b>After practice</b><b>Weight</b>${s.weights.map((n,i) => `<span>${clues[i]}</span><strong>${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}</strong>`).join('')}</div>
  <p>The model adds the numbers for the words it finds. If the total is zero, neither drink leads. The numbers here are rounded for display.</p>`);
function conflict(s) {
  const cards = s.drinks.map((drink, i) => choice('teach', clues[i],
    `<small>Train on this example</small>${words(extra[i])} <b>${escape(drink)}</b>.`));
  return {
    goal: 'On a cold morning both drinks fit. Which example would you add to tip the balance?',
    board: look(preview(s, line) + voices(s, line)) +
      `<p>Give your model one more line to practise.</p><div class="training-notes">${cards.join('')}</div>` + exact(s),
    hint: 'Trained on your two examples', head: 'The two voices are equally loud.',
    copy: '<p>One example for each clue made the horns the same size. Each favours a different drink.</p><p>After another example, which horn will be louder on the <b>same cold morning</b>?</p>'
  };
}
function test(s) {
  const other = 1 - s.trained, goal = escape(s.drinks[other]);
  const { active, pick } = suggest(s.weights, s.message);
  const changed = pick === other;
  const voted = escape(s.drinks[s.trained]);
  const feedback = changed ? `The bigger horn stayed big. Only “${clues[other]}” speaks.`
    : !active.some(Boolean) ? 'No voice speaks without “morning” or “cold”.'
      : !active[other] ? `Only “${clues[s.trained]}” speaks. What situation would bring out ${goal} instead?`
        : `Both voices speak. Extra practice made “${clues[s.trained]}” louder, so ${voted} wins.`;
  const example = other ? 'On a cold evening I drink' : 'Every warm morning I drink';
  const form = `<form class="test-drink"><label class="field" for="f-message"><span class="label">Your message · suggestions update as you type</span>
    <input type="text" value="${escape(s.message)}" id="f-message" data-act="message" aria-describedby="drink-help" maxlength="80" autocomplete="off" enterkeyhint="done"></label>
    <p class="sub" id="drink-help">Try describing a different time of day or different weather.</p>
    ${look(preview(s, s.message) + voices(s, s.message))}
    <p aria-live="polite">${feedback}</p>
    ${changed ? submit('finish', 'Finish and compare both messages', true) : more('Need an example?', `<p>Try “${example}”. That gives the quieter voice a turn on its own.</p>`, { keepOpen: true })}</form>`;
  return {
    goal: `Your extra example made ${s.drinks[s.trained]} win on a cold morning. Can you get ${s.drinks[other]} by changing the message alone?`,
    board: form + exact(s), hint: `No training while you type · try to get ${goal}`,
    head: changed ? 'Same weights, different suggestion.' : 'The volume is set. Who’s speaking?',
    copy: `<p>You trained on “${escape(extra[s.trained])} ${voted}.” That changed a weight. The bigger horn shows which clue has more say.</p><p>As you type, watch the sound waves. The words switch the voices on and off. Both horns keep the sizes they learned.</p>`
  };
}
function finish(s, data) {
  const winner = escape(s.drinks[s.trained]), other = escape(s.drinks[1-s.trained]);
  return { done: true, goal: 'You trained a model and used it on two messages.',
    board: look(slip('After training', preview(s, line)) + slip('Same weights, your new message', preview(s, s.message))) + exact(s) + recorded(data.wordweights),
    hint: 'Two messages · one trained model', head: 'You changed who spoke.',
    copy: `<p>Training turned up the voice for “${clues[s.trained]}”. On a cold morning, both spoke and ${winner} won. In your new line only “${clues[1-s.trained]}” spoke, giving you ${other}.</p><p>Engineers train on examples too. In a large model, many learned numbers combine to influence a single word.</p>`
  };
}
export const model = {
  needs: ['wordweights'],
  puzzle: [
    { commit: ['train'], reveals: [{ text: 'The two voices are equally loud', invented: true }] },
    { commit: ['teach'], reveals: [{ text: 'The volume is set', invented: true }] },
    { commit: ['finish'], reveals: [{ text: 'You changed who spoke', invented: true }] }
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
