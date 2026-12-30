// Qwen's actual next-word predictions. tools/word_weights.py changes one
// element of the output row for “ Paris”, then runs all four prompts again.
import { escape, percent } from '../html.js';
import { bars, choice, count, go, look, more, quiet, slip } from '../kit.js';

const path = ['Compare two copies', 'Try another sentence', 'Find the change', 'Check both sentences'];
const fmt = (n, digits = 4) => n === 0 ? '0' : n.toFixed(digits).replace('-', '−');
const first = r => escape(r.first.trim());
const result = (line, a, b) => {
  const best = (label, r) => slip(label, `<p class="draft"><mark>${first(r)}</mark> · ${percent(r.best)}</p>`);
  return look(slip('Your sentence', `<p class="draft">${escape(line)} …</p>`, 'answer') +
    `<div class="next-pair">${best('Original', a)}${best('Second copy', b)}</div>` +
    '<h3>Chance of “Paris”</h3>' + bars([{ name: 'Original', share: a.chance }, { name: 'Second copy', share: b.chance, tone: 'picked' }]));
};

function weights(d, edit, restore) {
  const { index, weights } = edit;
  const labels = weights.map((_, i) => `<th scope="col">${index - 1 + i}</th>`).join('');
  const row = (name, zero) => `<tr><th scope="row">${name}</th>${weights.map((n, i) =>
    `<td>${i === 2 ? '<mark>' + fmt(zero ? 0 : n) + '</mark>' : fmt(n)}</td>`).join('')}</tr>`;
  return slip(`“ Paris” · Row ${count(d.id)} in the word list`,
    `<table class="word-row"><thead><tr><th>Place</th>${labels}</tr></thead><tbody>${row('Original', false)}${row('Copy', !restore)}</tbody></table>` +
    quiet(`Part of the row of ${count(d.width)} weights, rounded. The space before Paris counts too.`));
}
const score = (d, edit, cue) => {
  const x = edit.inputs[cue], w = edit.weights[2];
  return more('How one number changes the score',
    `<p>The model turns your sentence into ${count(d.width)} numbers. It multiplies each by the weight in the same place in the row, then adds up the products. A higher score gives that word a better chance.</p>` +
    `<p>For “${escape(d.lines[cue])}”, place ${edit.index + 1} contributes <b>${fmt(x)} × ${fmt(w)} ≈ ${fmt(x * w, 3)}</b>. Setting that weight to zero changes the score for “Paris” from ${fmt(d.baseline[cue].score, 3)} to ${fmt(edit.changed[cue].score, 3)}.</p>`);
};

function draw(s, d) {
  const { at, cue, trial } = s;
  const [one, other] = d.edits;
  const ask = d.lines.map((t, i) => i && i !== cue ? choice('cue', i, escape(t) + ' …') : '').join('');
  if (at < 2) {
    const a = d.baseline[cue], b = one.changed[cue];
    const leads = b.first === d.word;
    return {
      hint: 'Recorded with Qwen3 · first choice only',
      head: !at ? 'Can the second copy still say “Paris”?' : leads ? '“Paris” came first this time.' : '“Paris” is still in the running.',
      board: result(d.lines[cue], a, b),
      copy: !at ? '<p>Both copies saw exactly the same words. One picked “Paris”. The other picked “the”. We stopped after one word.</p><p>Choose another sentence to test both copies.</p>'
        : `<p>${leads ? 'The same copy that picked “the” for the Eiffel Tower now picks “Paris”.' : 'The model still gives “Paris” a chance, even though “the” leads. Try asking about the capital.'}</p>` +
          quiet('Only your sentence changed between tests. Both copies used the same program.'),
      actions: (at ? go('inspect', '', 'Compare the two copies') : '') + ask,
    };
  }
  if (at === 2) return {
    hint: 'Inside the model · the same word list',
    head: 'One number changed. The word is still there.',
    board: look(weights(d, one, false) + slip('The Eiffel Tower is in …', bars([
      { name: 'Original', share: d.baseline[0].chance }, { name: 'Copy', share: one.changed[0].chance, tone: 'picked' },
    ]) + quiet('Chance of “Paris”'))),
    copy: `<p>Each word or piece of a word has a row of numbers called <b>weights</b>. The model uses the whole row to decide how well “Paris” fits your sentence.</p><p>In the copy, weight ${one.index + 1} is zero. Put it back, or start from the original and change weight ${other.index + 1} instead.</p>` +
      quiet('We picked these two weights because they have a large effect here.'),
    actions: go('trial', 'restore', 'Put the original number back') + choice('trial', 'other', `Set weight ${other.index + 1} to zero instead`),
  };
  const restore = trial === 'restore';
  const edit = trial === 'other' ? other : one;
  const before = restore ? one.changed : d.baseline;
  const now = restore ? d.restored : edit.changed;
  const caption = restore ? 'Restored' : `Weight ${edit.index + 1} at zero`;
  const line = i => {
    const a = before[i], b = now[i];
    return slip(escape(d.lines[i]) + ' …', `<p>First choice · ${first(a)} → <b>${first(b)}</b></p><p>Chance of “Paris” · ${percent(a.chance)} → <b>${percent(b.chance)}</b></p>`);
  };
  return {
    hint: restore ? 'Second copy → Restored' : 'Original → ' + caption, done: true,
    head: restore ? 'Both predictions match the original again.' : trial === 'other' ? '“Paris” became more likely.' : '“Paris” became less likely.',
    board: look(`<div class="word-results">${line(0)}${line(cue)}</div>` + weights(d, edit, restore) +
      (restore ? '' : score(d, edit, cue))),
    copy: `<p>${restore ? 'The program and both sentences stayed the same. Restoring one weight restored both predictions.' : `The only change from the original is at place ${edit.index + 1}. Compare the chances for both sentences.`}</p>` +
      '<p>The row helps the model decide when to suggest “Paris”. No single weight stores the fact that Paris is the capital of France.</p>',
    actions: [['restore','Restore the original'], ['first',`Set weight ${one.index + 1} to zero`], ['other',`Set weight ${other.index + 1} to zero`]]
      .map(([k, label]) => k !== trial ? choice('trial', k, label) : '').join(''),
  };
}

export const model = {
  needs: ['wordweights'],
  start: () => ({ at: 0, cue: 0, trial: null }),
  act(s, name, value, which, { wordweights: d }) {
    if (name === 'cue' && s.at < 2 && Number(value) > 0 && d.lines[Number(value)]) return { ...s, at: 1, cue: Number(value) };
    if (name === 'inspect' && s.at === 1) return { ...s, at: 2 };
    if (name === 'trial' && s.at >= 2 && ['restore', 'first', 'other'].includes(value)) return { ...s, at: 3, trial: value };
    return s;
  },
  draw(s, { wordweights: d }) { return { path, at: s.at, ...draw(s, d) }; },
  tell(s, data) {
    const { hint, head } = this.draw(s, data), d = data.wordweights;
    const run = s.trial === 'restore' ? d.restored : d.edits[s.trial === 'other' ? 1 : 0].changed;
    const before = s.trial === 'restore' ? d.edits[0].changed : d.baseline;
    const cues = s.at === 3 ? [0, s.cue] : [s.at === 2 ? 0 : s.cue];
    return [hint, head, ...cues.map(i => `${d.lines[i]}. First choices ${before[i].first} and ${run[i].first}. Chance of Paris ${percent(before[i].chance)} and ${percent(run[i].chance)}.`)].join(' ');
  },
};
