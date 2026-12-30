// A small, transparent next-word model trained here on invented shop replies.
// This is an illustration of learned weights, not a reconstruction of Qwen.
import { escape, percent } from '../html.js';
import { field, more, slider, slip } from '../kit.js';

const CLUES = ['offer', 'you', 'a'];
const WORDS = ['refund', 'replacement', 'repair'];
const EXAMPLES = [
  ['I can offer you a', 'refund'],
  ['I can offer you a', 'refund'],
  ['I can offer you a', 'refund'],
  ['I can offer you a', 'replacement'],
  ['I can offer you a', 'repair'],
  ['I can offer a', 'replacement'],
  ['I can offer a', 'replacement'],
  ['I can offer a', 'refund'],
  ['I can offer a', 'repair'],
  ['I can offer', 'refund'],
  ['I can offer', 'replacement'],
  ['I can', 'repair'],
];
const cue = (text) => {
  const tokens = (text.toLowerCase().match(/[a-z]+/g) || []);
  return [1, ...CLUES.map(word => Number(tokens.includes(word)))];
};
const softmax = scores => {
  const max = Math.max(...scores);
  const exp = scores.map(n => Math.exp(n - max));
  const total = exp.reduce((a, b) => a + b, 0);
  return exp.map(n => n / total);
};
const calc = (weights, text) => {
  const input = cue(text);
  return softmax(weights.map(row => row.reduce((sum, w, i) => sum + w * input[i], 0)));
};
// Batch gradient descent on the examples. The visitor edits a copy afterwards.
const train = () => {
  let weights = WORDS.map(() => Array(CLUES.length + 1).fill(0));
  for (let step = 0; step < 200; step++) {
    const grad = weights.map(row => row.map(() => 0));
    for (const [text, answer] of EXAMPLES) {
      const x = cue(text), probabilities = calc(weights, text);
      WORDS.forEach((word, i) => x.forEach((v, j) => { grad[i][j] += (probabilities[i] - Number(word === answer)) * v / EXAMPLES.length; }));
    }
    weights = weights.map((row, i) => row.map((w, j) => w - 0.4 * grad[i][j]));
  }
  return weights;
};
export const learned = train();
const exampleCounts = WORDS.map(word => EXAMPLES.filter(([text, answer]) => text === 'I can offer you a' && answer === word).length);
const baselineWeight = learned[1][2]; // replacement's contribution when "you" is present
export const predictions = (text, weight) => {
  const edited = learned.map(row => [...row]);
  edited[1][2] = weight;
  return { before: calc(learned, text), now: calc(edited, text) };
};
const path = ['Change the offer', 'Try another reply'];
const fmt = value => Number(value).toFixed(2).replace('-', '−');
const yes = text => cue(text)[2] === 1;
const makeBars = (before, now) => `<dl class="weight-results">${WORDS.map((word, i) =>
  `<div><dt>${word}</dt><dd>${percent(before[i])} → <b>${percent(now[i])}</b></dd><span class="weight-track" aria-hidden="true"><i${i === 1 ? ' class="picked"' : ''} style="width:${100 * now[i]}%"></i></span></div>`).join('')}</dl>`;
const recorded = d => {
  const edit = d.edits[0];
  const lines = d.lines.slice(0, 2).map((text, i) => {
    const original = d.baseline[i], changed = edit.changed[i];
    return `<p><b>${escape(text)} …</b><br>First choice: ${escape(original.first.trim())} → ${escape(changed.first.trim())}. Chance of “Paris”: ${percent(original.chance)} → ${percent(changed.chance)}.</p>`;
  }).join('');
  return more('A recorded test with Qwen3', `<p>Close this reference to return to Pip’s reply. Qwen3 0.6B, recorded with identical prompts in two copies. In the second, one weight in the “Paris” row was set to zero. Everything else stayed fixed.</p>${lines}<p>“Paris” stays in the list. Restoring the weight restored the original predictions.</p>`);
};

export const model = {
  needs: ['wordweights'],
  start: () => ({ at: 0, text: 'I can offer ', fresh: 'We can offer a', weight: baselineWeight }),
  act(s, name, value, which) {
    if (name === 'type') return { ...s, text: value };
    if (name === 'fresh') return { ...s, fresh: value };
    if (name === 'stage') return { ...s, at: Number(value) === 1 ? 1 : 0 };
    if (name === 'set' && which === 'weight') {
      const n = Number(value);
      return Number.isFinite(n) ? { ...s, weight: Math.max(-4, Math.min(4, n)) } : s;
    }
    return s;
  },
  draw(s, { wordweights }) {
    const prompt = s.at === 0 ? s.text : s.fresh;
    const { before, now } = predictions(prompt, s.weight);
    const active = yes(prompt);
    const initial = predictions(s.text, s.weight);
    const changed = Math.abs(s.weight - baselineWeight) > 0.011;
    const improved = yes(s.text) && initial.now[1] > initial.now[0] && initial.now[1] > initial.before[1] + 1e-6;
    const intro = s.at === 0
      ? `<p>“My mug arrived damaged. Can you replace it?”</p>${field('type', 'Pip’s reply so far', s.text)}`
      : `<p>“My bowl is chipped. Can you send another?”</p>${field('fresh', 'Fresh reply so far', s.fresh)}`;
    const note = active ? `“You” is present. This number adds ${fmt(s.weight)} to the replacement score.` : 'No “you” in this reply. Moving this weight has no effect yet.';
    const control = `<p>${s.at ? 'Insert <b>you</b> between “offer” and “a”.' : 'Adjust how strongly “you” favours “replacement”.'}</p>` + slider('weight', '“you” → “replacement”', { min: -4, max: 4, step: 0.01, value: s.weight, words: `${fmt(s.weight)} · learned ${fmt(baselineWeight)}` });
    const table = `<p>Next word · learned → your setting</p>${makeBars(before, now)}`;
    const board = `<div class="weights-work"><div class="weights-main">` + slip('Pip’s reply · live calculation', intro + table + control + `<p>${note}</p>`) +
      '</div>' + recorded(wordweights) + '</div>';
    const largest = WORDS[now.indexOf(Math.max(...now))];
    const head = active ? `Pip now favours “${largest}”.` : s.at ? 'The same weight has no effect here.' : 'Watch the chances as you type.';
    const why = active ? 'The word “you” now contributes to the score for “replacement”. Drag the slider. The words stay fixed, and the three chances still add up to 100%.' :
      s.at ? 'The second reply leaves out “you”. Try the slider before you put the word back. The chances stay put until the clue is there.' :
      'This small model looks for three clues in Pip’s reply, “offer”, “you” and “a”. Type “you a” in the reply to bring the other two clues into play.';
    const learnedFrom = `In our examples, “I can offer you a” ended with “refund” ${exampleCounts[0]} times, “replacement” once and “repair” once. The model learned how much each clue should count. That number is called a weight.`;
    return { at: s.at, path, freeSteps: true, board, hint: 'Three possible words · trained in your browser', head,
      copy: `<p>${why}</p><p>${learnedFrom}</p>`, actions: '', done: s.at === 1 && changed && improved };
  },
  tell(s) {
    const text = s.at ? s.fresh : s.text;
    const {before, now} = predictions(text, s.weight);
    return `${yes(text) ? 'The word “you” is present.' : 'The word “you” is absent.'} Replacement chance was ${percent(before[1])}, now ${percent(now[1])}.`;
  },
};
