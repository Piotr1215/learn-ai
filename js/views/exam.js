import { training, unseen } from '../data.js';
import { link } from '../entries.js';
import { escape } from '../html.js';
import { exam, score, train } from '../math.js';
import { button, group } from '../parts.js';
import { notes, word } from '../scale.js';

const w = train([0, 0, 0, 0], training, 'onCall', 1, 100);
const scores = unseen.map((pair) => score(w, pair.clues));
const order = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
const cards = 8;
const freeze = 10;
// More digits when two would look the same but fall on different sides.
const show = (x, cutoff) => (x.toFixed(2) === cutoff.toFixed(2) && x < cutoff ? `${x.toFixed(4)}, just below ${cutoff.toFixed(2)}` : x.toFixed(2));

const say = (cutoff, { wrong, missed }) => (wrong === 2 && !missed ? 'You kept every match and joined two extra pairs.' : wrong === 1 && !missed ? 'Both close pairs are together. The card problems need separate fixes.'
  : wrong === 1 && missed === 1 ? 'The card problems are joined. The two reports of the freeze are apart.' : !wrong && missed === 1 ? 'You separated the card problems and missed the freeze.'
    : !wrong && missed === 2 ? 'No wrong joins here. Two matches were missed.' : `At ${cutoff.toFixed(2)}, ${wrong} joined by mistake and ${missed} missed.`);

export default {
  start: () => ({ cutoff: 0.5, guess: null, moved: false, same: false, close: false, all: false }),

  act(state, name, value) {
    if (name === 'guess') return { ...state, guess: value };
    if (name === 'cutoff') {
      const cutoff = Math.max(0, Math.min(1, Math.round(Number(value)) / 100));
      const [a, b] = [state.cutoff, cutoff].map((x) => scores.map((s) => s >= x).join());
      return { ...state, cutoff, moved: true, same: a === b };
    }
    if (name === 'close') return { ...state, close: !state.close };
    if (name === 'all') return { ...state, all: !state.all };
    return state;
  },

  draw({ cutoff, guess, moved, same, close, all }) {
    const result = exam(w, unseen, 'onCall', cutoff);
    const cents = Math.round(cutoff * 100);
    const row = (i) => `<tr${i === cards || i === freeze ? ' class="here"' : ''}><th scope="row">${escape(unseen[i].a[1])}<br>${escape(unseen[i].b[1])}<br><span class="fine">${escape(unseen[i].why)}</span></th><td>${show(scores[i], cutoff)}</td><td>${scores[i] >= cutoff ? 'Join' : 'Apart'}</td><td>${word(unseen[i].onCall)}</td></tr>`;
    return {
      lead: !guess ? 'These pairs were left out of training. The model joins pairs that reach the mark. What happens if you move it right?'
        : !moved ? `${guess === 'more' ? 'A higher mark is harder to reach. Fewer pairs will qualify. ' : guess === 'fewer' ? 'Yes. A pair needs a higher score to get through. ' : ''}The mark is the cutoff. Scores at or above it count as Same.`
          : `${say(cutoff, result)}${same ? ' No score crossed the mark.' : ''}`,
      work: `<div class="slip"><p class="caption">The repair model after 100 regular steps. Its weights stay fixed.</p>
          <div class="ruler" aria-hidden="true">${guess ? scores.map((x, i) => `<i class="${unseen[i].onCall ? 'same' : 'diff'}${x >= cutoff ? ' in' : ''}" style="left:${x * 100}%;top:${8 + (order.indexOf(i) % 4) * 24}%"></i>`).join('') : ''}<b style="left:${cents}%"></b></div>
          <div class="ends"><span>Keep apart</span><span>Join</span></div>
          ${guess ? `<label class="range"><span class="unseen">Cutoff</span><input type="range" min="0" max="100" value="${cents}" data-act="cutoff" aria-valuetext="${cutoff.toFixed(2)}, ${result.wrong} joined by mistake, ${result.missed} missed"></label>
          <ul class="legend"><li><i class="dot same"></i> The team says Same</li><li><i class="dot diff"></i> The team says Different</li></ul>
          <dl class="answers three"><div><dt>Cutoff</dt><dd>${cutoff.toFixed(2)}</dd></div><div><dt>Joined by mistake</dt><dd>${result.wrong}</dd></div><div><dt>Missed</dt><dd>${result.missed}</dd></div></dl>` : ''}</div>
        <div class="fork">${guess ? `<div class="row">${button('cutoff', cents - 1, 'Lower cutoff')}${button('cutoff', cents + 1, 'Raise cutoff')}${group('Ready cutoffs', [20, 50, 58, 60, 80].map((x) => button('cutoff', x, `Try ${(x / 100).toFixed(2)}`, { on: x === cents })).join(''))}</div>
          <p class="feedback">A wrong join can hide a problem. A miss can mean doing the same work twice.</p>
          <div class="row">${button('close', '', close ? 'Hide the close scores' : 'Look at the two close scores', { key: '1' })}${button('all', '', all ? 'Hide all results' : 'See all results')}</div>`
          : group('What happens', button('guess', 'more', 'It joins more', { key: '1' }) + button('guess', 'fewer', 'It joins fewer', { key: '2' }) + button('guess', 'try', 'Try it', { key: '3' }))}
        ${close ? `<div class="panel pairs">${[freeze, cards].map((i) => `<div>${notes(unseen[i], { reveal: true })}<p><b>${show(scores[i], cutoff)}</b>, ${scores[i] >= cutoff ? 'joined' : 'kept apart'}. The team says ${word(unseen[i].onCall)}. ${escape(unseen[i].why)}</p></div>`).join('')}<p>The pair we should join got the lower score. No single cutoff can put both on the right side.</p></div>` : ''}
        ${all ? `<div class="panel"><table class="figures wide-first"><thead><tr><th scope="col">Messages</th><th scope="col">Score</th><th scope="col">Model</th><th scope="col">Team</th></tr></thead><tbody>${order.map(row).join('')}</tbody></table></div>` : ''}
        ${moved ? '<p class="fine">Now you’ve seen the answers, this is practice. For a fair test, choose the cutoff on a separate set first.</p>' : ''}</div>`,
      foot: `<span class="onward">${link('team', 'What would customer care do?', 'n', guess ? 'main' : undefined)}</span>`,
    };
  },

  tell({ cutoff, guess }) { const r = exam(w, unseen, 'onCall', cutoff); return guess ? `Cutoff ${cutoff.toFixed(2)}. ${r.wrong} joined by mistake, ${r.missed} missed.` : ''; },
};
