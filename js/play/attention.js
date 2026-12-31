// Attention in the reader's own model. Two sentences differ in one word and end in the same one. The reader sees how the last
// word shares out its look back, cuts a link in both sentences at once, gives it back, and decides what a link proves.
import { choice, choices, go, look } from '../kit.js';
import { escape } from '../html.js';
import { needsBanks } from '../model-path.js';
import { widthOf, ask, recipes, start, teach } from '../shared-model.js';
import { sentence } from '../tiny.js';

const path = ['Match and share', 'Cut a link', 'What a link proves'];
export const pair = ['river', 'city'];
const lines = pair.map((place) => sentence(place, 'calm')), LAST = lines[0].length - 1;
export const PLACE = 1; // the only word that differs
const bets = [[1, 'the place'], [3, '“calm”'], [6, '“bank”'], [8, '“full”']];
const claims = {
  cause: ['The answer comes from that word.', 'The link was gone and the answer stayed. The answer didn’t need that link here.'],
  nothing: ['That word does nothing at all.', 'You saw only that the first choice stayed. Its chance can still have moved, and in another sentence the word may matter.'],
  test: ['It used the word, but the same answer could still win without it.'],
};

// The page trains first. A talk or a storyboard uses a separate example with the same recipe.
const copies = new WeakMap();
let fresh;
export function reader({ model, after } = {}) {
  if (after) return { model: after, own: true };
  if (model && !needsBanks(model)) return { model, own: true };
  const from = model ?? (fresh ??= start());
  if (!copies.has(from)) copies.set(from, teach({ ...from, frozen: false }, recipes.banks(from)).model);
  return { model: copies.get(from), own: false };
}
// Both sentences, with one link from the last word cut or with none. The weights stay as they are.
const cached = new WeakMap();
export function both(model, cut = -1) {
  if (!cached.has(model)) cached.set(model, new Map());
  const kept = cached.get(model), SIZE=widthOf(model);
  if (!kept.has(cut)) kept.set(cut, lines.map((words) => {
    const r = ask(model, words, { cut: (from, to) => from === LAST && to === cut }), row = (table, i) => Array.from(table.slice(i * SIZE, (i + 1) * SIZE));
    const query = row(r.ask, LAST), match = words.slice(0, LAST).map((_, i) => row(r.offer, i).reduce((sum, v, k) => sum + v * query[k], 0));
    return { words, match, shares: r.looks.at(-1), alone: row(r.x, LAST), mix: row(r.mixed, LAST), word: r.word, chance: (w) => r.shares[model.words.indexOf(w)] };
  }));
  return kept.get(cut);
}
const most = (list) => list.indexOf(Math.max(...list));
// What the cut place shows: with it gone, both sentences are the same to the last word. Which answer survives depends on the model.
export function findings(model) {
  const whole = both(model), same = both(model, PLACE)[0].word, stays = (i) => both(model, i).every((x, k) => x.word === whole[k].word);
  // The word with the largest share, apart from the place, that both answers can do without.
  const others = lines[0].slice(0, LAST).map((_, i) => i).filter((i) => i !== PLACE).sort((a, b) => whole[1].shares[b] + whole[0].shares[b] - whole[1].shares[a] - whole[0].shares[a]);
  return { same, kept: whole.findIndex((x) => x.word === same), rest: others.find(stays) ?? others[0] };
}

const said = (word) => (word === '.' ? 'the full stop' : `“${escape(word)}”`);
// “The” and “was” stand in the sentence twice.
const twice = (i) => (lines[0].indexOf(lines[0][i]) < i ? 'the second ' : lines[0].lastIndexOf(lines[0][i]) > i ? 'the first ' : '');
const at = (i) => (i === PLACE ? '“river” or “city”' : twice(i) + said(lines[0][i]));
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const tidy = (i, cut = -1) => lines[i].map((w,j) => {
  const word = j===0 || j===5 ? capital(w) : w;
  return j===cut ? `<del>${word}</del>` : j===PLACE ? `<mark>${word}</mark>` : word;
}).join(' ').replace(' .','.');
const strip = (label, row, top) => `<div class="wr-rows"><b>${label}${row.length>16?` · first 16 of ${row.length}`:""}</b><span aria-hidden="true">${row.slice(0,16).map((v) => `<i class="${v < 0 ? 'wr-below' : ''}" style="--v:${(Math.abs(v) / top).toFixed(2)}"></i>`).join('')}</span></div>`;
const top = (rows) => Math.max(...rows.flat().map(Math.abs));
// The two sentences next to each other, each with the numbers of its last word.
function cards(now, { mix = false, cut = -1 } = {}) {
  const rows = now.map((x) => (mix ? x.mix : x.alone)), high = top(rows);
  return `<div class="look-pair">${now.map((x, i) => `<div><p class="mail-line">${tidy(i,cut)}${mix ? ` <b>${escape(x.word)}</b>` : ' …'}</p>${strip(mix ? '“of” after the mix' : '“of” by itself', rows[i], high)}
    ${mix ? ['fish', 'money'].map((w) => `<div class="word-chance"><span>${w}</span><span class="chance-bar" aria-hidden="true"><i style="width:${(100 * x.chance(w)).toFixed(1)}%"></i></span></div>`).join('') : ''}</div>`).join('')}</div>`;
}
const bar = (share, tone = '') => `<span class="chance-bar ${tone}" aria-hidden="true"><i style="width:${(100 * share).toFixed(1)}%"></i></span>`;
const size = (share) => (share > 0.5 ? 'most' : share > 0.2 ? 'a lot' : share > 0.05 ? 'a little' : 'hardly any');
// Every word but the place has the same match in both sentences. The shares differ, because they always make one whole.
function table([river, city]) {
  const all = [...river.match, city.match[PLACE]], low = Math.min(...all), wide = Math.max(...all) - low || 1;
  const row = (name, match, a, b) => `<tr><th scope="row">${escape(name)}</th><td>${bar(0.05 + 0.95 * (match - low) / wide, 'rest')}</td>${[a, b].map((v) => `<td>${v === null ? '–' : `${bar(v)}<span class="sr">${size(v)}</span>`}</td>`).join('')}</tr>`;
  return `<table class="look-table"><thead><tr><th scope="col">Word</th><th scope="col">Match with “of”</th><th scope="col">Share, river</th><th scope="col">Share, city</th></tr></thead><tbody>${river.match.map((m, i) =>
    i === PLACE ? row('river', m, river.shares[i], null) + row('city', city.match[i], null, city.shares[i]) : row(river.words[i], m, river.shares[i], city.shares[i])).join('')}</tbody></table>`;
}
function links(now, s) {
  return `<div class="look-words" role="group" aria-label="Links from “of” to the earlier words">${lines[0].slice(0, LAST).map((w, i) => `<div><button type="button" class="choice${i === s.cut ? ' cut' : ''}" data-act="cut" data-value="${i}" aria-pressed="${i === s.cut}">${i === PLACE ? 'place' : escape(w)}${twice(i) ? `<span class="sr">, ${twice(i).trim()}</span>` : ''}</button>${bar(now[0].shares[i])}${bar(now[1].shares[i], 'second')}</div>`).join('')}</div>
    <p class="sub">“Place” stands for river or city. The bars show how much “of” takes from each word. <b class="look-key">River above</b>, <b class="look-key second">city below</b>.</p>`;
}

function first(s, model, own) {
  const now = both(model), tops = now.map((x) => most(x.shares.slice(0, LAST)));
  if (s.bet < 0) return {
    goal: 'Pick the word you think “of” will use most.',
    board: look(cards(now)) + `<p>“of” can look back at every word before it. Which one will count most?</p><div class="row">${choices('bet', bets.map(([i, name]) => [String(i), name]))}</div>`,
    head: 'What can “of” tell us on its own?',
    copy: '<p>It’s the same word in the same place, so both sentences give “of” the same row of numbers. Yet the model has to end one with “fish” and the other with “money”.</p><p>“of” needs something from an earlier word.</p>' };
  const hit = tops.filter((i) => i === s.bet).length, where = tops[0] === tops[1] && tops[0] !== PLACE ? `In both sentences “of” takes the most from ${at(tops[0])}.` : `In the river sentence “of” takes the most from ${tops[0] === PLACE ? '“river”' : at(tops[0])}, in the city sentence from ${tops[1] === PLACE ? '“city”' : at(tops[1])}.`;
  return {
    goal: 'Compare the two share columns. Which bars changed when only the place changed?',
    board: look(table(now)) + go('step', '1', 'Cut a link'),
    head: hit === 2 ? 'Your word gets the most.' : hit ? 'Your word gets the most in one sentence.' : 'Another word gets more.',
    copy: `<p>${where}</p><p>The model compares what “of” needs (its <b>query</b>) with what each earlier word offers (its <b>key</b>). A closer match earns a larger share of <b>attention</b>.</p><p>All shares together make one whole. Change one word’s share and the others have to adjust too.</p>` };
}
function second(s, model) {
  const whole = both(model);
  if (!s.guess) return {
    goal: 'Predict what happens when “of” can’t look at the place.',
    board: look(cards(whole, { mix: true })) + `<p>We cut the link from “of” to “river” and to “city”. How will the sentences end?</p><div class="row">${choices('guess', [['same', 'Both with the same word'], ['own', 'As before, fish and money']])}</div>`,
    head: 'Now the two rows differ.',
    copy: '<p>What a word hands over is its <b>value</b>. “of” takes a large part of one value and a small part of another, and adds them to its own numbers.</p><p>That mix is all the model has when it chooses the next word.</p>' };
  const now = both(model, s.cut), { same, kept } = findings(model), other = s.other, moved = now.findIndex((x, i) => x.word !== whole[i].word);
  const board = look((s.back ? links(now, s) : '') + cards(now, { mix: true, cut: s.cut })) +
    (!s.back ? `<div data-after-reading>${go('cut',String(PLACE),'Let it see the place again')}</div>` : other ? go('step', '2', 'What does a link prove?') : '');
  if (s.cut === PLACE) return { board,
    goal: s.back ? 'Select “place” again to restore the link, or try a different word.' : 'Compare the endings without “river” and “city”. Then let the model see those words again.',
    head: `Now both say ${said(same)}.`,
    copy: `<p>${s.back ? '' : s.guess === 'same' ? 'You expected the same answer. ' : 'You expected two answers. '}Without the place, “of” collects exactly the same from both sentences. The same numbers give the same answer.</p><p>${kept < 0 ? 'Neither sentence keeps its ending.' : `The ${pair[1 - kept]} sentence lost its ending. The ${pair[kept]} sentence kept it, although its link is cut too.`}</p>` };
  if (s.cut < 0) return { board,
    goal: other ? 'Try another word, or go on.' : 'Block a different word. Does either ending change?',
    head: 'The link is back, and so are both endings.',
    copy: '<p>No weight changed. You only decided what “of” could look at in these two sentences.</p><p>Was it the place, or does any cut break the answer?</p>' };
  return { board,
    goal: 'Try another word, or go on.',
    head: moved < 0 ? 'Both endings stay.' : `That changed the ${pair[moved]} sentence.`,
    copy: moved < 0 ? `<p>“of” can’t look at ${at(s.cut)} now. The other words share what it leaves, so the numbers shift a little. The endings don’t.</p>` : `<p>“of” can’t look at ${at(s.cut)} now, and this time an ending needed it.</p>` };
}
function third(s, model) {
  const whole = both(model), gone = both(model, PLACE), { kept, rest } = findings(model), done = s.claim === 'test';
  const witness = kept < 0 ? at(rest) : `“${pair[kept]}”`, ending = whole[Math.max(0, kept)].word;
  const rows = [['Nothing', whole], ['The place', gone], [capital(at(rest)), both(model, rest)]];
  return { done,
    goal: done ? 'Compare the original answers with the ones the model gave without the place.' : 'Use the table to decide what a link tells you.',
    board: look(`<table class="look-table"><thead><tr><th scope="col">Link cut</th><th scope="col">River sentence</th><th scope="col">City sentence</th></tr></thead><tbody>${rows.map(([name, x]) => `<tr><th scope="row">${name}</th>${x.map((y, i) => `<td>${y.word === whole[i].word ? escape(y.word) : `<mark>${escape(y.word)}</mark>`}</td>`).join('')}</tr>`).join('')}</tbody></table>`) +
      (done ? '' : `<p>“of” took a share from ${witness}. Without that link, the ending was still “${escape(ending)}”. What did the link tell you?</p><div class="row">${Object.entries(claims).map(([id, [say]]) => choice('claim', id, say, { on: s.claim === id })).join('')}</div>`),
    head: done ? 'Looking at a word doesn’t mean the answer depends on it.' : s.claim ? 'The table says something else.' : `“of” looked at ${witness}. Was that the reason?`,
    copy: done ? '<p><b>Attention</b> lets a word take information from the words before it. Query and key decide how much. The value is what it gets.</p><p>The shares show where a word looked. To find out what an answer needs, take something away and see what changes.</p>' :
      s.claim ? `<p>${claims[s.claim][1]}</p>` : '<p>It’s tempting to read a large share as the reason for an answer. The table shows how each sentence ended when “of” couldn’t look at a word.</p>' };
}

export const attention = {
  usesModel: true,
  puzzle: [
    { commit: ['bet'], reveals: [{ text: 'All shares together make one whole', invented: true }] },
    { commit: ['guess'], reveals: [{ text: 'The same numbers give the same answer', invented: true }] },
    { commit: ['claim'], reveals: [{ text: 'Looking at a word doesn’t mean', invented: true }] },
  ],
  resumeRound: id => id === 'banks' ? { ...attention.start(), ready: true } : null,
  start: () => ({ at: 0, ready: false, bet: -1, guess: '', cut: -1, back: false, other: false, claim: '' }),
  act(s, name, value, which, data) {
    if (s.at === 0) {
      if (name === 'practise' && value === 'places' && !s.ready) return { ...s, ready: true };
      if (name === 'bet' && s.bet < 0 && bets.some(([i]) => String(i) === value)) return { ...s, bet: Number(value) };
      if (name === 'step' && value === '1' && s.bet >= 0) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (name === 'guess' && !s.guess && ['same', 'own'].includes(value)) return { ...s, guess: value, cut: PLACE };
      if (name === 'cut' && s.guess && /^[0-8]$/.test(value)) {
        const i = Number(value);
        if (i === s.cut) return { ...s, cut: -1, back: true };
        return s.back ? { ...s, cut: i, other: s.other || i !== PLACE } : s;
      }
      if (name === 'step' && value === '2' && s.other) return { ...s, at: 2, cut: -1 };
    }
    if (s.at === 2 && name === 'claim' && Object.hasOwn(claims, value) && value !== s.claim && s.claim !== 'test') return { ...s, claim: value };
    return s;
  },
  draw(s, data = {}) {
    const common = { path, at: s.at, actions: '', done: false };
    if (s.at === 0 && !s.ready && s.bet < 0 && !data.after && (!data.model || needsBanks(data.model))) return { ...common,
      goal: 'Read both sentences. Then train on examples where the place changes the ending.',
      board: look(`<div class="look-pair">${pair.map((_, i) => `<div><p class="mail-line">${tidy(i)} …</p></div>`).join('')}</div>`) + go('practise', 'places', data.model ? 'Train my model on 24 sentences' : 'Train an example model'),
      hint: 'Rivers and lakes, cities and shops', head: 'One word decides how each sentence ends.',
      copy: '<p>At a river the bank is full of fish. In a city it’s full of money. Both lines end in “of”. How can your model choose a different word for each one?</p><p>In practice it only sees whole sentences and corrects its guesses. Nobody tells it which word to look at.</p>' };
    const { model, own } = reader(data);
    return { ...common, hint: own ? 'Your model · real numbers' : 'Example model · trained on 24 sentences', ...[first, second, third][s.at](s, model, own) };
  },
  tell(s, data) {
    const v = attention.draw(s, data);
    return `${v.head} ${v.copy.replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
  },
};
