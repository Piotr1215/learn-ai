// A small, transparent next-word model trained here on invented shop replies.
// This is an illustration of learned weights, not a reconstruction of Qwen.
import { escape } from '../html.js';
import { choice, field, go, look, more, slip } from '../kit.js';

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
export const calc = (weights, text) => {
  const input = cue(text);
  return softmax(weights.map(row => row.reduce((sum, w, i) => sum + w * input[i], 0)));
};
// Batch gradient descent on the examples. The learner can later train one connection on a copy.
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
const original = 'I can offer you a';
const shorter = 'I can offer a';
const probes = ['You qualify for a', 'I qualify for a'];
const path = ['Change the wording', 'Teach a connection', 'Try new sentences'];
const favourite = (weights, text) => {
  const values = calc(weights, text);
  return WORDS[values.indexOf(Math.max(...values))];
};

// One example, with all but one connection frozen. Only update the
// chosen clue's contribution to "replacement". The other rows never move.
export function teachLink(clue) {
  const updated = learned.map(row => [...row]);
  const column = CLUES.indexOf(clue) + 1;
  if (!column) return updated;
  for (let i = 0; i < 80; i++) updated[1][column] += 0.4 * (1 - calc(updated, original)[1]);
  return updated;
}
export function compare(text, clue) {
  return { before: favourite(learned, text), now: favourite(teachLink(clue), text) };
}
const mark = (text, clue) => text.split(/([a-z]+)/i).map(word =>
  clue && word.toLowerCase() === clue ? `<mark>${escape(word)}</mark>` : escape(word)).join('');
const line = (text, clue = '', highlight = clue) => `${mark(text, highlight)} <b>${compare(text, clue).now}</b>.`;
const contrast = (text, clue) => {
  const { before, now } = compare(text, clue);
  return `<p>${mark(text, clue)} <b>${before === now ? now + ' (unchanged)' : `<s>${before}</s> → ${now}`}</b></p>`;
};
const pick = (act, pairs) => `<div class="row">${pairs.map(([v,l]) => choice(act, v, l)).join('')}</div>`;
const guesses = [['you','Only the first'], ['both','Both sentences'], ['none','Neither sentence']];
function result(clue) {
  const [a,b] = probes.map(text => {
    const { before, now } = compare(text, clue);
    return before !== now;
  });
  return a && b ? 'Both changed.' : a ? 'Only the first changed.' : b ? 'Only the second changed.' : 'Neither changed.';
}
const recorded = d => more('What happens in Qwen3 0.6B?', '<p>We set one weight for “Paris” to zero in a separate recorded run.</p>' +
  d.lines.slice(0,2).map((text, i) => {
    const a = d.baseline[i], b = d.edits[0].changed[i];
    return `<p>${escape(text)} …<br>With the weight, “${escape(a.first.trim())}”. Without it, “${escape(b.first.trim())}”.</p>`;
  }).join('') + '<p>The support for “Paris” changed. Many connections contribute to a real model’s guess, so a change can leave its first choice intact.</p>');

export const model = {
  needs: ['wordweights'],
  puzzle: [
    { commit: ['restore'], reveals: [{ text: 'The refund came back.', invented: true }] },
    { commit: ['teach'], reveals: [{ text: 'A new connection strength', invented: true }] },
    { commit: ['predict'], reveals: [{ text: 'Only the first changed.', invented: true }] },
  ],
  start: () => ({ at: 0, shorter: false, restore: '', clue: '', predict: '', fresh: 'We can send you a' }),
  act(s, name, value) {
    if (s.at === 0) {
      if (!s.shorter && name === 'omit') return { ...s, shorter: true };
      if (s.shorter && !s.restore && name === 'restore' && WORDS.includes(value)) return { ...s, restore: value };
      if (s.restore && name === 'lesson') return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (!s.clue && name === 'teach' && CLUES.includes(value)) return { ...s, clue: value };
      if (s.clue && name === 'probe') return { ...s, at: 2 };
    }
    if (s.at === 2) {
      if (!s.predict && name === 'predict' && guesses.some(([k]) => k === value)) return { ...s, predict: value };
      if (s.predict && name === 'fresh') return { ...s, fresh: value };
      if (s.predict && name === 'again') return { ...s, at: 1, clue: '', predict: '' };
    }
    return s;
  },
  draw(s, { wordweights }) {
    const base = { path, at: s.at, actions: '', done: false, hint: 'Tiny model trained here · Qwen3 comparison at the end' };
    const start = slip('Original sentence', line(original, '', 'you'));
    const changed = slip('Same model, different wording', line(shorter));
    if (!s.shorter) return { ...base,
      board: start + go('omit', '', 'Try the sentence without “you”'),
      head: 'Can you teach it just by rephrasing?',
      copy: 'This autocomplete learned from example replies. It can suggest “refund”, “repair” or “replacement”. We’ll try to change its favourite.',
    };
    if (!s.restore) return { ...base,
      goal: 'You got “replacement”. Would you get it again if you restored the original wording?',
      board: look(start + changed) + '<p>Predict the ending when “you” goes back in.</p>' + pick('restore', WORDS.map(w => [w,w])),
      head: 'Has the model learnt anything?',
      copy: 'Maybe the model now prefers “replacement”. Or perhaps the shorter sentence gave it different clues. Putting “you” back tests those explanations.',
    };
    if (s.at === 0) return { ...base,
      goal: 'The text changed twice. The model stayed fixed.',
      board: look(changed + slip('Original wording restored', line(original, '', 'you'))) + go('lesson', '', 'Keep the words fixed and train instead'),
      head: 'The refund came back.',
      copy: `You expected “${s.restore}”. Each time the model saw the original words, it gave the original answer. Using a trained model like this is called inference.`,
    };
    const link = `<p class="word-link"><mark>${s.clue}</mark> → replacement</p>`;
    if (!s.clue) return { ...base,
      goal: 'Teach the model “I can offer you a replacement.” Keep the whole sentence in place.',
      board: start + slip('Your example', 'I can offer you a <mark class="new">replacement</mark>.')
        + '<p>Which word should get a stronger connection to “replacement”?</p>' + pick('teach', CLUES.map(w => [w,`Teach from “${w}”`])),
      head: 'What should carry over?',
      copy: 'Our model notices “offer”, “you” and “a”. We’ll let it learn from just the word you choose. Think about where else that word might appear.',
    };
    if (s.at === 1) return { ...base,
      goal: 'Compare the same sentence before and after training.',
      board: look(start + slip('After training', line(original, s.clue)) + link) + go('probe', '', 'Try sentences it never saw'),
      hint: 'A new connection strength',
      head: 'The sentence stayed the same.',
      copy: `The model practised your example. Only the connection from “${s.clue}” to “replacement” could grow stronger. Its strength is a <b>weight</b>. Did the model just memorise this sentence?`,
    };
    if (!s.predict) return { ...base,
      goal: 'Your model has never seen these lines. Both used to end with “repair”.',
      board: link + slip('Fresh sentences', probes.map(t => `<p>${t} …</p>`).join(''))
        + '<p>Which endings will change?</p>' + pick('predict', guesses),
      head: 'Did your lesson travel?',
      copy: 'If it memorised only your example, what would happen here? What if it learnt an association with a word instead?',
    };
    const has = cue(s.fresh)[CLUES.indexOf(s.clue)+1];
    return { ...base, done: true, goal: 'Test your explanation. Write a new line with and without the word you trained.',
      board: look(link + slip('Before → after', probes.map(t => contrast(t, s.clue)).join(''))
        + field('fresh', 'Your sentence so far', s.fresh)
        + (s.fresh.trim() ? slip(has ? 'Your connection is active' : 'Your clue is absent', contrast(s.fresh,s.clue)) : ''))
        + choice('again', '', 'Train a different connection') + recorded(wordweights),
      head: result(s.clue),
      copy: `<p>You predicted “${guesses.find(([k]) => k === s.predict)[1]}”. The model looks for “${s.clue}” wherever it appears. ${s.clue === 'offer' ? 'Neither line contains it.' : s.clue === 'a' ? 'Even the second line contains “a”.' : 'Only the first line contains it.'}</p><p>Training changed a connection. The words in each new message decide whether that connection gets used.</p>`,
    };
  },
  tell(s, data) {
    const view = this.draw(s, data);
    return view.head + ' ' + view.copy.replace(/<[^>]+>/g, ' ') + (s.predict && s.fresh.trim() ? ' Your ending is ' + compare(s.fresh, s.clue).now + '.' : '');
  },
};