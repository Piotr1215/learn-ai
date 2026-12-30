// Compare predictions, inspect model weights, try a word rule and teach Pip to handle a refund.
import { escape, percent } from '../html.js';
import { label, look, quiet, said, slip } from '../kit.js';

// The question and Pip’s unfinished answer are both in the recorded prompt.
// Tapping a bar appends that exact token. A new prediction always uses
// the whole exchange, including the learner's latest edit.
const thread = ['Predict Pip’s word', 'Continue his reply', 'Change the offer'];
const written = (tree, picks) => picks.reduce((node, id) => node.next[id], tree);
const stopped = (tree, picks) => picks.length === 3 ||
  (picks.length > 1 && /[.!?]\s*$/.test(written(tree, picks).text));
const firstWord = (tree, id) => tree.top.find(x => x.id === id);
const showPiece = t => t === ' ' ? '␣ space' : t.endsWith('\n') ? escape(t.trim()) + ' ↵' : escape(label(t));
const asWords = t => t.endsWith('\n') ? said(t.trim()) + ' and a new line' : said(t);
const forecast = (tree, id) => {
  const best = tree.next[id].top[0];
  return `After ${said(firstWord(tree, id).text)}, ${asWords(best.text)} leads at ${percent(best.chance)}.`;
};
function suggestions(node, comparing, chosen) {
  return '<div class="piece-list">' + node.top.map(x =>
    `<button type="button" class="pick-piece" data-act="${comparing ? 'offer' : 'pick'}" data-value="${x.id}"${comparing ? ` aria-pressed="${x.id === chosen}"` : ''}><span>${showPiece(x.text)}</span><span class="piece-track" aria-hidden="true"><i style="width:${100 * x.chance}%"></i></span><b>${percent(x.chance)}</b></button>`).join('') + '</div>';
}

export const next = {
  needs: ['reply'],
  start: () => ({ picks: [], offer: null }),
  act(s, name, value, which, { reply: { tree } }) {
    const id = Number(value);
    if (stopped(tree, s.picks)) {
      if (name !== 'offer' || id === (s.offer ?? s.picks[0]) || !tree.next[id]) return s;
      return { ...s, offer: id };
    }
    if (name !== 'pick' || !written(tree, s.picks).next[id]) return s;
    return { ...s, picks: [...s.picks, id] };
  },
  draw({ picks, offer }, { reply: { tree, customer, start } }) {
    const comparing = stopped(tree, picks);
    const at = comparing ? 2 : picks.length ? 1 : 0;
    const now = written(tree, picks);
    const chosen = offer ?? picks[0];
    const message = `<p class="customer-line"><b>Customer</b> ${escape(customer)}</p>`;
    const finished = /[.!?]\s*$/.test(now.text);
    const part = now.text.slice(tree.text.length).trimEnd();
    const draft = `<p class="draft still">${escape(start)}${part ? `<mark>${escape(part)}</mark>` : ''}${finished ? '' : '…'}</p>`;
    const more = picks.length > 0 && !comparing;
    const headline = comparing ? 'Change the word after “a”' : more ? 'Add the next piece to Pip’s reply' : 'Pick the word you expect Pip to write';
    const intro = comparing ? `<p class="offer-line">${escape(start)} <mark>${escape(firstWord(tree, chosen).text.trim())}</mark>…</p>` + quiet(forecast(tree, chosen)) : '';
    const board = look(message + (comparing ? '' : slip('Pip · shop assistant', draft, 'answer')) +
      `<h3>${headline}</h3>` + intro + suggestions(comparing ? tree : now, comparing, chosen));
    const base = { path: thread, at, board, actions: '', done: false };
    if (comparing) {
      const changed = chosen !== picks[0];
      const same = tree.next[picks[0]].top[0].id === tree.next[chosen].top[0].id;
      return { ...base, done: changed, hint: 'Your first draft', head: 'Pip’s offer', copy: draft +
        `<p>${forecast(tree, picks[0])}</p>` + (changed ?
          quiet(same ? 'The same suggestion leads. Compare its chance in each reply.' : 'The customer’s message stayed the same. Changing a single word changed the next prediction.') :
          '<p>Choose another word in the list. Watch how the prediction just after that word changes.</p>') };
    }
    const last = more && written(tree, picks.slice(0, -1)).top.find(x => x.id === picks.at(-1));
    return { ...base, hint: 'Recorded predictions · Qwen3',
      head: more ? `Pip added ${asWords(last.text)}.` : 'How likely is each word?',
      copy: (more ? `<p>That choice had a ${percent(last.chance)} chance. Now ${asWords(now.top[0].text)} leads at ${percent(now.top[0].chance)}.</p>` +
        quiet('The model uses the customer’s message and every piece of Pip’s reply so far. A piece can be a word or punctuation.' +
          (now.top.some(x => x.text.endsWith('\n')) ? ' The ↵ sign starts a new line.' : '')) :
        '<p>The model puts “replacement” first. It hasn’t seen your shop’s policy, so it can’t check whether Pip can offer one.</p>' +
        quiet('Each bar shows the chance of that word. Other possibilities share the rest. Pick one to see what the model expects after it.')) };
  },
  tell(s, data) {
    const { tree } = data.reply;
    if (stopped(tree, s.picks)) return forecast(tree, s.offer ?? s.picks[0]);
    const now = written(tree, s.picks);
    return `${now.text}. Next suggestion: ${label(now.top[0].text)} at ${percent(now.top[0].chance)}.`;
  },
};

export { model } from './word-weights.js';

export { history } from './history.js';
export { rules } from './rules.js';
export { route } from './first-day.js';
